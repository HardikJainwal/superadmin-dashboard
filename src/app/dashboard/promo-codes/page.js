'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Ticket, RefreshCw, Search, Pencil, Trash2, Power, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PromoCodeAPI } from '@/lib/promocode';

const TABS = [
  { id: 'all', label: 'All Promo Codes' },
  { id: 'create', label: 'Create Promo Code' },
  // Add more tabs here as new APIs come
];

const COUNTRIES = ['IN', 'US'];

const getErrorMessage = (err, fallback) =>
  err?.response?.data?.message || err?.message || fallback;

const formatDate = (d) =>
  d
    ? new Date(d).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '—';

const formatDiscount = (p) =>
  p.discountType === 'percent' ? `${p.discountAmount}%` : `${p.discountAmount} flat`;

function Pill({ children, className = '' }) {
  return (
    <span
      className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${className}`}
    >
      {children}
    </span>
  );
}

// ─── Shared form helpers ────────────────────────────────────────────────────

// datetime-local wants "YYYY-MM-DDTHH:mm" in local time
const toLocalInputValue = (date = new Date()) => {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
};

const getInitialForm = () => ({
  code: '',
  discountType: 'percent',
  discountAmount: '',
  minimumAmount: '0',
  usage_limit: '',
  valid_from: toLocalInputValue(),
  valid_to: '',
  is_active: true,
  country_usage: [],
  visibility: 'public',
  description: '',
});

// Existing promo (from API) -> form state
const promoToForm = (p) => ({
  code: p.code ?? '',
  discountType: p.discountType ?? 'percent',
  discountAmount: p.discountAmount != null ? String(p.discountAmount) : '',
  minimumAmount: p.minimumAmount != null ? String(p.minimumAmount) : '0',
  usage_limit: p.usage_limit != null ? String(p.usage_limit) : '',
  valid_from: p.valid_from ? toLocalInputValue(new Date(p.valid_from)) : '',
  valid_to: p.valid_to ? toLocalInputValue(new Date(p.valid_to)) : '',
  is_active: !!p.is_active,
  country_usage: p.country_usage || [],
  visibility: p.visibility ?? 'public',
  description: p.description ?? '',
});

function Field({ label, hint, error, children }) {
  return (
    <div className="space-y-1">
      <label className="text-sm font-medium">{label}</label>
      {children}
      {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}

const inputClass =
  'h-9 w-full rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-indigo-500/30 disabled:cursor-not-allowed disabled:opacity-60';

// ─── Shared form: used by Create tab and Edit modal ─────────────────────────
// onSubmit(payload) must return a success message string, or throw on failure.

function PromoForm({ mode, initialValues, onSubmit, onCancel }) {
  const isEdit = mode === 'edit';
  const [form, setForm] = useState(() => initialValues || getInitialForm());
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const setField = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setFieldErrors((e) => ({ ...e, [key]: undefined }));
  };

  const toggleCountry = (country) => {
    setForm((f) => ({
      ...f,
      country_usage: f.country_usage.includes(country)
        ? f.country_usage.filter((c) => c !== country)
        : [...f.country_usage, country],
    }));
    setFieldErrors((e) => ({ ...e, country_usage: undefined }));
  };

  const validate = () => {
    const errs = {};
    const amount = Number(form.discountAmount);
    const minAmount = Number(form.minimumAmount);

    if (!form.code.trim()) errs.code = 'Code is required';

    if (form.discountAmount === '' || Number.isNaN(amount) || amount <= 0) {
      errs.discountAmount = 'Enter amount greater than 0';
    } else if (form.discountType === 'percent' && amount > 100) {
      errs.discountAmount = 'Percent cannot be more than 100';
    }

    if (form.minimumAmount === '' || Number.isNaN(minAmount) || minAmount < 0) {
      errs.minimumAmount = 'Enter 0 or more';
    }

    if (form.usage_limit !== '') {
      const limit = Number(form.usage_limit);
      if (!Number.isInteger(limit) || limit < 1) {
        errs.usage_limit = 'Enter whole number, 1 or more (or leave empty)';
      }
    }

    if (!form.valid_from) errs.valid_from = 'Valid from is required';

    if (form.valid_from && form.valid_to) {
      if (new Date(form.valid_to) <= new Date(form.valid_from)) {
        errs.valid_to = 'Must be after valid from';
      }
    }

    if (form.country_usage.length === 0) {
      errs.country_usage = 'Pick at least one country';
    }

    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!validate()) return;

    const payload = {
      code: form.code.trim(),
      discountType: form.discountType,
      discountAmount: Number(form.discountAmount),
      minimumAmount: Number(form.minimumAmount),
      usage_limit: form.usage_limit === '' ? null : Number(form.usage_limit),
      valid_from: new Date(form.valid_from).toISOString(),
      valid_to: form.valid_to ? new Date(form.valid_to).toISOString() : null,
      is_active: form.is_active,
      country_usage: form.country_usage,
      visibility: form.visibility,
      description: form.description.trim(),
    };

    setSubmitting(true);
    try {
      const message = await onSubmit(payload);
      if (!isEdit) {
        setSuccess(message || 'Promo code created');
        setForm(getInitialForm());
        setFieldErrors({});
      }
    } catch (err) {
      setError(
        getErrorMessage(err, isEdit ? 'Failed to update promo code' : 'Failed to create promo code')
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-3xl space-y-5">
      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {success}
        </div>
      )}

      <div className="grid gap-4 rounded-lg border bg-background p-5 sm:grid-cols-2">
        <Field label="Code" error={fieldErrors.code}>
          <input
            value={form.code}
            onChange={(e) => setField('code', e.target.value)}
            placeholder="e.g. WELCOME10"
            className={`${inputClass} font-mono`}
          />
        </Field>

        <Field label="Visibility" hint="Private codes are hidden from public lists">
          <select
            value={form.visibility}
            onChange={(e) => setField('visibility', e.target.value)}
            className={inputClass}
          >
            <option value="public">Public</option>
            <option value="private">Private</option>
          </select>
        </Field>

        <Field label="Discount Type">
          <select
            value={form.discountType}
            onChange={(e) => setField('discountType', e.target.value)}
            className={inputClass}
          >
            <option value="percent">Percent (%)</option>
            <option value="fixed">Fixed amount</option>
          </select>
        </Field>

        <Field
          label={form.discountType === 'percent' ? 'Discount (%)' : 'Discount Amount'}
          error={fieldErrors.discountAmount}
        >
          <input
            type="number"
            min="0"
            step="any"
            value={form.discountAmount}
            onChange={(e) => setField('discountAmount', e.target.value)}
            placeholder={form.discountType === 'percent' ? '10' : '100'}
            className={inputClass}
          />
        </Field>

        <Field
          label="Minimum Amount"
          hint="Min cart value to use code. 0 = no minimum"
          error={fieldErrors.minimumAmount}
        >
          <input
            type="number"
            min="0"
            step="any"
            value={form.minimumAmount}
            onChange={(e) => setField('minimumAmount', e.target.value)}
            className={inputClass}
          />
        </Field>

        <Field
          label="Usage Limit"
          hint="Empty = unlimited"
          error={fieldErrors.usage_limit}
        >
          <input
            type="number"
            min="1"
            step="1"
            value={form.usage_limit}
            onChange={(e) => setField('usage_limit', e.target.value)}
            placeholder="Unlimited"
            className={inputClass}
          />
        </Field>

        <Field
          label="Valid From"
          hint={isEdit ? 'Cannot be changed after creation' : undefined}
          error={fieldErrors.valid_from}
        >
          <input
            type="datetime-local"
            value={form.valid_from}
            onChange={(e) => setField('valid_from', e.target.value)}
            disabled={isEdit}
            className={inputClass}
          />
        </Field>

        <Field label="Valid To" hint="Empty = never expires" error={fieldErrors.valid_to}>
          <input
            type="datetime-local"
            value={form.valid_to}
            onChange={(e) => setField('valid_to', e.target.value)}
            className={inputClass}
          />
        </Field>

        {isEdit && (
          <div className="sm:col-span-2">
            <Field label="Description">
              <input
                value={form.description}
                onChange={(e) => setField('description', e.target.value)}
                placeholder="e.g. New Year promotional discount"
                className={inputClass}
              />
            </Field>
          </div>
        )}

        <div className="sm:col-span-2">
          <Field label="Countries" error={fieldErrors.country_usage}>
            <div className="flex flex-wrap gap-2">
              {COUNTRIES.map((country) => {
                const checked = form.country_usage.includes(country);
                return (
                  <button
                    type="button"
                    key={country}
                    onClick={() => toggleCountry(country)}
                    className={`rounded-md border px-4 py-1.5 text-sm font-medium transition-colors ${
                      checked
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                        : 'text-muted-foreground hover:bg-muted/50'
                    }`}
                  >
                    {country}
                  </button>
                );
              })}
            </div>
          </Field>
        </div>

        <div className="sm:col-span-2">
          <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setField('is_active', e.target.checked)}
              className="h-4 w-4 accent-indigo-600"
            />
            Active
          </label>
        </div>
      </div>

      <div className="flex gap-2">
        <Button type="submit" disabled={submitting}>
          {submitting
            ? isEdit
              ? 'Saving...'
              : 'Creating...'
            : isEdit
            ? 'Save Changes'
            : 'Create Promo Code'}
        </Button>
        {isEdit ? (
          <Button type="button" variant="outline" disabled={submitting} onClick={onCancel}>
            Cancel
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            disabled={submitting}
            onClick={() => {
              setForm(getInitialForm());
              setFieldErrors({});
              setError('');
              setSuccess('');
            }}
          >
            Reset
          </Button>
        )}
      </div>
    </form>
  );
}

// ─── Edit modal ─────────────────────────────────────────────────────────────

function EditPromoModal({ promo, onClose, onUpdated }) {
  const handleSubmit = async (payload) => {
    const res = await PromoCodeAPI.update(promo.id, payload);
    onUpdated?.();
    onClose();
    return res?.message || 'Promo code updated';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="my-8 w-full max-w-3xl rounded-lg bg-background p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">
            Edit Promo Code <span className="font-mono">{promo.code}</span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-muted-foreground hover:bg-muted"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <PromoForm
          mode="edit"
          initialValues={promoToForm(promo)}
          onSubmit={handleSubmit}
          onCancel={onClose}
        />
      </div>
    </div>
  );
}

// ─── Tab: All promo codes ───────────────────────────────────────────────────

function AllPromoCodes() {
  const [codes, setCodes] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [visibility, setVisibility] = useState('all');
  const [actingId, setActingId] = useState(null);
  const [editing, setEditing] = useState(null);

  const fetchCodes = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await PromoCodeAPI.list({ page, limit });
      setCodes(res?.data?.promoCodes || []);
      setPagination(res?.data?.pagination || null);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to fetch promo codes'));
    } finally {
      setLoading(false);
    }
  }, [page, limit]);

  useEffect(() => {
    fetchCodes();
  }, [fetchCodes]);

  const handleToggleActive = async (c) => {
    setActingId(c.id);
    setError('');
    try {
      if (c.is_active) {
        await PromoCodeAPI.deactivate(c.id);
      } else {
        await PromoCodeAPI.activate(c.id);
      }
      await fetchCodes();
    } catch (err) {
      setError(
        getErrorMessage(err, `Failed to ${c.is_active ? 'deactivate' : 'activate'} promo code`)
      );
    } finally {
      setActingId(null);
    }
  };

  const handleDelete = async (c) => {
    if (!window.confirm(`Delete promo code "${c.code}"? This cannot be undone.`)) return;

    setActingId(c.id);
    setError('');
    try {
      await PromoCodeAPI.remove(c.id);
      // last row on a later page gone -> step back, effect refetches
      if (codes.length === 1 && page > 1) {
        setPage((p) => p - 1);
      } else {
        await fetchCodes();
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to delete promo code'));
    } finally {
      setActingId(null);
    }
  };

  const filtered = useMemo(() => {
    return codes.filter((c) => {
      if (search && !c.code.toLowerCase().includes(search.trim().toLowerCase())) {
        return false;
      }
      if (status === 'active' && !c.is_active) return false;
      if (status === 'inactive' && c.is_active) return false;
      if (visibility !== 'all' && c.visibility !== visibility) return false;
      return true;
    });
  }, [codes, search, status, visibility]);

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search code..."
            className="h-9 w-56 rounded-md border bg-background pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-indigo-500/30"
          />
        </div>

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="h-9 rounded-md border bg-background px-3 text-sm"
        >
          <option value="all">All status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>

        <select
          value={visibility}
          onChange={(e) => setVisibility(e.target.value)}
          className="h-9 rounded-md border bg-background px-3 text-sm"
        >
          <option value="all">All visibility</option>
          <option value="public">Public</option>
          <option value="private">Private</option>
        </select>

        <Button
          variant="outline"
          size="sm"
          onClick={fetchCodes}
          disabled={loading}
          className="ml-auto"
        >
          <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto rounded-lg border bg-background">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Discount</th>
              <th className="px-4 py-3">Min Amount</th>
              <th className="px-4 py-3">Usage</th>
              <th className="px-4 py-3">Countries</th>
              <th className="px-4 py-3">Visibility</th>
              <th className="px-4 py-3">Valid From</th>
              <th className="px-4 py-3">Valid To</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={10} className="px-4 py-10 text-center text-muted-foreground">
                  Loading...
                </td>
              </tr>
            )}

            {!loading && filtered.length === 0 && (
              <tr>
                <td colSpan={10} className="px-4 py-10 text-center text-muted-foreground">
                  No promo codes found
                </td>
              </tr>
            )}

            {!loading &&
              filtered.map((c) => {
                const busy = actingId === c.id;
                return (
                  <tr key={c.id} className="border-t hover:bg-muted/30">
                    <td className="px-4 py-3 font-mono font-semibold">{c.code}</td>
                    <td className="px-4 py-3">{formatDiscount(c)}</td>
                    <td className="px-4 py-3">{c.minimumAmount}</td>
                    <td className="px-4 py-3">
                      {c.used_count} / {c.usage_limit ?? '∞'}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {(c.country_usage || []).map((country) => (
                          <Pill key={country} className="bg-indigo-50 text-indigo-700">
                            {country}
                          </Pill>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Pill
                        className={
                          c.visibility === 'public'
                            ? 'bg-sky-50 text-sky-700'
                            : 'bg-amber-50 text-amber-700'
                        }
                      >
                        {c.visibility}
                      </Pill>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">{formatDate(c.valid_from)}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{formatDate(c.valid_to)}</td>
                    <td className="px-4 py-3">
                      <Pill
                        className={
                          c.is_active
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-gray-100 text-gray-600'
                        }
                      >
                        {c.is_active ? 'Active' : 'Inactive'}
                      </Pill>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={busy}
                          title={c.is_active ? 'Deactivate' : 'Activate'}
                          onClick={() => handleToggleActive(c)}
                          className={c.is_active ? 'text-emerald-600' : 'text-gray-500'}
                        >
                          <Power className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={busy}
                          title="Edit"
                          onClick={() => setEditing(c)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={busy}
                          title="Delete"
                          onClick={() => handleDelete(c)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {pagination && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            Page {pagination.page} of {pagination.totalPages} · {pagination.total} total
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={!pagination.hasPrevPage || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!pagination.hasNextPage || loading}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Edit modal */}
      {editing && (
        <EditPromoModal
          promo={editing}
          onClose={() => setEditing(null)}
          onUpdated={fetchCodes}
        />
      )}
    </div>
  );
}

// ─── Tab: Create promo code ─────────────────────────────────────────────────

function CreatePromoCode({ onCreated }) {
  const handleSubmit = async (payload) => {
    const res = await PromoCodeAPI.create(payload);
    onCreated?.();
    return res?.message || 'Promo code created';
  };

  return <PromoForm mode="create" onSubmit={handleSubmit} />;
}

// ─── Page ───────────────────────────────────────────────────────────────────

export default function PromoCodesPage() {
  const [activeTab, setActiveTab] = useState(TABS[0].id);
  // Bump to remount list tab so it refetches after create
  const [listKey, setListKey] = useState(0);

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
          <Ticket className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-xl font-semibold">Promo Codes</h1>
          <p className="text-sm text-muted-foreground">Manage discount codes</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === tab.id
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === 'all' && <AllPromoCodes key={listKey} />}
      {activeTab === 'create' && (
        <CreatePromoCode onCreated={() => setListKey((k) => k + 1)} />
      )}
    </div>
  );
}