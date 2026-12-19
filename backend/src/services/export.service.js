const ExcelJS = require('exceljs');
const { TAX_TYPE } = require('../constants/erp');

// Prefix formula chars to prevent Excel formula injection
function safeCell(value) {
  const str = String(value ?? '');
  return /^[=+\-@]/.test(str) ? `'${str}` : str;
}

async function buildOrdersWorkbook(orders) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Shree Traders Mini ERP';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('Sales Orders');

  sheet.columns = [
    { header: 'S.No.', key: 'sno', width: 8 },
    { header: 'Order Number', key: 'orderNumber', width: 18 },
    { header: 'Order Date', key: 'orderDate', width: 14 },
    { header: 'Customer', key: 'customer', width: 28 },
    { header: 'State', key: 'state', width: 18 },
    { header: 'GSTIN', key: 'gstin', width: 19 },
    { header: 'Tax Type', key: 'taxType', width: 16 },
    { header: 'Items', key: 'itemCount', width: 8 },
    { header: 'Subtotal (INR)', key: 'subtotal', width: 15 },
    { header: 'CGST (INR)', key: 'cgst', width: 13 },
    { header: 'SGST (INR)', key: 'sgst', width: 13 },
    { header: 'IGST (INR)', key: 'igst', width: 13 },
    { header: 'Grand Total (INR)', key: 'grandTotal', width: 18 },
    { header: 'Status', key: 'status', width: 13 },
    { header: 'Invoice No', key: 'invoiceNumber', width: 18 },
    { header: 'Created By', key: 'createdBy', width: 18 },
  ];

  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF132033' },
  };
  headerRow.alignment = { vertical: 'middle' };
  headerRow.height = 24;

  orders.forEach((order, index) => {
    sheet.addRow({
      sno: index + 1,
      orderNumber: safeCell(order.orderNumber),
      orderDate: new Date(order.orderDate).toLocaleDateString('en-IN', {
        timeZone: 'Asia/Kolkata',
      }),
      customer: safeCell(order.customerSnapshot?.name || ''),
      state: safeCell(order.customerSnapshot?.state || ''),
      gstin: safeCell(order.customerSnapshot?.gstin || ''),
      taxType: order.taxType === TAX_TYPE.INTRA_STATE ? 'CGST + SGST' : 'IGST',
      itemCount: (order.items || []).length,
      subtotal: Number(order.subtotal || 0),
      cgst: Number(order.cgstTotal || 0),
      sgst: Number(order.sgstTotal || 0),
      igst: Number(order.igstTotal || 0),
      grandTotal: Number(order.grandTotal || 0),
      status: String(order.status || '').toUpperCase(),
      invoiceNumber: safeCell(order.invoice?.invoiceNumber || '-'),
      createdBy: safeCell(order.createdBy?.name || '-'),
    });
  });

  ['subtotal', 'cgst', 'sgst', 'igst', 'grandTotal'].forEach((key) => {
    sheet.getColumn(key).numFmt = '#,##0.00';
  });

  sheet.views = [{ state: 'frozen', ySplit: 1 }];
  return workbook;
}

async function buildProductLedgerWorkbook(ledgerData) {
  const { product, summary, movements } = ledgerData;
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Shree Traders Mini ERP';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('Stock Ledger');

  sheet.addRow(['Product', safeCell(`${product.name} (${product.sku})`)]);
  sheet.addRow(['Unit', safeCell(product.unit), 'Reorder Level', Number(product.reorderLevel || 0)]);
  sheet.addRow([
    'Opening Stock',
    Number(summary.openingStock || 0),
    'Total In',
    Number(summary.totalIn || 0),
    'Total Out',
    Number(summary.totalOut || 0),
    'Current Stock',
    Number(summary.currentStock || 0),
  ]);
  sheet.addRow([]);

  sheet.getRow(1).font = { bold: true };
  sheet.getRow(3).font = { bold: true };

  const headerRow = sheet.addRow([
    'S.No.',
    'Date & Time',
    'Type',
    'Reference',
    'Performed By',
    'Qty In',
    'Qty Out',
    `Running Balance (${product.unit})`,
    'Note',
  ]);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF132033' },
  };
  headerRow.alignment = { vertical: 'middle' };
  headerRow.height = 24;

  sheet.columns = [
    { width: 8 },
    { width: 22 },
    { width: 12 },
    { width: 18 },
    { width: 20 },
    { width: 12 },
    { width: 12 },
    { width: 22 },
    { width: 38 },
  ];

  movements.forEach((m, index) => {
    sheet.addRow([
      index + 1,
      new Date(m.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
      String(m.type || '').toUpperCase(),
      safeCell(m.reference || '-'),
      safeCell(m.performedBy?.name || '-'),
      Number(m.quantityIn || 0),
      Number(m.quantityOut || 0),
      Number(m.runningBalance || 0),
      safeCell(m.note || ''),
    ]);
  });

  sheet.views = [{ state: 'frozen', ySplit: 5 }];
  return workbook;
}

module.exports = {
  buildOrdersWorkbook,
  buildProductLedgerWorkbook,
};
