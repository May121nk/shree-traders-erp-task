const SalesOrder = require('../models/SalesOrder');
const Product = require('../models/Product');
const Customer = require('../models/Customer');
const { ORDER_STATUS } = require('../constants/erp');

async function getDashboardSummary() {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
  const startOfNextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1, 0, 0, 0, 0);

  const revenueStatuses = [ORDER_STATUS.CONFIRMED, ORDER_STATUS.INVOICED];

  const [
    monthlySalesAgg,
    statusCountsAgg,
    topProductsAgg,
    lowStockProducts,
    recentOrders,
    totals,
  ] = await Promise.all([
    SalesOrder.aggregate([
      {
        $match: {
          status: { $in: revenueStatuses },
          orderDate: { $gte: startOfMonth, $lt: startOfNextMonth },
        },
      },
      {
        $group: {
          _id: null,
          totalSales: { $sum: '$grandTotal' },
          taxableSales: { $sum: '$subtotal' },
          orderCount: { $sum: 1 },
        },
      },
    ]),

    SalesOrder.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]),

    SalesOrder.aggregate([
      {
        $match: {
          status: { $in: revenueStatuses },
        },
      },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.product',
          sku: { $first: '$items.sku' },
          productName: { $first: '$items.productName' },
          unit: { $first: '$items.unit' },
          totalQuantity: { $sum: '$items.quantity' },
          totalValue: { $sum: '$items.lineTotal' },
        },
      },
      { $sort: { totalQuantity: -1 } },
      { $limit: 5 },
    ]),

    Product.find({ $expr: { $lte: ['$currentStock', '$reorderLevel'] } })
      .sort({ currentStock: 1 })
      .limit(15)
      .select('sku name unit currentStock reorderLevel sellingPrice')
      .lean(),

    SalesOrder.find()
      .sort({ createdAt: -1 })
      .limit(6)
      .select('orderNumber orderDate customerSnapshot.name grandTotal status taxType')
      .lean(),

    Promise.all([Customer.countDocuments(), Product.countDocuments()]).then(
      ([customerCount, productCount]) => ({ customerCount, productCount })
    ),
  ]);

  const statusCounts = {
    draft: 0,
    confirmed: 0,
    invoiced: 0,
    cancelled: 0,
  };
  for (const row of statusCountsAgg) {
    if (row._id in statusCounts) {
      statusCounts[row._id] = row.count;
    }
  }

  const monthStats = monthlySalesAgg[0] || {
    totalSales: 0,
    taxableSales: 0,
    orderCount: 0,
  };

  return {
    monthLabel: now.toLocaleString('en-IN', { month: 'long', year: 'numeric' }),
    monthlySales: {
      totalSales: Math.round(monthStats.totalSales * 100) / 100,
      taxableSales: Math.round(monthStats.taxableSales * 100) / 100,
      orderCount: monthStats.orderCount,
    },
    counts: {
      ...statusCounts,
      totalOrders:
        statusCounts.draft +
        statusCounts.confirmed +
        statusCounts.invoiced +
        statusCounts.cancelled,
      customers: totals.customerCount,
      products: totals.productCount,
      lowStock: lowStockProducts.length,
    },
    topProducts: topProductsAgg,
    lowStockProducts,
    recentOrders,
  };
}

module.exports = {
  getDashboardSummary,
};
