import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Eye, Search } from 'lucide-react';
import { downloadInvoicePdf, fetchInvoices } from '../api/invoice.api';
import { getApiErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatDate } from '../utils/format';
import PageHeader from '../components/PageHeader';
import Pagination from '../components/Pagination';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';

export default function InvoicesPage() {
  const { showToast } = useToast();

  const [invoices, setInvoices] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloadingId, setDownloadingId] = useState(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPage(1);
      setSearch(searchInput.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadInvoices = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchInvoices({
        page,
        limit: 10,
        search: search || undefined,
      });
      setInvoices(res.invoices);
      setPagination(res.pagination);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    loadInvoices();
  }, [loadInvoices]);

  async function handlePdf(invoice) {
    setDownloadingId(invoice._id);
    try {
      await downloadInvoicePdf(invoice._id, invoice.invoiceNumber);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to download PDF.'), 'error');
    } finally {
      setDownloadingId(null);
    }
  }

  return (
    <div>
      <PageHeader
        title="Invoices"
        subtitle="Tax invoices generated from confirmed sales orders"
      />

      <div className="print-only mb-4 border-b border-slate-300 pb-2">
        <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">
          Shree Traders
        </p>
        <h2 className="text-lg font-bold text-slate-900">Invoices Register</h2>
      </div>

      <div className="card overflow-hidden">
        <div className="no-print border-b border-slate-200 p-4">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by invoice no, order no, or buyer..."
              className="input-field pl-9"
            />
          </div>
        </div>

        {loading ? (
          <LoadingState label="Loading invoices..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadInvoices} />
        ) : invoices.length === 0 ? (
          <EmptyState
            title="No invoices found"
            description="Confirm a sales order and click Generate Invoice to issue a GST tax invoice."
            action={
              <Link to="/orders" className="btn-secondary">
                Go to Sales Orders
              </Link>
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-medium text-slate-500">
                  <tr>
                    <th className="w-14 px-4 py-3 text-center">S.No.</th>
                    <th className="px-4 py-3">Invoice No</th>
                    <th className="px-4 py-3">Order Ref</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Buyer</th>
                    <th className="px-4 py-3 text-right">Tax</th>
                    <th className="px-4 py-3 text-right">Grand Total</th>
                    <th className="no-print px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {invoices.map((inv, idx) => (
                    <tr key={inv._id} className="hover:bg-slate-50/80">
                      <td className="tabular-nums px-4 py-3 text-center text-xs text-slate-500">
                        {((pagination?.page || 1) - 1) * (pagination?.limit || 10) + idx + 1}
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          to={`/invoices/${inv._id}`}
                          className="font-mono text-xs font-semibold text-brand-600 hover:underline"
                        >
                          {inv.invoiceNumber}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          to={`/orders/${inv.order}`}
                          className="font-mono text-xs text-slate-600 hover:text-brand-600"
                        >
                          {inv.orderNumber}
                        </Link>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                        {formatDate(inv.invoiceDate)}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">
                          {inv.buyerSnapshot?.name}
                        </p>
                        <p className="font-mono text-[11px] text-slate-400">
                          {inv.buyerSnapshot?.gstin}
                        </p>
                      </td>
                      <td className="tabular-nums px-4 py-3 text-right text-slate-600">
                        {formatCurrency(inv.taxTotal)}
                      </td>
                      <td className="tabular-nums px-4 py-3 text-right font-semibold text-slate-900">
                        {formatCurrency(inv.grandTotal)}
                      </td>
                      <td className="no-print px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Link
                            to={`/invoices/${inv._id}`}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-brand-600"
                            title="View printable invoice"
                          >
                            <Eye className="h-4 w-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => handlePdf(inv)}
                            disabled={downloadingId === inv._id}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-brand-600 disabled:opacity-50"
                            title="Download PDF"
                          >
                            <Download className="h-4 w-4" />
                          </button>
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
