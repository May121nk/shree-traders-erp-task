const orderService = require('../services/order.service');
const { buildOrdersWorkbook } = require('../services/export.service');
const { streamOrderPdf } = require('../services/pdf.service');
const { env } = require('../config/env');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');

const listOrders = asyncHandler(async (req, res) => {
  const { orders, pagination } = await orderService.listOrders(req.query);
  return sendSuccess(res, {
    message: 'Orders fetched',
    data: orders,
    pagination,
  });
});

const getOrder = asyncHandler(async (req, res) => {
  const order = await orderService.getOrderById(req.params.id);
  return sendSuccess(res, {
    message: 'Order fetched',
    data: order,
  });
});

const createOrder = asyncHandler(async (req, res) => {
  const order = await orderService.createOrder(req.body, req.user);
  return sendSuccess(res, {
    statusCode: 201,
    message: `Draft order ${order.orderNumber} created`,
    data: order,
  });
});

const updateOrder = asyncHandler(async (req, res) => {
  const order = await orderService.updateOrder(req.params.id, req.body, req.user);
  return sendSuccess(res, {
    message: `Order ${order.orderNumber} updated`,
    data: order,
  });
});

const confirmOrder = asyncHandler(async (req, res) => {
  const order = await orderService.confirmOrder(req.params.id, req.user);
  return sendSuccess(res, {
    message: `Order ${order.orderNumber} confirmed and stock reduced`,
    data: order,
  });
});

const cancelOrder = asyncHandler(async (req, res) => {
  const order = await orderService.cancelOrder(
    req.params.id,
    req.user,
    req.body?.reason || ''
  );
  return sendSuccess(res, {
    message: `Order ${order.orderNumber} cancelled`,
    data: order,
  });
});

const exportOrdersExcel = asyncHandler(async (req, res) => {
  const orders = await orderService.getAllOrdersForExport(req.query);
  const workbook = await buildOrdersWorkbook(orders);

  const stamp = new Date().toISOString().slice(0, 10);
  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="shree-traders-orders-${stamp}.xlsx"`
  );

  await workbook.xlsx.write(res);
  res.end();
});

const downloadOrderPdf = asyncHandler(async (req, res) => {
  const order = await orderService.getOrderById(req.params.id);
  streamOrderPdf(order, env.seller, res);
});

module.exports = {
  listOrders,
  getOrder,
  createOrder,
  updateOrder,
  confirmOrder,
  cancelOrder,
  exportOrdersExcel,
  downloadOrderPdf,
};
