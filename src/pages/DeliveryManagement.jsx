import React, { useState, useEffect, useMemo } from 'react';
import {
  Truck,
  MapPin,
  Plus,
  Pencil,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Search,
  Save,
  Layers
} from 'lucide-react';
import {
  fetchAdminDeliverySettings,
  updateAdminDeliverySettings,
  fetchAdminDeliveryZones,
  createAdminDeliveryZone,
  updateAdminDeliveryZone,
  deleteAdminDeliveryZone,
  fetchAdminPincodes,
  upsertAdminPincode,
  deleteAdminPincode
} from '../services/adminApi';

const EMPTY_PINCODE_FORM = {
  pincode: '',
  city: '',
  state: '',
  zone: '',
  deliveryCharge: '',
  freeDeliveryMinOrder: '',
  estimatedDelivery: 'Delivery in 2–4 days',
  deliveryMessage: '',
  isServiceable: true,
  isActive: true
};

const EMPTY_ZONE_FORM = {
  id: null,
  name: '',
  description: '',
  deliveryCharge: '0',
  freeDeliveryMinOrder: '',
  estimatedDelivery: 'Delivery in 2–4 days',
  isActive: true
};

export default function DeliveryManagement() {
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });

  // Global settings
  const [settingsForm, setSettingsForm] = useState({
    defaultDeliveryCharge: '150',
    freeDeliveryMinOrder: '',
    defaultEstimatedDelivery: 'Delivery in 2–5 days',
    allowUnlistedPincodes: true
  });
  const [savingSettings, setSavingSettings] = useState(false);

  // Delivery zones
  const [zones, setZones] = useState([]);
  const [zoneForm, setZoneForm] = useState(EMPTY_ZONE_FORM);
  const [savingZone, setSavingZone] = useState(false);

  // Pincodes
  const [pincodes, setPincodes] = useState([]);
  const [pincodeForm, setPincodeForm] = useState(EMPTY_PINCODE_FORM);
  const [savingPincode, setSavingPincode] = useState(false);
  const [pincodeSearch, setPincodeSearch] = useState('');

  const showNotice = (type, text) => {
    setStatusMsg({ type, text });
    setTimeout(() => setStatusMsg({ type: '', text: '' }), 4500);
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      const [settingsData, zonesData, pincodesData] = await Promise.all([
        fetchAdminDeliverySettings(),
        fetchAdminDeliveryZones(),
        fetchAdminPincodes()
      ]);
      if (settingsData) {
        setSettingsForm({
          defaultDeliveryCharge: String(settingsData.defaultDeliveryCharge ?? 150),
          freeDeliveryMinOrder:
            settingsData.freeDeliveryMinOrder != null ? String(settingsData.freeDeliveryMinOrder) : '',
          defaultEstimatedDelivery: settingsData.defaultEstimatedDelivery || 'Delivery in 2–5 days',
          allowUnlistedPincodes: settingsData.allowUnlistedPincodes !== false
        });
      }
      setZones(Array.isArray(zonesData) ? zonesData : []);
      setPincodes(Array.isArray(pincodesData) ? pincodesData : []);
    } catch (err) {
      showNotice('error', err?.response?.data?.message || err.message || 'Failed to load delivery settings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleSaveSettings = async e => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await updateAdminDeliverySettings({
        defaultDeliveryCharge: Number(settingsForm.defaultDeliveryCharge) || 0,
        freeDeliveryMinOrder:
          settingsForm.freeDeliveryMinOrder.trim() === ''
            ? null
            : Number(settingsForm.freeDeliveryMinOrder),
        defaultEstimatedDelivery: settingsForm.defaultEstimatedDelivery.trim(),
        allowUnlistedPincodes: Boolean(settingsForm.allowUnlistedPincodes)
      });
      showNotice('success', 'Global delivery settings updated.');
    } catch (err) {
      showNotice('error', err?.response?.data?.message || err.message || 'Failed to update settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveZone = async e => {
    e.preventDefault();
    setSavingZone(true);
    try {
      const payload = {
        name: zoneForm.name.trim(),
        description: zoneForm.description.trim(),
        deliveryCharge: Number(zoneForm.deliveryCharge) || 0,
        freeDeliveryMinOrder:
          zoneForm.freeDeliveryMinOrder.trim() === ''
            ? null
            : Number(zoneForm.freeDeliveryMinOrder),
        estimatedDelivery: zoneForm.estimatedDelivery.trim(),
        isActive: Boolean(zoneForm.isActive)
      };
      if (zoneForm.id) {
        await updateAdminDeliveryZone(zoneForm.id, payload);
        showNotice('success', 'Delivery zone updated.');
      } else {
        await createAdminDeliveryZone(payload);
        showNotice('success', 'Delivery zone created.');
      }
      setZoneForm(EMPTY_ZONE_FORM);
      const updatedZones = await fetchAdminDeliveryZones();
      setZones(Array.isArray(updatedZones) ? updatedZones : []);
    } catch (err) {
      showNotice('error', err?.response?.data?.message || err.message || 'Failed to save delivery zone.');
    } finally {
      setSavingZone(false);
    }
  };

  const handleDeleteZone = async id => {
    if (!window.confirm('Delete this delivery zone? Pincodes assigned to it will fall back to global settings.')) {
      return;
    }
    try {
      await deleteAdminDeliveryZone(id);
      showNotice('success', 'Delivery zone deleted.');
      const [updatedZones, updatedPincodes] = await Promise.all([
        fetchAdminDeliveryZones(),
        fetchAdminPincodes()
      ]);
      setZones(Array.isArray(updatedZones) ? updatedZones : []);
      setPincodes(Array.isArray(updatedPincodes) ? updatedPincodes : []);
    } catch (err) {
      showNotice('error', err?.response?.data?.message || err.message || 'Failed to delete zone.');
    }
  };

  const handleSavePincode = async e => {
    e.preventDefault();
    setSavingPincode(true);
    try {
      await upsertAdminPincode({
        pincode: pincodeForm.pincode.trim(),
        city: pincodeForm.city.trim(),
        state: pincodeForm.state.trim(),
        zone: pincodeForm.zone || null,
        deliveryCharge:
          pincodeForm.deliveryCharge.trim() === '' ? null : Number(pincodeForm.deliveryCharge),
        freeDeliveryMinOrder:
          pincodeForm.freeDeliveryMinOrder.trim() === ''
            ? null
            : Number(pincodeForm.freeDeliveryMinOrder),
        estimatedDelivery: pincodeForm.estimatedDelivery.trim(),
        deliveryMessage: pincodeForm.deliveryMessage.trim(),
        isServiceable: Boolean(pincodeForm.isServiceable),
        isActive: Boolean(pincodeForm.isActive)
      });
      showNotice('success', `Pincode ${pincodeForm.pincode.trim()} saved.`);
      setPincodeForm(EMPTY_PINCODE_FORM);
      const updated = await fetchAdminPincodes();
      setPincodes(Array.isArray(updated) ? updated : []);
    } catch (err) {
      showNotice('error', err?.response?.data?.message || err.message || 'Failed to save pincode.');
    } finally {
      setSavingPincode(false);
    }
  };

  const handleTogglePincodeServiceable = async item => {
    try {
      await upsertAdminPincode({
        pincode: item.pincode,
        city: item.city,
        state: item.state,
        zone: item.zone?._id || item.zone || null,
        deliveryCharge: item.deliveryCharge ?? null,
        freeDeliveryMinOrder: item.freeDeliveryMinOrder ?? null,
        estimatedDelivery: item.estimatedDelivery || 'Delivery in 2–4 days',
        deliveryMessage: item.deliveryMessage || '',
        isServiceable: !item.isServiceable,
        isActive: item.isActive !== false
      });
      const updated = await fetchAdminPincodes();
      setPincodes(Array.isArray(updated) ? updated : []);
      showNotice('success', `Pincode ${item.pincode} ${!item.isServiceable ? 'enabled' : 'disabled'}.`);
    } catch (err) {
      showNotice('error', err?.response?.data?.message || err.message || 'Failed to update pincode status.');
    }
  };

  const handleDeletePincode = async id => {
    if (!window.confirm('Remove this pincode configuration?')) return;
    try {
      await deleteAdminPincode(id);
      const updated = await fetchAdminPincodeList();
      setPincodes(updated);
    } catch (err) {
      showNotice('error', err?.response?.data?.message || err.message || 'Failed to delete pincode.');
    }
  };

  const fetchAdminPincodeList = async () => {
    const updated = await fetchAdminPincodes();
    showNotice('success', 'Pincode removed.');
    return Array.isArray(updated) ? updated : [];
  };

  const filteredPincodes = useMemo(() => {
    const q = pincodeSearch.trim().toLowerCase();
    if (!q) return pincodes;
    return pincodes.filter(p =>
      String(p.pincode || '').toLowerCase().includes(q) ||
      String(p.city || '').toLowerCase().includes(q) ||
      String(p.state || '').toLowerCase().includes(q) ||
      String(p.zone?.name || '').toLowerCase().includes(q)
    );
  }, [pincodes, pincodeSearch]);

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center text-slate-500 gap-2">
        <Loader2 className="w-5 h-5 animate-spin" />
        <span className="text-sm font-medium">Loading delivery configuration...</span>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Truck className="w-6 h-6 text-emerald-700" />
            <span>Delivery &amp; Pincode Management</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Configure global delivery defaults, delivery zones, pincode-level charges, and free-delivery thresholds.
          </p>
        </div>
      </div>

      {statusMsg.text && (
        <div
          className={`p-3.5 rounded-xl border text-xs sm:text-sm flex items-center gap-2 ${
            statusMsg.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {statusMsg.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* 1. Global Delivery Settings */}
      <form onSubmit={handleSaveSettings} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="text-base font-bold text-slate-900">Global Default Delivery Settings</h2>
          <span className="text-xs text-slate-500">Fallback when pincode/zone override is not set</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Default Delivery Charge (₹)
            </label>
            <input
              type="number"
              min="0"
              required
              value={settingsForm.defaultDeliveryCharge}
              onChange={e => setSettingsForm(prev => ({ ...prev, defaultDeliveryCharge: e.target.value }))}
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Free Delivery Min Subtotal (₹) <span className="font-normal text-slate-400">(Optional)</span>
            </label>
            <input
              type="number"
              min="0"
              placeholder="Optional (blank or 0 = disabled)"
              value={settingsForm.freeDeliveryMinOrder}
              onChange={e => setSettingsForm(prev => ({ ...prev, freeDeliveryMinOrder: e.target.value }))}
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Default Estimated Delivery
            </label>
            <input
              type="text"
              value={settingsForm.defaultEstimatedDelivery}
              onChange={e => setSettingsForm(prev => ({ ...prev, defaultEstimatedDelivery: e.target.value }))}
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-slate-900"
            />
          </div>

          <div className="flex items-end pb-2">
            <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={settingsForm.allowUnlistedPincodes}
                onChange={e => setSettingsForm(prev => ({ ...prev, allowUnlistedPincodes: e.target.checked }))}
                className="w-4 h-4 accent-emerald-700"
              />
              <span>Allow unlisted Indian pincodes</span>
            </label>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingSettings}
            className="inline-flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold px-4 py-2 rounded-lg cursor-pointer disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            <span>{savingSettings ? 'Saving...' : 'Save Global Settings'}</span>
          </button>
        </div>
      </form>

      {/* 2. Delivery Zones */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleSaveZone} className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
            <Layers className="w-4 h-4 text-emerald-700" />
            <span>{zoneForm.id ? 'Edit Delivery Zone' : 'Add Delivery Zone'}</span>
          </h2>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Zone Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Bengaluru Local / South India"
                value={zoneForm.name}
                onChange={e => setZoneForm(prev => ({ ...prev, name: e.target.value }))}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-slate-900"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Zone Charge (₹) *</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={zoneForm.deliveryCharge}
                  onChange={e => setZoneForm(prev => ({ ...prev, deliveryCharge: e.target.value }))}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Free Delivery Min (₹) <span className="font-normal text-slate-400">(Optional)</span>
                </label>
                <input
                  type="number"
                  min="0"
                  placeholder="Optional (blank = inherit, 0 = disable)"
                  value={zoneForm.freeDeliveryMinOrder}
                  onChange={e => setZoneForm(prev => ({ ...prev, freeDeliveryMinOrder: e.target.value }))}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Estimated Delivery</label>
              <input
                type="text"
                value={zoneForm.estimatedDelivery}
                onChange={e => setZoneForm(prev => ({ ...prev, estimatedDelivery: e.target.value }))}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
              <input
                type="text"
                value={zoneForm.description}
                onChange={e => setZoneForm(prev => ({ ...prev, description: e.target.value }))}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-slate-900"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={zoneForm.isActive}
                onChange={e => setZoneForm(prev => ({ ...prev, isActive: e.target.checked }))}
                className="w-4 h-4 accent-emerald-700"
              />
              <span>Zone Active</span>
            </label>
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={savingZone}
              className="flex-1 inline-flex items-center justify-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-lg cursor-pointer disabled:opacity-60"
            >
              <Plus className="w-4 h-4" />
              <span>{savingZone ? 'Saving...' : zoneForm.id ? 'Update Zone' : 'Add Zone'}</span>
            </button>
            {zoneForm.id && (
              <button
                type="button"
                onClick={() => setZoneForm(EMPTY_ZONE_FORM)}
                className="px-3 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
          <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3 mb-3">
            Configured Delivery Zones ({zones.length})
          </h2>
          {zones.length === 0 ? (
            <p className="text-xs sm:text-sm text-slate-500 py-6 text-center">
              No delivery zones created yet. Add a zone to group pincodes with shared rates.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">Zone</th>
                    <th className="py-2.5 px-3">Charge</th>
                    <th className="py-2.5 px-3">Free Min</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {zones.map(z => (
                    <tr key={z._id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-slate-900">{z.name}</div>
                        {z.estimatedDelivery && (
                          <div className="text-[11px] text-slate-500">{z.estimatedDelivery}</div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-semibold">₹{Number(z.deliveryCharge || 0)}</td>
                      <td className="py-2.5 px-3 text-slate-600">
                        {z.freeDeliveryMinOrder === 0
                          ? 'Disabled'
                          : z.freeDeliveryMinOrder != null
                            ? `₹${z.freeDeliveryMinOrder}`
                            : 'Global'}
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                            z.isActive !== false ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {z.isActive !== false ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right space-x-1">
                        <button
                          type="button"
                          onClick={() =>
                            setZoneForm({
                              id: z._id,
                              name: z.name || '',
                              description: z.description || '',
                              deliveryCharge: String(z.deliveryCharge ?? 0),
                              freeDeliveryMinOrder:
                                z.freeDeliveryMinOrder != null ? String(z.freeDeliveryMinOrder) : '',
                              estimatedDelivery: z.estimatedDelivery || '',
                              isActive: z.isActive !== false
                            })
                          }
                          className="p-1.5 text-slate-600 hover:text-slate-900 rounded hover:bg-slate-100 cursor-pointer"
                          title="Edit zone"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteZone(z._id)}
                          className="p-1.5 text-rose-600 hover:text-rose-700 rounded hover:bg-rose-50 cursor-pointer"
                          title="Delete zone"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* 3. Pincode Configurations */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-3">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-emerald-700" />
            <span>Pincode Delivery Rules ({pincodes.length})</span>
          </h2>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search pincode, city, zone..."
              value={pincodeSearch}
              onChange={e => setPincodeSearch(e.target.value)}
              className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:border-slate-900"
            />
          </div>
        </div>

        {/* Add / Edit Pincode Form */}
        <form onSubmit={handleSavePincode} className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Pincode *</label>
              <input
                type="text"
                maxLength={6}
                required
                placeholder="6-digit pincode"
                value={pincodeForm.pincode}
                onChange={e => setPincodeForm(prev => ({ ...prev, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) }))}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">City *</label>
              <input
                type="text"
                required
                placeholder="e.g. Bengaluru"
                value={pincodeForm.city}
                onChange={e => setPincodeForm(prev => ({ ...prev, city: e.target.value }))}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">State *</label>
              <input
                type="text"
                required
                placeholder="e.g. Karnataka"
                value={pincodeForm.state}
                onChange={e => setPincodeForm(prev => ({ ...prev, state: e.target.value }))}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Delivery Zone</label>
              <select
                value={pincodeForm.zone}
                onChange={e => setPincodeForm(prev => ({ ...prev, zone: e.target.value }))}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-sm"
              >
                <option value="">None (Use global default)</option>
                {zones.map(z => (
                  <option key={z._id} value={z._id}>
                    {z.name} (₹{z.deliveryCharge})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Pincode Charge Override (₹)</label>
              <input
                type="number"
                min="0"
                placeholder="Inherit zone/global"
                value={pincodeForm.deliveryCharge}
                onChange={e => setPincodeForm(prev => ({ ...prev, deliveryCharge: e.target.value }))}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Free Delivery Min (₹) <span className="font-normal text-slate-400">(Optional)</span>
              </label>
              <input
                type="number"
                min="0"
                placeholder="Optional (blank = inherit, 0 = disable)"
                value={pincodeForm.freeDeliveryMinOrder}
                onChange={e => setPincodeForm(prev => ({ ...prev, freeDeliveryMinOrder: e.target.value }))}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Estimated Delivery *</label>
              <input
                type="text"
                required
                value={pincodeForm.estimatedDelivery}
                onChange={e => setPincodeForm(prev => ({ ...prev, estimatedDelivery: e.target.value }))}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Delivery Message</label>
              <input
                type="text"
                placeholder="Optional note"
                value={pincodeForm.deliveryMessage}
                onChange={e => setPincodeForm(prev => ({ ...prev, deliveryMessage: e.target.value }))}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-4">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pincodeForm.isServiceable}
                  onChange={e => setPincodeForm(prev => ({ ...prev, isServiceable: e.target.checked }))}
                  className="w-4 h-4 accent-emerald-700"
                />
                <span>Serviceable</span>
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pincodeForm.isActive}
                  onChange={e => setPincodeForm(prev => ({ ...prev, isActive: e.target.checked }))}
                  className="w-4 h-4 accent-emerald-700"
                />
                <span>Rule Active</span>
              </label>
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={savingPincode}
                className="inline-flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold px-4 py-2 rounded-lg cursor-pointer disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                <span>{savingPincode ? 'Saving...' : 'Save Pincode'}</span>
              </button>
              {pincodeForm.pincode && (
                <button
                  type="button"
                  onClick={() => setPincodeForm(EMPTY_PINCODE_FORM)}
                  className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        </form>

        {/* Pincode Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3">Pincode</th>
                <th className="py-2.5 px-3">City / State</th>
                <th className="py-2.5 px-3">Zone</th>
                <th className="py-2.5 px-3">Delivery Charge</th>
                <th className="py-2.5 px-3">Free Min</th>
                <th className="py-2.5 px-3">Serviceable</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPincodes.map(p => {
                const effectiveCharge =
                  p.deliveryCharge != null
                    ? `₹${p.deliveryCharge} (Pincode)`
                    : p.zone?.deliveryCharge != null
                      ? `₹${p.zone.deliveryCharge} (Zone)`
                      : `₹${settingsForm.defaultDeliveryCharge} (Default)`;
                return (
                  <tr key={p._id || p.pincode} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-3 font-mono font-bold text-slate-900">{p.pincode}</td>
                    <td className="py-2.5 px-3">
                      <div className="font-medium text-slate-800">{p.city}</div>
                      <div className="text-[11px] text-slate-500">{p.state}</div>
                    </td>
                    <td className="py-2.5 px-3 text-slate-700">{p.zone?.name || '—'}</td>
                    <td className="py-2.5 px-3 font-medium text-slate-800">{effectiveCharge}</td>
                    <td className="py-2.5 px-3 text-slate-600">
                      {p.freeDeliveryMinOrder === 0
                        ? 'Disabled'
                        : p.freeDeliveryMinOrder != null
                          ? `₹${p.freeDeliveryMinOrder}`
                          : p.zone?.freeDeliveryMinOrder === 0
                            ? 'Disabled (Zone)'
                            : p.zone?.freeDeliveryMinOrder != null
                              ? `₹${p.zone.freeDeliveryMinOrder} (Zone)`
                              : 'Global'}
                    </td>
                    <td className="py-2.5 px-3">
                      <button
                        type="button"
                        onClick={() => handleTogglePincodeServiceable(p)}
                        className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                          p.isServiceable
                            ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                        }`}
                      >
                        {p.isServiceable ? 'Serviceable' : 'Disabled'}
                      </button>
                    </td>
                    <td className="py-2.5 px-3 text-right space-x-1">
                      <button
                        type="button"
                        onClick={() =>
                          setPincodeForm({
                            pincode: p.pincode || '',
                            city: p.city || '',
                            state: p.state || '',
                            zone: p.zone?._id || p.zone || '',
                            deliveryCharge: p.deliveryCharge != null ? String(p.deliveryCharge) : '',
                            freeDeliveryMinOrder:
                              p.freeDeliveryMinOrder != null ? String(p.freeDeliveryMinOrder) : '',
                            estimatedDelivery: p.estimatedDelivery || '',
                            deliveryMessage: p.deliveryMessage || '',
                            isServiceable: p.isServiceable !== false,
                            isActive: p.isActive !== false
                          })
                        }
                        className="p-1.5 text-slate-600 hover:text-slate-900 rounded hover:bg-slate-100 cursor-pointer"
                        title="Edit pincode"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      {p._id && (
                        <button
                          type="button"
                          onClick={() => handleDeletePincode(p._id)}
                          className="p-1.5 text-rose-600 hover:text-rose-700 rounded hover:bg-rose-50 cursor-pointer"
                          title="Delete pincode"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
