import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, X } from 'lucide-react';
import toast from 'react-hot-toast';
import AppShell from '../components/AppShell';
import { DELIVERY_SLOTS, PAYMENT_METHODS } from '../data/catalog';
import { useCart } from '../context/CartContext';
import { useOrders } from '../context/OrderContext';
import { useSettings } from '../context/SettingsContext';
import { formatPrice } from '../utils/format';

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { items, summary, clearCart } = useCart();
  const { settings } = useSettings();
  const cSym = settings.currencySymbol;
  const {
    addresses,
    selectedAddressId,
    setSelectedAddressId,
    selectedAddress,
    addAddress,
    placeOrder,
  } = useOrders();

  const [slotId, setSlotId] = useState(DELIVERY_SLOTS[0].id);
  const [paymentId, setPaymentId] = useState(PAYMENT_METHODS[0].id);
  const [notes, setNotes] = useState('');
  const [placing, setPlacing] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [newLabel, setNewLabel] = useState('Home');
  const [recipientName, setRecipientName] = useState('');
  const [phone, setPhone] = useState('');
  const [houseNo, setHouseNo] = useState('');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [pincode, setPincode] = useState('');

  const handleSaveAddress = (e) => {
    e.preventDefault();
    if (!recipientName.trim() || !phone.trim() || !houseNo.trim() || !street.trim() || !pincode.trim()) {
      toast.error('Please fill in all required address fields.');
      return;
    }
    addAddress({
      label: newLabel.trim() || 'Home',
      recipientName: recipientName.trim(),
      phone: phone.trim(),
      houseNo: houseNo.trim(),
      street: street.trim(),
      city: city.trim() || 'Kolkata',
      pincode: pincode.trim(),
      isDefault: true,
    });
    setModalOpen(false);
    setRecipientName('');
    setPhone('');
    setHouseNo('');
    setStreet('');
    setCity('');
    setPincode('');
    toast.success('Delivery address saved');
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddress) {
      toast.error('Please add or select a delivery address.');
      return;
    }
    if (items.length === 0) {
      toast.error('Your cart is empty.');
      return;
    }
    if (summary.belowMinOrder) {
      toast.error(`Minimum order amount is ${formatPrice(summary.minOrderAmount, cSym)}.`);
      return;
    }
    setPlacing(true);
    try {
      const deliverySlot = DELIVERY_SLOTS.find((s) => s.id === slotId) || DELIVERY_SLOTS[0];
      const paymentMethod = PAYMENT_METHODS.find((p) => p.id === paymentId) || PAYMENT_METHODS[0];
      const order = await placeOrder({
        items,
        summary,
        address: selectedAddress,
        deliverySlot,
        paymentMethod,
        notes,
      });
      clearCart();
      toast.success('Order placed successfully!');
      navigate(`/orders/${order.id}?placed=1`, { replace: true });
    } finally {
      setPlacing(false);
    }
  };

  return (
    <AppShell showBottomNav={false} showFloatingCart={false}>
      <header className="sticky top-0 z-20 bg-white border-b border-zinc-200 px-4 py-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="w-9 h-9 rounded-full bg-zinc-100 flex items-center justify-center"
        >
          <ArrowLeft className="w-5 h-5 text-black" />
        </button>
        <h1 className="text-base font-extrabold text-black">Checkout</h1>
        <div className="w-9" />
      </header>

      <div className="p-4 space-y-4 pb-28">
        {/* Address */}
        <div className="bg-white rounded-2xl border border-zinc-200 p-3.5">
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="text-sm font-extrabold text-zinc-950">Delivery Address</h2>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="text-xs font-extrabold text-black hover:underline"
            >
              + Add New
            </button>
          </div>
          <div className="space-y-2">
            {addresses.map((addr) => {
              const active = addr.id === selectedAddressId;
              return (
                <button
                  key={addr.id}
                  type="button"
                  onClick={() => setSelectedAddressId(addr.id)}
                  className={`w-full text-left p-3 rounded-xl border flex items-start gap-2.5 transition ${
                    active ? 'border-black bg-zinc-100' : 'border-zinc-200 bg-white'
                  }`}
                >
                  <span
                    className={`mt-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                      active ? 'border-black' : 'border-zinc-400'
                    }`}
                  >
                    {active && <span className="w-2 h-2 rounded-full bg-black" />}
                  </span>
                  <div className="text-xs">
                    <p className="font-extrabold text-zinc-950">
                      {addr.label} • {addr.recipientName}
                    </p>
                    <p className="text-zinc-600 mt-0.5">
                      {addr.houseNo}, {addr.street}, {addr.city} - {addr.pincode}
                    </p>
                    <p className="text-zinc-400 mt-0.5">Phone: {addr.phone}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Delivery Slot */}
        <div className="bg-white rounded-2xl border border-zinc-200 p-3.5">
          <h2 className="text-sm font-extrabold text-zinc-950 mb-2.5">Delivery Slot</h2>
          <div className="space-y-2">
            {DELIVERY_SLOTS.map((slot) => {
              const active = slot.id === slotId;
              return (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => setSlotId(slot.id)}
                  className={`w-full text-left p-3 rounded-xl border flex items-center justify-between gap-2 transition ${
                    active ? 'border-black bg-zinc-100' : 'border-zinc-200 bg-white'
                  }`}
                >
                  <div>
                    <p className="text-[13px] font-extrabold text-zinc-950">{slot.title}</p>
                    <p className="text-xs text-zinc-500">{slot.subtitle}</p>
                  </div>
                  <span className="bg-black text-white text-[9.5px] font-extrabold px-2 py-0.5 rounded">
                    {slot.tag}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Payment Method */}
        <div className="bg-white rounded-2xl border border-zinc-200 p-3.5">
          <h2 className="text-sm font-extrabold text-zinc-950 mb-2.5">Payment Method</h2>
          <div className="space-y-2">
            {PAYMENT_METHODS.map((pm) => {
              const active = pm.id === paymentId;
              return (
                <button
                  key={pm.id}
                  type="button"
                  onClick={() => setPaymentId(pm.id)}
                  className={`w-full text-left p-3 rounded-xl border flex items-start gap-2.5 transition ${
                    active ? 'border-black bg-zinc-100' : 'border-zinc-200 bg-white'
                  }`}
                >
                  <span
                    className={`mt-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                      active ? 'border-black' : 'border-zinc-400'
                    }`}
                  >
                    {active && <span className="w-2 h-2 rounded-full bg-black" />}
                  </span>
                  <div>
                    <p className="text-[13px] font-extrabold text-zinc-950">{pm.title}</p>
                    <p className="text-xs text-zinc-500">{pm.subtitle}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Notes */}
        <div className="bg-white rounded-2xl border border-zinc-200 p-3.5">
          <h2 className="text-sm font-extrabold text-zinc-950 mb-2">
            Delivery Instructions (Optional)
          </h2>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g., Ring doorbell once, leave at reception..."
            rows={2}
            className="w-full bg-zinc-100 border border-zinc-200 rounded-xl p-3 text-xs text-zinc-900 outline-none resize-none"
          />
        </div>

        {/* Summary */}
        <div className="bg-white rounded-2xl border border-zinc-200 p-3.5 space-y-2">
          <h2 className="text-sm font-extrabold text-zinc-950">
            Order Summary ({summary.totalCount} packed items)
          </h2>
          <div className="flex justify-between text-xs">
            <span className="text-zinc-500">Items Total</span>
            <span className="font-bold">{formatPrice(summary.itemTotal, cSym)}</span>
          </div>
          {summary.couponDiscount > 0 && (
            <div className="flex justify-between text-xs">
              <span className="text-zinc-500">Coupon Discount</span>
              <span className="font-bold text-green-600">
                −{formatPrice(summary.couponDiscount, cSym)}
              </span>
            </div>
          )}
          {summary.taxEnabled && (
            <div className="flex justify-between text-xs">
              <span className="text-zinc-500">
                GST / Tax ({summary.taxRate}% {summary.taxInclusive ? 'Incl.' : 'Extra'})
              </span>
              <span className="font-bold">{formatPrice(summary.taxAmount, cSym)}</span>
            </div>
          )}
          <div className="flex justify-between text-xs">
            <span className="text-zinc-500">Delivery Fee</span>
            <span className="font-bold">
              {summary.deliveryFee === 0 ? 'FREE' : formatPrice(summary.deliveryFee, cSym)}
            </span>
          </div>
          <div className="border-t border-zinc-200 pt-2 flex justify-between">
            <span className="text-sm font-extrabold text-black">Payable Amount</span>
            <span className="text-base font-black text-black">
              {formatPrice(summary.grandTotal, cSym)}
            </span>
          </div>
        </div>
      </div>

      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-white border-t border-zinc-200 px-4 py-3 flex items-center justify-between z-30">
        <div>
          <p className="text-[11px] text-zinc-500">Total Payable</p>
          <p className="text-lg font-black text-black">{formatPrice(summary.grandTotal, cSym)}</p>
        </div>
        <button
          type="button"
          onClick={handlePlaceOrder}
          disabled={placing}
          className="bg-black text-white text-sm font-extrabold px-5 py-3 rounded-xl hover:bg-zinc-800 disabled:opacity-60 transition"
        >
          {placing ? 'Placing Order...' : 'Place Order →'}
        </button>
      </div>

      {/* Add Address Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end justify-center">
          <div className="w-full max-w-md bg-white rounded-t-3xl p-5 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-extrabold text-black">Add Delivery Address</h2>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="w-5 h-5 text-black" />
              </button>
            </div>
            <form onSubmit={handleSaveAddress} className="space-y-2.5">
              <input
                type="text"
                placeholder="Label (Home / Office)"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                className="w-full bg-zinc-100 border border-zinc-200 rounded-xl px-3 h-11 text-sm outline-none"
              />
              <input
                type="text"
                placeholder="Recipient Full Name *"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                className="w-full bg-zinc-100 border border-zinc-200 rounded-xl px-3 h-11 text-sm outline-none"
              />
              <input
                type="tel"
                placeholder="Mobile Number *"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full bg-zinc-100 border border-zinc-200 rounded-xl px-3 h-11 text-sm outline-none"
              />
              <input
                type="text"
                placeholder="Flat / House No / Building *"
                value={houseNo}
                onChange={(e) => setHouseNo(e.target.value)}
                className="w-full bg-zinc-100 border border-zinc-200 rounded-xl px-3 h-11 text-sm outline-none"
              />
              <input
                type="text"
                placeholder="Street / Locality *"
                value={street}
                onChange={(e) => setStreet(e.target.value)}
                className="w-full bg-zinc-100 border border-zinc-200 rounded-xl px-3 h-11 text-sm outline-none"
              />
              <input
                type="text"
                placeholder="City"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full bg-zinc-100 border border-zinc-200 rounded-xl px-3 h-11 text-sm outline-none"
              />
              <input
                type="text"
                placeholder="Pincode *"
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                className="w-full bg-zinc-100 border border-zinc-200 rounded-xl px-3 h-11 text-sm outline-none"
              />
              <button
                type="submit"
                className="w-full bg-black text-white text-sm font-extrabold py-3.5 rounded-xl mt-2"
              >
                Save & Select Address
              </button>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
