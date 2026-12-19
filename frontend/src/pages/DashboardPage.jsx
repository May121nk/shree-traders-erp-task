import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  IndianRupee,
  ShoppingCart,
  AlertTriangle,
  Users,
  Plus,
  ArrowRight,
  Package,
} from 'lucide-react';
import { fetchDashboardSummary } from '../api/dashboard.api';
import { getApiErrorMessage } from '../api/client';
import PageHeader from '../components/PageHeader';
import { OrderStatusBadge } from '../components/StatusBadge';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { formatCurrency, formatDate, formatNumber } from '../utils/format';

export default function DashboardPage() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchDashboardSummary();
      setSummary(data);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <LoadingState label="Loading dashboard..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!summary) return null;

  const { monthLabel, monthlySales, counts, topProducts, lowStockProducts, recentOrders } =
    summary;
  const maxQty = Math.max(1, ...topProducts.map((p) => p.totalQuantity || 0));

  const statusRows = [
    { key: 'draft', label: 'Draft', count: counts.draft, bar: 'bg-slate-400' },
    { key: 'confirmed', label: 'Confirmed', count: counts.confirmed, bar: 'bg-amber-500' },
    { key: 'invoiced', label: 'Invoiced', count: counts.invoiced, bar: 'bg-emerald-500' },
    { key: 'cancelled', label: 'Cancelled', count: counts.cancelled, bar: 'bg-rose-400' },
  ];

  return (
    <div>
      <div className="print-only mb-4 border-b border-slate-300 pb-2">
        <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">
          Shree Traders
        </p>
        <h2 className="text-lg font-bold text-slate-900">
          Dashboard Summary — {monthLabel}
        </h2>
      </div>

      <PageHeader
        title="Dashboard"
        subtitle={`Overview for ${monthLabel} · Confirmed & invoiced orders counted in sales`}
        actions={
          <Link to="/orders/new" className="btn-primary">
            <Plus className="h-4 w-4" />
            New Sales Order
          </Link>
        }
      />

      {/* KPI Cards */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Link
          to="/orders"
          className="card group block p-5 transition duration-150 hover:-translate-y-0.5 hover:border-brand-600/40"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Monthly Sales</p>
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-600 transition group-hover:scale-105">
              <IndianRupee className="h-4 w-4" />
            </span>
          </div>
          <p className="tabular-nums mt-3 text-2xl font-semibold tracking-tight text-slate-900">
            {formatCurrency(monthlySales.totalSales)}
          </p>
          <p className="tabular-nums mt-1 text-xs text-slate-500">
            Taxable {formatCurrency(monthlySales.taxableSales)} · {monthlySales.orderCount} order(s)
          </p>
        </Link>

        <Link
          to="/orders"
          className="card group block p-5 transition duration-150 hover:-translate-y-0.5 hover:border-slate-400/60"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Total Orders</p>
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-700 transition group-hover:scale-105">
              <ShoppingCart className="h-4 w-4" />
            </span>
          </div>
          <p className="tabular-nums mt-3 text-2xl font-semibold tracking-tight text-slate-900">
            {formatNumber(counts.totalOrders)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {counts.draft} draft · {counts.confirmed} awaiting invoice
          </p>
        </Link>

        <Link
          to="/products?lowStock=true"
          className="card group block p-5 transition duration-150 hover:-translate-y-0.5 hover:border-rose-300"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Low Stock Alerts</p>
            <span
              className={`flex h-9 w-9 items-center justify-center rounded-lg transition group-hover:scale-105 ${
                counts.lowStock > 0
                  ? 'bg-rose-50 text-rose-600'
                  : 'bg-emerald-50 text-emerald-600'
              }`}
            >
              <AlertTriangle className="h-4 w-4" />
            </span>
          </div>
          <p className="tabular-nums mt-3 text-2xl font-semibold tracking-tight text-slate-900">
            {formatNumber(counts.lowStock)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Products at or below reorder level
          </p>
        </Link>

        <Link
          to="/customers"
          className="card group block p-5 transition duration-150 hover:-translate-y-0.5 hover:border-indigo-300"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Active Masters</p>
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 transition group-hover:scale-105">
              <Users className="h-4 w-4" />
            </span>
          </div>
          <p className="tabular-nums mt-3 text-2xl font-semibold tracking-tight text-slate-900">
            {formatNumber(counts.customers)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Customers · {formatNumber(counts.products)} products tracked
          </p>
        </Link>
      </div>

      {/* Order Status + Top 5 Products */}
      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Orders by Status</h2>
            <Link
              to="/orders"
              className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-brand-700"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="space-y-3.5">
            {statusRows.map((row) => {
              const pct =
                counts.totalOrders > 0
                  ? Math.round((row.count / counts.totalOrders) * 100)
                  : 0;
              return (
                <div key={row.key}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">{row.label}</span>
                    <span className="tabular-nums text-slate-500">
                      <strong className="text-slate-900">{row.count}</strong> ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all ${row.bar}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              Top 5 Products by Quantity Sold
            </h2>
            <Package className="h-4 w-4 text-slate-400" />
          </div>
          {topProducts.length === 0 ? (
            <EmptyState
              title="No confirmed sales yet"
              description="Confirm orders to see top-selling products here."
            />
          ) : (
            <div className="space-y-3.5">
              {topProducts.map((item) => {
                const pct = Math.max(6, Math.round((item.totalQuantity / maxQty) * 100));
                return (
                  <div key={item._id}>
                    <div className="mb-1 flex items-center justify-between gap-3 text-xs">
                      <span className="truncate font-medium text-slate-800">
                        {item.productName}{' '}
                        <span className="font-normal text-slate-400">({item.sku})</span>
                      </span>
                      <span className="tabular-nums shrink-0 font-semibold text-slate-900">
                        {formatNumber(item.totalQuantity)} {item.unit}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-brand-600"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Low Stock + Recent Orders */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
            <h2 className="text-sm font-semibold text-slate-900">Low-Stock Products</h2>
            <Link
              to="/products?lowStock=true"
              className="text-xs font-medium text-brand-600 hover:text-brand-700"
            >
              View products
            </Link>
          </div>
          {lowStockProducts.length === 0 ? (
            <EmptyState
              title="Stock levels are healthy"
              description="No products are currently at or below their reorder level."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-medium text-slate-500">
                  <tr>
                    <th className="w-12 px-4 py-2.5 text-center">S.No.</th>
                    <th className="px-4 py-2.5">Product</th>
                    <th className="px-4 py-2.5 text-right">Current</th>
                    <th className="px-4 py-2.5 text-right">Reorder At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {lowStockProducts.map((p, idx) => (
                    <tr key={p._id} className="hover:bg-slate-50">
                      <td className="tabular-nums px-4 py-2.5 text-center text-xs text-slate-500">
                        {idx + 1}
                      </td>
                      <td className="px-4 py-2.5">
                        <Link
                          to={`/inventory?product=${p._id}`}
                          className="font-medium text-slate-900 hover:text-brand-600"
                        >
                          {p.name}
                        </Link>
                        <p className="text-xs text-slate-400">{p.sku}</p>
                      </td>
                      <td className="tabular-nums px-4 py-2.5 text-right font-semibold text-rose-600">
                        {formatNumber(p.currentStock)} {p.unit}
                      </td>
                      <td className="tabular-nums px-4 py-2.5 text-right text-slate-600">
                        {formatNumber(p.reorderLevel)} {p.unit}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
            <h2 className="text-sm font-semibold text-slate-900">Recent Orders</h2>
            <Link
              to="/orders"
              className="text-xs font-medium text-brand-600 hover:text-brand-700"
            >
              Manage orders
            </Link>
          </div>
          {recentOrders.length === 0 ? (
            <EmptyState
              title="No orders created yet"
              description="Create your first sales order to get started."
              action={
                <Link to="/orders/new" className="btn-primary">
                  Create Order
                </Link>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-medium text-slate-500">
                  <tr>
                    <th className="w-12 px-4 py-2.5 text-center">S.No.</th>
                    <th className="px-4 py-2.5">Order</th>
                    <th className="px-4 py-2.5">Customer</th>
                    <th className="px-4 py-2.5 text-right">Total</th>
                    <th className="px-4 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentOrders.map((order, idx) => (
                    <tr key={order._id} className="hover:bg-slate-50">
                      <td className="tabular-nums px-4 py-2.5 text-center text-xs text-slate-500">
                        {idx + 1}
                      </td>
                      <td className="px-4 py-2.5">
                        <Link
                          to={`/orders/${order._id}`}
                          className="font-medium text-brand-600 hover:underline"
                        >
                          {order.orderNumber}
                        </Link>
                        <p className="text-xs text-slate-400">
                          {formatDate(order.orderDate)}
                        </p>
                      </td>
                      <td
                        className="max-w-[160px] truncate px-4 py-2.5 text-slate-700"
                        title={order.customerSnapshot?.name}
                      >
                        {order.customerSnapshot?.name}
                      </td>
                      <td className="tabular-nums px-4 py-2.5 text-right font-medium text-slate-900">
                        {formatCurrency(order.grandTotal)}
                      </td>
                      <td className="px-4 py-2.5">
                        <OrderStatusBadge status={order.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
