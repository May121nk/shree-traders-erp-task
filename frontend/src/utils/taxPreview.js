import { SELLER_STATE_CODE } from '../constants/indianStates';

function round2(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

export function calculateOrderPreview(lines, customerStateCode) {
  const isIntraState = String(customerStateCode || '') === SELLER_STATE_CODE;

  let subtotal = 0;
  let cgstTotal = 0;
  let sgstTotal = 0;
  let igstTotal = 0;

  const calculatedLines = lines.map((line) => {
    const qty = Number(line.quantity) || 0;
    const rate = Number(line.rate) || 0;
    const gstRate = Number(line.gstRate) || 0;

    const taxableAmount = round2(qty * rate);
    const taxAmount = round2((taxableAmount * gstRate) / 100);

    let cgstAmount = 0;
    let sgstAmount = 0;
    let igstAmount = 0;

    if (isIntraState) {
      cgstAmount = round2(taxAmount / 2);
      sgstAmount = round2(taxAmount - cgstAmount);
    } else {
      igstAmount = taxAmount;
    }

    subtotal = round2(subtotal + taxableAmount);
    cgstTotal = round2(cgstTotal + cgstAmount);
    sgstTotal = round2(sgstTotal + sgstAmount);
    igstTotal = round2(igstTotal + igstAmount);

    return {
      taxableAmount,
      cgstAmount,
      sgstAmount,
      igstAmount,
      taxAmount,
      lineTotal: round2(taxableAmount + taxAmount),
    };
  });

  const taxTotal = round2(cgstTotal + sgstTotal + igstTotal);
  const grandTotal = round2(subtotal + taxTotal);

  return {
    isIntraState,
    taxType: isIntraState ? 'INTRA_STATE' : 'INTER_STATE',
    lines: calculatedLines,
    subtotal,
    cgstTotal,
    sgstTotal,
    igstTotal,
    taxTotal,
    grandTotal,
  };
}
