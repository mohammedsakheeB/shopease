import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShoppingBag } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';
import { formatPrice } from '../utils/format';

export default function FloatingCartBar({ hasBottomNav = true }) {
  const { summary } = useCart();
  const { settings } = useSettings();
  if (summary.totalCount === 0) return null;

  return (
    <div
      className={`fixed left-1/2 -translate-x-1/2 w-full max-w-md px-4 z-30 pointer-events-none ${
        hasBottomNav ? 'bottom-[74px]' : 'bottom-4'
      }`}
    >
      <Link
        to="/cart"
        className="pointer-events-auto flex items-center justify-between bg-black text-white rounded-2xl px-3.5 py-2.5 shadow-xl border border-zinc-800 hover:bg-zinc-900 transition"
      >
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-white text-black flex items-center justify-center">
            <ShoppingBag className="w-4 h-4" />
          </div>
          <div>
            <p className="text-sm font-extrabold leading-tight">
              {summary.totalCount} {summary.totalCount === 1 ? 'Item' : 'Items'} •{' '}
              {formatPrice(summary.grandTotal, settings.currencySymbol)}
            </p>
            <p className="text-[11px] text-zinc-300">
              {summary.mrpSavings > 0
                ? `Saving ${formatPrice(summary.mrpSavings, settings.currencySymbol)} on MRP`
                : '100% Packed & Sealed'}
            </p>
          </div>
        </div>
        <span className="flex items-center gap-1.5 bg-zinc-800 px-3 py-2 rounded-xl text-xs font-bold">
          View Cart <ArrowRight className="w-3.5 h-3.5" />
        </span>
      </Link>
    </div>
  );
}
