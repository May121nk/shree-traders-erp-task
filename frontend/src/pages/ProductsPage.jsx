import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { History, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import {
  createProduct,
  deleteProduct,
  fetchProducts,
  updateProduct,
} from '../api/product.api';
import { getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { GST_RATES, PRODUCT_UNITS } from '../constants/indianStates';
import { validateProductForm } from '../utils/validation';
import { formatCurrency, formatNumber } from '../utils/format';
import PageHeader from '../components/PageHeader';
import Pagination from '../components/Pagination';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';

const EMPTY_FORM = {
  sku: '',
  name: '',
  unit: 'Pcs',
  sellingPrice: '',
  gstRate: 18,
  openingStock: 0,
  reorderLevel: 10,
};

export default function ProductsPage() {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();

  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [gstFilter, setGstFilter] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(
    searchParams.get('lowStock') === 'true'
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPage(1);
      setSearch(searchInput.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchProducts({
        page,
        limit: 10,
        search: search || undefined,
        gstRate: gstFilter !== '' ? gstFilter : undefined,
        lowStock: lowStockOnly ? 'true' : undefined,
      });
      setProducts(res.products);
      setPagination(res.pagination);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, search, gstFilter, lowStockOnly]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormErrors({});
    setModalOpen(true);
  }

  function openEdit(product) {
    setEditing(product);
    setForm({
      sku: product.sku,
      name: product.name,
      unit: product.unit,
      sellingPrice: product.sellingPrice,
      gstRate: product.gstRate,
      openingStock: product.openingStock,
      reorderLevel: product.reorderLevel,
    });
    setFormErrors({});
    setModalOpen(true);
  }

  function updateField(field, value) {
    setForm((prev) => ({
      ...prev,
      [field]: field === 'sku' ? value.toUpperCase() : value,
    }));
    if (formErrors[field]) {
      setFormErrors((prev) => ({ ...prev, [field]: '' }));
    }
  }

  async function handleSave(e) {
    e.preventDefault();
    const errs = validateProductForm(form, Boolean(editing));
    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        await updateProduct(editing._id, {
          sku: form.sku.trim().toUpperCase(),
          name: form.name.trim(),
          unit: form.unit,
          sellingPrice: Number(form.sellingPrice),
          gstRate: Number(form.gstRate),
          reorderLevel: Number(form.reorderLevel),
        });
        showToast('Product updated successfully.');
      } else {
        await createProduct({
          sku: form.sku.trim().toUpperCase(),
          name: form.name.trim(),
          unit: form.unit,
          sellingPrice: Number(form.sellingPrice),
          gstRate: Number(form.gstRate),
          openingStock: Number(form.openingStock),
          reorderLevel: Number(form.reorderLevel),
        });
        showToast('Product created with opening stock ledger entry.');
      }
      setModalOpen(false);
      loadProducts();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteProduct(deleteTarget._id);
      showToast(`Deleted "${deleteTarget.name}".`);
      setDeleteTarget(null);
      if (products.length === 1 && page > 1) {
        setPage((p) => p - 1);
      } else {
        loadProducts();
      }
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Products"
        subtitle="Product master with GST slabs and read-only live stock balances"
        actions={
          isAdmin ? (
            <button type="button" onClick={openCreate} className="btn-primary">
              <Plus className="h-4 w-4" />
              Add Product
            </button>
          ) : (
            <span className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-500">
              Read-only view (Admin manages product master)
            </span>
          )
        }
      />

      <div className="print-only mb-4 border-b border-slate-300 pb-2">
        <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">
          Shree Traders
        </p>
        <h2 className="text-lg font-bold text-slate-900">Product &amp; Stock List</h2>
      </div>

      <div className="card overflow-hidden">
        <div className="no-print flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by product name or SKU..."
              className="input-field pl-9"
            />
          </div>

          <select
            value={gstFilter}
            onChange={(e) => {
              setPage(1);
              setGstFilter(e.target.value);
            }}
            className="input-field sm:w-40"
          >
            <option value="">All GST Rates</option>
            {GST_RATES.map((rate) => (
              <option key={rate} value={rate}>
                GST {rate}%
              </option>
            ))}
          </select>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
            <input
              type="checkbox"
              checked={lowStockOnly}
              onChange={(e) => {
                setPage(1);
                setLowStockOnly(e.target.checked);
              }}
              className="h-3.5 w-3.5 rounded border-slate-300 text-brand-600 focus:ring-brand-600"
            />
            Low stock only
          </label>
        </div>

        {loading ? (
          <LoadingState label="Loading products..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadProducts} />
        ) : products.length === 0 ? (
          <EmptyState
            title="No products found"
            description="Try adjusting your filters or add a new product."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-medium text-slate-500">
                  <tr>
                    <th className="w-14 px-4 py-3 text-center">S.No.</th>
                    <th className="px-4 py-3">SKU</th>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Unit</th>
                    <th className="px-4 py-3 text-right">Selling Price</th>
                    <th className="px-4 py-3 text-right">GST</th>
                    <th className="px-4 py-3 text-right">Current Stock</th>
                    <th className="px-4 py-3 text-right">Reorder</th>
                    <th className="no-print px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {products.map((product, idx) => {
                    const isLow = product.currentStock <= product.reorderLevel;
                    return (
                      <tr key={product._id} className="hover:bg-slate-50/80">
                        <td className="tabular-nums px-4 py-3 text-center text-xs text-slate-500">
                          {((pagination?.page || 1) - 1) * (pagination?.limit || 10) + idx + 1}
                        </td>
                        <td className="tabular-nums px-4 py-3 font-mono text-xs font-medium text-slate-700">
                          {product.sku}
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-900">
                          {product.name}
                        </td>
                        <td className="px-4 py-3 text-slate-600">{product.unit}</td>
                        <td className="tabular-nums px-4 py-3 text-right text-slate-800">
                          {formatCurrency(product.sellingPrice)}
                        </td>
                        <td className="tabular-nums px-4 py-3 text-right text-slate-700">
                          {product.gstRate}%
                        </td>
                        <td className="tabular-nums px-4 py-3 text-right">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              isLow
                                ? 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200'
                                : 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200'
                            }`}
                          >
                            {formatNumber(product.currentStock)} {product.unit}
                          </span>
                        </td>
                        <td className="tabular-nums px-4 py-3 text-right text-slate-500">
                          {formatNumber(product.reorderLevel)}
                        </td>
                        <td className="no-print px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <Link
                              to={`/inventory?product=${product._id}`}
                              className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-brand-600"
                              title="View stock ledger"
                            >
                              <History className="h-4 w-4" />
                            </Link>
                            {isAdmin && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => openEdit(product)}
                                  className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-brand-600"
                                  title="Edit product"
                                >
                                  <Pencil className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget(product)}
                                  className="rounded-md p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                                  title="Delete product"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination pagination={pagination} onPageChange={setPage} />
          </>
        )}
      </div>

      <Modal
        open={modalOpen}
        title={editing ? 'Edit Product' : 'Add Product'}
        onClose={() => setModalOpen(false)}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">SKU *</label>
              <input
                type="text"
                value={form.sku}
                onChange={(e) => updateField('sku', e.target.value)}
                placeholder="ST-LED-012"
                className="input-field font-mono uppercase"
              />
              {formErrors.sku && <p className="mt-1 text-xs text-rose-600">{formErrors.sku}</p>}
            </div>

            <div>
              <label className="label-text">Unit *</label>
              <select
                value={form.unit}
                onChange={(e) => updateField('unit', e.target.value)}
                className="input-field"
              >
                {PRODUCT_UNITS.map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="label-text">Product Name *</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => updateField('name', e.target.value)}
                placeholder="e.g. LED Bulb 12W Warm White"
                className="input-field"
              />
              {formErrors.name && (
                <p className="mt-1 text-xs text-rose-600">{formErrors.name}</p>
              )}
            </div>

            <div>
              <label className="label-text">Selling Price (INR) *</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.sellingPrice}
                onChange={(e) => updateField('sellingPrice', e.target.value)}
                placeholder="0.00"
                className="input-field tabular-nums"
              />
              {formErrors.sellingPrice && (
                <p className="mt-1 text-xs text-rose-600">{formErrors.sellingPrice}</p>
              )}
            </div>

            <div>
              <label className="label-text">GST Rate *</label>
              <select
                value={form.gstRate}
                onChange={(e) => updateField('gstRate', Number(e.target.value))}
                className="input-field"
              >
                {GST_RATES.map((rate) => (
                  <option key={rate} value={rate}>
                    {rate}%
                  </option>
                ))}
              </select>
            </div>

            {!editing ? (
              <div>
                <label className="label-text">Opening Stock *</label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={form.openingStock}
                  onChange={(e) => updateField('openingStock', e.target.value)}
                  className="input-field tabular-nums"
                />
                {formErrors.openingStock && (
                  <p className="mt-1 text-xs text-rose-600">{formErrors.openingStock}</p>
                )}
              </div>
            ) : (
              <div>
                <label className="label-text">Current Stock (Read-only)</label>
                <input
                  type="text"
                  value={`${editing.currentStock} ${editing.unit}`}
                  disabled
                  className="input-field tabular-nums"
                />
                <p className="mt-1 text-[11px] text-slate-400">
                  Changes only through order confirmation/cancellation.
                </p>
              </div>
            )}

            <div>
              <label className="label-text">Reorder Level *</label>
              <input
                type="number"
                min="0"
                step="any"
                value={form.reorderLevel}
                onChange={(e) => updateField('reorderLevel', e.target.value)}
                className="input-field tabular-nums"
              />
              {formErrors.reorderLevel && (
                <p className="mt-1 text-xs text-rose-600">{formErrors.reorderLevel}</p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="btn-secondary"
              disabled={saving}
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Product'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Product"
        message={`Are you sure you want to delete "${deleteTarget?.name}" (${deleteTarget?.sku})? Products referenced in sales orders cannot be deleted.`}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
