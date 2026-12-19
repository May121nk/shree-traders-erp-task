import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { fetchCustomers } from '../api/customer.api';
import { fetchProducts } from '../api/product.api';
import { createOrder, fetchOrderById, updateOrder } from '../api/order.api';
import { getApiErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { calculateOrderPreview } from '../utils/taxPreview';
import { formatCurrency, toDateInputValue } from '../utils/format';
import PageHeader from '../components/PageHeader';
import { ErrorState, LoadingState } from '../components/StateViews';

function emptyLine() {
  return {
    product: '',
    quantity: 1,
    rate: '',
    gstRate: 0,
    unit: '',
    currentStock: null,
  };
}

export default function OrderFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [customerId, setCustomerId] = useState('');
  const [orderDate, setOrderDate] = useState(toDateInputValue());
  const [notes, setNotes] = useState('');
  const [lines, setLines] = useState([emptyLine()]);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;

    async function init() {
      setLoading(true);
      setLoadError('');
      try {
        const [custRes, prodRes] = await Promise.all([
          fetchCustomers({ page: 1, limit: 200 }),
          fetchProducts({ page: 1, limit: 200 }),
        ]);

        if (!active) return;
        setCustomers(custRes.customers);
        setProducts(prodRes.products);

        if (isEdit) {
          const order = await fetchOrderById(id);
          if (!active) return;
          if (order.status !== 'draft') {
            setLoadError(`Only draft orders can be edited. This order is "${order.status}".`);
            return;
          }
          setCustomerId(String(order.customer));
          setOrderDate(toDateInputValue(order.orderDate));
          setNotes(order.notes || '');
          const productMap = new Map(prodRes.products.map((p) => [p._id, p]));
          setLines(
            order.items.map((item) => {
              const pId = String(item.product?._id || item.product);
              const prod = productMap.get(pId);
              return {
                product: pId,
                quantity: item.quantity,
                rate: item.rate,
                gstRate: item.gstRate,
                unit: item.unit,
                currentStock: prod ? prod.currentStock : item.product?.currentStock ?? null,
              };
            })
          );
        }
      } catch (err) {
        if (active) setLoadError(getApiErrorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    }

    init();
    return () => {
      active = false;
    };
  }, [id, isEdit]);

  const productMap = useMemo(
    () => new Map(products.map((p) => [p._id, p])),
    [products]
  );

  const selectedCustomer = useMemo(
    () => customers.find((c) => c._id === customerId) || null,
    [customers, customerId]
  );

  const preview = useMemo(
    () => calculateOrderPreview(lines, selectedCustomer?.stateCode),
    [lines, selectedCustomer]
  );

  const combinedQtyByProduct = useMemo(() => {
    const map = new Map();
    lines.forEach((line) => {
      if (!line.product) return;
      const qty = Number(line.quantity) || 0;
      map.set(line.product, Number(((map.get(line.product) || 0) + qty).toFixed(3)));
    });
    return map;
  }, [lines]);

  const productRowCount = useMemo(() => {
    const map = new Map();
    lines.forEach((line) => {
      if (!line.product) return;
      map.set(line.product, (map.get(line.product) || 0) + 1);
    });
    return map;
  }, [lines]);

  function handleProductChange(index, productId) {
    const product = productMap.get(productId);
    setLines((prev) =>
      prev.map((line, idx) =>
        idx === index
          ? {
              ...line,
              product: productId,
              rate: product ? product.sellingPrice : '',
              gstRate: product ? product.gstRate : 0,
              unit: product ? product.unit : '',
              currentStock: product ? product.currentStock : null,
            }
          : line
      )
    );
  }

  function handleLineChange(index, field, value) {
    setLines((prev) =>
      prev.map((line, idx) => (idx === index ? { ...line, [field]: value } : line))
    );
  }

  function addLine() {
    setLines((prev) => [...prev, emptyLine()]);
  }

  function removeLine(index) {
    setLines((prev) => (prev.length === 1 ? prev : prev.filter((_, idx) => idx !== index)));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');

    if (!customerId) {
      setFormError('Please select a customer.');
      return;
    }

    const validItems = [];
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      if (!line.product) {
        setFormError(`Select a product for row ${i + 1}.`);
        return;
      }
      if (!line.quantity || Number(line.quantity) <= 0) {
        setFormError(`Quantity must be greater than zero on row ${i + 1}.`);
        return;
      }
      if (line.rate === '' || Number(line.rate) < 0) {
        setFormError(`Enter a valid rate on row ${i + 1}.`);
        return;
      }
      validItems.push({
        product: line.product,
        quantity: Number(line.quantity),
        rate: Number(line.rate),
      });
    }

    setSaving(true);
    try {
      const payload = {
        customer: customerId,
        orderDate,
        notes: notes.trim(),
        items: validItems,
      };
      const saved = isEdit
        ? await updateOrder(id, payload)
        : await createOrder(payload);
      showToast(
        isEdit
          ? `Draft ${saved.orderNumber} updated.`
          : `Draft ${saved.orderNumber} created.`
      );
      navigate(`/orders/${saved._id}`);
    } catch (err) {
      setFormError(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingState label="Preparing order form..." />;
  if (loadError) {
    return (
      <ErrorState
        message={loadError}
        onRetry={() => navigate(isEdit ? `/orders/${id}` : '/orders')}
      />
    );
  }

  return (
    <div>
      <PageHeader
        title={isEdit ? 'Edit Draft Order' : 'New Sales Order'}
        subtitle="Totals and GST splits are recalculated authoritatively by the server on save"
        actions={
          <Link to={isEdit ? `/orders/${id}` : '/orders'} className="btn-secondary">
            <ArrowLeft className="h-4 w-4" />
            Back
          </Link>
        }
      />

      <form onSubmit={handleSubmit} className="space-y-6">
        {formError && (
          <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        {/* Order Header */}
        <section className="card p-5">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">Order Details</h2>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="md:col-span-2">
              <label className="label-text">Customer *</label>
              <select
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
                className="input-field"
                required
              >
                <option value="">Select a customer...</option>
                {customers.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name} — {c.state} ({c.gstin})
                  </option>
                ))}
              </select>

              {selectedCustomer && (
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-medium ${
                      preview.isIntraState
                        ? 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200'
                        : 'bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200'
                    }`}
                  >
                    {preview.isIntraState
                      ? 'Intra-state (MP) → CGST + SGST'
                      : `Inter-state (${selectedCustomer.state}) → IGST`}
                  </span>
                  <span className="font-mono text-slate-500">
                    GSTIN: {selectedCustomer.gstin}
                  </span>
                </div>
              )}
            </div>

            <div>
              <label className="label-text">Order Date *</label>
              <input
                type="date"
                value={orderDate}
                onChange={(e) => setOrderDate(e.target.value)}
                className="input-field"
                required
              />
            </div>
          </div>
        </section>

        {/* Line Items */}
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
            <h2 className="text-sm font-semibold text-slate-900">Line Items</h2>
            <button type="button" onClick={addLine} className="btn-secondary py-1.5 text-xs">
              <Plus className="h-3.5 w-3.5" />
              Add Item
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="bg-slate-50 text-xs font-medium text-slate-500">
                <tr>
                  <th className="w-12 px-3 py-2.5 text-center">S.No.</th>
                  <th className="w-[32%] px-4 py-2.5">Product</th>
                  <th className="w-[12%] px-3 py-2.5 text-right">Qty</th>
                  <th className="w-[13%] px-3 py-2.5 text-right">Rate (INR)</th>
                  <th className="w-[9%] px-3 py-2.5 text-right">GST %</th>
                  <th className="w-[12%] px-3 py-2.5 text-right">Tax</th>
                  <th className="w-[13%] px-3 py-2.5 text-right">Line Total</th>
                  <th className="w-[5%] px-3 py-2.5" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {lines.map((line, index) => {
                  const calc = preview.lines[index];
                  const combinedQty = line.product
                    ? combinedQtyByProduct.get(line.product) || 0
                    : 0;
                  const isDuplicate = line.product && (productRowCount.get(line.product) || 0) > 1;
                  const overStock =
                    line.currentStock !== null && combinedQty > Number(line.currentStock);

                  return (
                    <tr key={index} className="align-top">
                      <td className="tabular-nums px-3 py-5 text-center text-xs text-slate-500">
                        {index + 1}
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={line.product}
                          onChange={(e) => handleProductChange(index, e.target.value)}
                          className="input-field"
                        >
                          <option value="">Select product...</option>
                          {products.map((p) => (
                            <option key={p._id} value={p._id}>
                              {p.name} ({p.sku}) — Stock: {p.currentStock} {p.unit}
                            </option>
                          ))}
                        </select>
                        {line.currentStock !== null && (
                          <p
                            className={`mt-1 text-[11px] ${
                              overStock ? 'font-medium text-amber-700' : 'text-slate-400'
                            }`}
                          >
                            Available: {line.currentStock} {line.unit}
                            {isDuplicate ? ` · Combined across rows: ${combinedQty} ${line.unit}` : ''}
                            {overStock ? ' — exceeds current stock (confirm will block)' : ''}
                          </p>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <input
                          type="number"
                          min="0.001"
                          step="any"
                          value={line.quantity}
                          onChange={(e) => handleLineChange(index, 'quantity', e.target.value)}
                          className="input-field tabular-nums text-right"
                        />
                      </td>
                      <td className="px-3 py-3">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={line.rate}
                          onChange={(e) => handleLineChange(index, 'rate', e.target.value)}
                          className="input-field tabular-nums text-right"
                        />
                      </td>
                      <td className="tabular-nums px-3 py-5 text-right text-slate-600">
                        {line.product ? `${line.gstRate}%` : '-'}
                      </td>
                      <td className="tabular-nums px-3 py-5 text-right text-slate-600">
                        {formatCurrency(calc.taxAmount)}
                      </td>
                      <td className="tabular-nums px-3 py-5 text-right font-semibold text-slate-900">
                        {formatCurrency(calc.lineTotal)}
                      </td>
                      <td className="px-3 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => removeLine(index)}
                          disabled={lines.length === 1}
                          className="mt-1 rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
                          title="Remove row"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Notes & Totals */}
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="card p-5 lg:col-span-2">
            <label className="label-text">Order Notes (Optional)</label>
            <textarea
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Transport instructions, delivery window, PO reference..."
              className="input-field"
              maxLength={500}
            />
          </div>

          <div className="card p-5">
            <h3 className="mb-3 text-sm font-semibold text-slate-900">Order Summary</h3>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <dt>Taxable Subtotal</dt>
                <dd className="tabular-nums font-medium text-slate-900">
                  {formatCurrency(preview.subtotal)}
                </dd>
              </div>
              {preview.isIntraState ? (
                <>
                  <div className="flex justify-between text-slate-600">
                    <dt>CGST</dt>
                    <dd className="tabular-nums">{formatCurrency(preview.cgstTotal)}</dd>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <dt>SGST</dt>
                    <dd className="tabular-nums">{formatCurrency(preview.sgstTotal)}</dd>
                  </div>
                </>
              ) : (
                <div className="flex justify-between text-slate-600">
                  <dt>IGST</dt>
                  <dd className="tabular-nums">{formatCurrency(preview.igstTotal)}</dd>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-200 pt-2.5 text-base font-semibold text-slate-900">
                <dt>Grand Total</dt>
                <dd className="tabular-nums">{formatCurrency(preview.grandTotal)}</dd>
              </div>
            </dl>

            <div className="mt-5 flex flex-col gap-2">
              <button type="submit" disabled={saving} className="btn-primary w-full py-2.5">
                {saving
                  ? 'Saving...'
                  : isEdit
                  ? 'Update Draft Order'
                  : 'Save as Draft'}
              </button>
              <Link
                to={isEdit ? `/orders/${id}` : '/orders'}
                className="btn-secondary w-full"
              >
                Cancel
              </Link>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
