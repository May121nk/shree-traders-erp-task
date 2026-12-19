const Product = require('../models/Product');
const SalesOrder = require('../models/SalesOrder');
const StockMovement = require('../models/StockMovement');
const { recordOpeningStock } = require('./stock.service');
const AppError = require('../utils/AppError');
const { parsePagination, buildPaginationMeta, escapeRegex } = require('../utils/pagination');

async function listProducts(query = {}) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 10, maxLimit: 200 });
  const filter = {};

  if (query.search && query.search.trim()) {
    const safe = escapeRegex(query.search.trim());
    filter.$or = [
      { name: { $regex: safe, $options: 'i' } },
      { sku: { $regex: safe, $options: 'i' } },
    ];
  }

  if (query.gstRate !== undefined && query.gstRate !== '') {
    const rate = Number(query.gstRate);
    if (Number.isFinite(rate)) {
      filter.gstRate = rate;
    }
  }

  if (query.lowStock === 'true' || query.lowStock === true) {
    filter.$expr = { $lte: ['$currentStock', '$reorderLevel'] };
  }

  const [products, total] = await Promise.all([
    Product.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Product.countDocuments(filter),
  ]);

  return {
    products,
    pagination: buildPaginationMeta({ page, limit, total }),
  };
}

async function getProductById(id) {
  const product = await Product.findById(id).lean();
  if (!product) {
    throw new AppError('Product not found.', 404);
  }
  return product;
}

async function createProduct(payload, userId) {
  const openingStock = Number(payload.openingStock) || 0;

  const product = await Product.create({
    sku: payload.sku.toUpperCase(),
    name: payload.name,
    unit: payload.unit,
    sellingPrice: Number(payload.sellingPrice),
    gstRate: Number(payload.gstRate),
    openingStock,
    currentStock: openingStock,
    reorderLevel: Number(payload.reorderLevel) || 0,
    createdBy: userId,
  });

  if (openingStock > 0) {
    await recordOpeningStock({ product, userId });
  }

  return product;
}

async function updateProduct(id, payload) {
  const product = await Product.findById(id);
  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  if (payload.sku !== undefined) product.sku = payload.sku.toUpperCase();
  if (payload.name !== undefined) product.name = payload.name;
  if (payload.unit !== undefined) product.unit = payload.unit;
  if (payload.sellingPrice !== undefined) product.sellingPrice = Number(payload.sellingPrice);
  if (payload.gstRate !== undefined) product.gstRate = Number(payload.gstRate);
  if (payload.reorderLevel !== undefined) product.reorderLevel = Number(payload.reorderLevel);

  await product.save();
  return product;
}

async function deleteProduct(id) {
  const product = await Product.findById(id);
  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  const usedInOrders = await SalesOrder.countDocuments({ 'items.product': id });
  if (usedInOrders > 0) {
    throw new AppError(
      `Cannot delete product used in ${usedInOrders} sales order(s).`,
      409
    );
  }

  await StockMovement.deleteMany({ product: id });
  await product.deleteOne();
  return product;
}

module.exports = {
  listProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};
