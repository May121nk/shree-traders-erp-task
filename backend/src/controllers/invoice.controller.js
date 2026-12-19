const invoiceService = require('../services/invoice.service');
const { streamInvoicePdf } = require('../services/pdf.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');

const listInvoices = asyncHandler(async (req, res) => {
  const { invoices, pagination } = await invoiceService.listInvoices(req.query);
  return sendSuccess(res, {
    message: 'Invoices fetched',
    data: invoices,
    pagination,
  });
});

const getInvoice = asyncHandler(async (req, res) => {
  const invoice = await invoiceService.getInvoiceById(req.params.id);
  return sendSuccess(res, {
    message: 'Invoice fetched',
    data: invoice,
  });
});

const generateInvoice = asyncHandler(async (req, res) => {
  const invoice = await invoiceService.generateInvoiceForOrder(
    req.params.orderId,
    req.user
  );
  return sendSuccess(res, {
    statusCode: 201,
    message: `Invoice ${invoice.invoiceNumber} generated`,
    data: invoice,
  });
});

const downloadInvoicePdf = asyncHandler(async (req, res) => {
  const invoice = await invoiceService.getInvoiceById(req.params.id);
  streamInvoicePdf(invoice, res);
});

module.exports = {
  listInvoices,
  getInvoice,
  generateInvoice,
  downloadInvoicePdf,
};
