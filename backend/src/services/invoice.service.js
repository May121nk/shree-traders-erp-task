const Invoice = require('../models/Invoice');
const SalesOrder = require('../models/SalesOrder');
const { ORDER_STATUS } = require('../constants/erp');
const { env } = require('../config/env');
const { generateInvoiceNumber } = require('./counter.service');
const { buildTaxSummary } = require('./tax.service');
const { amountToIndianWords } = require('../utils/numberToWords');
const AppError = require('../utils/AppError');
const { parsePagination, buildPaginationMeta, escapeRegex } = require('../utils/pagination');

async function generateInvoiceForOrder(orderId, user) {
  // Atomic status claim prevents duplicate invoices on concurrent requests
  const order = await SalesOrder.findOneAndUpdate(
    { _id: orderId, status: ORDER_STATUS.CONFIRMED },
    {
      $set: {
        status: ORDER_STATUS.INVOICED,
        invoicedBy: user._id,
        invoicedAt: new Date(),
      },
    },
    { new: true }
  );

  if (!order) {
    const existing = await SalesOrder.findById(orderId).select('status invoice');
    if (!existing) {
      throw new AppError('Sales order not found.', 404);
    }
    if (existing.status === ORDER_STATUS.INVOICED) {
      throw new AppError('An invoice has already been generated for this order.', 409);
    }
    throw new AppError(
      `Invoice can only be generated for confirmed orders. Current status is "${existing.status}".`,
      409
    );
  }

  try {
    const invoiceDate = new Date();
    const invoiceNumber = await generateInvoiceNumber(invoiceDate);
    const taxSummary = buildTaxSummary(order.items);
    const amountInWords = amountToIndianWords(order.grandTotal);

    const invoice = await Invoice.create({
      invoiceNumber,
      order: order._id,
      orderNumber: order.orderNumber,
      invoiceDate,
      sellerSnapshot: { ...env.seller },
      buyerSnapshot: { ...order.customerSnapshot },
      items: order.items.map((item) => ({
        sku: item.sku,
        productName: item.productName,
        unit: item.unit,
        quantity: item.quantity,
        rate: item.rate,
        gstRate: item.gstRate,
        taxableAmount: item.taxableAmount,
        cgstRate: item.cgstRate,
        cgstAmount: item.cgstAmount,
        sgstRate: item.sgstRate,
        sgstAmount: item.sgstAmount,
        igstRate: item.igstRate,
        igstAmount: item.igstAmount,
        taxAmount: item.taxAmount,
        lineTotal: item.lineTotal,
      })),
      taxType: order.taxType,
      taxSummary,
      subtotal: order.subtotal,
      cgstTotal: order.cgstTotal,
      sgstTotal: order.sgstTotal,
      igstTotal: order.igstTotal,
      taxTotal: order.taxTotal,
      grandTotal: order.grandTotal,
      amountInWords,
      issuedBy: user._id,
    });

    await SalesOrder.updateOne(
      { _id: order._id },
      {
        $set: { invoice: invoice._id },
        $push: {
          auditLog: {
            action: 'invoiced',
            by: user._id,
            byName: user.name,
            byRole: user.role,
            note: `Invoice ${invoice.invoiceNumber} generated`,
            at: new Date(),
          },
        },
      }
    );

    return getInvoiceById(invoice._id);
  } catch (err) {
    await SalesOrder.updateOne(
      { _id: order._id },
      {
        $set: {
          status: ORDER_STATUS.CONFIRMED,
          invoicedBy: null,
          invoicedAt: null,
        },
      }
    );
    throw err;
  }
}

async function listInvoices(query = {}) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 10, maxLimit: 100 });
  const filter = {};

  if (query.search && query.search.trim()) {
    const safe = escapeRegex(query.search.trim());
    filter.$or = [
      { invoiceNumber: { $regex: safe, $options: 'i' } },
      { orderNumber: { $regex: safe, $options: 'i' } },
      { 'buyerSnapshot.name': { $regex: safe, $options: 'i' } },
    ];
  }

  const [invoices, total] = await Promise.all([
    Invoice.find(filter)
      .populate('issuedBy', 'name role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Invoice.countDocuments(filter),
  ]);

  return {
    invoices,
    pagination: buildPaginationMeta({ page, limit, total }),
  };
}

async function getInvoiceById(id) {
  const invoice = await Invoice.findById(id)
    .populate('issuedBy', 'name email role')
    .populate('order', 'orderNumber orderDate status notes')
    .lean();

  if (!invoice) {
    throw new AppError('Invoice not found.', 404);
  }
  return invoice;
}

module.exports = {
  generateInvoiceForOrder,
  listInvoices,
  getInvoiceById,
};
