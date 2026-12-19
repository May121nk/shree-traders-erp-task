const Product = require('../models/Product');
const StockMovement = require('../models/StockMovement');
const { MOVEMENT_TYPE } = require('../constants/erp');
const AppError = require('../utils/AppError');
const { parsePagination, buildPaginationMeta, escapeRegex } = require('../utils/pagination');

function aggregateItemsByProduct(items) {
  const grouped = new Map();

  for (const item of items) {
    const productId = String(item.product._id || item.product);
    if (!grouped.has(productId)) {
      grouped.set(productId, {
        productId,
        sku: item.sku,
        productName: item.productName,
        unit: item.unit,
        quantity: 0,
      });
    }
    const entry = grouped.get(productId);
    entry.quantity = Number((entry.quantity + Number(item.quantity)).toFixed(3));
  }

  return Array.from(grouped.values());
}

async function recordOpeningStock({ product, userId }) {
  if (!product || product.openingStock <= 0) {
    return null;
  }

  return StockMovement.create({
    product: product._id,
    type: MOVEMENT_TYPE.OPENING,
    quantityIn: product.openingStock,
    quantityOut: 0,
    balanceAfter: product.openingStock,
    reference: 'OPENING',
    order: null,
    note: 'Opening stock recorded on product creation',
    performedBy: userId,
  });
}

// Atomic conditional updates keep stock non-negative on standalone MongoDB too
async function deductStockForOrder({ order, userId }) {
  const requiredByProduct = aggregateItemsByProduct(order.items);
  const deducted = [];
  const insufficientItems = [];

  for (const entry of requiredByProduct) {
    const updated = await Product.findOneAndUpdate(
      {
        _id: entry.productId,
        currentStock: { $gte: entry.quantity },
      },
      {
        $inc: { currentStock: -entry.quantity },
      },
      { new: true }
    );

    if (!updated) {
      const current = await Product.findById(entry.productId).select('sku name unit currentStock');
      const available = current ? current.currentStock : 0;
      insufficientItems.push({
        productId: entry.productId,
        sku: current?.sku || entry.sku,
        productName: current?.name || entry.productName,
        unit: current?.unit || entry.unit,
        required: entry.quantity,
        available,
        shortfall: Math.max(0, Number((entry.quantity - available).toFixed(3))),
      });
      continue;
    }

    deducted.push({
      ...entry,
      balanceAfter: updated.currentStock,
    });
  }

  if (insufficientItems.length > 0) {
    for (const done of deducted) {
      await Product.updateOne(
        { _id: done.productId },
        { $inc: { currentStock: done.quantity } }
      );
    }

    const summary = insufficientItems
      .map(
        (i) => `${i.productName} (${i.sku}): need ${i.required} ${i.unit}, available ${i.available} ${i.unit}`
      )
      .join('; ');

    throw new AppError(
      `Insufficient stock to confirm order. ${summary}`,
      409,
      { insufficientItems }
    );
  }

  const movements = deducted.map((done) => ({
    product: done.productId,
    type: MOVEMENT_TYPE.SALE,
    quantityIn: 0,
    quantityOut: done.quantity,
    balanceAfter: done.balanceAfter,
    reference: order.orderNumber,
    order: order._id,
    note: `Stock deducted on confirmation of ${order.orderNumber}`,
    performedBy: userId,
  }));

  await StockMovement.insertMany(movements);
  return movements;
}

async function restoreStockForOrder({ order, userId, reason = '' }) {
  const restoreByProduct = aggregateItemsByProduct(order.items);
  const movements = [];

  for (const entry of restoreByProduct) {
    const updated = await Product.findOneAndUpdate(
      { _id: entry.productId },
      { $inc: { currentStock: entry.quantity } },
      { new: true }
    );

    const balanceAfter = updated ? updated.currentStock : entry.quantity;
    movements.push({
      product: entry.productId,
      type: MOVEMENT_TYPE.REVERSAL,
      quantityIn: entry.quantity,
      quantityOut: 0,
      balanceAfter,
      reference: order.orderNumber,
      order: order._id,
      note: reason
        ? `Reversal on cancellation of ${order.orderNumber}: ${reason}`
        : `Reversal on cancellation of ${order.orderNumber}`,
      performedBy: userId,
    });
  }

  if (movements.length > 0) {
    await StockMovement.insertMany(movements);
  }

  return movements;
}

async function getProductLedger({ productId }) {
  const product = await Product.findById(productId);
  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  const rawMovements = await StockMovement.find({ product: productId })
    .populate('performedBy', 'name email role')
    .sort({ createdAt: 1, _id: 1 })
    .lean();

  let runningBalance = 0;
  let totalIn = 0;
  let totalOut = 0;

  const ledger = rawMovements.map((m) => {
    totalIn += m.quantityIn;
    totalOut += m.quantityOut;
    runningBalance = Number((runningBalance + m.quantityIn - m.quantityOut).toFixed(3));
    return {
      ...m,
      runningBalance,
    };
  });

  return {
    product,
    summary: {
      openingStock: product.openingStock,
      totalIn: Number(totalIn.toFixed(3)),
      totalOut: Number(totalOut.toFixed(3)),
      currentStock: product.currentStock,
      computedBalance: runningBalance,
    },
    movements: ledger,
  };
}

async function listMovements(query = {}) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 20, maxLimit: 100 });
  const filter = {};

  if (query.product) {
    filter.product = query.product;
  }

  if (query.type && Object.values(MOVEMENT_TYPE).includes(query.type)) {
    filter.type = query.type;
  }

  if (query.search && query.search.trim()) {
    const safe = escapeRegex(query.search.trim());
    filter.reference = { $regex: safe, $options: 'i' };
  }

  const [movements, total] = await Promise.all([
    StockMovement.find(filter)
      .populate('product', 'sku name unit currentStock')
      .populate('performedBy', 'name role')
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    StockMovement.countDocuments(filter),
  ]);

  return {
    movements,
    pagination: buildPaginationMeta({ page, limit, total }),
  };
}

module.exports = {
  aggregateItemsByProduct,
  recordOpeningStock,
  deductStockForOrder,
  restoreStockForOrder,
  getProductLedger,
  listMovements,
};
