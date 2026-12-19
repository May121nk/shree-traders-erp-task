const { TAX_TYPE } = require('../constants/erp');

function round2(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function resolveTaxType(customerStateCode, sellerStateCode) {
  return String(customerStateCode).trim() === String(sellerStateCode).trim()
    ? TAX_TYPE.INTRA_STATE
    : TAX_TYPE.INTER_STATE;
}

function calculateLineItem({ quantity, rate, gstRate, taxType }) {
  const qty = Number(quantity);
  const unitRate = Number(rate);
  const ratePct = Number(gstRate);

  const taxableAmount = round2(qty * unitRate);
  const taxAmount = round2((taxableAmount * ratePct) / 100);

  let cgstRate = 0;
  let cgstAmount = 0;
  let sgstRate = 0;
  let sgstAmount = 0;
  let igstRate = 0;
  let igstAmount = 0;

  if (taxType === TAX_TYPE.INTRA_STATE) {
    cgstRate = ratePct / 2;
    sgstRate = ratePct / 2;
    cgstAmount = round2(taxAmount / 2);
    // Keep CGST + SGST equal to taxAmount on odd-paisa splits
    sgstAmount = round2(taxAmount - cgstAmount);
  } else {
    igstRate = ratePct;
    igstAmount = taxAmount;
  }

  const lineTotal = round2(taxableAmount + taxAmount);

  return {
    taxableAmount,
    cgstRate,
    cgstAmount,
    sgstRate,
    sgstAmount,
    igstRate,
    igstAmount,
    taxAmount,
    lineTotal,
  };
}

function calculateOrderTotals(items, customerStateCode, sellerStateCode) {
  const taxType = resolveTaxType(customerStateCode, sellerStateCode);

  const calculatedItems = items.map((item) => {
    const calc = calculateLineItem({
      quantity: item.quantity,
      rate: item.rate,
      gstRate: item.gstRate,
      taxType,
    });
    return {
      ...item,
      ...calc,
    };
  });

  const subtotal = round2(calculatedItems.reduce((sum, i) => sum + i.taxableAmount, 0));
  const cgstTotal = round2(calculatedItems.reduce((sum, i) => sum + i.cgstAmount, 0));
  const sgstTotal = round2(calculatedItems.reduce((sum, i) => sum + i.sgstAmount, 0));
  const igstTotal = round2(calculatedItems.reduce((sum, i) => sum + i.igstAmount, 0));
  const taxTotal = round2(calculatedItems.reduce((sum, i) => sum + i.taxAmount, 0));
  const grandTotal = round2(subtotal + taxTotal);

  return {
    taxType,
    items: calculatedItems,
    subtotal,
    cgstTotal,
    sgstTotal,
    igstTotal,
    taxTotal,
    grandTotal,
  };
}

function buildTaxSummary(items) {
  const buckets = new Map();

  for (const item of items) {
    const key = Number(item.gstRate);
    if (!buckets.has(key)) {
      buckets.set(key, {
        gstRate: key,
        taxableAmount: 0,
        cgstAmount: 0,
        sgstAmount: 0,
        igstAmount: 0,
        taxAmount: 0,
      });
    }
    const bucket = buckets.get(key);
    bucket.taxableAmount = round2(bucket.taxableAmount + item.taxableAmount);
    bucket.cgstAmount = round2(bucket.cgstAmount + item.cgstAmount);
    bucket.sgstAmount = round2(bucket.sgstAmount + item.sgstAmount);
    bucket.igstAmount = round2(bucket.igstAmount + item.igstAmount);
    bucket.taxAmount = round2(bucket.taxAmount + item.taxAmount);
  }

  return Array.from(buckets.values()).sort((a, b) => a.gstRate - b.gstRate);
}

module.exports = {
  round2,
  resolveTaxType,
  calculateLineItem,
  calculateOrderTotals,
  buildTaxSummary,
};
