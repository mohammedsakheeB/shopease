import React, { useState } from 'react';
import { ImagePlus, KeyRound, Plus, RotateCcw, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import AdminLayout from '../../components/admin/AdminLayout';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useSettings } from '../../context/SettingsContext';
import { compressImageToDataUrl } from '../../utils/imageHelpers';

const CURRENCIES = [
  { code: 'INR', symbol: '₹', label: 'INR (₹)' },
  { code: 'USD', symbol: '$', label: 'USD ($)' },
  { code: 'EUR', symbol: '€', label: 'EUR (€)' },
  { code: 'GBP', symbol: '£', label: 'GBP (£)' },
  { code: 'BDT', symbol: '৳', label: 'BDT (৳)' },
];

export default function AdminSettingsPage() {
  const { settings, updateSettings, resetSettings } = useSettings();
  const { accounts, updateAdminPassword, addStaffAccount, removeStaffAccount } = useAdminAuth();

  const [storeName, setStoreName] = useState(settings.storeName);
  const [tagline, setTagline] = useState(settings.tagline);
  const [notice, setNotice] = useState(settings.notice);
  const [logoUri, setLogoUri] = useState(settings.logoUri);
  const [phone, setPhone] = useState(settings.phone);
  const [email, setEmail] = useState(settings.email);
  const [storeHours, setStoreHours] = useState(settings.storeHours);
  const [address, setAddress] = useState(settings.address);
  const [deliveryFee, setDeliveryFee] = useState(String(settings.deliveryFee));
  const [freeDeliveryThreshold, setFreeDeliveryThreshold] = useState(
    String(settings.freeDeliveryThreshold)
  );
  const [minOrderAmount, setMinOrderAmount] = useState(String(settings.minOrderAmount));
  const [currencyCode, setCurrencyCode] = useState(settings.currencyCode || 'INR');
  const [taxEnabled, setTaxEnabled] = useState(Boolean(settings.taxEnabled));
  const [taxRate, setTaxRate] = useState(String(settings.taxRate ?? 5));
  const [taxInclusive, setTaxInclusive] = useState(settings.taxInclusive !== false);
  const [gstNumber, setGstNumber] = useState(settings.gstNumber || '');
  const [instagram, setInstagram] = useState(settings.socialLinks?.instagram || '');
  const [facebook, setFacebook] = useState(settings.socialLinks?.facebook || '');
  const [whatsapp, setWhatsapp] = useState(settings.socialLinks?.whatsapp || '');
  const [website, setWebsite] = useState(settings.socialLinks?.website || '');

  // Admin Credentials State
  const [newPasswordById, setNewPasswordById] = useState({});
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPassword, setStaffPassword] = useState('');

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file, 400, 0.9);
      setLogoUri(dataUrl);
      toast.success('New logo loaded — click Save Settings to apply');
    } catch {
      toast.error('Unable to read logo image.');
    }
  };

  const handleSave = (e) => {
    e.preventDefault();
    const chosenCurrency = CURRENCIES.find((c) => c.code === currencyCode) || CURRENCIES[0];
    updateSettings({
      storeName: storeName.trim() || 'Sarkar Super Market',
      tagline: tagline.trim(),
      notice: notice.trim(),
      logoUri: logoUri || '/logo.png',
      phone: phone.trim(),
      email: email.trim(),
      storeHours: storeHours.trim(),
      address: address.trim(),
      deliveryFee: Math.max(0, Number(deliveryFee) || 0),
      freeDeliveryThreshold: Math.max(0, Number(freeDeliveryThreshold) || 0),
      minOrderAmount: Math.max(0, Number(minOrderAmount) || 0),
      currencyCode: chosenCurrency.code,
      currencySymbol: chosenCurrency.symbol,
      taxEnabled,
      taxRate: Math.max(0, Number(taxRate) || 0),
      taxInclusive,
      gstNumber: gstNumber.trim(),
      socialLinks: {
        instagram: instagram.trim(),
        facebook: facebook.trim(),
        whatsapp: whatsapp.trim(),
        website: website.trim(),
      },
    });
    toast.success('Store settings saved!');
  };

  const handleChangePassword = (accountId) => {
    try {
      updateAdminPassword(accountId, newPasswordById[accountId]);
      setNewPasswordById((prev) => ({ ...prev, [accountId]: '' }));
      toast.success('Admin password updated!');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleAddStaff = (e) => {
    e.preventDefault();
    try {
      addStaffAccount({ name: staffName, email: staffEmail, password: staffPassword, role: 'staff' });
      setStaffName('');
      setStaffEmail('');
      setStaffPassword('');
      toast.success('Staff account added!');
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <AdminLayout
      title="Store Settings"
      subtitle="Configure branding, delivery fees, currency, tax, social links & admin security"
      actions={
        <button
          type="button"
          onClick={() => {
            if (window.confirm('Reset store settings to default?')) {
              resetSettings();
              toast.success('Settings reset to defaults');
            }
          }}
          className="flex items-center gap-1 border border-zinc-200 bg-white text-xs font-bold px-3 py-2 rounded-xl"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset
        </button>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form onSubmit={handleSave} className="lg:col-span-2 space-y-6">
          {/* Branding & Logo */}
          <div className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-4">
            <h2 className="text-sm font-extrabold text-zinc-950">Store Identity & Logo</h2>
            <div className="flex items-center gap-4">
              <div className="w-20 h-20 rounded-full border-2 border-black bg-white flex items-center justify-center overflow-hidden shrink-0">
                <img
                  src={logoUri || '/logo.png'}
                  alt="Store Logo"
                  className="w-16 h-16 object-contain"
                />
              </div>
              <div className="space-y-2">
                <label className="inline-flex items-center gap-1.5 bg-black text-white text-xs font-extrabold px-3.5 py-2 rounded-xl cursor-pointer">
                  <ImagePlus className="w-4 h-4" /> Upload Store Logo
                  <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                </label>
                {logoUri !== '/logo.png' && (
                  <button
                    type="button"
                    onClick={() => setLogoUri('/logo.png')}
                    className="block text-xs font-bold text-zinc-500 hover:text-black"
                  >
                    Restore Default Logo
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-zinc-800 mb-1">Store Name</label>
                <input
                  type="text"
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  className="w-full bg-zinc-100 border border-zinc-200 rounded-xl px-3.5 h-10 text-sm outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-800 mb-1">Tagline</label>
                <input
                  type="text"
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  className="w-full bg-zinc-100 border border-zinc-200 rounded-xl px-3.5 h-10 text-sm outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-800 mb-1">Storefront Banner Notice</label>
              <input
                type="text"
                value={notice}
                onChange={(e) => setNotice(e.target.value)}
                className="w-full bg-zinc-100 border border-zinc-200 rounded-xl px-3.5 h-10 text-xs outline-none"
              />
            </div>
          </div>

          {/* Contact & Address */}
          <div className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-4">
            <h2 className="text-sm font-extrabold text-zinc-950">Contact Information & Address</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-zinc-800 mb-1">Phone</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-zinc-100 border border-zinc-200 rounded-xl px-3 h-10 text-xs outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-800 mb-1">Support Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-zinc-100 border border-zinc-200 rounded-xl px-3 h-10 text-xs outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-800 mb-1">Store Hours</label>
                <input
                  type="text"
                  value={storeHours}
                  onChange={(e) => setStoreHours(e.target.value)}
                  className="w-full bg-zinc-100 border border-zinc-200 rounded-xl px-3 h-10 text-xs outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-800 mb-1">Store Address</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full bg-zinc-100 border border-zinc-200 rounded-xl px-3.5 h-10 text-xs outline-none"
              />
            </div>
          </div>

          {/* Delivery, Currency & Tax */}
          <div className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-4">
            <h2 className="text-sm font-extrabold text-zinc-950">
              Delivery, Currency & Tax Settings
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-bold text-zinc-800 mb-1">Delivery Fee</label>
                <input
                  type="number"
                  min="0"
                  value={deliveryFee}
                  onChange={(e) => setDeliveryFee(e.target.value)}
                  className="w-full bg-zinc-100 border border-zinc-200 rounded-xl px-3 h-10 text-xs font-bold outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-800 mb-1">
                  Free Delivery Over
                </label>
                <input
                  type="number"
                  min="0"
                  value={freeDeliveryThreshold}
                  onChange={(e) => setFreeDeliveryThreshold(e.target.value)}
                  className="w-full bg-zinc-100 border border-zinc-200 rounded-xl px-3 h-10 text-xs font-bold outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-800 mb-1">
                  Min Order Amount
                </label>
                <input
                  type="number"
                  min="0"
                  value={minOrderAmount}
                  onChange={(e) => setMinOrderAmount(e.target.value)}
                  className="w-full bg-zinc-100 border border-zinc-200 rounded-xl px-3 h-10 text-xs font-bold outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-800 mb-1">Currency</label>
                <select
                  value={currencyCode}
                  onChange={(e) => setCurrencyCode(e.target.value)}
                  className="w-full bg-zinc-100 border border-zinc-200 rounded-xl px-3 h-10 text-xs font-bold outline-none"
                >
                  {CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="border-t border-zinc-200 pt-4 space-y-3">
              <label className="flex items-center justify-between text-xs font-bold cursor-pointer">
                <span>Enable GST / Tax Calculation</span>
                <input
                  type="checkbox"
                  checked={taxEnabled}
                  onChange={(e) => setTaxEnabled(e.target.checked)}
                  className="w-4 h-4 accent-black"
                />
              </label>

              {taxEnabled && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-zinc-800 mb-1">Tax Rate (%)</label>
                    <input
                      type="number"
                      min="0"
                      value={taxRate}
                      onChange={(e) => setTaxRate(e.target.value)}
                      className="w-full bg-zinc-100 border border-zinc-200 rounded-xl px-3 h-10 text-xs outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-zinc-800 mb-1">Tax Mode</label>
                    <select
                      value={taxInclusive ? 'inclusive' : 'exclusive'}
                      onChange={(e) => setTaxInclusive(e.target.value === 'inclusive')}
                      className="w-full bg-zinc-100 border border-zinc-200 rounded-xl px-3 h-10 text-xs font-bold outline-none"
                    >
                      <option value="inclusive">Tax Inclusive in Prices</option>
                      <option value="exclusive">Add Tax at Checkout</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-zinc-800 mb-1">
                      GSTIN / Tax ID
                    </label>
                    <input
                      type="text"
                      value={gstNumber}
                      onChange={(e) => setGstNumber(e.target.value)}
                      placeholder="19ABCDE1234F1Z5"
                      className="w-full bg-zinc-100 border border-zinc-200 rounded-xl px-3 h-10 text-xs outline-none"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Social Media Links */}
          <div className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-4">
            <h2 className="text-sm font-extrabold text-zinc-950">Social Media Links</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="url"
                value={instagram}
                onChange={(e) => setInstagram(e.target.value)}
                placeholder="Instagram URL (https://instagram.com/...)"
                className="bg-zinc-100 border border-zinc-200 rounded-xl px-3 h-10 text-xs outline-none"
              />
              <input
                type="url"
                value={facebook}
                onChange={(e) => setFacebook(e.target.value)}
                placeholder="Facebook URL (https://facebook.com/...)"
                className="bg-zinc-100 border border-zinc-200 rounded-xl px-3 h-10 text-xs outline-none"
              />
              <input
                type="url"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="WhatsApp Link (https://wa.me/...)"
                className="bg-zinc-100 border border-zinc-200 rounded-xl px-3 h-10 text-xs outline-none"
              />
              <input
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="Website URL (https://...)"
                className="bg-zinc-100 border border-zinc-200 rounded-xl px-3 h-10 text-xs outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full bg-black hover:bg-zinc-800 text-white text-sm font-extrabold py-3.5 rounded-xl transition"
          >
            Save Store Settings
          </button>
        </form>

        {/* Admin & Staff Credentials Security Column */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-4">
            <h2 className="text-sm font-extrabold text-zinc-950 flex items-center gap-2">
              <KeyRound className="w-4 h-4" /> Authorized Admin Accounts
            </h2>
            <div className="space-y-3">
              {accounts.map((acc) => (
                <div
                  key={acc.id}
                  className="bg-zinc-50 border border-zinc-200 rounded-xl p-3 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-extrabold text-zinc-950">{acc.name}</p>
                      <p className="text-[11px] text-zinc-500">
                        {acc.roleLabel} • {acc.loginIds[0]}
                      </p>
                    </div>
                    {acc.id !== 'owner-1' && (
                      <button
                        type="button"
                        onClick={() => {
                          removeStaffAccount(acc.id);
                          toast.success('Staff account removed');
                        }}
                        className="text-red-600 p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      type="password"
                      value={newPasswordById[acc.id] || ''}
                      onChange={(e) =>
                        setNewPasswordById((prev) => ({ ...prev, [acc.id]: e.target.value }))
                      }
                      placeholder="New password (min 6)"
                      className="flex-1 bg-white border border-zinc-200 rounded-lg px-2.5 h-8 text-xs outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleChangePassword(acc.id)}
                      className="bg-black text-white text-[11px] font-bold px-2.5 rounded-lg"
                    >
                      Update
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <form
            onSubmit={handleAddStaff}
            className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-3"
          >
            <h3 className="text-sm font-extrabold text-zinc-950 flex items-center gap-1.5">
              <Plus className="w-4 h-4" /> Add Staff Admin Account
            </h3>
            <input
              type="text"
              value={staffName}
              onChange={(e) => setStaffName(e.target.value)}
              placeholder="Staff Name"
              className="w-full bg-zinc-100 border border-zinc-200 rounded-xl px-3 h-10 text-xs outline-none"
            />
            <input
              type="text"
              value={staffEmail}
              onChange={(e) => setStaffEmail(e.target.value)}
              placeholder="Staff Login ID / Email"
              className="w-full bg-zinc-100 border border-zinc-200 rounded-xl px-3 h-10 text-xs outline-none"
            />
            <input
              type="password"
              value={staffPassword}
              onChange={(e) => setStaffPassword(e.target.value)}
              placeholder="Password (min 6 chars)"
              className="w-full bg-zinc-100 border border-zinc-200 rounded-xl px-3 h-10 text-xs outline-none"
            />
            <button
              type="submit"
              className="w-full bg-zinc-900 hover:bg-black text-white text-xs font-extrabold py-2.5 rounded-xl"
            >
              Add Staff Access
            </button>
          </form>
        </div>
      </div>
    </AdminLayout>
  );
}
