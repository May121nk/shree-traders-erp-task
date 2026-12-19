import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Download, Printer } from 'lucide-react';
import {
  downloadInvoicePdf,
  fetchInvoiceById,
  printInvoicePdf,
} from '../api/invoice.api';
import { getApiErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatDate, formatNumber } from '../utils/format';
import PageHeader from '../components/PageHeader';
import { ErrorState, LoadingState } from '../components/StateViews';

export default function InvoiceDetailPage() {
  const { id } = useParams();
  const { showToast } = useToast();

  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(false);
  const [printing, setPrinting] = useState(false);

  const loadInvoice = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchInvoiceById(id);
      setInvoice(data);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadInvoice();
  }, [loadInvoice]);

  useEffect(() => {
    if (!invoice?.invoiceNumber) return undefined;
    const prevTitle = document.title;
    document.title = `${invoice.invoiceNumber} - ${invoice.sellerSnapshot?.name || 'Tax Invoice'}`;
    return () => {
      document.title = prevTitle;
    };
  }, [invoice]);

  async function handleDownloadPdf() {
    if (!invoice) return;
    setDownloading(true);
    try {
      await downloadInvoicePdf(invoice._id, invoice.invoiceNumber);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Unable to download invoice PDF.'), 'error');
    } finally {
      setDownloading(false);
    }
  }

  async function handlePrintPdf() {
    if (!invoice) return;
    setPrinting(true);
    try {
      await printInvoicePdf(invoice._id);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Unable to prepare invoice for printing.'), 'error');
    } finally {
      setPrinting(false);
    }
  }

  if (loading) return <LoadingState label="Loading invoice..." />;
  if (error) return <ErrorState message={error} onRetry={loadInvoice} />;
  if (!invoice) return null;

  const isIntra = invoice.taxType === 'INTRA_STATE';

  return (
    <div>
      <PageHeader
        title={`Invoice ${invoice.invoiceNumber}`}
        subtitle={`Linked order: ${invoice.orderNumber} · Issued ${formatDate(
          invoice.invoiceDate
        )}`}
        actions={
          <>
            <Link to="/invoices" className="btn-secondary">
              <ArrowLeft className="h-4 w-4" />
              All Invoices
            </Link>
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={downloading}
              className="btn-secondary"
            >
              <Download className="h-4 w-4" />
              {downloading ? 'Generating PDF...' : 'Download PDF'}
            </button>
            <button
              type="button"
              onClick={handlePrintPdf}
              disabled={printing}
              className="btn-primary"
            >
              <Printer className="h-4 w-4" />
              {printing ? 'Preparing Print...' : 'Print Invoice'}
            </button>
          </>
        }
      />

      <article className="invoice-paper print-sheet card mx-auto max-w-4xl bg-white p-6 sm:p-10">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 border-b-2 border-slate-900 pb-5 sm:flex-row sm:items-start">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-700">
              Tax Invoice
            </p>
            <h2 className="mt-1 text-2xl font-bold text-slate-900">
              {invoice.sellerSnapshot.name}
            </h2>
            <p className="mt-1 max-w-md text-xs text-slate-600">
              {invoice.sellerSnapshot.address}
            </p>
            <p className="mt-1 text-xs text-slate-700">
              <strong>State:</strong> {invoice.sellerSnapshot.state} (
              {invoice.sellerSnapshot.stateCode}) ·{' '}
              <span className="font-mono">
                <strong>GSTIN:</strong> {invoice.sellerSnapshot.gstin}
              </span>
            </p>
            {(invoice.sellerSnapshot.phone || invoice.sellerSnapshot.email) && (
              <p className="mt-0.5 text-xs text-slate-500">
                {invoice.sellerSnapshot.phone}
                {invoice.sellerSnapshot.phone && invoice.sellerSnapshot.email ? ' · ' : ''}
                {invoice.sellerSnapshot.email}
              </p>
            )}
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs sm:min-w-[210px] sm:text-right">
            <p className="text-slate-500">Invoice Number</p>
            <p className="font-mono text-sm font-bold text-slate-900">
              {invoice.invoiceNumber}
            </p>
            <p className="mt-2 text-slate-500">Invoice Date</p>
            <p className="font-medium text-slate-800">{formatDate(invoice.invoiceDate)}</p>
            <p className="mt-2 text-slate-500">Order Reference</p>
            <p className="font-mono font-medium text-slate-800">{invoice.orderNumber}</p>
          </div>
        </div>

        {/* Buyer info */}
        <div className="grid gap-4 border-b border-slate-200 py-5 sm:grid-cols-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Bill To (Buyer)
            </p>
            <p className="mt-1 text-base font-semibold text-slate-900">
              {invoice.buyerSnapshot.name}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              {invoice.buyerSnapshot.billingAddress}
            </p>
            <p className="mt-1.5 text-xs text-slate-700">
              <strong>State:</strong> {invoice.buyerSnapshot.state} (
              {invoice.buyerSnapshot.stateCode})
            </p>
            <p className="mt-0.5 font-mono text-xs text-slate-700">
              <strong>GSTIN:</strong> {invoice.buyerSnapshot.gstin}
            </p>
            {invoice.buyerSnapshot.phone && (
              <p className="mt-0.5 text-xs text-slate-500">
                Phone: {invoice.buyerSnapshot.phone}
              </p>
            )}
          </div>

          <div className="sm:text-right">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Place of Supply
            </p>
            <p className="mt-1 text-sm font-medium text-slate-900">
              {invoice.buyerSnapshot.state} ({invoice.buyerSnapshot.stateCode})
            </p>
            <p className="mt-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Tax Regime
            </p>
            <p className="mt-0.5 text-xs font-medium text-slate-700">
              {isIntra ? 'Intra-State Supply (CGST + SGST)' : 'Inter-State Supply (IGST)'}
            </p>
          </div>
        </div>

        {/* Items */}
        <div className="overflow-x-auto py-5">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-y border-slate-300 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                <th className="px-2.5 py-2.5">#</th>
                <th className="px-2.5 py-2.5">Description / SKU</th>
                <th className="px-2.5 py-2.5 text-right">Qty</th>
                <th className="px-2.5 py-2.5 text-right">Rate</th>
                <th className="px-2.5 py-2.5 text-right">Taxable</th>
                <th className="px-2.5 py-2.5 text-right">GST %</th>
                {isIntra ? (
                  <>
                    <th className="px-2.5 py-2.5 text-right">CGST</th>
                    <th className="px-2.5 py-2.5 text-right">SGST</th>
                  </>
                ) : (
                  <th className="px-2.5 py-2.5 text-right">IGST</th>
                )}
                <th className="px-2.5 py-2.5 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {invoice.items.map((item, idx) => (
                <tr key={`${item.sku}-${idx}`}>
                  <td className="tabular-nums px-2.5 py-2.5 text-slate-500">{idx + 1}</td>
                  <td className="px-2.5 py-2.5">
                    <p className="font-medium text-slate-900">{item.productName}</p>
                    <p className="font-mono text-[10px] text-slate-400">{item.sku}</p>
                  </td>
                  <td className="tabular-nums whitespace-nowrap px-2.5 py-2.5 text-right text-slate-700">
                    {formatNumber(item.quantity)} {item.unit}
                  </td>
                  <td className="tabular-nums whitespace-nowrap px-2.5 py-2.5 text-right text-slate-700">
                    {formatCurrency(item.rate)}
                  </td>
                  <td className="tabular-nums whitespace-nowrap px-2.5 py-2.5 text-right text-slate-700">
                    {formatCurrency(item.taxableAmount)}
                  </td>
                  <td className="tabular-nums px-2.5 py-2.5 text-right text-slate-600">
                    {item.gstRate}%
                  </td>
                  {isIntra ? (
                    <>
                      <td className="tabular-nums whitespace-nowrap px-2.5 py-2.5 text-right text-slate-600">
                        {formatCurrency(item.cgstAmount)}
                      </td>
                      <td className="tabular-nums whitespace-nowrap px-2.5 py-2.5 text-right text-slate-600">
                        {formatCurrency(item.sgstAmount)}
                      </td>
                    </>
                  ) : (
                    <td className="tabular-nums whitespace-nowrap px-2.5 py-2.5 text-right text-slate-600">
                      {formatCurrency(item.igstAmount)}
                    </td>
                  )}
                  <td className="tabular-nums whitespace-nowrap px-2.5 py-2.5 text-right font-semibold text-slate-900">
                    {formatCurrency(item.lineTotal)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Tax summary + Grand total */}
        <div className="grid gap-6 border-t border-slate-200 pt-5 sm:grid-cols-5">
          <div className="sm:col-span-3">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Tax Summary by GST Rate
            </p>
            <table className="w-full border border-slate-200 text-left text-[11px]">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-2.5 py-1.5">GST Rate</th>
                  <th className="px-2.5 py-1.5 text-right">Taxable</th>
                  {isIntra ? (
                    <>
                      <th className="px-2.5 py-1.5 text-right">CGST</th>
                      <th className="px-2.5 py-1.5 text-right">SGST</th>
                    </>
                  ) : (
                    <th className="px-2.5 py-1.5 text-right">IGST</th>
                  )}
                  <th className="px-2.5 py-1.5 text-right">Total Tax</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {(invoice.taxSummary || []).map((row) => (
                  <tr key={row.gstRate}>
                    <td className="tabular-nums px-2.5 py-1.5 font-medium">{row.gstRate}%</td>
                    <td className="tabular-nums px-2.5 py-1.5 text-right">
                      {formatCurrency(row.taxableAmount)}
                    </td>
                    {isIntra ? (
                      <>
                        <td className="tabular-nums px-2.5 py-1.5 text-right">
                          {formatCurrency(row.cgstAmount)}
                        </td>
                        <td className="tabular-nums px-2.5 py-1.5 text-right">
                          {formatCurrency(row.sgstAmount)}
                        </td>
                      </>
                    ) : (
                      <td className="tabular-nums px-2.5 py-1.5 text-right">
                        {formatCurrency(row.igstAmount)}
                      </td>
                    )}
                    <td className="tabular-nums px-2.5 py-1.5 text-right font-medium">
                      {formatCurrency(row.taxAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="sm:col-span-2">
            <dl className="space-y-2 text-xs">
              <div className="flex justify-between text-slate-600">
                <dt>Taxable Subtotal</dt>
                <dd className="tabular-nums font-medium text-slate-900">
                  {formatCurrency(invoice.subtotal)}
                </dd>
              </div>
              {isIntra ? (
                <>
                  <div className="flex justify-between text-slate-600">
                    <dt>CGST Total</dt>
                    <dd className="tabular-nums">{formatCurrency(invoice.cgstTotal)}</dd>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <dt>SGST Total</dt>
                    <dd className="tabular-nums">{formatCurrency(invoice.sgstTotal)}</dd>
                  </div>
                </>
              ) : (
                <div className="flex justify-between text-slate-600">
                  <dt>IGST Total</dt>
                  <dd className="tabular-nums">{formatCurrency(invoice.igstTotal)}</dd>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <dt>Total GST</dt>
                <dd className="tabular-nums">{formatCurrency(invoice.taxTotal)}</dd>
              </div>
              <div className="flex justify-between border-t-2 border-slate-900 pt-2.5 text-base font-bold text-slate-900">
                <dt>Grand Total</dt>
                <dd className="tabular-nums">{formatCurrency(invoice.grandTotal)}</dd>
              </div>
            </dl>
          </div>
        </div>

        {/* Amount in words */}
        <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
            Total Invoice Value (in words)
          </p>
          <p className="mt-0.5 text-sm font-semibold text-slate-900">
            {invoice.amountInWords}
          </p>
        </div>

        {/* Signatory */}
        <div className="mt-10 flex flex-col justify-between gap-6 border-t border-slate-200 pt-5 text-xs sm:flex-row sm:items-end">
          <div className="text-slate-500">
            <p className="font-medium text-slate-700">Declaration</p>
            <p className="mt-0.5 max-w-sm text-[11px]">
              We declare that this invoice shows the actual price of the goods described
              and that all particulars are true and correct. Subject to Indore jurisdiction.
            </p>
          </div>
          <div className="sm:text-right">
            <p className="font-semibold text-slate-900">
              For {invoice.sellerSnapshot.name}
            </p>
            <div className="mt-10 border-t border-slate-400 pt-1 text-[11px] text-slate-600 sm:ml-auto sm:w-44">
              Authorised Signatory
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}
