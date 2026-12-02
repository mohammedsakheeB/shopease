import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Bike, ShoppingBag } from 'lucide-react';
import AppShell from '../components/AppShell';
import EmptyState from '../components/EmptyState';
import { COUPONS } from '../data/catalog';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';
import { formatPrice } from '../utils/format';

export default function CartPage() {
  const navigate = useNavigate();
  const { items, summary, updateQuantity, removeItem, clearCart, applyCoupon, removeCoupon } =
    useCart();
  const { settings } = useSettings();
  const [promoInput, setPromoInput] = useState('');
  const [promoFeedback, setPromoFeedback] = useState(null);

  const handleApply = (code) => {
    const res = applyCoupon(code || promoInput);
    setPromoFeedback(res);
    if (res.ok) setPromoInput('');
  };

  const freeThreshold = Number(settings.freeDeliveryThreshold) || 0;
  const progress =
    freeThreshold > 0 ? Math.min(100, Math.round((summary.itemTotal / freeThreshold) * 100)) : 100;
  const cSym = settings.currencySymbol;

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
        <h1 className="text-base font-extrabold text-black">Your Cart ({summary.totalCount})</h1>
        {items.length > 0 ? (
          <button
            type="button"
            onClick={() => {
              if (window.confirm('Remove all packed items from your cart?')) clearCart();
            }}
            className="text-xs font-bold text-red-600"
          >
            Clear
          </button>
        ) : (
          <div className="w-9" />
        )}
      </header>

      {items.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="Your cart is empty"
          subtitle="Explore our 100% packed & sealed groceries (no vegetables)."
          actionLabel="Start Shopping"
          onAction={() => navigate('/')}
        />
      ) : (
        <div className="p-4 space-y-4 pb-28">
          {/* Free Delivery Progress */}
          {freeThreshold > 0 && (
            <div className="bg-white rounded-2xl border border-zinc-200 p-3.5">
              <div className="flex items-center gap-2 mb-2">
                <Bike className="w-4 h-4 text-black shrink-0" />
                <p className="text-xs font-bold text-zinc-900">
                  {summary.amountForFreeDelivery === 0
                    ? 'Unlocked FREE Delivery on this order!'
                    : `Add ${formatPrice(summary.amountForFreeDelivery, cSym)} more for FREE Delivery`}
                </p>
              </div>
              <div className="h-1.5 bg-zinc-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-black rounded-full transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {/* Items */}
          <div className="bg-white rounded-2xl border border-zinc-200 divide-y divide-zinc-200 px-3.5">
            {items.map((item) => (
              <div key={item.key} className="py-3 flex gap-3 items-start">
                <div className="w-14 h-14 rounded-xl bg-zinc-100 flex items-center justify-center overflow-hidden shrink-0">
                  {item.imageUri ? (
                    <img src={item.imageUri} alt={item.name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-2xl">{item.emoji || '📦'}</span>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-[10px] font-bold text-zinc-400 uppercase">{item.brand}</p>
                  <p className="text-[13.5px] font-bold text-zinc-950 leading-snug">{item.name}</p>
                  <p className="text-[11.5px] text-zinc-500 mt-0.5">
                    {item.variantLabel} • {item.packType}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-sm font-extrabold text-black">
                      {formatPrice(item.price * item.quantity, cSym)}
                    </span>
                    {item.mrp > item.price && (
                      <span className="text-xs text-zinc-400 line-through">
                        {formatPrice(item.mrp * item.quantity, cSym)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-col items-end gap-2 shrink-0">
                  <div className="flex items-center bg-black text-white rounded-lg px-2 py-1 gap-2">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.key, -1)}
                      className="text-sm font-extrabold px-0.5"
                    >
                      −
                    </button>
                    <span className="text-xs font-bold min-w-[14px] text-center">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.key, 1)}
                      className="text-sm font-extrabold px-0.5"
                    >
                      +
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(item.key)}
                    className="text-[11px] font-semibold text-zinc-400 hover:text-red-600"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Coupons */}
          <div className="bg-white rounded-2xl border border-zinc-200 p-3.5">
            <h2 className="text-sm font-extrabold text-zinc-950 mb-2.5">Apply Promo Coupon</h2>
            {summary.appliedCoupon ? (
              <div className="flex items-center justify-between bg-green-50 border border-green-200 rounded-xl p-3">
                <div>
                  <p className="text-xs font-extrabold text-green-700">
                    {summary.appliedCoupon.code} APPLIED
                  </p>
                  <p className="text-xs text-zinc-800 mt-0.5">
                    You save {formatPrice(summary.couponDiscount, cSym)} on this order
                  </p>
                </div>
                <button
                  type="button"
                  onClick={removeCoupon}
                  className="text-xs font-bold text-red-600"
                >
                  Remove
                </button>
              </div>
            ) : (
              <>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="Enter coupon (e.g. SARKAR10)"
                    className="flex-1 bg-zinc-100 border border-zinc-200 rounded-xl px-3 h-10 text-xs font-bold uppercase outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleApply()}
                    className="bg-black text-white text-xs font-extrabold px-4 rounded-xl"
                  >
                    APPLY
                  </button>
                </div>
                {promoFeedback && (
                  <p
                    className={`text-xs font-semibold mt-2 ${
                      promoFeedback.ok ? 'text-green-600' : 'text-red-600'
                    }`}
                  >
                    {promoFeedback.message}
                  </p>
                )}
                <div className="flex gap-2 overflow-x-auto no-scrollbar mt-3">
                  {COUPONS.map((c) => (
                    <button
                      key={c.code}
                      type="button"
                      onClick={() => handleApply(c.code)}
                      className="bg-zinc-100 border border-zinc-200 rounded-xl px-3 py-2 text-left shrink-0 hover:border-black transition"
                    >
                      <p className="text-xs font-extrabold text-black">{c.code}</p>
                      <p className="text-[11px] text-zinc-500">{c.title}</p>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Bill Summary */}
          <div className="bg-white rounded-2xl border border-zinc-200 p-3.5 space-y-2">
            <h2 className="text-sm font-extrabold text-zinc-950 mb-1">Bill Summary</h2>
            <div className="flex justify-between text-[13px]">
              <span className="text-zinc-500">Item Total</span>
              <span className="font-bold text-zinc-900">{formatPrice(summary.itemTotal, cSym)}</span>
            </div>
            {summary.mrpSavings > 0 && (
              <div className="flex justify-between text-[13px]">
                <span className="text-zinc-500">MRP Discount Savings</span>
                <span className="font-bold text-green-600">
                  −{formatPrice(summary.mrpSavings, cSym)}
                </span>
              </div>
            )}
            {summary.couponDiscount > 0 && (
              <div className="flex justify-between text-[13px]">
                <span className="text-zinc-500">Coupon ({summary.appliedCoupon?.code})</span>
                <span className="font-bold text-green-600">
                  −{formatPrice(summary.couponDiscount, cSym)}
                </span>
              </div>
            )}
            {summary.taxEnabled && (
              <div className="flex justify-between text-[13px]">
                <span className="text-zinc-500">
                  GST / Tax ({summary.taxRate}% {summary.taxInclusive ? 'Incl.' : 'Extra'})
                </span>
                <span className="font-bold text-zinc-900">
                  {formatPrice(summary.taxAmount, cSym)}
                </span>
              </div>
            )}
            <div className="flex justify-between text-[13px]">
              <span className="text-zinc-500">Delivery Fee</span>
              <span className="font-bold text-zinc-900">
                {summary.deliveryFee === 0 ? 'FREE' : formatPrice(summary.deliveryFee, cSym)}
              </span>
            </div>
            <div className="border-t border-zinc-200 pt-2 flex justify-between items-center">
              <span className="text-sm font-extrabold text-black">Grand Total</span>
              <span className="text-base font-black text-black">
                {formatPrice(summary.grandTotal, cSym)}
              </span>
            </div>
          </div>

          {summary.belowMinOrder && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs font-bold text-amber-800">
              Minimum order amount is {formatPrice(summary.minOrderAmount, cSym)}. Add{' '}
              {formatPrice(summary.minOrderAmount - summary.itemTotal, cSym)} more to checkout.
            </div>
          )}

          {/* Sticky Bottom Checkout Bar */}
          <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-white border-t border-zinc-200 px-4 py-3 flex items-center justify-between z-30">
            <div>
              <p className="text-[11px] text-zinc-500">Total Payable</p>
              <p className="text-lg font-black text-black">
                {formatPrice(summary.grandTotal, cSym)}
              </p>
            </div>
            {summary.belowMinOrder ? (
              <span className="bg-zinc-200 text-zinc-500 text-xs font-extrabold px-4 py-3 rounded-xl">
                Min {formatPrice(summary.minOrderAmount, cSym)} Required
              </span>
            ) : (
              <Link
                to="/checkout"
                className="bg-black text-white text-sm font-extrabold px-5 py-3 rounded-xl hover:bg-zinc-800 transition"
              >
                Proceed to Checkout →
              </Link>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}
