const stockService = require('../services/stock.service');
const { streamProductLedgerPdf } = require('../services/pdf.service');
const { buildProductLedgerWorkbook } = require('../services/export.service');
const { env } = require('../config/env');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');

const listMovements = asyncHandler(async (req, res) => {
  const { movements, pagination } = await stockService.listMovements(req.query);
  return sendSuccess(res, {
    message: 'Stock movements fetched',
    data: movements,
    pagination,
  });
});

const getProductLedger = asyncHandler(async (req, res) => {
  const ledger = await stockService.getProductLedger({ productId: req.params.productId });
  return sendSuccess(res, {
    message: 'Product stock ledger fetched',
    data: ledger,
  });
});

const downloadProductLedgerPdf = asyncHandler(async (req, res) => {
  const ledger = await stockService.getProductLedger({ productId: req.params.productId });
  streamProductLedgerPdf(ledger, env.seller.name, res);
});

const exportProductLedgerExcel = asyncHandler(async (req, res) => {
  const ledger = await stockService.getProductLedger({ productId: req.params.productId });
  const workbook = await buildProductLedgerWorkbook(ledger);
  const safeSku = String(ledger.product.sku || 'product').replace(/[^a-zA-Z0-9_-]/g, '_');

  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="ledger-${safeSku}.xlsx"`
  );

  await workbook.xlsx.write(res);
  res.end();
});

module.exports = {
  listMovements,
  getProductLedger,
  downloadProductLedgerPdf,
  exportProductLedgerExcel,
};
