import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, ShoppingBag } from 'lucide-react';
import AppShell from '../components/AppShell';
import ProductCard from '../components/ProductCard';
import EmptyState from '../components/EmptyState';
import { useCatalog } from '../context/CatalogContext';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';
import { formatPrice, getDiscountPercent } from '../utils/format';

export default function ProductDetailPage() {
  const { productId } = useParams();
  const navigate = useNavigate();
  const { activeCategories, publishedProducts } = useCatalog();
  const { addToCart, updateQuantity, getItemQuantity, summary } = useCart();
  const { settings } = useSettings();

  const product = publishedProducts.find((p) => p.id === productId);
  const [selectedVariant, setSelectedVariant] = useState(product?.variants?.[0] || null);
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  useEffect(() => {
    if (product?.variants?.length) {
      setSelectedVariant(product.variants[0]);
      setActiveImageIdx(0);
    }
  }, [productId, product]);

  if (!product || !selectedVariant) {
    return (
      <AppShell showBottomNav={false} showFloatingCart={false}>
        <EmptyState
          title="Product not found"
          actionLabel="Go Home"
          onAction={() => navigate('/')}
        />
      </AppShell>
    );
  }

  const images =
    Array.isArray(product.images) && product.images.length > 0
      ? product.images
      : product.imageUri
      ? [product.imageUri]
      : [];
  const activeImage = images[activeImageIdx] || null;
  const category = activeCategories.find((c) => c.id === product.categoryId);
  const qty = getItemQuantity(product.id, selectedVariant.id);
  const key = `${product.id}__${selectedVariant.id}`;
  const discount = getDiscountPercent(selectedVariant.mrp, selectedVariant.price);
  const related = publishedProducts
    .filter((p) => p.categoryId === product.categoryId && p.id !== product.id)
    .slice(0, 4);

  return (
    <AppShell showBottomNav={false} showFloatingCart={false}>
      <header className="sticky top-0 z-20 bg-white border-b border-zinc-200 px-4 py-2.5 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="w-9 h-9 rounded-full bg-zinc-100 flex items-center justify-center"
        >
          <ArrowLeft className="w-5 h-5 text-black" />
        </button>
        <span className="text-sm font-bold text-zinc-900 truncate">
          {category?.name || 'Product Details'}
        </span>
        <Link
          to="/cart"
          className="w-9 h-9 rounded-full bg-zinc-100 flex items-center justify-center relative"
        >
          <ShoppingBag className="w-4 h-4 text-black" />
          {summary.totalCount > 0 && (
            <span className="absolute -top-1 -right-1 bg-black text-white text-[10px] font-extrabold rounded-full min-w-[17px] h-[17px] px-1 flex items-center justify-center">
              {summary.totalCount}
            </span>
          )}
        </Link>
      </header>

      <div className="pb-24">
        <div className="bg-white border-b border-zinc-200">
          <div className="h-60 relative flex items-center justify-center overflow-hidden">
            {discount > 0 && (
              <span className="absolute top-4 left-4 z-10 bg-black text-white text-xs font-extrabold px-2.5 py-1 rounded-lg">
                {discount}% OFF
              </span>
            )}
            {activeImage ? (
              <img
                src={activeImage}
                alt={product.name}
                className="w-full h-full object-contain p-4"
              />
            ) : (
              <span className="text-7xl select-none">{product.emoji || '📦'}</span>
            )}
            <div className="absolute bottom-3 flex items-center gap-1.5 bg-zinc-100 border border-zinc-200 px-3 py-1 rounded-full">
              <ShieldCheck className="w-3.5 h-3.5 text-black" />
              <span className="text-[11px] font-bold text-zinc-900">
                100% Factory Sealed • {product.packType}
              </span>
            </div>
          </div>

          {images.length > 1 && (
            <div className="flex gap-2 px-4 pb-3 overflow-x-auto no-scrollbar justify-center">
              {images.map((img, i) => (
                <button
                  key={`${img}-${i}`}
                  type="button"
                  onClick={() => setActiveImageIdx(i)}
                  className={`w-12 h-12 rounded-xl border overflow-hidden shrink-0 ${
                    i === activeImageIdx ? 'border-2 border-black' : 'border-zinc-200 opacity-70'
                  }`}
                >
                  <img src={img} alt={`${product.name} ${i + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white p-4 mt-2 border-y border-zinc-200">
          <p className="text-xs font-bold text-zinc-400 uppercase tracking-wider">{product.brand}</p>
          <h1 className="text-xl font-extrabold text-zinc-950 mt-1">{product.name}</h1>

          <div className="flex items-center gap-2.5 mt-3">
            <span className="text-2xl font-black text-black">
              {formatPrice(selectedVariant.price, settings.currencySymbol)}
            </span>
            {selectedVariant.mrp > selectedVariant.price && (
              <span className="text-sm text-zinc-400 line-through">
                MRP {formatPrice(selectedVariant.mrp, settings.currencySymbol)}
              </span>
            )}
            {discount > 0 && (
              <span className="bg-green-100 text-green-700 text-xs font-bold px-2 py-0.5 rounded-md">
                Save {formatPrice(selectedVariant.mrp - selectedVariant.price, settings.currencySymbol)}
              </span>
            )}
          </div>
          <p className="text-[11.5px] text-zinc-400 mt-0.5">
            {settings.taxEnabled && !settings.taxInclusive
              ? `Excluding ${settings.taxRate}% GST`
              : 'Inclusive of all taxes'}
          </p>

          <h2 className="text-sm font-extrabold text-zinc-950 mt-5 mb-2">Select Pack Size</h2>
          <div className="flex flex-wrap gap-2">
            {product.variants.map((v) => {
              const active = v.id === selectedVariant.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setSelectedVariant(v)}
                  className={`px-3.5 py-2.5 rounded-xl border text-left min-w-[100px] transition ${
                    active
                      ? 'bg-black border-black text-white'
                      : 'bg-white border-zinc-200 text-zinc-900 hover:border-black'
                  }`}
                >
                  <p className="text-xs font-bold">{v.label}</p>
                  <p className={`text-xs mt-0.5 ${active ? 'text-zinc-300' : 'text-zinc-500'}`}>
                    {formatPrice(v.price, settings.currencySymbol)}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-3 gap-2 mt-5">
            <div className="bg-zinc-100 border border-zinc-200 rounded-xl p-2.5">
              <p className="text-[10px] font-semibold text-zinc-400">Packaging</p>
              <p className="text-xs font-bold text-zinc-900 mt-0.5">{product.packType}</p>
            </div>
            <div className="bg-zinc-100 border border-zinc-200 rounded-xl p-2.5">
              <p className="text-[10px] font-semibold text-zinc-400">Shelf Life</p>
              <p className="text-xs font-bold text-zinc-900 mt-0.5">{product.shelfLife}</p>
            </div>
            <div className="bg-zinc-100 border border-zinc-200 rounded-xl p-2.5">
              <p className="text-[10px] font-semibold text-zinc-400">Availability</p>
              <p className="text-xs font-bold text-zinc-900 mt-0.5">
                {product.inStock ? 'In Stock' : 'Out of Stock'}
              </p>
            </div>
          </div>

          <h2 className="text-sm font-extrabold text-zinc-950 mt-5 mb-1.5">About this product</h2>
          <p className="text-[13.5px] text-zinc-600 leading-relaxed">{product.description}</p>
        </div>

        {related.length > 0 && (
          <div className="mt-5">
            <h2 className="text-base font-extrabold text-zinc-950 px-4 mb-3">
              More in {category?.name}
            </h2>
            <div className="flex gap-3 overflow-x-auto no-scrollbar px-4 pb-2">
              {related.map((item) => (
                <div key={item.id} className="w-[156px] shrink-0">
                  <ProductCard product={item} />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Sticky CTA */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-white border-t border-zinc-200 px-4 py-3 flex items-center justify-between z-30">
        <div>
          <p className="text-xs text-zinc-500">{selectedVariant.label}</p>
          <p className="text-lg font-black text-black">
            {formatPrice(selectedVariant.price, settings.currencySymbol)}
          </p>
        </div>

        {!product.inStock ? (
          <span className="bg-zinc-200 text-zinc-500 text-sm font-bold px-5 py-3 rounded-xl">
            Out of Stock
          </span>
        ) : qty === 0 ? (
          <button
            type="button"
            onClick={() => addToCart(product, selectedVariant, 1)}
            className="flex items-center gap-2 bg-black text-white text-sm font-extrabold px-5 py-3 rounded-xl hover:bg-zinc-800 transition"
          >
            <ShoppingBag className="w-4 h-4" />
            Add to Cart
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <div className="flex items-center bg-black text-white rounded-xl px-3 py-2 gap-3">
              <button
                type="button"
                onClick={() => updateQuantity(key, -1)}
                className="text-base font-extrabold"
              >
                −
              </button>
              <span className="text-sm font-extrabold min-w-[16px] text-center">{qty}</span>
              <button
                type="button"
                onClick={() => updateQuantity(key, 1)}
                className="text-base font-extrabold"
              >
                +
              </button>
            </div>
            <Link
              to="/cart"
              className="border-[1.5px] border-black bg-zinc-100 text-black text-xs font-extrabold px-3.5 py-2.5 rounded-xl"
            >
              Go to Cart →
            </Link>
          </div>
        )}
      </div>
    </AppShell>
  );
}
