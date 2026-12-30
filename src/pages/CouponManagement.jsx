import React, { useState, useEffect } from 'react';
import {
  Ticket,
  Plus,
  Pencil,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Save,
  X
} from 'lucide-react';
import {
  fetchAdminCoupons,
  createAdminCoupon,
  updateAdminCoupon,
  deleteAdminCoupon
} from '../services/adminApi';

const EMPTY_FORM = {
  id: null,
  code: '',
  title: '',
  description: '',
  discountType: 'flat',
  discountValue: '',
  minOrderAmount: '',
  maxDiscount: '',
  expiresAt: '',
  isActive: true
};

const formatDateInput = value => {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
};

export default function CouponManagement() {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });

  const showNotice = (type, text) => {
    setStatusMsg({ type, text });
    setTimeout(() => setStatusMsg({ type: '', text: '' }), 4500);
  };

  const loadCoupons = async () => {
    setLoading(true);
    try {
      const data = await fetchAdminCoupons();
      setCoupons(Array.isArray(data) ? data : []);
    } catch (err) {
      showNotice('error', err?.response?.data?.message || err.message || 'Failed to load coupons.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCoupons();
  }, []);

  const resetForm = () => setForm(EMPTY_FORM);

  const handleEdit = coupon => {
    setForm({
      id: coupon._id,
      code: coupon.code || '',
      title: coupon.title || '',
      description: coupon.description || '',
      discountType: coupon.discountType === 'percentage' ? 'percentage' : 'flat',
      discountValue: coupon.discountValue != null ? String(coupon.discountValue) : '',
      minOrderAmount: coupon.minOrderAmount != null ? String(coupon.minOrderAmount) : '',
      maxDiscount: coupon.maxDiscount != null ? String(coupon.maxDiscount) : '',
      expiresAt: formatDateInput(coupon.expiresAt),
      isActive: coupon.isActive !== false
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async e => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        code: form.code.trim().toUpperCase(),
        title: form.title.trim(),
        description: form.description.trim(),
        discountType: form.discountType,
        discountValue: Number(form.discountValue),
        minOrderAmount: form.minOrderAmount === '' ? 0 : Number(form.minOrderAmount),
        maxDiscount:
          form.discountType === 'percentage' && form.maxDiscount !== ''
            ? Number(form.maxDiscount)
            : null,
        expiresAt: form.expiresAt || null,
        isActive: Boolean(form.isActive)
      };

      if (form.id) {
        await updateAdminCoupon(form.id, payload);
        showNotice('success', `Coupon ${payload.code} updated successfully.`);
      } else {
        await createAdminCoupon(payload);
        showNotice('success', `Coupon ${payload.code} created successfully.`);
      }
      resetForm();
      await loadCoupons();
    } catch (err) {
      showNotice('error', err?.response?.data?.message || err.message || 'Failed to save coupon.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async coupon => {
    try {
      await updateAdminCoupon(coupon._id, {
        ...coupon,
        isActive: !coupon.isActive
      });
      showNotice(
        'success',
        `Coupon ${coupon.code} ${!coupon.isActive ? 'activated' : 'deactivated'}.`
      );
      await loadCoupons();
    } catch (err) {
      showNotice('error', err?.response?.data?.message || 'Failed to update coupon status.');
    }
  };

  const handleDelete = async coupon => {
    if (!window.confirm(`Delete coupon "${coupon.code}"?`)) return;
    try {
      await deleteAdminCoupon(coupon._id);
      if (form.id === coupon._id) resetForm();
      showNotice('success', `Coupon ${coupon.code} deleted.`);
      await loadCoupons();
    } catch (err) {
      showNotice('error', err?.response?.data?.message || 'Failed to delete coupon.');
    }
  };

  const isExpired = coupon =>
    coupon?.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now();

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A] flex items-center gap-2.5">
            <Ticket className="w-6 h-6 text-[#16A34A]" />
            <span>Coupons Management</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Create and manage price-based discount coupons. Coupons apply only for logged-in/registered users.
          </p>
        </div>
      </div>

      {/* Status Notice */}
      {statusMsg.text && (
        <div
          className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border text-sm font-medium ${
            statusMsg.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {statusMsg.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Create / Edit Coupon Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs space-y-4"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="text-base font-bold text-[#0F172A] flex items-center gap-2">
            {form.id ? (
              <>
                <Pencil className="w-4 h-4 text-[#16A34A]" />
                <span>Edit Coupon ({form.code})</span>
              </>
            ) : (
              <>
                <Plus className="w-4 h-4 text-[#16A34A]" />
                <span>Create Price-Based Coupon</span>
              </>
            )}
          </h2>
          {form.id && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-medium text-slate-500 hover:text-slate-800 flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Coupon Code *
            </label>
            <input
              type="text"
              required
              value={form.code}
              onChange={e => setForm(prev => ({ ...prev, code: e.target.value.toUpperCase() }))}
              placeholder="e.g. SAVE200"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono uppercase focus:outline-none focus:border-[#16A34A]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Discount Type *
            </label>
            <select
              value={form.discountType}
              onChange={e => setForm(prev => ({ ...prev, discountType: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:border-[#16A34A]"
            >
              <option value="flat">Flat Amount (₹)</option>
              <option value="percentage">Percentage (%)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Discount Value ({form.discountType === 'percentage' ? '%' : '₹'}) *
            </label>
            <input
              type="number"
              required
              min="1"
              max={form.discountType === 'percentage' ? '100' : undefined}
              step="any"
              value={form.discountValue}
              onChange={e => setForm(prev => ({ ...prev, discountValue: e.target.value }))}
              placeholder={form.discountType === 'percentage' ? 'e.g. 10' : 'e.g. 200'}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-[#16A34A]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Minimum Order Price (₹) *
            </label>
            <input
              type="number"
              required
              min="0"
              step="any"
              value={form.minOrderAmount}
              onChange={e => setForm(prev => ({ ...prev, minOrderAmount: e.target.value }))}
              placeholder="e.g. 1500"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-[#16A34A]"
            />
          </div>

          {form.discountType === 'percentage' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Max Discount Cap (₹)
              </label>
              <input
                type="number"
                min="1"
                step="any"
                value={form.maxDiscount}
                onChange={e => setForm(prev => ({ ...prev, maxDiscount: e.target.value }))}
                placeholder="Optional (e.g. 1000)"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-[#16A34A]"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Title (Short Label)
            </label>
            <input
              type="text"
              value={form.title}
              onChange={e => setForm(prev => ({ ...prev, title: e.target.value }))}
              placeholder="e.g. Save ₹200 on ₹1,500+"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-[#16A34A]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Expiry Date (Optional)
            </label>
            <input
              type="date"
              value={form.expiresAt}
              onChange={e => setForm(prev => ({ ...prev, expiresAt: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-[#16A34A]"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-1">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Description
            </label>
            <input
              type="text"
              value={form.description}
              onChange={e => setForm(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Shown to users in cart"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-[#16A34A]"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
          <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={e => setForm(prev => ({ ...prev, isActive: e.target.checked }))}
              className="w-4 h-4 accent-[#16A34A] rounded"
            />
            <span>Active (visible & usable in cart)</span>
          </label>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{form.id ? 'Update Coupon' : 'Create Coupon'}</span>
          </button>
        </div>
      </form>

      {/* Coupons List */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-base font-bold text-[#0F172A]">
            All Coupons ({coupons.length})
          </h2>
        </div>

        {loading ? (
          <div className="py-12 flex items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 className="w-5 h-5 animate-spin text-[#16A34A]" />
            <span>Loading coupons...</span>
          </div>
        ) : coupons.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500 px-4">
            <Ticket className="w-9 h-9 text-slate-300 mx-auto mb-2" />
            <p className="font-semibold text-slate-700">No coupons yet</p>
            <p className="mt-1">Create your first price-based coupon using the form above.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3 font-semibold">Code</th>
                  <th className="px-5 py-3 font-semibold">Discount</th>
                  <th className="px-5 py-3 font-semibold">Min Order Price</th>
                  <th className="px-5 py-3 font-semibold">Expiry</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {coupons.map(coupon => {
                  const expired = isExpired(coupon);
                  return (
                    <tr key={coupon._id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <span className="inline-block font-mono font-bold text-xs px-2.5 py-1 rounded-md bg-emerald-50 text-[#15803D] border border-emerald-200">
                          {coupon.code}
                        </span>
                        {(coupon.title || coupon.description) && (
                          <p className="text-xs text-slate-500 mt-1 max-w-[240px] truncate">
                            {coupon.title || coupon.description}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-[#0F172A]">
                        {coupon.discountType === 'percentage'
                          ? `${coupon.discountValue}% off${coupon.maxDiscount ? ` (up to ₹${Number(coupon.maxDiscount).toLocaleString('en-IN')})` : ''}`
                          : `₹${Number(coupon.discountValue).toLocaleString('en-IN')} off`}
                      </td>
                      <td className="px-5 py-3.5 text-slate-700 font-medium">
                        ₹{Number(coupon.minOrderAmount || 0).toLocaleString('en-IN')}+
                      </td>
                      <td className="px-5 py-3.5 text-slate-600 text-xs">
                        {coupon.expiresAt
                          ? new Date(coupon.expiresAt).toLocaleDateString('en-IN')
                          : 'No expiry'}
                      </td>
                      <td className="px-5 py-3.5">
                        <button
                          type="button"
                          onClick={() => handleToggleActive(coupon)}
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                            expired
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : coupon.isActive
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                                : 'bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200'
                          }`}
                        >
                          {expired ? 'Expired' : coupon.isActive ? 'Active' : 'Inactive'}
                        </button>
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleEdit(coupon)}
                          className="p-2 text-slate-500 hover:text-[#16A34A] hover:bg-emerald-50 rounded-lg cursor-pointer transition-colors"
                          title="Edit coupon"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(coupon)}
                          className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer transition-colors ml-1"
                          title="Delete coupon"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
