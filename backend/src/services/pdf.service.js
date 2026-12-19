const crypto = require('crypto');
const PDFDocument = require('pdfkit');
const { TAX_TYPE } = require('../constants/erp');

function computeVerificationCode(payload) {
  return crypto
    .createHash('sha256')
    .update(JSON.stringify(payload))
    .digest('hex')
    .slice(0, 16)
    .toUpperCase();
}

function stampDocumentFooter(doc, docLabel, verificationCode, pageLeft = 40, contentWidth = 515) {
  const range = doc.bufferedPageRange();
  for (let i = range.start; i < range.start + range.count; i += 1) {
    doc.switchToPage(i);
    doc
      .font('Helvetica')
      .fontSize(7)
      .fillColor('#94A3B8')
      .text(`SHA-256 Verify: ${verificationCode}`, pageLeft, 802, {
        width: 240,
        align: 'left',
        lineBreak: false,
      })
      .text(`${docLabel}  |  Page ${i + 1} of ${range.count}`, pageLeft, 802, {
        width: contentWidth,
        align: 'right',
        lineBreak: false,
      });
  }
}

function formatMoney(value) {
  const num = Number(value) || 0;
  return `Rs. ${num.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(date) {
  return new Date(date).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });
}

function formatDateTime(date) {
  return new Date(date).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZone: 'Asia/Kolkata',
  });
}

function streamInvoicePdf(invoice, res) {
  const doc = new PDFDocument({ size: 'A4', margin: 40, bufferPages: true });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${invoice.invoiceNumber}.pdf"`);
  doc.pipe(res);

  const pageLeft = 40;
  const pageRight = 555;
  const contentWidth = pageRight - pageLeft;

  doc.font('Helvetica-Bold').fontSize(18).fillColor('#132033').text('TAX INVOICE', pageLeft, 40);
  doc
    .font('Helvetica')
    .fontSize(9)
    .fillColor('#475569')
    .text(`Invoice No: ${invoice.invoiceNumber}`, 360, 40, { width: 195, align: 'right' })
    .text(`Invoice Date: ${formatDate(invoice.invoiceDate)}`, 360, 53, { width: 195, align: 'right' })
    .text(`Order Ref: ${invoice.orderNumber}`, 360, 66, { width: 195, align: 'right' });

  doc.moveTo(pageLeft, 86).lineTo(pageRight, 86).lineWidth(1).strokeColor('#CBD5E1').stroke();

  const partyTop = 98;
  const colWidth = (contentWidth - 20) / 2;

  doc.font('Helvetica-Bold').fontSize(8).fillColor('#64748B').text('SELLER', pageLeft, partyTop);
  doc
    .font('Helvetica-Bold')
    .fontSize(11)
    .fillColor('#0F172A')
    .text(invoice.sellerSnapshot.name, pageLeft, partyTop + 12, { width: colWidth });
  doc
    .font('Helvetica')
    .fontSize(8.5)
    .fillColor('#334155')
    .text(invoice.sellerSnapshot.address, pageLeft, partyTop + 26, { width: colWidth })
    .text(`State: ${invoice.sellerSnapshot.state} (${invoice.sellerSnapshot.stateCode})`, {
      width: colWidth,
    })
    .text(`GSTIN: ${invoice.sellerSnapshot.gstin}`, { width: colWidth });
  if (invoice.sellerSnapshot.phone) {
    doc.text(`Phone: ${invoice.sellerSnapshot.phone}`, { width: colWidth });
  }
  const sellerEndY = doc.y;

  const buyerLeft = pageLeft + colWidth + 20;
  doc.font('Helvetica-Bold').fontSize(8).fillColor('#64748B').text('BILL TO (BUYER)', buyerLeft, partyTop);
  doc
    .font('Helvetica-Bold')
    .fontSize(11)
    .fillColor('#0F172A')
    .text(invoice.buyerSnapshot.name, buyerLeft, partyTop + 12, { width: colWidth });
  doc
    .font('Helvetica')
    .fontSize(8.5)
    .fillColor('#334155')
    .text(invoice.buyerSnapshot.billingAddress, buyerLeft, partyTop + 26, { width: colWidth })
    .text(`State: ${invoice.buyerSnapshot.state} (${invoice.buyerSnapshot.stateCode})`, {
      width: colWidth,
    })
    .text(`GSTIN: ${invoice.buyerSnapshot.gstin}`, { width: colWidth })
    .text(`Phone: ${invoice.buyerSnapshot.phone}`, { width: colWidth });
  const buyerEndY = doc.y;

  let y = Math.max(sellerEndY, buyerEndY) + 18;
  const cols = [
    { label: '#', x: 40, w: 20, align: 'left' },
    { label: 'Item / SKU', x: 60, w: 165, align: 'left' },
    { label: 'Qty', x: 225, w: 48, align: 'right' },
    { label: 'Rate', x: 273, w: 66, align: 'right' },
    { label: 'Taxable', x: 339, w: 72, align: 'right' },
    { label: 'GST %', x: 411, w: 38, align: 'right' },
    { label: 'Tax', x: 449, w: 50, align: 'right' },
    { label: 'Total', x: 499, w: 56, align: 'right' },
  ];

  doc.rect(pageLeft, y, contentWidth, 20).fill('#F1F5F9');
  doc.font('Helvetica-Bold').fontSize(8).fillColor('#1E293B');
  for (const col of cols) {
    doc.text(col.label, col.x + 2, y + 6, { width: col.w - 4, align: col.align });
  }
  y += 20;

  doc.font('Helvetica').fontSize(8).fillColor('#0F172A');
  invoice.items.forEach((item, idx) => {
    if (y > 680) {
      doc.addPage();
      y = 40;
    }

    const rowText = `${item.productName}\n(${item.sku})`;
    const rowHeight = Math.max(24, doc.heightOfString(rowText, { width: 160 }) + 8);

    doc.font('Helvetica').fillColor('#0F172A');
    doc.text(String(idx + 1), cols[0].x + 2, y + 5, { width: cols[0].w - 4, align: 'left' });
    doc.font('Helvetica-Bold').text(item.productName, cols[1].x + 2, y + 4, { width: cols[1].w - 4 });
    doc.font('Helvetica').fontSize(7).fillColor('#64748B').text(item.sku, cols[1].x + 2, y + 14, { width: cols[1].w - 4 });

    doc.fontSize(8).fillColor('#0F172A');
    doc.text(`${item.quantity} ${item.unit}`, cols[2].x + 2, y + 5, { width: cols[2].w - 4, align: 'right' });
    doc.text(item.rate.toFixed(2), cols[3].x + 2, y + 5, { width: cols[3].w - 4, align: 'right' });
    doc.text(item.taxableAmount.toFixed(2), cols[4].x + 2, y + 5, { width: cols[4].w - 4, align: 'right' });
    doc.text(`${item.gstRate}%`, cols[5].x + 2, y + 5, { width: cols[5].w - 4, align: 'right' });
    doc.text(item.taxAmount.toFixed(2), cols[6].x + 2, y + 5, { width: cols[6].w - 4, align: 'right' });
    doc.font('Helvetica-Bold').text(item.lineTotal.toFixed(2), cols[7].x + 2, y + 5, { width: cols[7].w - 4, align: 'right' });

    y += rowHeight;
    doc.moveTo(pageLeft, y).lineTo(pageRight, y).lineWidth(0.5).strokeColor('#E2E8F0').stroke();
  });

  y += 14;
  if (y > 620) {
    doc.addPage();
    y = 40;
  }

  const isIntra = invoice.taxType === TAX_TYPE.INTRA_STATE;
  const summaryStartY = y;

  doc.font('Helvetica-Bold').fontSize(8).fillColor('#475569').text('TAX BREAKUP', pageLeft, y);
  y += 12;
  doc.font('Helvetica').fontSize(7.5).fillColor('#334155');
  (invoice.taxSummary || []).forEach((row) => {
    const line = isIntra
      ? `GST ${row.gstRate}% on ${formatMoney(row.taxableAmount)}  |  CGST: ${formatMoney(row.cgstAmount)}  |  SGST: ${formatMoney(row.sgstAmount)}`
      : `GST ${row.gstRate}% on ${formatMoney(row.taxableAmount)}  |  IGST: ${formatMoney(row.igstAmount)}`;
    doc.text(line, pageLeft, y, { width: 320 });
    y += 13;
  });

  let ty = summaryStartY;
  const labelX = 375;
  const valX = 460;
  const valW = 95;

  const drawTotalRow = (label, val, bold = false, size = 8.5, color = '#0F172A') => {
    doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(size).fillColor(color);
    doc.text(label, labelX, ty, { width: 85, align: 'left' });
    doc.text(val, valX, ty, { width: valW, align: 'right' });
    ty += bold ? 18 : 14;
  };

  drawTotalRow('Taxable Subtotal', formatMoney(invoice.subtotal));
  if (isIntra) {
    drawTotalRow('CGST Total', formatMoney(invoice.cgstTotal));
    drawTotalRow('SGST Total', formatMoney(invoice.sgstTotal));
  } else {
    drawTotalRow('IGST Total', formatMoney(invoice.igstTotal));
  }
  doc.moveTo(labelX, ty - 2).lineTo(pageRight, ty - 2).lineWidth(0.75).strokeColor('#94A3B8').stroke();
  ty += 4;
  drawTotalRow('Grand Total', formatMoney(invoice.grandTotal), true, 10.5, '#132033');

  const wordsY = Math.max(y, ty) + 12;
  doc.rect(pageLeft, wordsY, contentWidth, 34).fill('#F8FAFC');
  doc.font('Helvetica-Bold').fontSize(7.5).fillColor('#64748B').text('AMOUNT IN WORDS', pageLeft + 8, wordsY + 6);
  doc.font('Helvetica-Bold').fontSize(9).fillColor('#0F172A').text(invoice.amountInWords, pageLeft + 8, wordsY + 18, { width: contentWidth - 16 });

  const signY = wordsY + 62;
  doc.font('Helvetica').fontSize(8).fillColor('#64748B').text('This is a computer-generated tax invoice.', pageLeft, signY + 26);
  doc.font('Helvetica-Bold').fontSize(9).fillColor('#0F172A').text(`For ${invoice.sellerSnapshot.name}`, 360, signY, { width: 195, align: 'right' });
  doc.font('Helvetica').fontSize(8).fillColor('#475569').text('Authorised Signatory', 360, signY + 34, { width: 195, align: 'right' });

  const verificationCode = computeVerificationCode({
    invoiceNumber: invoice.invoiceNumber,
    orderNumber: invoice.orderNumber,
    sellerGstin: invoice.sellerSnapshot?.gstin,
    buyerGstin: invoice.buyerSnapshot?.gstin,
    subtotal: Number(invoice.subtotal || 0).toFixed(2),
    taxTotal: Number(invoice.taxTotal || 0).toFixed(2),
    grandTotal: Number(invoice.grandTotal || 0).toFixed(2),
    items: (invoice.items || []).map((i) => [
      i.sku,
      Number(i.quantity),
      Number(i.rate).toFixed(2),
      Number(i.lineTotal).toFixed(2),
    ]),
  });

  stampDocumentFooter(doc, invoice.invoiceNumber, verificationCode, pageLeft, contentWidth);
  doc.end();
}

function streamOrderPdf(order, seller, res) {
  const doc = new PDFDocument({ size: 'A4', margin: 40, bufferPages: true });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${order.orderNumber}.pdf"`);
  doc.pipe(res);

  const pageLeft = 40;
  const pageRight = 555;
  const contentWidth = pageRight - pageLeft;
  const isIntra = order.taxType === TAX_TYPE.INTRA_STATE;

  doc.font('Helvetica-Bold').fontSize(17).fillColor('#132033').text('SALES ORDER', pageLeft, 40);
  doc.font('Helvetica').fontSize(9).fillColor('#475569').text(seller.name, pageLeft, 60);
  doc
    .font('Helvetica')
    .fontSize(9)
    .fillColor('#475569')
    .text(`Order No: ${order.orderNumber}`, 360, 40, { width: 195, align: 'right' })
    .text(`Date: ${formatDate(order.orderDate)}`, 360, 53, { width: 195, align: 'right' })
    .text(`Status: ${String(order.status || '').toUpperCase()}`, 360, 66, { width: 195, align: 'right' });

  doc.moveTo(pageLeft, 86).lineTo(pageRight, 86).lineWidth(1).strokeColor('#CBD5E1').stroke();

  let y = 98;
  doc.font('Helvetica-Bold').fontSize(8).fillColor('#64748B').text('CUSTOMER', pageLeft, y);
  doc.font('Helvetica-Bold').fontSize(11).fillColor('#0F172A').text(order.customerSnapshot.name, pageLeft, y + 12);
  doc
    .font('Helvetica')
    .fontSize(8.5)
    .fillColor('#334155')
    .text(order.customerSnapshot.billingAddress, pageLeft, y + 26, { width: 320 })
    .text(`State: ${order.customerSnapshot.state} (${order.customerSnapshot.stateCode})  |  GSTIN: ${order.customerSnapshot.gstin}`)
    .text(`Tax Regime: ${isIntra ? 'Intra-state (CGST + SGST)' : 'Inter-state (IGST)'}`);

  y = doc.y + 18;
  const cols = [
    { label: 'S.No.', x: 40, w: 32, align: 'center' },
    { label: 'Item / SKU', x: 72, w: 173, align: 'left' },
    { label: 'Qty', x: 245, w: 50, align: 'right' },
    { label: 'Rate', x: 295, w: 62, align: 'right' },
    { label: 'Taxable', x: 357, w: 65, align: 'right' },
    { label: 'GST', x: 422, w: 35, align: 'right' },
    { label: 'Tax Amt', x: 457, w: 46, align: 'right' },
    { label: 'Total', x: 503, w: 52, align: 'right' },
  ];

  const drawHeader = () => {
    doc.rect(pageLeft, y, contentWidth, 20).fill('#F1F5F9');
    doc.font('Helvetica-Bold').fontSize(8).fillColor('#1E293B');
    cols.forEach((col) => {
      doc.text(col.label, col.x + 2, y + 6, { width: col.w - 4, align: col.align });
    });
    y += 20;
  };

  drawHeader();
  order.items.forEach((item, idx) => {
    if (y > 700) {
      doc.addPage();
      y = 40;
      drawHeader();
    }
    doc.font('Helvetica').fontSize(8).fillColor('#0F172A');
    doc.text(String(idx + 1), cols[0].x + 2, y + 6, { width: cols[0].w - 4, align: 'center' });
    doc.font('Helvetica-Bold').text(item.productName, cols[1].x + 2, y + 4, { width: cols[1].w - 4 });
    doc.font('Helvetica').fontSize(7).fillColor('#64748B').text(item.sku, cols[1].x + 2, y + 14, { width: cols[1].w - 4 });

    doc.fontSize(8).fillColor('#0F172A');
    doc.text(`${item.quantity} ${item.unit}`, cols[2].x + 2, y + 6, { width: cols[2].w - 4, align: 'right' });
    doc.text(item.rate.toFixed(2), cols[3].x + 2, y + 6, { width: cols[3].w - 4, align: 'right' });
    doc.text(item.taxableAmount.toFixed(2), cols[4].x + 2, y + 6, { width: cols[4].w - 4, align: 'right' });
    doc.text(`${item.gstRate}%`, cols[5].x + 2, y + 6, { width: cols[5].w - 4, align: 'right' });
    doc.text(item.taxAmount.toFixed(2), cols[6].x + 2, y + 6, { width: cols[6].w - 4, align: 'right' });
    doc.font('Helvetica-Bold').text(item.lineTotal.toFixed(2), cols[7].x + 2, y + 6, { width: cols[7].w - 4, align: 'right' });
    y += 26;
    doc.moveTo(pageLeft, y).lineTo(pageRight, y).lineWidth(0.5).strokeColor('#E2E8F0').stroke();
  });

  y += 14;
  if (y > 680) {
    doc.addPage();
    y = 40;
  }

  const drawRow = (label, val, bold = false) => {
    doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(bold ? 10 : 8.5).fillColor('#0F172A');
    doc.text(label, 375, y, { width: 85, align: 'left' });
    doc.text(val, 460, y, { width: 95, align: 'right' });
    y += bold ? 18 : 14;
  };

  drawRow('Taxable Subtotal', formatMoney(order.subtotal));
  if (isIntra) {
    drawRow('CGST Total', formatMoney(order.cgstTotal));
    drawRow('SGST Total', formatMoney(order.sgstTotal));
  } else {
    drawRow('IGST Total', formatMoney(order.igstTotal));
  }
  doc.moveTo(375, y - 2).lineTo(pageRight, y - 2).lineWidth(0.75).strokeColor('#94A3B8').stroke();
  y += 4;
  drawRow('Grand Total', formatMoney(order.grandTotal), true);

  if (order.notes) {
    y += 10;
    doc.font('Helvetica-Bold').fontSize(8).fillColor('#64748B').text('NOTES', pageLeft, y);
    doc.font('Helvetica').fontSize(8.5).fillColor('#334155').text(order.notes, pageLeft, y + 12, { width: 320 });
  }

  const verificationCode = computeVerificationCode({
    orderNumber: order.orderNumber,
    status: order.status,
    customerGstin: order.customerSnapshot?.gstin,
    subtotal: Number(order.subtotal || 0).toFixed(2),
    taxTotal: Number(order.taxTotal || 0).toFixed(2),
    grandTotal: Number(order.grandTotal || 0).toFixed(2),
    items: (order.items || []).map((i) => [
      i.sku,
      Number(i.quantity),
      Number(i.rate).toFixed(2),
      Number(i.lineTotal).toFixed(2),
    ]),
  });

  stampDocumentFooter(doc, order.orderNumber, verificationCode, pageLeft, contentWidth);
  doc.end();
}

function streamProductLedgerPdf(ledgerData, sellerName, res) {
  const { product, summary, movements } = ledgerData;
  const doc = new PDFDocument({ size: 'A4', margin: 40, bufferPages: true });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="ledger-${product.sku}.pdf"`);
  doc.pipe(res);

  const pageLeft = 40;
  const pageRight = 555;
  const contentWidth = pageRight - pageLeft;

  doc.font('Helvetica-Bold').fontSize(16).fillColor('#132033').text('STOCK MOVEMENT LEDGER', pageLeft, 40);
  doc.font('Helvetica').fontSize(9).fillColor('#475569').text(`${sellerName}  |  Generated: ${formatDateTime(new Date())}`, pageLeft, 60);

  doc.moveTo(pageLeft, 78).lineTo(pageRight, 78).lineWidth(1).strokeColor('#CBD5E1').stroke();

  let y = 90;
  doc.font('Helvetica-Bold').fontSize(11).fillColor('#0F172A').text(`${product.name} (${product.sku})`, pageLeft, y);
  doc.font('Helvetica').fontSize(8.5).fillColor('#475569').text(`Unit: ${product.unit}  |  Reorder Level: ${product.reorderLevel}`, pageLeft, y + 16);
  y += 38;

  const boxW = (contentWidth - 24) / 4;
  const cards = [
    { label: 'Opening Stock', value: `${summary.openingStock} ${product.unit}` },
    { label: 'Total In', value: `+${summary.totalIn} ${product.unit}` },
    { label: 'Total Out', value: `-${summary.totalOut} ${product.unit}` },
    { label: 'Current Balance', value: `${summary.currentStock} ${product.unit}` },
  ];
  cards.forEach((c, idx) => {
    const bx = pageLeft + idx * (boxW + 8);
    doc.rect(bx, y, boxW, 38).fillAndStroke('#F8FAFC', '#CBD5E1');
    doc.font('Helvetica').fontSize(7.5).fillColor('#64748B').text(c.label, bx + 8, y + 8);
    doc.font('Helvetica-Bold').fontSize(10.5).fillColor('#0F172A').text(c.value, bx + 8, y + 20);
  });

  y += 52;
  const cols = [
    { label: 'S.No.', x: 40, w: 32, align: 'center' },
    { label: 'Date & Time', x: 72, w: 100, align: 'left' },
    { label: 'Type', x: 172, w: 56, align: 'left' },
    { label: 'Reference', x: 228, w: 86, align: 'left' },
    { label: 'By', x: 314, w: 78, align: 'left' },
    { label: 'In', x: 392, w: 38, align: 'right' },
    { label: 'Out', x: 430, w: 38, align: 'right' },
    { label: 'Balance', x: 468, w: 87, align: 'right' },
  ];

  const drawHeader = () => {
    doc.rect(pageLeft, y, contentWidth, 20).fill('#F1F5F9');
    doc.font('Helvetica-Bold').fontSize(8).fillColor('#1E293B');
    cols.forEach((col) => {
      doc.text(col.label, col.x + 2, y + 6, { width: col.w - 4, align: col.align });
    });
    y += 20;
  };

  drawHeader();
  if (movements.length === 0) {
    doc.font('Helvetica').fontSize(8.5).fillColor('#64748B').text('No movements recorded.', pageLeft + 8, y + 10);
  } else {
    movements.forEach((m, idx) => {
      if (y > 740) {
        doc.addPage();
        y = 40;
        drawHeader();
      }
      doc.font('Helvetica').fontSize(7.5).fillColor('#0F172A');
      doc.text(String(idx + 1), cols[0].x + 2, y + 6, { width: cols[0].w - 4, align: 'center' });
      doc.text(formatDateTime(m.createdAt), cols[1].x + 2, y + 6, { width: cols[1].w - 4 });
      doc.text(String(m.type || '').toUpperCase(), cols[2].x + 2, y + 6, { width: cols[2].w - 4 });
      doc.text(m.reference || '-', cols[3].x + 2, y + 6, { width: cols[3].w - 4 });
      doc.text(m.performedBy?.name || '-', cols[4].x + 2, y + 6, { width: cols[4].w - 4 });
      doc.fillColor('#047857').text(m.quantityIn > 0 ? `+${m.quantityIn}` : '-', cols[5].x + 2, y + 6, { width: cols[5].w - 4, align: 'right' });
      doc.fillColor('#B45309').text(m.quantityOut > 0 ? `-${m.quantityOut}` : '-', cols[6].x + 2, y + 6, { width: cols[6].w - 4, align: 'right' });
      doc.font('Helvetica-Bold').fillColor('#0F172A').text(`${m.runningBalance} ${product.unit}`, cols[7].x + 2, y + 6, { width: cols[7].w - 4, align: 'right' });

      y += 22;
      doc.moveTo(pageLeft, y).lineTo(pageRight, y).lineWidth(0.5).strokeColor('#E2E8F0').stroke();
    });
  }

  const verificationCode = computeVerificationCode({
    sku: product.sku,
    openingStock: summary.openingStock,
    totalIn: summary.totalIn,
    totalOut: summary.totalOut,
    currentStock: summary.currentStock,
    movements: movements.map((m) => [m.type, m.reference, m.quantityIn, m.quantityOut, m.runningBalance]),
  });

  stampDocumentFooter(doc, `LEDGER-${product.sku}`, verificationCode, pageLeft, contentWidth);
  doc.end();
}

module.exports = {
  streamInvoicePdf,
  streamOrderPdf,
  streamProductLedgerPdf,
};
