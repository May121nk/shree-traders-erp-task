import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Eye, Pencil, Plus, Search } from 'lucide-react';
import { exportOrdersExcel, fetchOrders } from '../api/order.api';
import { getApiErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatDate } from '../utils/format';
import PageHeader from '../components/PageHeader';
import Pagination from '../components/Pagination';
import { OrderStatusBadge } from '../components/StatusBadge';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';

const STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'draft', label: 'Draft' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'invoiced', label: 'Invoiced' },
  { value: 'cancelled', label: 'Cancelled' },
];

export default function OrdersPage() {
  const { showToast } = useToast();

  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPage(1);
      setSearch(searchInput.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchOrders({
        page,
        limit: 10,
        search: search || undefined,
        status: statusFilter || undefined,
      });
      setOrders(res.orders);
      setPagination(res.pagination);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  async function handleExport() {
    setExporting(true);
    try {
      await exportOrdersExcel({
        search: search || undefined,
        status: statusFilter || undefined,
      });
      showToast('Orders exported to Excel.');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to export orders.'), 'error');
    } finally {
      setExporting(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Sales Orders"
        subtitle="Create multi-item orders, confirm to deduct stock, and generate GST invoices"
        actions={
          <>
            <button
              type="button"
              onClick={handleExport}
              disabled={exporting}
              className="btn-secondary"
            >
              <Download className="h-4 w-4" />
              {exporting ? 'Exporting...' : 'Export Excel'}
            </button>
            <Link to="/orders/new" className="btn-primary">
              <Plus className="h-4 w-4" />
              New Order
            </Link>
          </>
        }
      />

      <div className="print-only mb-4 border-b border-slate-300 pb-2">
        <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">
          Shree Traders
        </p>
        <h2 className="text-lg font-bold text-slate-900">Sales Orders Report</h2>
      </div>

      <div className="card overflow-hidden">
        <div className="no-print flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by order number, customer, or GSTIN..."
              className="input-field pl-9"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
            className="input-field sm:w-44"
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <LoadingState label="Loading sales orders..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadOrders} />
        ) : orders.length === 0 ? (
          <EmptyState
            title="No sales orders found"
            description={
              search || statusFilter
                ? 'Try clearing your search or status filter.'
                : 'Create your first sales order to get started.'
            }
            action={
              !search && !statusFilter ? (
                <Link to="/orders/new" className="btn-primary">
                  New Order
                </Link>
              ) : null
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-medium text-slate-500">
                  <tr>
                    <th className="w-14 px-4 py-3 text-center">S.No.</th>
                    <th className="px-4 py-3">Order No</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Tax</th>
                    <th className="px-4 py-3 text-right">Items</th>
                    <th className="px-4 py-3 text-right">Grand Total</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="no-print px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {orders.map((order, idx) => (
                    <tr key={order._id} className="hover:bg-slate-50/80">
                      <td className="tabular-nums px-4 py-3 text-center text-xs text-slate-500">
                        {((pagination?.page || 1) - 1) * (pagination?.limit || 10) + idx + 1}
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          to={`/orders/${order._id}`}
                          className="font-mono text-xs font-semibold text-brand-600 hover:underline"
                        >
                          {order.orderNumber}
                        </Link>
                        {order.invoice?.invoiceNumber && (
                          <p className="font-mono text-[11px] text-emerald-700">
                            {order.invoice.invoiceNumber}
                          </p>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                        {formatDate(order.orderDate)}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">
                          {order.customerSnapshot?.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {order.customerSnapshot?.state}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {order.taxType === 'INTRA_STATE' ? 'CGST + SGST' : 'IGST'}
                      </td>
                      <td className="tabular-nums px-4 py-3 text-right text-slate-700">
                        {order.items?.length || 0}
                      </td>
                      <td className="tabular-nums px-4 py-3 text-right font-semibold text-slate-900">
                        {formatCurrency(order.grandTotal)}
                      </td>
                      <td className="px-4 py-3">
                        <OrderStatusBadge status={order.status} />
                      </td>
                      <td className="no-print px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Link
                            to={`/orders/${order._id}`}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-brand-600"
                            title="View order"
                          >
                            <Eye className="h-4 w-4" />
                          </Link>
                          {order.status === 'draft' && (
                            <Link
                              to={`/orders/${order._id}/edit`}
                              className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-brand-600"
                              title="Edit draft"
                            >
                              <Pencil className="h-4 w-4" />
                            </Link>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination pagination={pagination} onPageChange={setPage} />
          </>
        )}
      </div>
    </div>
  );
}
