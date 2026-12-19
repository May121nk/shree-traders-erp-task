const SalesOrder = require('../models/SalesOrder');
const Customer = require('../models/Customer');
const Product = require('../models/Product');
const { ORDER_STATUS, ROLES } = require('../constants/erp');
const { env } = require('../config/env');
const { calculateOrderTotals } = require('./tax.service');
const { generateOrderNumber } = require('./counter.service');
const { deductStockForOrder, restoreStockForOrder } = require('./stock.service');
const AppError = require('../utils/AppError');
const { parsePagination, buildPaginationMeta, escapeRegex } = require('../utils/pagination');

function buildAuditEntry(action, user, note = '') {
  return {
    action,
    by: user._id,
    byName: user.name,
    byRole: user.role,
    note,
    at: new Date(),
  };
}

function buildCustomerSnapshot(customer) {
  return {
    name: customer.name,
    phone: customer.phone,
    email: customer.email || '',
    billingAddress: customer.billingAddress,
    state: customer.state,
    stateCode: customer.stateCode,
    gstin: customer.gstin,
  };
}

async function resolveOrderLines(rawItems) {
  const uniqueIds = [...new Set(rawItems.map((i) => String(i.product)))];
  const products = await Product.find({ _id: { $in: uniqueIds } }).lean();
  const productMap = new Map(products.map((p) => [String(p._id), p]));

  return rawItems.map((line) => {
    const product = productMap.get(String(line.product));
    if (!product) {
      throw new AppError(`Product not found for ID ${line.product}.`, 400);
    }
    return {
      product: product._id,
      sku: product.sku,
      productName: product.name,
      unit: product.unit,
      quantity: Number(line.quantity),
      rate: line.rate !== undefined ? Number(line.rate) : Number(product.sellingPrice),
      gstRate: Number(product.gstRate),
    };
  });
}

function buildOrderFilter(query = {}) {
  const filter = {};

  if (query.status && Object.values(ORDER_STATUS).includes(query.status)) {
    filter.status = query.status;
  }

  if (query.customer) {
    filter.customer = query.customer;
  }

  if (query.search && query.search.trim()) {
    const safe = escapeRegex(query.search.trim());
    filter.$or = [
      { orderNumber: { $regex: safe, $options: 'i' } },
      { 'customerSnapshot.name': { $regex: safe, $options: 'i' } },
      { 'customerSnapshot.gstin': { $regex: safe, $options: 'i' } },
    ];
  }

  if (query.fromDate || query.toDate) {
    filter.orderDate = {};
    if (query.fromDate) {
      const from = new Date(query.fromDate);
      if (!Number.isNaN(from.getTime())) {
        from.setHours(0, 0, 0, 0);
        filter.orderDate.$gte = from;
      }
    }
    if (query.toDate) {
      const to = new Date(query.toDate);
      if (!Number.isNaN(to.getTime())) {
        to.setHours(23, 59, 59, 999);
        filter.orderDate.$lte = to;
      }
    }
    if (Object.keys(filter.orderDate).length === 0) {
      delete filter.orderDate;
    }
  }

  return filter;
}

async function listOrders(query = {}) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 10, maxLimit: 100 });
  const filter = buildOrderFilter(query);

  const [orders, total] = await Promise.all([
    SalesOrder.find(filter)
      .populate('createdBy', 'name role')
      .populate('invoice', 'invoiceNumber invoiceDate')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    SalesOrder.countDocuments(filter),
  ]);

  return {
    orders,
    pagination: buildPaginationMeta({ page, limit, total }),
  };
}

async function getAllOrdersForExport(query = {}) {
  const filter = buildOrderFilter(query);
  return SalesOrder.find(filter)
    .populate('createdBy', 'name role')
    .populate('invoice', 'invoiceNumber')
    .sort({ orderDate: -1, createdAt: -1 })
    .lean();
}

async function getOrderById(id) {
  const order = await SalesOrder.findById(id)
    .populate('createdBy', 'name email role')
    .populate('confirmedBy', 'name email role')
    .populate('cancelledBy', 'name email role')
    .populate('invoicedBy', 'name email role')
    .populate('invoice', 'invoiceNumber invoiceDate grandTotal')
    .populate('items.product', 'sku name unit currentStock reorderLevel sellingPrice gstRate')
    .lean();

  if (!order) {
    throw new AppError('Sales order not found.', 404);
  }
  return order;
}

async function createOrder(payload, user) {
  const customer = await Customer.findById(payload.customer).lean();
  if (!customer) {
    throw new AppError('Selected customer was not found.', 404);
  }

  const orderDate = payload.orderDate ? new Date(payload.orderDate) : new Date();
  const resolvedLines = await resolveOrderLines(payload.items);
  const totals = calculateOrderTotals(
    resolvedLines,
    customer.stateCode,
    env.seller.stateCode
  );
  const orderNumber = await generateOrderNumber(orderDate);

  const order = await SalesOrder.create({
    orderNumber,
    orderDate,
    customer: customer._id,
    customerSnapshot: buildCustomerSnapshot(customer),
    ...totals,
    status: ORDER_STATUS.DRAFT,
    notes: payload.notes || '',
    createdBy: user._id,
    auditLog: [buildAuditEntry('created', user, `Order created with ${totals.items.length} item(s)`)],
  });

  return getOrderById(order._id);
}

async function updateOrder(id, payload, user) {
  const existing = await SalesOrder.findById(id);
  if (!existing) {
    throw new AppError('Sales order not found.', 404);
  }

  if (existing.status !== ORDER_STATUS.DRAFT) {
    throw new AppError(
      `Only draft orders can be edited. This order is currently "${existing.status}".`,
      409
    );
  }

  let customerSnapshot = existing.customerSnapshot;
  let customerId = existing.customer;

  if (payload.customer) {
    const customer = await Customer.findById(payload.customer).lean();
    if (!customer) {
      throw new AppError('Selected customer was not found.', 404);
    }
    customerId = customer._id;
    customerSnapshot = buildCustomerSnapshot(customer);
  }

  const rawItems = payload.items
    ? payload.items
    : existing.items.map((item) => ({
        product: item.product,
        quantity: item.quantity,
        rate: item.rate,
      }));

  const resolvedLines = await resolveOrderLines(rawItems);
  const totals = calculateOrderTotals(
    resolvedLines,
    customerSnapshot.stateCode,
    env.seller.stateCode
  );

  existing.customer = customerId;
  existing.customerSnapshot = customerSnapshot;
  if (payload.orderDate) {
    existing.orderDate = new Date(payload.orderDate);
  }
  if (payload.notes !== undefined) {
    existing.notes = payload.notes;
  }
  existing.items = totals.items;
  existing.taxType = totals.taxType;
  existing.subtotal = totals.subtotal;
  existing.cgstTotal = totals.cgstTotal;
  existing.sgstTotal = totals.sgstTotal;
  existing.igstTotal = totals.igstTotal;
  existing.taxTotal = totals.taxTotal;
  existing.grandTotal = totals.grandTotal;
  existing.auditLog.push(buildAuditEntry('updated', user, 'Draft order updated'));

  await existing.save();
  return getOrderById(existing._id);
}

async function confirmOrder(id, user) {
  const claimed = await SalesOrder.findOneAndUpdate(
    { _id: id, status: ORDER_STATUS.DRAFT },
    {
      $set: {
        status: ORDER_STATUS.CONFIRMED,
        confirmedBy: user._id,
        confirmedAt: new Date(),
      },
    },
    { new: true }
  );

  if (!claimed) {
    const existing = await SalesOrder.findById(id).select('status');
    if (!existing) {
      throw new AppError('Sales order not found.', 404);
    }
    throw new AppError(
      `Only draft orders can be confirmed. This order is currently "${existing.status}".`,
      409
    );
  }

  try {
    await deductStockForOrder({ order: claimed, userId: user._id });
  } catch (err) {
    await SalesOrder.updateOne(
      { _id: id },
      {
        $set: {
          status: ORDER_STATUS.DRAFT,
          confirmedBy: null,
          confirmedAt: null,
        },
      }
    );
    throw err;
  }

  await SalesOrder.updateOne(
    { _id: id },
    {
      $push: {
        auditLog: buildAuditEntry('confirmed', user, 'Order confirmed and stock deducted'),
      },
    }
  );

  return getOrderById(id);
}

async function cancelOrder(id, user, reason = '') {
  const existing = await SalesOrder.findById(id).select('status orderNumber');
  if (!existing) {
    throw new AppError('Sales order not found.', 404);
  }

  if (existing.status === ORDER_STATUS.INVOICED) {
    throw new AppError('Invoiced orders cannot be cancelled.', 409);
  }

  if (existing.status === ORDER_STATUS.CANCELLED) {
    throw new AppError('Order is already cancelled.', 409);
  }

  if (existing.status === ORDER_STATUS.CONFIRMED && user.role !== ROLES.ADMIN) {
    throw new AppError('Only an Admin can cancel a confirmed order.', 403);
  }

  const expectedStatus = existing.status;

  const cancelled = await SalesOrder.findOneAndUpdate(
    { _id: id, status: expectedStatus },
    {
      $set: {
        status: ORDER_STATUS.CANCELLED,
        cancelledBy: user._id,
        cancelledAt: new Date(),
        cancelReason: reason || '',
      },
      $push: {
        auditLog: buildAuditEntry(
          'cancelled',
          user,
          reason
            ? `Order cancelled (${expectedStatus}): ${reason}`
            : `Order cancelled (${expectedStatus})`
        ),
      },
    },
    { new: true }
  );

  if (!cancelled) {
    throw new AppError('Order status changed concurrently. Please refresh and try again.', 409);
  }

  if (expectedStatus === ORDER_STATUS.CONFIRMED) {
    await restoreStockForOrder({ order: cancelled, userId: user._id, reason });
  }

  return getOrderById(id);
}

module.exports = {
  listOrders,
  getAllOrdersForExport,
  getOrderById,
  createOrder,
  updateOrder,
  confirmOrder,
  cancelOrder,
};
