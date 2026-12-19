import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import {
  createCustomer,
  deleteCustomer,
  fetchCustomers,
  updateCustomer,
} from '../api/customer.api';
import { getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { INDIAN_STATES, getStateCode } from '../constants/indianStates';
import { validateCustomerForm } from '../utils/validation';
import PageHeader from '../components/PageHeader';
import Pagination from '../components/Pagination';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';

const EMPTY_FORM = {
  name: '',
  phone: '',
  email: '',
  billingAddress: '',
  state: 'Madhya Pradesh',
  gstin: '',
};

export default function CustomersPage() {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();

  const [customers, setCustomers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [stateFilter, setStateFilter] = useState('');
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

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchCustomers({
        page,
        limit: 10,
        search: search || undefined,
        state: stateFilter || undefined,
      });
      setCustomers(res.customers);
      setPagination(res.pagination);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, search, stateFilter]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormErrors({});
    setModalOpen(true);
  }

  function openEdit(customer) {
    setEditing(customer);
    setForm({
      name: customer.name,
      phone: customer.phone,
      email: customer.email || '',
      billingAddress: customer.billingAddress,
      state: customer.state,
      gstin: customer.gstin,
    });
    setFormErrors({});
    setModalOpen(true);
  }

  function updateField(field, value) {
    setForm((prev) => ({
      ...prev,
      [field]: field === 'gstin' ? value.toUpperCase() : value,
    }));
    if (formErrors[field]) {
      setFormErrors((prev) => ({ ...prev, [field]: '' }));
    }
  }

  async function handleSave(e) {
    e.preventDefault();
    const errs = validateCustomerForm(form);
    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        billingAddress: form.billingAddress.trim(),
        gstin: form.gstin.trim().toUpperCase(),
      };
      if (editing) {
        await updateCustomer(editing._id, payload);
        showToast('Customer updated successfully.');
      } else {
        await createCustomer(payload);
        showToast('Customer added successfully.');
      }
      setModalOpen(false);
      loadCustomers();
    } catch (err) {
      const details = err?.response?.data?.details;
      if (Array.isArray(details)) {
        const mapped = {};
        details.forEach((d) => {
          if (d.field) mapped[d.field] = d.message;
        });
        setFormErrors(mapped);
      }
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteCustomer(deleteTarget._id);
      showToast(`Deleted "${deleteTarget.name}".`);
      setDeleteTarget(null);
      if (customers.length === 1 && page > 1) {
        setPage((p) => p - 1);
      } else {
        loadCustomers();
      }
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setDeleting(false);
    }
  }

  const expectedCode = getStateCode(form.state);

  return (
    <div>
      <PageHeader
        title="Customers"
        subtitle="Manage retail buyers, billing addresses, and GSTIN details"
        actions={
          <button type="button" onClick={openCreate} className="btn-primary">
            <Plus className="h-4 w-4" />
            Add Customer
          </button>
        }
      />

      <div className="print-only mb-4 border-b border-slate-300 pb-2">
        <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">
          Shree Traders
        </p>
        <h2 className="text-lg font-bold text-slate-900">Customer Directory</h2>
      </div>

      <div className="card overflow-hidden">
        <div className="no-print flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by customer name, phone, or GSTIN..."
              className="input-field pl-9"
            />
          </div>
          <select
            value={stateFilter}
            onChange={(e) => {
              setPage(1);
              setStateFilter(e.target.value);
            }}
            className="input-field sm:w-56"
          >
            <option value="">All States</option>
            {INDIAN_STATES.map((s) => (
              <option key={s.code} value={s.name}>
                {s.name} ({s.code})
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <LoadingState label="Loading customers..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadCustomers} />
        ) : customers.length === 0 ? (
          <EmptyState
            title="No customers found"
            description={
              search || stateFilter
                ? 'Try clearing your search or state filter.'
                : 'Add your first wholesale buyer to start creating orders.'
            }
            action={
              !search && !stateFilter ? (
                <button type="button" onClick={openCreate} className="btn-primary">
                  Add Customer
                </button>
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
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Phone / Email</th>
                    <th className="px-4 py-3">State</th>
                    <th className="px-4 py-3">GSTIN</th>
                    <th className="no-print px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {customers.map((customer, idx) => (
                    <tr key={customer._id} className="hover:bg-slate-50/80">
                      <td className="tabular-nums px-4 py-3 text-center text-xs text-slate-500">
                        {((pagination?.page || 1) - 1) * (pagination?.limit || 10) + idx + 1}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">{customer.name}</p>
                        <p className="max-w-xs truncate text-xs text-slate-500">
                          {customer.billingAddress}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="tabular-nums text-slate-800">{customer.phone}</p>
                        <p className="text-xs text-slate-500">{customer.email || '-'}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-slate-700">{customer.state}</span>
                        <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                          {customer.stateCode}
                        </span>
                      </td>
                      <td className="tabular-nums px-4 py-3 font-mono text-xs text-slate-800">
                        {customer.gstin}
                      </td>
                      <td className="no-print px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(customer)}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-brand-600"
                            title="Edit customer"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(customer)}
                              className="rounded-md p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                              title="Delete customer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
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

      {/* Add/Edit Customer Modal */}
      <Modal
        open={modalOpen}
        title={editing ? 'Edit Customer' : 'Add Customer'}
        onClose={() => setModalOpen(false)}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label-text">Business / Customer Name *</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => updateField('name', e.target.value)}
                placeholder="e.g. Narmada Hardware & Paints"
                className="input-field"
              />
              {formErrors.name && (
                <p className="mt-1 text-xs text-rose-600">{formErrors.name}</p>
              )}
            </div>

            <div>
              <label className="label-text">Phone Number *</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => updateField('phone', e.target.value)}
                placeholder="9826011223"
                className="input-field"
              />
              {formErrors.phone && (
                <p className="mt-1 text-xs text-rose-600">{formErrors.phone}</p>
              )}
            </div>

            <div>
              <label className="label-text">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => updateField('email', e.target.value)}
                placeholder="accounts@buyer.in"
                className="input-field"
              />
              {formErrors.email && (
                <p className="mt-1 text-xs text-rose-600">{formErrors.email}</p>
              )}
            </div>

            <div>
              <label className="label-text">State *</label>
              <select
                value={form.state}
                onChange={(e) => updateField('state', e.target.value)}
                className="input-field"
              >
                {INDIAN_STATES.map((s) => (
                  <option key={s.code} value={s.name}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </select>
              {formErrors.state && (
                <p className="mt-1 text-xs text-rose-600">{formErrors.state}</p>
              )}
            </div>

            <div>
              <label className="label-text">
                GSTIN *{' '}
                {expectedCode && (
                  <span className="font-normal text-slate-400">
                    (starts with {expectedCode})
                  </span>
                )}
              </label>
              <input
                type="text"
                maxLength={15}
                value={form.gstin}
                onChange={(e) => updateField('gstin', e.target.value)}
                placeholder={`${expectedCode || '23'}AADCN4512K1Z8`}
                className="input-field font-mono uppercase"
              />
              {formErrors.gstin && (
                <p className="mt-1 text-xs text-rose-600">{formErrors.gstin}</p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label className="label-text">Billing Address *</label>
              <textarea
                rows={3}
                value={form.billingAddress}
                onChange={(e) => updateField('billingAddress', e.target.value)}
                placeholder="Full billing address including city and PIN code"
                className="input-field"
              />
              {formErrors.billingAddress && (
                <p className="mt-1 text-xs text-rose-600">{formErrors.billingAddress}</p>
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
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Customer'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Customer"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? Customers with existing sales orders cannot be deleted.`}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
