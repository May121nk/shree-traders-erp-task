import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Download, Printer, Search } from 'lucide-react';
import { fetchProducts } from '../api/product.api';
import {
  exportProductLedgerExcel,
  fetchProductLedger,
  fetchStockMovements,
  printProductLedgerPdf,
} from '../api/inventory.api';
import { getApiErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { formatDateTime, formatNumber } from '../utils/format';
import PageHeader from '../components/PageHeader';
import Pagination from '../components/Pagination';
import { MovementTypeBadge } from '../components/StatusBadge';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';

export default function InventoryPage() {
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialProduct = searchParams.get('product') || '';

  const [tab, setTab] = useState('ledger');
  const [products, setProducts] = useState([]);
  const [selectedProductId, setSelectedProductId] = useState(initialProduct);

  const [ledgerData, setLedgerData] = useState(null);
  const [ledgerLoading, setLedgerLoading] = useState(false);
  const [ledgerError, setLedgerError] = useState('');

  const [movements, setMovements] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [typeFilter, setTypeFilter] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [movLoading, setMovLoading] = useState(false);
  const [movError, setMovError] = useState('');
  const [printingLedger, setPrintingLedger] = useState(false);
  const [exportingLedger, setExportingLedger] = useState(false);

  useEffect(() => {
    let active = true;
    fetchProducts({ page: 1, limit: 200 })
      .then((res) => {
        if (!active) return;
        setProducts(res.products);
        if (!initialProduct && res.products.length > 0) {
          setSelectedProductId((prev) => prev || res.products[0]._id);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [initialProduct]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPage(1);
      setSearch(searchInput.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadLedger = useCallback(async () => {
    if (!selectedProductId) return;
    setLedgerLoading(true);
    setLedgerError('');
    try {
      const data = await fetchProductLedger(selectedProductId);
      setLedgerData(data);
    } catch (err) {
      setLedgerError(getApiErrorMessage(err));
    } finally {
      setLedgerLoading(false);
    }
  }, [selectedProductId]);

  const loadMovements = useCallback(async () => {
    setMovLoading(true);
    setMovError('');
    try {
      const res = await fetchStockMovements({
        page,
        limit: 15,
        type: typeFilter || undefined,
        search: search || undefined,
      });
      setMovements(res.movements);
      setPagination(res.pagination);
    } catch (err) {
      setMovError(getApiErrorMessage(err));
    } finally {
      setMovLoading(false);
    }
  }, [page, typeFilter, search]);

  useEffect(() => {
    if (tab === 'ledger' && selectedProductId) {
      loadLedger();
    }
  }, [tab, selectedProductId, loadLedger]);

  useEffect(() => {
    if (tab === 'movements') {
      loadMovements();
    }
  }, [tab, loadMovements]);

  function handleSelectProduct(productId) {
    setSelectedProductId(productId);
    if (productId) {
      setSearchParams({ product: productId });
    } else {
      setSearchParams({});
    }
  }

  async function handlePrintLedger() {
    if (!selectedProductId) return;
    setPrintingLedger(true);
    try {
      await printProductLedgerPdf(selectedProductId);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Unable to prepare ledger PDF for printing.'), 'error');
    } finally {
      setPrintingLedger(false);
    }
  }

  async function handleExportLedger() {
    if (!selectedProductId || !ledgerData) return;
    setExportingLedger(true);
    try {
      await exportProductLedgerExcel(selectedProductId, ledgerData.product.sku);
      showToast('Stock ledger exported to Excel.');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Unable to export stock ledger.'), 'error');
    } finally {
      setExportingLedger(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Inventory Ledger"
        subtitle="Audit every stock movement with opening stock, sales, reversals, and running balances"
        actions={
          tab === 'ledger' && ledgerData ? (
            <>
              <button
                type="button"
                onClick={handleExportLedger}
                disabled={exportingLedger}
                className="btn-secondary"
              >
                <Download className="h-4 w-4" />
                {exportingLedger ? 'Exporting...' : 'Export Excel'}
              </button>
              <button
                type="button"
                onClick={handlePrintLedger}
                disabled={printingLedger}
                className="btn-primary"
              >
                <Printer className="h-4 w-4" />
                {printingLedger ? 'Preparing...' : 'Print Ledger'}
              </button>
            </>
          ) : null
        }
      />

      {/* Tabs */}
      <div className="no-print mb-5 flex gap-1 rounded-xl border border-slate-200 bg-white p-1 sm:w-fit">
        <button
          type="button"
          onClick={() => setTab('ledger')}
          className={`rounded-lg px-4 py-2 text-xs font-medium transition ${
            tab === 'ledger'
              ? 'bg-sidebar text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Product Ledger (Running Balance)
        </button>
        <button
          type="button"
          onClick={() => setTab('movements')}
          className={`rounded-lg px-4 py-2 text-xs font-medium transition ${
            tab === 'movements'
              ? 'bg-sidebar text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          All Stock Movements
        </button>
      </div>

      {tab === 'ledger' ? (
        <div className="space-y-5">
          <div className="no-print card p-4">
            <label className="label-text">Select Product</label>
            <select
              value={selectedProductId}
              onChange={(e) => handleSelectProduct(e.target.value)}
              className="input-field max-w-md"
            >
              {products.length === 0 && <option value="">No products available</option>}
              {products.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name} ({p.sku}) — Current: {p.currentStock} {p.unit}
                </option>
              ))}
            </select>
          </div>

          {ledgerLoading ? (
            <div className="card">
              <LoadingState label="Loading product ledger..." />
            </div>
          ) : ledgerError ? (
            <div className="card">
              <ErrorState message={ledgerError} onRetry={loadLedger} />
            </div>
          ) : !ledgerData ? (
            <div className="card">
              <EmptyState
                title="Select a product"
                description="Choose a product above to view its movement history and running balance."
              />
            </div>
          ) : (
            <>
              <div className="print-only mb-2 border-b-2 border-slate-900 pb-2">
                <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">
                  Shree Traders · Stock Movement Ledger
                </p>
                <p className="mt-0.5 text-lg font-bold text-slate-900">
                  {ledgerData.product.name} ({ledgerData.product.sku})
                </p>
              </div>
              <div className="print-avoid-break grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="card p-4">
                  <p className="text-xs text-slate-500">Opening Stock</p>
                  <p className="tabular-nums mt-1 text-xl font-semibold text-slate-900">
                    {formatNumber(ledgerData.summary.openingStock)}{' '}
                    <span className="text-xs font-normal text-slate-500">
                      {ledgerData.product.unit}
                    </span>
                  </p>
                </div>
                <div className="card p-4">
                  <p className="text-xs text-slate-500">Total In (incl. Opening)</p>
                  <p className="tabular-nums mt-1 text-xl font-semibold text-emerald-700">
                    +{formatNumber(ledgerData.summary.totalIn)}
                  </p>
                </div>
                <div className="card p-4">
                  <p className="text-xs text-slate-500">Total Out (Sales)</p>
                  <p className="tabular-nums mt-1 text-xl font-semibold text-amber-700">
                    -{formatNumber(ledgerData.summary.totalOut)}
                  </p>
                </div>
                <div className="card p-4">
                  <p className="text-xs text-slate-500">Current Balance</p>
                  <p className="tabular-nums mt-1 text-xl font-semibold text-brand-700">
                    {formatNumber(ledgerData.summary.currentStock)}{' '}
                    <span className="text-xs font-normal text-slate-500">
                      {ledgerData.product.unit}
                    </span>
                  </p>
                </div>
              </div>

              <div className="card overflow-hidden">
                <div className="border-b border-slate-200 px-5 py-3.5">
                  <h2 className="text-sm font-semibold text-slate-900">
                    {ledgerData.product.name}{' '}
                    <span className="font-mono text-xs font-normal text-slate-500">
                      ({ledgerData.product.sku})
                    </span>
                  </h2>
                </div>

                {ledgerData.movements.length === 0 ? (
                  <EmptyState
                    title="No stock movements recorded"
                    description="Movements appear when opening stock is added, orders are confirmed, or confirmed orders are cancelled."
                  />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 text-xs font-medium text-slate-500">
                        <tr>
                          <th className="w-14 px-4 py-3 text-center">S.No.</th>
                          <th className="px-4 py-3">Date &amp; Time</th>
                          <th className="px-4 py-3">Type</th>
                          <th className="px-4 py-3">Reference</th>
                          <th className="px-4 py-3">By</th>
                          <th className="px-4 py-3 text-right">Qty In</th>
                          <th className="px-4 py-3 text-right">Qty Out</th>
                          <th className="px-4 py-3 text-right">Running Balance</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {ledgerData.movements.map((m, idx) => (
                          <tr key={m._id} className="hover:bg-slate-50/80">
                            <td className="tabular-nums px-4 py-3 text-center text-xs text-slate-500">
                              {idx + 1}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600">
                              {formatDateTime(m.createdAt)}
                            </td>
                            <td className="px-4 py-3">
                              <MovementTypeBadge type={m.type} />
                            </td>
                            <td className="px-4 py-3">
                              {m.order ? (
                                <Link
                                  to={`/orders/${m.order}`}
                                  className="font-mono text-xs font-medium text-brand-600 hover:underline"
                                >
                                  {m.reference}
                                </Link>
                              ) : (
                                <span className="font-mono text-xs text-slate-600">
                                  {m.reference}
                                </span>
                              )}
                              {m.note && (
                                <p className="max-w-xs truncate text-[11px] text-slate-400">
                                  {m.note}
                                </p>
                              )}
                            </td>
                            <td className="px-4 py-3 text-xs text-slate-600">
                              {m.performedBy?.name || '-'}
                            </td>
                            <td className="tabular-nums px-4 py-3 text-right font-medium text-emerald-700">
                              {m.quantityIn > 0 ? `+${formatNumber(m.quantityIn)}` : '-'}
                            </td>
                            <td className="tabular-nums px-4 py-3 text-right font-medium text-rose-600">
                              {m.quantityOut > 0 ? `-${formatNumber(m.quantityOut)}` : '-'}
                            </td>
                            <td className="tabular-nums px-4 py-3 text-right font-semibold text-slate-900">
                              {formatNumber(m.runningBalance)} {ledgerData.product.unit}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="print-only border-b-2 border-slate-900 px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">
              Shree Traders
            </p>
            <h2 className="text-lg font-bold text-slate-900">All Stock Movements</h2>
          </div>
          <div className="no-print flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by order reference (e.g. SO-2026-0001)..."
                className="input-field pl-9"
              />
            </div>
            <select
              value={typeFilter}
              onChange={(e) => {
                setPage(1);
                setTypeFilter(e.target.value);
              }}
              className="input-field sm:w-44"
            >
              <option value="">All Types</option>
              <option value="opening">Opening</option>
              <option value="sale">Sale</option>
              <option value="reversal">Reversal</option>
            </select>
          </div>

          {movLoading ? (
            <LoadingState label="Loading stock movements..." />
          ) : movError ? (
            <ErrorState message={movError} onRetry={loadMovements} />
          ) : movements.length === 0 ? (
            <EmptyState
              title="No movements found"
              description="Try changing your search or movement type filter."
            />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-medium text-slate-500">
                    <tr>
                      <th className="w-14 px-4 py-3 text-center">S.No.</th>
                      <th className="px-4 py-3">Date &amp; Time</th>
                      <th className="px-4 py-3">Product</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3">Reference</th>
                      <th className="px-4 py-3">User</th>
                      <th className="px-4 py-3 text-right">In</th>
                      <th className="px-4 py-3 text-right">Out</th>
                      <th className="px-4 py-3 text-right">Balance After</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {movements.map((m, idx) => (
                      <tr key={m._id} className="hover:bg-slate-50/80">
                        <td className="tabular-nums px-4 py-3 text-center text-xs text-slate-500">
                          {((pagination?.page || 1) - 1) * (pagination?.limit || 15) + idx + 1}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600">
                          {formatDateTime(m.createdAt)}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-slate-900">
                            {m.product?.name || '-'}
                          </p>
                          <p className="font-mono text-[11px] text-slate-400">
                            {m.product?.sku}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <MovementTypeBadge type={m.type} />
                        </td>
                        <td className="px-4 py-3">
                          {m.order ? (
                            <Link
                              to={`/orders/${m.order}`}
                              className="font-mono text-xs font-medium text-brand-600 hover:underline"
                            >
                              {m.reference}
                            </Link>
                          ) : (
                            <span className="font-mono text-xs text-slate-600">
                              {m.reference}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          {m.performedBy?.name || '-'}
                        </td>
                        <td className="tabular-nums px-4 py-3 text-right text-emerald-700">
                          {m.quantityIn > 0 ? `+${formatNumber(m.quantityIn)}` : '-'}
                        </td>
                        <td className="tabular-nums px-4 py-3 text-right text-rose-600">
                          {m.quantityOut > 0 ? `-${formatNumber(m.quantityOut)}` : '-'}
                        </td>
                        <td className="tabular-nums px-4 py-3 text-right font-semibold text-slate-900">
                          {formatNumber(m.balanceAfter)} {m.product?.unit || ''}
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
      )}
    </div>
  );
}
