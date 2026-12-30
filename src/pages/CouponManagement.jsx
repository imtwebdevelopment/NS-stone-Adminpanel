import React, { useState, useEffect, useMemo } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Ticket,
  Plus,
  RefreshCw,
  CheckCircle2,
  Users,
  TrendingUp,
  Search,
  Copy,
  Check,
  Calendar,
  History,
  Pencil,
  Trash2,
  AlertCircle,
  Loader2,
  X,
  Percent
} from 'lucide-react';
import {
  fetchAdminCoupons,
  createAdminCoupon,
  updateAdminCoupon,
  deleteAdminCoupon,
  fetchAdminCouponUsage
} from '../services/adminApi';
import Topbar from '../components/layout/Topbar';

const toLocalDateTimeInput = value => {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const getDefaultStartInput = () => toLocalDateTimeInput(new Date());

const getDefaultExpiryInput = () => {
  const d = new Date();
  d.setDate(d.getDate() + 30);
  d.setHours(23, 59, 0, 0);
  return toLocalDateTimeInput(d);
};

const formatDateTimeIST = value => {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  const formatted = d.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
  return `${formatted} IST`;
};

const getEmptyForm = () => ({
  id: null,
  title: '',
  code: '',
  discountType: 'percentage',
  discountValue: '',
  minOrderAmount: '0',
  maxDiscount: '',
  startsAt: getDefaultStartInput(),
  expiresAt: getDefaultExpiryInput(),
  usageLimit: '100',
  perCustomerLimit: '1',
  isActive: true,
  description: ''
});

const getCouponStatus = coupon => {
  const now = Date.now();
  if (coupon?.expiresAt && new Date(coupon.expiresAt).getTime() < now) return 'expired';
  if (!coupon?.isActive) return 'inactive';
  if (coupon?.startsAt && new Date(coupon.startsAt).getTime() > now) return 'scheduled';
  return 'active';
};

export default function CouponManagement() {
  const { toggleMobileMenu } = useOutletContext() || {};
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [copiedCode, setCopiedCode] = useState('');
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });

  // Create/Edit Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(getEmptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // Usage History Modal State
  const [usageCoupon, setUsageCoupon] = useState(null);
  const [usageOrders, setUsageOrders] = useState([]);
  const [usageLoading, setUsageLoading] = useState(false);

  const showNotice = (type, text) => {
    setStatusMsg({ type, text });
    setTimeout(() => setStatusMsg({ type: '', text: '' }), 4500);
  };

  const loadCoupons = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const data = await fetchAdminCoupons();
      setCoupons(Array.isArray(data) ? data : []);
    } catch (err) {
      showNotice('error', err?.response?.data?.message || err.message || 'Failed to load coupons.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadCoupons();
  }, []);

  // Close modals on Escape key
  useEffect(() => {
    const onKeyDown = e => {
      if (e.key === 'Escape') {
        if (modalOpen) setModalOpen(false);
        if (usageCoupon) setUsageCoupon(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalOpen, usageCoupon]);

  const stats = useMemo(() => {
    const totalCoupons = coupons.length;
    const activeCoupons = coupons.filter(c => getCouponStatus(c) === 'active').length;
    const totalRedemptions = coupons.reduce((sum, c) => sum + (Number(c.usedCount) || 0), 0);
    const totalDiscountGiven = coupons.reduce((sum, c) => sum + (Number(c.totalSaved) || 0), 0);
    return { totalCoupons, activeCoupons, totalRedemptions, totalDiscountGiven };
  }, [coupons]);

  const filteredCoupons = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return coupons.filter(coupon => {
      const status = getCouponStatus(coupon);
      if (statusFilter === 'active' && status !== 'active') return false;
      if (statusFilter === 'inactive' && status !== 'inactive') return false;
      if (statusFilter === 'expired' && status !== 'expired') return false;

      if (!q) return true;
      return (
        String(coupon.title || '').toLowerCase().includes(q) ||
        String(coupon.code || '').toLowerCase().includes(q) ||
        String(coupon.description || '').toLowerCase().includes(q)
      );
    });
  }, [coupons, searchQuery, statusFilter]);

  const openCreateModal = () => {
    setForm(getEmptyForm());
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = coupon => {
    setForm({
      id: coupon._id,
      title: coupon.title || '',
      code: coupon.code || '',
      discountType: coupon.discountType === 'percentage' ? 'percentage' : 'flat',
      discountValue: coupon.discountValue != null ? String(coupon.discountValue) : '',
      minOrderAmount: coupon.minOrderAmount != null ? String(coupon.minOrderAmount) : '0',
      maxDiscount: coupon.maxDiscount != null ? String(coupon.maxDiscount) : '',
      startsAt: toLocalDateTimeInput(coupon.startsAt),
      expiresAt: toLocalDateTimeInput(coupon.expiresAt),
      usageLimit: coupon.usageLimit != null ? String(coupon.usageLimit) : '',
      perCustomerLimit: coupon.perCustomerLimit != null ? String(coupon.perCustomerLimit) : '',
      isActive: coupon.isActive !== false,
      description: coupon.description || ''
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleCopyCode = async code => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(prev => (prev === code ? '' : prev)), 1800);
    } catch {}
  };

  const handleSubmit = async e => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        code: form.code.trim().toUpperCase(),
        discountType: form.discountType,
        discountValue: Number(form.discountValue),
        minOrderAmount: form.minOrderAmount === '' ? 0 : Number(form.minOrderAmount),
        maxDiscount:
          form.discountType === 'percentage' && form.maxDiscount !== ''
            ? Number(form.maxDiscount)
            : null,
        startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : null,
        expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : null,
        usageLimit: form.usageLimit !== '' ? Number(form.usageLimit) : null,
        perCustomerLimit: form.perCustomerLimit !== '' ? Number(form.perCustomerLimit) : null,
        isActive: Boolean(form.isActive),
        description: form.description.trim()
      };

      if (form.id) {
        await updateAdminCoupon(form.id, payload);
        showNotice('success', `Coupon ${payload.code} updated successfully.`);
      } else {
        await createAdminCoupon(payload);
        showNotice('success', `Coupon ${payload.code} created successfully.`);
      }
      setModalOpen(false);
      await loadCoupons(true);
    } catch (err) {
      setFormError(err?.response?.data?.message || err.message || 'Failed to save coupon.');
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
      await loadCoupons(true);
    } catch (err) {
      showNotice('error', err?.response?.data?.message || 'Failed to update coupon status.');
    }
  };

  const handleDelete = async coupon => {
    if (!window.confirm(`Delete coupon "${coupon.code}"?`)) return;
    try {
      await deleteAdminCoupon(coupon._id);
      showNotice('success', `Coupon ${coupon.code} deleted.`);
      await loadCoupons(true);
    } catch (err) {
      showNotice('error', err?.response?.data?.message || 'Failed to delete coupon.');
    }
  };

  const openUsageModal = async coupon => {
    setUsageCoupon(coupon);
    setUsageOrders([]);
    setUsageLoading(true);
    try {
      const orders = await fetchAdminCouponUsage(coupon.code);
      setUsageOrders(Array.isArray(orders) ? orders : []);
    } catch {
      setUsageOrders([]);
    } finally {
      setUsageLoading(false);
    }
  };

  const filterTabs = [
    { key: 'all', label: 'All' },
    { key: 'active', label: 'Active' },
    { key: 'inactive', label: 'Inactive' },
    { key: 'expired', label: 'Expired' }
  ];

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <Topbar
        title="Coupon Management"
        subtitle="Create and manage price-based discount coupons for logged-in customers"
        onMenuClick={toggleMobileMenu}
      />

      <main className="min-w-0 p-3.5 sm:p-6 lg:p-8 space-y-5 sm:space-y-6 flex-1 max-w-7xl w-full mx-auto">
        {/* Action Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-[#E2E8F0] shadow-2xs">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] text-[#16A34A] flex items-center justify-center shrink-0">
              <Ticket className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-[#0F172A] leading-tight truncate">
                Price-Based Coupon Management
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 truncate">
                Global cart-subtotal discount coupons available across all customer locations.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
            <button
              type="button"
              onClick={openCreateModal}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 h-[40px] px-4 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-[13px] font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.2]" />
              <span>Create Coupon</span>
            </button>
            <button
              type="button"
              onClick={() => loadCoupons(true)}
              disabled={refreshing}
              title="Refresh coupons"
              aria-label="Refresh coupons"
              className="w-[40px] h-[40px] rounded-lg bg-white hover:bg-slate-50 border border-[#E2E8F0] text-slate-600 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-60 shrink-0"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Notice Banner */}
        {statusMsg.text && (
          <div
            className={`flex items-center gap-2.5 px-4 py-3 rounded-lg border text-xs sm:text-sm font-medium ${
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

        {/* 4 KPI Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-5 shadow-2xs flex flex-col justify-between">
            <div className="flex items-start justify-between gap-2">
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Total Coupons
              </span>
              <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#F0FDF4] text-[#16A34A] border border-[#BBF7D0]/60 flex items-center justify-center shrink-0">
                <Ticket className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </span>
            </div>
            <p className="text-xl sm:text-2xl font-bold text-[#0F172A] mt-2.5 sm:mt-3 leading-none">
              {stats.totalCoupons.toLocaleString('en-IN')}
            </p>
            <p className="text-[11px] sm:text-xs text-slate-500 mt-1.5 sm:mt-2">Configured offers</p>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-5 shadow-2xs flex flex-col justify-between">
            <div className="flex items-start justify-between gap-2">
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Active Coupons
              </span>
              <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-200/70 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </span>
            </div>
            <p className="text-xl sm:text-2xl font-bold text-[#0F172A] mt-2.5 sm:mt-3 leading-none">
              {stats.activeCoupons.toLocaleString('en-IN')}
            </p>
            <p className="text-[11px] sm:text-xs text-slate-500 mt-1.5 sm:mt-2">Live in customer cart</p>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-5 shadow-2xs flex flex-col justify-between">
            <div className="flex items-start justify-between gap-2">
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Total Redemptions
              </span>
              <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-blue-50 text-blue-600 border border-blue-200/70 flex items-center justify-center shrink-0">
                <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </span>
            </div>
            <p className="text-xl sm:text-2xl font-bold text-[#0F172A] mt-2.5 sm:mt-3 leading-none">
              {stats.totalRedemptions.toLocaleString('en-IN')}
            </p>
            <p className="text-[11px] sm:text-xs text-slate-500 mt-1.5 sm:mt-2">Orders using coupons</p>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-5 shadow-2xs flex flex-col justify-between">
            <div className="flex items-start justify-between gap-2">
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Total Discount Given
              </span>
              <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-amber-50 text-amber-600 border border-amber-200/70 flex items-center justify-center shrink-0">
                <TrendingUp className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </span>
            </div>
            <p className="text-xl sm:text-2xl font-bold text-[#0F172A] mt-2.5 sm:mt-3 leading-none">
              ₹{stats.totalDiscountGiven.toLocaleString('en-IN')}
            </p>
            <p className="text-[11px] sm:text-xs text-slate-500 mt-1.5 sm:mt-2">Across applied orders</p>
          </div>
        </div>

        {/* Search & Status Filter Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative w-full sm:max-w-sm">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search by coupon name, code, or description..."
              className="w-full h-[42px] pl-10 pr-4 bg-white border border-[#E2E8F0] rounded-lg text-sm text-[#1E293B] placeholder-[#94A3B8] focus:outline-none focus:border-[#16A34A] focus:ring-1 focus:ring-[#16A34A] transition-colors"
            />
          </div>

          <div className="inline-flex items-center p-1 bg-white border border-[#E2E8F0] rounded-lg shadow-2xs overflow-x-auto max-w-full self-start sm:self-auto">
            {filterTabs.map(tab => {
              const active = statusFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#16A34A] text-white shadow-2xs'
                      : 'text-slate-600 hover:text-[#0F172A] hover:bg-slate-50'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Coupons List / Table */}
        <div className="bg-white border border-[#E2E8F0] rounded-xl shadow-2xs overflow-hidden">
          {loading ? (
            <div className="py-16 flex items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 className="w-5 h-5 animate-spin text-[#16A34A]" />
              <span>Loading coupons...</span>
            </div>
          ) : filteredCoupons.length === 0 ? (
            <div className="py-16 text-center px-4">
              <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                <Ticket className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-[#0F172A]">
                {coupons.length === 0 ? 'No coupons created yet' : 'No matching coupons found'}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {coupons.length === 0
                  ? 'Click "+ Create Coupon" above to set up your first price-based offer.'
                  : 'Try adjusting your search or filter selection.'}
              </p>
            </div>
          ) : (
            <>
              {/* Mobile Card View (< md) */}
              <div className="md:hidden divide-y divide-slate-100">
                {filteredCoupons.map(coupon => {
                  const status = getCouponStatus(coupon);
                  const startText = formatDateTimeIST(coupon.startsAt);
                  const expiryText = formatDateTimeIST(coupon.expiresAt);
                  const usedCount = Number(coupon.usedCount) || 0;
                  const totalSaved = Number(coupon.totalSaved) || 0;

                  return (
                    <div key={coupon._id} className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-bold text-sm text-[#0F172A] leading-snug">
                            {coupon.title || (coupon.discountType === 'percentage' ? 'Percentage Discount' : 'Flat Discount')}
                          </p>
                          <button
                            type="button"
                            onClick={() => handleCopyCode(coupon.code)}
                            className="mt-1 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border border-dashed border-[#86EFAC] bg-[#F0FDF4] text-[#15803D] font-mono font-bold text-xs cursor-pointer"
                          >
                            <span>{coupon.code}</span>
                            {copiedCode === coupon.code ? (
                              <Check className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <Copy className="w-3 h-3 opacity-70" />
                            )}
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => status !== 'expired' && handleToggleActive(coupon)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border shrink-0 ${
                            status === 'active'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : status === 'scheduled'
                                ? 'bg-blue-50 text-blue-700 border-blue-200'
                                : status === 'expired'
                                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                                  : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          <span className="capitalize">{status}</span>
                        </button>
                      </div>

                      {coupon.description && (
                        <p className="text-xs text-slate-500 leading-relaxed line-clamp-2">
                          {coupon.description}
                        </p>
                      )}

                      <div className="grid grid-cols-2 gap-2.5 text-xs bg-slate-50 rounded-lg p-3 border border-slate-100">
                        <div>
                          <span className="text-[10px] uppercase font-semibold text-slate-400 block">Discount</span>
                          <span className="font-bold text-[#15803D]">
                            {coupon.discountType === 'percentage'
                              ? `${coupon.discountValue}% OFF`
                              : `₹${Number(coupon.discountValue).toLocaleString('en-IN')} OFF`}
                          </span>
                          {coupon.discountType === 'percentage' && coupon.maxDiscount != null && (
                            <span className="block text-[10.5px] text-slate-500">
                              Max: ₹{Number(coupon.maxDiscount).toLocaleString('en-IN')}
                            </span>
                          )}
                        </div>
                        <div>
                          <span className="text-[10px] uppercase font-semibold text-slate-400 block">Min. Purchase</span>
                          <span className="font-bold text-[#0F172A]">
                            ₹{Number(coupon.minOrderAmount || 0).toLocaleString('en-IN')}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] uppercase font-semibold text-slate-400 block">Usage</span>
                          <span className="font-semibold text-[#0F172A]">
                            {usedCount} / {coupon.usageLimit != null ? coupon.usageLimit : '∞'} used
                          </span>
                          <span className="block text-[10.5px] text-amber-600 font-semibold">
                            Saved: ₹{totalSaved.toLocaleString('en-IN')}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] uppercase font-semibold text-slate-400 block">Validity</span>
                          <span className="block text-[10.5px] text-slate-600">
                            {startText || 'Immediate'}
                          </span>
                          <span className="block text-[10.5px] text-slate-500">
                            → {expiryText || 'No expiry'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => openUsageModal(coupon)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
                        >
                          <History className="w-3.5 h-3.5" />
                          <span>Usage</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(coupon)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] text-[#15803D] text-xs font-semibold cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(coupon)}
                          className="p-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 cursor-pointer"
                          aria-label="Delete coupon"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table View (>= md) */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm min-w-[920px]">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-500 bg-slate-50/70">
                      <th className="px-5 py-3.5">Coupon &amp; Code</th>
                      <th className="px-4 py-3.5">Discount</th>
                      <th className="px-4 py-3.5">Min. Purchase</th>
                      <th className="px-4 py-3.5">Validity</th>
                      <th className="px-4 py-3.5">Usage &amp; Limits</th>
                      <th className="px-4 py-3.5">Status</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredCoupons.map(coupon => {
                      const status = getCouponStatus(coupon);
                      const startText = formatDateTimeIST(coupon.startsAt);
                      const expiryText = formatDateTimeIST(coupon.expiresAt);
                      const usedCount = Number(coupon.usedCount) || 0;
                      const totalSaved = Number(coupon.totalSaved) || 0;

                      return (
                        <tr key={coupon._id} className="hover:bg-slate-50/60 align-top transition-colors">
                          {/* Coupon & Code */}
                          <td className="px-5 py-4 max-w-[300px]">
                            <p className="font-bold text-[#0F172A] leading-snug">
                              {coupon.title || (coupon.discountType === 'percentage' ? 'Percentage Discount' : 'Flat Discount')}
                            </p>
                            <button
                              type="button"
                              onClick={() => handleCopyCode(coupon.code)}
                              title="Click to copy code"
                              className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-dashed border-[#86EFAC] bg-[#F0FDF4] hover:bg-[#DCFCE7] text-[#15803D] font-mono font-bold text-xs cursor-pointer transition-colors"
                            >
                              <span>{coupon.code}</span>
                              {copiedCode === coupon.code ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5 opacity-70" />
                              )}
                            </button>
                            {coupon.description && (
                              <p className="mt-1.5 text-xs text-slate-500 leading-relaxed line-clamp-2">
                                {coupon.description}
                              </p>
                            )}
                          </td>

                          {/* Discount */}
                          <td className="px-4 py-4 whitespace-nowrap">
                            <div className="flex items-center gap-1 text-[#15803D] font-bold text-sm">
                              <Percent className="w-3.5 h-3.5 shrink-0" />
                              <span>
                                {coupon.discountType === 'percentage'
                                  ? `${coupon.discountValue}% OFF`
                                  : `₹${Number(coupon.discountValue).toLocaleString('en-IN')} OFF`}
                              </span>
                            </div>
                            {coupon.discountType === 'percentage' && coupon.maxDiscount != null && (
                              <p className="text-xs text-slate-500 mt-1">
                                Max Discount: ₹{Number(coupon.maxDiscount).toLocaleString('en-IN')}
                              </p>
                            )}
                          </td>

                          {/* Min. Purchase */}
                          <td className="px-4 py-4 whitespace-nowrap font-bold text-[#0F172A]">
                            ₹{Number(coupon.minOrderAmount || 0).toLocaleString('en-IN')}
                          </td>

                          {/* Validity */}
                          <td className="px-4 py-4 text-xs text-slate-600 space-y-1 min-w-[180px]">
                            <div className="flex items-start gap-1.5">
                              <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                              <div>
                                <p className="font-semibold text-slate-700">
                                  Start: {startText || 'Immediate'}
                                </p>
                                <p className="text-slate-500 mt-0.5">
                                  Expiry: {expiryText || 'No expiry'}
                                </p>
                              </div>
                            </div>
                          </td>

                          {/* Usage & Limits */}
                          <td className="px-4 py-4 whitespace-nowrap text-xs">
                            <p className="font-bold text-[#0F172A]">
                              {usedCount} / {coupon.usageLimit != null ? coupon.usageLimit : '∞'} used
                            </p>
                            <p className="text-slate-500 mt-0.5">
                              {coupon.perCustomerLimit != null
                                ? `${coupon.perCustomerLimit} per customer`
                                : 'Unlimited per customer'}
                            </p>
                            <p className="text-amber-600 font-semibold mt-0.5">
                              Saved: ₹{totalSaved.toLocaleString('en-IN')}
                            </p>
                          </td>

                          {/* Status */}
                          <td className="px-4 py-4 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => status !== 'expired' && handleToggleActive(coupon)}
                              title={status === 'expired' ? 'Coupon expired' : 'Click to toggle active/inactive'}
                              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                                status === 'active'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 cursor-pointer'
                                  : status === 'scheduled'
                                    ? 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100 cursor-pointer'
                                    : status === 'expired'
                                      ? 'bg-amber-50 text-amber-700 border-amber-200 cursor-default'
                                      : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200 cursor-pointer'
                              }`}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span className="capitalize">{status}</span>
                            </button>
                          </td>

                          {/* Actions */}
                          <td className="px-5 py-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openUsageModal(coupon)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold cursor-pointer transition-colors"
                                title="View usage history"
                              >
                                <History className="w-3.5 h-3.5" />
                                <span>Usage</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditModal(coupon)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F0FDF4] hover:bg-[#DCFCE7] border border-[#BBF7D0] text-[#15803D] text-xs font-semibold cursor-pointer transition-colors"
                                title="Edit coupon"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(coupon)}
                                className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 cursor-pointer transition-colors"
                                title="Delete coupon"
                                aria-label="Delete coupon"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </main>

      {/* Create / Edit Coupon Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label={form.id ? 'Edit Price-Based Coupon' : 'Create Price-Based Coupon'}
        >
          <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-start justify-between gap-3 shrink-0">
              <div>
                <h2 className="text-lg font-bold text-[#0F172A] flex items-center gap-2">
                  <Ticket className="w-5 h-5 text-[#16A34A]" />
                  <span>{form.id ? 'Edit Price-Based Coupon' : 'Create Price-Based Coupon'}</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Applies across all locations based on total product subtotal.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer transition-colors"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form Body */}
            <form onSubmit={handleSubmit} className="overflow-y-auto flex-1">
              <div className="px-6 py-5 space-y-4">
                {formError && (
                  <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Coupon Name */}
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                      Coupon Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.title}
                      onChange={e => setForm(prev => ({ ...prev, title: e.target.value }))}
                      placeholder="e.g. Mega Shopping Offer"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-[#0F172A] placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#16A34A] transition-colors"
                    />
                  </div>

                  {/* Coupon Code */}
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                      Coupon Code *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.code}
                      onChange={e => setForm(prev => ({ ...prev, code: e.target.value.toUpperCase() }))}
                      placeholder="e.g. MEGA20"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono uppercase text-[#0F172A] placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#16A34A] transition-colors"
                    />
                  </div>

                  {/* Discount Type */}
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                      Discount Type *
                    </label>
                    <select
                      value={form.discountType}
                      onChange={e => setForm(prev => ({ ...prev, discountType: e.target.value }))}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-[#0F172A] focus:bg-white focus:outline-none focus:border-[#16A34A] transition-colors"
                    >
                      <option value="percentage">Percentage (%)</option>
                      <option value="flat">Flat Amount (₹)</option>
                    </select>
                  </div>

                  {/* Discount Value */}
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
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
                      placeholder={form.discountType === 'percentage' ? 'e.g. 20' : 'e.g. 500'}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-[#0F172A] placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#16A34A] transition-colors"
                    />
                  </div>

                  {/* Minimum Purchase Amount */}
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                      Minimum Purchase Amount (₹) *
                    </label>
                    <input
                      type="number"
                      required
                      min="0"
                      step="any"
                      value={form.minOrderAmount}
                      onChange={e => setForm(prev => ({ ...prev, minOrderAmount: e.target.value }))}
                      placeholder="0"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-[#0F172A] placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#16A34A] transition-colors"
                    />
                  </div>

                  {/* Maximum Discount Amount */}
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                      Maximum Discount Amount (₹)
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="any"
                      disabled={form.discountType !== 'percentage'}
                      value={form.discountType === 'percentage' ? form.maxDiscount : ''}
                      onChange={e => setForm(prev => ({ ...prev, maxDiscount: e.target.value }))}
                      placeholder={form.discountType === 'percentage' ? 'Optional cap e.g. 2000' : 'Applies to % coupons only'}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-[#0F172A] placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#16A34A] transition-colors disabled:opacity-50"
                    />
                  </div>

                  {/* Start Date & Time */}
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                      Start Date &amp; Time (IST)
                    </label>
                    <input
                      type="datetime-local"
                      value={form.startsAt}
                      onChange={e => setForm(prev => ({ ...prev, startsAt: e.target.value }))}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-[#0F172A] focus:bg-white focus:outline-none focus:border-[#16A34A] transition-colors"
                    />
                  </div>

                  {/* Expiry Date & Time */}
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                      Expiry Date &amp; Time (IST)
                    </label>
                    <input
                      type="datetime-local"
                      value={form.expiresAt}
                      onChange={e => setForm(prev => ({ ...prev, expiresAt: e.target.value }))}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-[#0F172A] focus:bg-white focus:outline-none focus:border-[#16A34A] transition-colors"
                    />
                  </div>

                  {/* Total Usage Limit */}
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                      Total Usage Limit
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={form.usageLimit}
                      onChange={e => setForm(prev => ({ ...prev, usageLimit: e.target.value }))}
                      placeholder="e.g. 100"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-[#0F172A] placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#16A34A] transition-colors"
                    />
                  </div>

                  {/* Per Customer Limit */}
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                      Per Customer Limit
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={form.perCustomerLimit}
                      onChange={e => setForm(prev => ({ ...prev, perCustomerLimit: e.target.value }))}
                      placeholder="e.g. 1"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-[#0F172A] placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#16A34A] transition-colors"
                    />
                  </div>

                  {/* Status */}
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                      Status *
                    </label>
                    <select
                      value={form.isActive ? 'Active' : 'Inactive'}
                      onChange={e => setForm(prev => ({ ...prev, isActive: e.target.value === 'Active' }))}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-[#0F172A] focus:bg-white focus:outline-none focus:border-[#16A34A] transition-colors"
                    >
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Description (Optional)
                  </label>
                  <textarea
                    rows={3}
                    value={form.description}
                    onChange={e => setForm(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Describe this offer for customers..."
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-[#0F172A] placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#16A34A] transition-colors resize-y"
                  />
                </div>
              </div>

              {/* Modal Footer */}
              <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/70 flex items-center justify-end gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-sm font-semibold cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold cursor-pointer transition-colors disabled:opacity-60"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{form.id ? 'Update Coupon' : 'Create Coupon'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Coupon Usage History Modal */}
      {usageCoupon && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="Coupon Usage History"
        >
          <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden max-h-[85vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-[#0F172A] flex items-center gap-2">
                  <History className="w-5 h-5 text-[#16A34A]" />
                  <span>Usage History — {usageCoupon.code}</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {Number(usageCoupon.usedCount || 0)} redemptions · ₹{Number(usageCoupon.totalSaved || 0).toLocaleString('en-IN')} total discount saved
                </p>
              </div>
              <button
                type="button"
                onClick={() => setUsageCoupon(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                aria-label="Close usage modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1">
              {usageLoading ? (
                <div className="py-12 flex items-center justify-center gap-2 text-sm text-slate-500">
                  <Loader2 className="w-5 h-5 animate-spin text-[#16A34A]" />
                  <span>Loading usage history...</span>
                </div>
              ) : usageOrders.length === 0 ? (
                <div className="py-12 text-center text-sm text-slate-500">
                  No orders have used <strong className="font-mono">{usageCoupon.code}</strong> yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider">
                        <th className="py-2.5 pr-3 font-semibold">Order</th>
                        <th className="py-2.5 px-3 font-semibold">Customer</th>
                        <th className="py-2.5 px-3 font-semibold">Date</th>
                        <th className="py-2.5 px-3 font-semibold">Discount</th>
                        <th className="py-2.5 pl-3 font-semibold text-right">Order Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {usageOrders.map(order => (
                        <tr key={order._id}>
                          <td className="py-3 pr-3 font-mono font-bold text-[#0F172A]">
                            {order.orderNumber}
                          </td>
                          <td className="py-3 px-3 text-slate-700">
                            {order.customerName}
                          </td>
                          <td className="py-3 px-3 text-slate-500 whitespace-nowrap">
                            {order.createdAt ? new Date(order.createdAt).toLocaleDateString('en-IN') : '—'}
                          </td>
                          <td className="py-3 px-3 font-bold text-emerald-700 whitespace-nowrap">
                            -₹{Number(order.discountAmount || 0).toLocaleString('en-IN')}
                          </td>
                          <td className="py-3 pl-3 font-semibold text-[#0F172A] text-right whitespace-nowrap">
                            ₹{Number(order.totalPrice || 0).toLocaleString('en-IN')}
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
    </div>
  );
}
