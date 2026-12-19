jest.mock('../models/Product', () => ({
  findOneAndUpdate: jest.fn(),
  findById: jest.fn(),
  updateOne: jest.fn(),
}));

jest.mock('../models/StockMovement', () => ({
  create: jest.fn(),
  insertMany: jest.fn(),
}));

const Product = require('../models/Product');
const StockMovement = require('../models/StockMovement');
const {
  aggregateItemsByProduct,
  deductStockForOrder,
  restoreStockForOrder,
} = require('../services/stock.service');

describe('stock.service', () => {
  test('aggregates duplicate product lines in the same order', () => {
    const grouped = aggregateItemsByProduct([
      { product: 'prod1', sku: 'SKU-1', productName: 'Bolt', unit: 'Pcs', quantity: 4 },
      { product: 'prod2', sku: 'SKU-2', productName: 'Nut', unit: 'Pcs', quantity: 2 },
      { product: 'prod1', sku: 'SKU-1', productName: 'Bolt', unit: 'Pcs', quantity: 6 },
    ]);

    expect(grouped).toHaveLength(2);
    expect(grouped.find((g) => g.productId === 'prod1').quantity).toBe(10);
    expect(grouped.find((g) => g.productId === 'prod2').quantity).toBe(2);
  });

  test('deducts stock atomically and writes sale ledger movements when stock is sufficient', async () => {
    Product.findOneAndUpdate
      .mockResolvedValueOnce({ _id: 'p1', currentStock: 15 })
      .mockResolvedValueOnce({ _id: 'p2', currentStock: 8 });
    StockMovement.insertMany.mockResolvedValueOnce([]);

    const order = {
      _id: 'o1',
      orderNumber: 'SO-2026-0001',
      items: [
        { product: 'p1', sku: 'A', productName: 'Wire', unit: 'Box', quantity: 5 },
        { product: 'p2', sku: 'B', productName: 'Switch', unit: 'Pcs', quantity: 2 },
      ],
    };

    const movements = await deductStockForOrder({ order, userId: 'u1' });

    expect(Product.findOneAndUpdate).toHaveBeenNthCalledWith(
      1,
      { _id: 'p1', currentStock: { $gte: 5 } },
      { $inc: { currentStock: -5 } },
      { new: true }
    );
    expect(movements).toHaveLength(2);
    expect(movements[0]).toMatchObject({ type: 'sale', quantityOut: 5, balanceAfter: 15 });
    expect(Product.updateOne).not.toHaveBeenCalled();
  });

  test('rolls back earlier deductions and returns 409 with details if any item lacks stock', async () => {
    Product.findOneAndUpdate
      .mockResolvedValueOnce({ _id: 'p1', currentStock: 5 })
      .mockResolvedValueOnce(null);

    Product.findById.mockReturnValueOnce({
      select: jest.fn().mockResolvedValue({
        sku: 'ST-PNT-020',
        name: 'Paint 20L',
        unit: 'Box',
        currentStock: 2,
      }),
    });
    Product.updateOne.mockResolvedValueOnce({ acknowledged: true });

    const order = {
      _id: 'o2',
      orderNumber: 'SO-2026-0002',
      items: [
        { product: 'p1', sku: 'A', productName: 'Wire', unit: 'Box', quantity: 5 },
        { product: 'p2', sku: 'ST-PNT-020', productName: 'Paint 20L', unit: 'Box', quantity: 6 },
      ],
    };

    await expect(deductStockForOrder({ order, userId: 'u1' })).rejects.toMatchObject({
      statusCode: 409,
      details: {
        insufficientItems: [
          expect.objectContaining({
            productId: 'p2',
            sku: 'ST-PNT-020',
            required: 6,
            available: 2,
            shortfall: 4,
          }),
        ],
      },
    });

    expect(Product.updateOne).toHaveBeenCalledWith(
      { _id: 'p1' },
      { $inc: { currentStock: 5 } }
    );
    expect(StockMovement.insertMany).not.toHaveBeenCalled();
  });

  test('restores stock and writes reversal entries when cancelling a confirmed order', async () => {
    Product.findOneAndUpdate.mockResolvedValueOnce({ _id: 'p1', currentStock: 20 });
    StockMovement.insertMany.mockResolvedValueOnce([]);

    const order = {
      _id: 'o3',
      orderNumber: 'SO-2026-0003',
      items: [{ product: 'p1', sku: 'A', productName: 'Wire', unit: 'Box', quantity: 5 }],
    };

    const movements = await restoreStockForOrder({
      order,
      userId: 'admin1',
      reason: 'Customer cancelled',
    });

    expect(Product.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: 'p1' },
      { $inc: { currentStock: 5 } },
      { new: true }
    );
    expect(movements[0]).toMatchObject({
      type: 'reversal',
      quantityIn: 5,
      quantityOut: 0,
      balanceAfter: 20,
    });
  });
});
