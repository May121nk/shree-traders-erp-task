import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  CheckCircle2,
  Clock,
  FileText,
  Pencil,
  Printer,
} from 'lucide-react';
import {
  cancelOrder,
  confirmOrder,
  fetchOrderById,
  printOrderPdf,
} from '../api/order.api';
import { generateInvoiceFromOrder } from '../api/invoice.api';
import { getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatDate, formatDateTime, formatNumber } from '../utils/format';
import PageHeader from '../components/PageHeader';
import { OrderStatusBadge } from '../components/StatusBadge';
import ConfirmDialog from '../components/ConfirmDialog';
import { ErrorState, LoadingState } from '../components/StateViews';

export default function OrderDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const { showToast } = useToast();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [confirming, setConfirming] = useState(false);
  const [invoicing, setInvoicing] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [stockErrors, setStockErrors] = useState([]);
  const [actionError, setActionError] = useState('');

  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const loadOrder = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchOrderById(id);
      setOrder(data);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  useEffect(() => {
    if (!order?.orderNumber) return undefined;
    const prevTitle = document.title;
    document.title = `${order.orderNumber} - Shree Traders`;
    return () => {
      document.title = prevTitle;
    };
  }, [order]);

  async function handleConfirm() {
    setConfirming(true);
    setStockErrors([]);
    setActionError('');
    try {
      const updated = await confirmOrder(id);
      setOrder(updated);
      showToast(`Order ${updated.orderNumber} confirmed and stock reduced.`);
    } catch (err) {
      const insufficient = err?.response?.data?.details?.insufficientItems;
      if (Array.isArray(insufficient) && insufficient.length > 0) {
        setStockErrors(insufficient);
      }
      setActionError(getApiErrorMessage(err));
    } finally {
      setConfirming(false);
    }
  }

  async function handleCancel() {
    setCancelling(true);
    setActionError('');
    try {
      const updated = await cancelOrder(id, cancelReason.trim());
      setOrder(updated);
      setCancelOpen(false);
      setCancelReason('');
      showToast(
        order.status === 'confirmed'
          ? `Order ${updated.orderNumber} cancelled and stock restored.`
          : `Draft order ${updated.orderNumber} cancelled.`
      );
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setCancelling(false);
    }
  }

  async function handleGenerateInvoice() {
    setInvoicing(true);
    setActionError('');
    try {
      const invoice = await generateInvoiceFromOrder(id);
      showToast(`Invoice ${invoice.invoiceNumber} generated.`);
      navigate(`/invoices/${invoice._id}`);
    } catch (err) {
      setActionError(getApiErrorMessage(err));
    } finally {
      setInvoicing(false);
    }
  }

  async function handlePrintOrder() {
    if (!order) return;
    setPrinting(true);
    try {
      await printOrderPdf(order._id);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Unable to prepare order PDF for printing.'), 'error');
    } finally {
      setPrinting(false);
    }
  }

  if (loading) return <LoadingState label="Loading order details..." />;
  if (error) return <ErrorState message={error} onRetry={loadOrder} />;
  if (!order) return null;

  const isIntra = order.taxType === 'INTRA_STATE';
  const canCancel =
    order.status === 'draft' || (order.status === 'confirmed' && isAdmin);

  return (
    <div>
      <div className="print-only mb-4 border-b-2 border-slate-900 pb-3">
        <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">
          Shree Traders · Sales Order Summary
        </p>
        <div className="mt-1 flex items-baseline justify-between">
          <h2 className="text-xl font-bold text-slate-900">{order.orderNumber}</h2>
          <p className="text-xs text-slate-600">Date: {formatDate(order.orderDate)}</p>
        </div>
      </div>

      <PageHeader
        title={order.orderNumber}
        subtitle={`Placed on ${formatDate(order.orderDate)} · ${
          isIntra ? 'Intra-state (CGST + SGST)' : 'Inter-state (IGST)'
        }`}
        actions={
          <>
            <Link to="/orders" className="btn-secondary">
              <ArrowLeft className="h-4 w-4" />
              All Orders
            </Link>
            <button
              type="button"
              onClick={handlePrintOrder}
              disabled={printing}
              className="btn-secondary"
            >
              <Printer className="h-4 w-4" />
              {printing ? 'Preparing...' : 'Print'}
            </button>

            {order.status === 'draft' && (
              <>
                <Link to={`/orders/${order._id}/edit`} className="btn-secondary">
                  <Pencil className="h-4 w-4" />
                  Edit Draft
                </Link>
                <button
                  type="button"
                  onClick={handleConfirm}
                  disabled={confirming}
                  className="btn-primary"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {confirming ? 'Confirming...' : 'Confirm Order'}
                </button>
              </>
            )}

            {order.status === 'confirmed' && (
              <button
                type="button"
                onClick={handleGenerateInvoice}
                disabled={invoicing}
                className="btn-primary"
              >
                <FileText className="h-4 w-4" />
                {invoicing ? 'Generating...' : 'Generate Invoice'}
              </button>
            )}

            {order.status === 'invoiced' && order.invoice?._id && (
              <Link to={`/invoices/${order.invoice._id}`} className="btn-primary">
                <FileText className="h-4 w-4" />
                View Invoice ({order.invoice.invoiceNumber})
              </Link>
            )}

            {canCancel && (
              <button
                type="button"
                onClick={() => setCancelOpen(true)}
                className="btn-danger"
              >
                <Ban className="h-4 w-4" />
                Cancel Order
              </button>
            )}
          </>
        }
      />

      <div className="print-avoid-break card mb-6 px-5 py-4">
        {order.status === 'cancelled' ? (
          <div className="flex items-center gap-3 text-sm">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-200">
              <Ban className="h-4 w-4" />
            </span>
            <div>
              <p className="font-semibold text-slate-900">Order Cancelled</p>
              <p className="text-xs text-slate-500">
                {order.cancelledAt
                  ? `Cancelled on ${formatDateTime(order.cancelledAt)}${
                      order.confirmedAt ? ' · Stock restored to ledger' : ''
                    }`
                  : 'This order is cancelled and cannot be edited or invoiced.'}
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2 sm:gap-4">
            {[
              { key: 'draft', label: 'Draft', desc: 'Editable order' },
              { key: 'confirmed', label: 'Confirmed', desc: 'Stock deducted' },
              { key: 'invoiced', label: 'Invoiced', desc: 'Locked & billed' },
            ].map((step, idx) => {
              const rank = { draft: 0, confirmed: 1, invoiced: 2 };
              const currentRank = rank[order.status] ?? 0;
              const isDone = idx < currentRank;
              const isCurrent = idx === currentRank;
              return (
                <div key={step.key} className="flex items-center gap-2.5">
                  <div
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                      isDone
                        ? 'bg-emerald-600 text-white'
                        : isCurrent
                        ? 'bg-brand-600 text-white ring-4 ring-brand-600/15'
                        : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    {isDone ? <CheckCircle2 className="h-4 w-4" /> : idx + 1}
                  </div>
                  <div className="min-w-0">
                    <p
                      className={`truncate text-xs font-semibold ${
                        isCurrent || isDone ? 'text-slate-900' : 'text-slate-400'
                      }`}
                    >
                      {step.label}
                    </p>
                    <p className="hidden truncate text-[11px] text-slate-500 sm:block">
                      {step.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {actionError && (
        <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-800">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
            <div className="flex-1">
              <p className="text-sm font-semibold">
                {stockErrors.length > 0
                  ? 'Order confirmation blocked — insufficient stock'
                  : 'Action could not be completed'}
              </p>
              <p className="mt-0.5 text-xs text-rose-700">{actionError}</p>

              {stockErrors.length > 0 && (
                <div className="mt-3 overflow-x-auto rounded-lg border border-rose-200 bg-white">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-rose-50/70 text-rose-800">
                      <tr>
                        <th className="px-3 py-2">Product / SKU</th>
                        <th className="px-3 py-2 text-right">Required</th>
                        <th className="px-3 py-2 text-right">Available</th>
                        <th className="px-3 py-2 text-right">Short By</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-rose-100">
                      {stockErrors.map((item) => (
                        <tr key={item.productId}>
                          <td className="px-3 py-2 font-medium text-slate-900">
                            {item.productName}{' '}
                            <span className="font-mono text-slate-500">({item.sku})</span>
                          </td>
                          <td className="tabular-nums px-3 py-2 text-right">
                            {formatNumber(item.required)} {item.unit}
                          </td>
                          <td className="tabular-nums px-3 py-2 text-right">
                            {formatNumber(item.available)} {item.unit}
                          </td>
                          <td className="tabular-nums px-3 py-2 text-right font-semibold text-rose-600">
                            {formatNumber(item.shortfall)} {item.unit}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Status + Customer Info */}
      <div className="mb-6 grid gap-6 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Customer Details</h2>
            <OrderStatusBadge status={order.status} />
          </div>
          <p className="text-base font-semibold text-slate-900">
            {order.customerSnapshot?.name}
          </p>
          <p className="mt-1 text-sm text-slate-600">
            {order.customerSnapshot?.billingAddress}
          </p>
          <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-xs text-slate-600">
            <span>
              <strong>State:</strong> {order.customerSnapshot?.state} (
              {order.customerSnapshot?.stateCode})
            </span>
            <span className="font-mono">
              <strong>GSTIN:</strong> {order.customerSnapshot?.gstin}
            </span>
            <span>
              <strong>Phone:</strong> {order.customerSnapshot?.phone}
            </span>
          </div>
          {order.notes && (
            <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
              <strong>Notes:</strong> {order.notes}
            </p>
          )}
          {order.status === 'cancelled' && order.cancelReason && (
            <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
              <strong>Cancellation reason:</strong> {order.cancelReason}
            </p>
          )}
          {order.status === 'confirmed' && !isAdmin && (
            <p className="mt-3 text-xs text-slate-500">
              Only an Admin can cancel a confirmed order and restore stock.
            </p>
          )}
        </div>

        <div className="card p-5">
          <h2 className="mb-3 text-sm font-semibold text-slate-900">Totals</h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between text-slate-600">
              <dt>Subtotal (Taxable)</dt>
              <dd className="tabular-nums font-medium text-slate-900">
                {formatCurrency(order.subtotal)}
              </dd>
            </div>
            {isIntra ? (
              <>
                <div className="flex justify-between text-slate-600">
                  <dt>CGST</dt>
                  <dd className="tabular-nums">{formatCurrency(order.cgstTotal)}</dd>
                </div>
                <div className="flex justify-between text-slate-600">
                  <dt>SGST</dt>
                  <dd className="tabular-nums">{formatCurrency(order.sgstTotal)}</dd>
                </div>
              </>
            ) : (
              <div className="flex justify-between text-slate-600">
                <dt>IGST</dt>
                <dd className="tabular-nums">{formatCurrency(order.igstTotal)}</dd>
              </div>
            )}
            <div className="flex justify-between text-slate-600">
              <dt>Total Tax</dt>
              <dd className="tabular-nums">{formatCurrency(order.taxTotal)}</dd>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2.5 text-base font-semibold text-slate-900">
              <dt>Grand Total</dt>
              <dd className="tabular-nums">{formatCurrency(order.grandTotal)}</dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Line items table */}
      <section className="card mb-6 overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-3.5">
          <h2 className="text-sm font-semibold text-slate-900">Order Items</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-medium text-slate-500">
              <tr>
                <th className="w-12 px-4 py-3 text-center">S.No.</th>
                <th className="px-4 py-3">Item</th>
                <th className="px-4 py-3 text-right">Qty</th>
                <th className="px-4 py-3 text-right">Rate</th>
                <th className="px-4 py-3 text-right">Taxable</th>
                <th className="px-4 py-3 text-right">GST</th>
                {isIntra ? (
                  <>
                    <th className="px-4 py-3 text-right">CGST</th>
                    <th className="px-4 py-3 text-right">SGST</th>
                  </>
                ) : (
                  <th className="px-4 py-3 text-right">IGST</th>
                )}
                <th className="px-4 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {order.items.map((item, idx) => (
                <tr key={item._id}>
                  <td className="tabular-nums px-4 py-3 text-center text-xs text-slate-500">
                    {idx + 1}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900">{item.productName}</p>
                    <p className="font-mono text-xs text-slate-400">{item.sku}</p>
                  </td>
                  <td className="tabular-nums px-4 py-3 text-right text-slate-700">
                    {formatNumber(item.quantity)} {item.unit}
                  </td>
                  <td className="tabular-nums px-4 py-3 text-right text-slate-700">
                    {formatCurrency(item.rate)}
                  </td>
                  <td className="tabular-nums px-4 py-3 text-right text-slate-700">
                    {formatCurrency(item.taxableAmount)}
                  </td>
                  <td className="tabular-nums px-4 py-3 text-right text-slate-600">
                    {item.gstRate}%
                  </td>
                  {isIntra ? (
                    <>
                      <td className="tabular-nums px-4 py-3 text-right text-slate-600">
                        {formatCurrency(item.cgstAmount)}
                      </td>
                      <td className="tabular-nums px-4 py-3 text-right text-slate-600">
                        {formatCurrency(item.sgstAmount)}
                      </td>
                    </>
                  ) : (
                    <td className="tabular-nums px-4 py-3 text-right text-slate-600">
                      {formatCurrency(item.igstAmount)}
                    </td>
                  )}
                  <td className="tabular-nums px-4 py-3 text-right font-semibold text-slate-900">
                    {formatCurrency(item.lineTotal)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Audit Log */}
      <section className="card p-5">
        <div className="mb-3 flex items-center gap-2">
          <Clock className="h-4 w-4 text-slate-400" />
          <h2 className="text-sm font-semibold text-slate-900">Order Activity Log</h2>
        </div>
        {order.auditLog && order.auditLog.length > 0 ? (
          <ol className="space-y-3 border-l-2 border-slate-200 pl-4">
            {[...order.auditLog].reverse().map((entry, idx) => (
              <li key={idx} className="relative text-xs">
                <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-brand-600 ring-2 ring-white" />
                <p className="font-medium text-slate-900">
                  <span className="capitalize">{entry.action}</span> by {entry.byName}{' '}
                  <span className="font-normal uppercase text-slate-400">
                    ({entry.byRole})
                  </span>
                </p>
                {entry.note && <p className="mt-0.5 text-slate-600">{entry.note}</p>}
                <p className="mt-0.5 text-[11px] text-slate-400">
                  {formatDateTime(entry.at)}
                </p>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-xs text-slate-500">No activity recorded.</p>
        )}
      </section>

      <ConfirmDialog
        open={cancelOpen}
        title="Cancel Sales Order"
        message={
          order.status === 'confirmed'
            ? `Cancelling confirmed order ${order.orderNumber} will restore stock for all items and add reversal entries to the stock ledger.`
            : `Cancel draft order ${order.orderNumber}? No stock movement is needed.`
        }
        confirmLabel="Cancel Order"
        loading={cancelling}
        onConfirm={handleCancel}
        onCancel={() => setCancelOpen(false)}
      >
        <div>
          <label className="label-text">Reason (optional)</label>
          <input
            type="text"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="e.g. Buyer revised order quantity"
            className="input-field"
          />
        </div>
      </ConfirmDialog>
    </div>
  );
}
