import React from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';
import { formatPrice, getDiscountPercent } from '../utils/format';

export default function ProductCard({ product }) {
  const { addToCart, updateQuantity, getItemQuantity } = useCart();
  const { settings } = useSettings();
  const defaultVariant = product.variants[0];
  const qty = getItemQuantity(product.id, defaultVariant.id);
  const discount = getDiscountPercent(defaultVariant.mrp, defaultVariant.price);
  const key = `${product.id}__${defaultVariant.id}`;
  const coverImage = product.images?.[0] || product.imageUri;

  return (
    <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden flex flex-col justify-between shadow-sm hover:shadow-md transition">
      <Link to={`/product/${product.id}`} className="block">
        <div className="h-28 bg-zinc-100 relative flex items-center justify-center overflow-hidden">
          {discount > 0 && (
            <span className="absolute top-2 left-2 z-10 bg-black text-white text-[10px] font-extrabold px-1.5 py-0.5 rounded-md">
              {discount}% OFF
            </span>
          )}
          {coverImage ? (
            <img
              src={coverImage}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-4xl select-none">{product.emoji || '📦'}</span>
          )}
          <span className="absolute bottom-1.5 right-1.5 bg-white/95 border border-zinc-200 text-zinc-600 text-[9px] font-bold px-1.5 py-0.5 rounded">
            {product.packType}
          </span>
        </div>

        <div className="p-2.5 pb-1">
          <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wide truncate">
            {product.brand}
          </p>
          <h3 className="text-[13px] font-bold text-zinc-950 leading-snug line-clamp-2 min-h-[34px] mt-0.5">
            {product.name}
          </h3>
          <p className="text-[11px] text-zinc-500 mt-1">{defaultVariant.label}</p>
        </div>
      </Link>

      <div className="px-2.5 pb-2.5 pt-1 flex items-end justify-between gap-1">
        <div>
          <p className="text-[15px] font-extrabold text-black leading-none">
            {formatPrice(defaultVariant.price, settings.currencySymbol)}
          </p>
          {defaultVariant.mrp > defaultVariant.price && (
            <p className="text-[11px] text-zinc-400 line-through mt-0.5">
              {formatPrice(defaultVariant.mrp, settings.currencySymbol)}
            </p>
          )}
        </div>

        {!product.inStock ? (
          <span className="bg-zinc-100 text-zinc-400 text-[11px] font-bold px-2.5 py-1.5 rounded-lg">
            OUT
          </span>
        ) : qty === 0 ? (
          <button
            type="button"
            onClick={() => addToCart(product, defaultVariant, 1)}
            className="border-[1.5px] border-black bg-white text-black text-xs font-extrabold px-3.5 py-1.5 rounded-lg hover:bg-black hover:text-white transition"
          >
            ADD
          </button>
        ) : (
          <div className="flex items-center bg-black text-white rounded-lg px-2 py-1 gap-2">
            <button
              type="button"
              onClick={() => updateQuantity(key, -1)}
              className="text-sm font-extrabold px-1"
            >
              −
            </button>
            <span className="text-xs font-bold min-w-[14px] text-center">{qty}</span>
            <button
              type="button"
              onClick={() => updateQuantity(key, 1)}
              className="text-sm font-extrabold px-1"
            >
              +
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
