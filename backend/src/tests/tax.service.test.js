const {
  resolveTaxType,
  calculateLineItem,
  calculateOrderTotals,
  buildTaxSummary,
} = require('../services/tax.service');
const { TAX_TYPE } = require('../constants/erp');

describe('tax.service', () => {
  test('resolves INTRA_STATE when seller and customer are both in Madhya Pradesh (23)', () => {
    expect(resolveTaxType('23', '23')).toBe(TAX_TYPE.INTRA_STATE);
  });

  test('resolves INTER_STATE when customer is outside Madhya Pradesh', () => {
    expect(resolveTaxType('27', '23')).toBe(TAX_TYPE.INTER_STATE);
    expect(resolveTaxType('08', '23')).toBe(TAX_TYPE.INTER_STATE);
  });

  test('splits GST equally into CGST and SGST for intra-state orders', () => {
    const line = calculateLineItem({
      quantity: 10,
      rate: 100,
      gstRate: 18,
      taxType: TAX_TYPE.INTRA_STATE,
    });

    expect(line.taxableAmount).toBe(1000);
    expect(line.cgstRate).toBe(9);
    expect(line.sgstRate).toBe(9);
    expect(line.cgstAmount).toBe(90);
    expect(line.sgstAmount).toBe(90);
    expect(line.igstAmount).toBe(0);
    expect(line.taxAmount).toBe(180);
    expect(line.lineTotal).toBe(1180);
  });

  test('keeps cgstAmount + sgstAmount equal to taxAmount on odd paise', () => {
    const line = calculateLineItem({
      quantity: 1,
      rate: 1.05,
      gstRate: 5,
      taxType: TAX_TYPE.INTRA_STATE,
    });

    expect(line.taxableAmount).toBe(1.05);
    expect(line.taxAmount).toBe(0.05);
    expect(Number((line.cgstAmount + line.sgstAmount).toFixed(2))).toBe(line.taxAmount);
    expect(line.lineTotal).toBe(1.1);
  });

  test('charges full IGST for inter-state orders', () => {
    const line = calculateLineItem({
      quantity: 4,
      rate: 250,
      gstRate: 28,
      taxType: TAX_TYPE.INTER_STATE,
    });

    expect(line.taxableAmount).toBe(1000);
    expect(line.cgstAmount).toBe(0);
    expect(line.sgstAmount).toBe(0);
    expect(line.igstRate).toBe(28);
    expect(line.igstAmount).toBe(280);
    expect(line.lineTotal).toBe(1280);
  });

  test('handles 0% GST rate cleanly', () => {
    const result = calculateOrderTotals(
      [{ product: 'p1', quantity: 5, rate: 200, gstRate: 0 }],
      '23',
      '23'
    );

    expect(result.subtotal).toBe(1000);
    expect(result.taxTotal).toBe(0);
    expect(result.grandTotal).toBe(1000);
  });

  test('aggregates multiple items and builds tax summary grouped by GST slab', () => {
    const result = calculateOrderTotals(
      [
        { product: 'p1', quantity: 2, rate: 500, gstRate: 18 },
        { product: 'p2', quantity: 1, rate: 1000, gstRate: 18 },
        { product: 'p3', quantity: 4, rate: 100, gstRate: 5 },
      ],
      '23',
      '23'
    );

    expect(result.taxType).toBe(TAX_TYPE.INTRA_STATE);
    expect(result.subtotal).toBe(2400);
    expect(result.cgstTotal).toBe(190);
    expect(result.sgstTotal).toBe(190);
    expect(result.taxTotal).toBe(380);
    expect(result.grandTotal).toBe(2780);

    const summary = buildTaxSummary(result.items);
    expect(summary).toHaveLength(2);
    expect(summary[0]).toMatchObject({ gstRate: 5, taxableAmount: 400, taxAmount: 20 });
    expect(summary[1]).toMatchObject({ gstRate: 18, taxableAmount: 2000, taxAmount: 360 });
  });
});
