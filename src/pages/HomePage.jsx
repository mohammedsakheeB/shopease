import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronDown, MapPin, ReceiptText, Search, ShieldCheck } from 'lucide-react';
import AppShell from '../components/AppShell';
import OffersCarousel from '../components/OffersCarousel';
import ProductCard from '../components/ProductCard';
import { useCatalog } from '../context/CatalogContext';
import { useOrders } from '../context/OrderContext';
import { useSettings } from '../context/SettingsContext';

export default function HomePage() {
  const navigate = useNavigate();
  const { activeCategories, publishedProducts } = useCatalog();
  const { selectedAddress } = useOrders();
  const { settings } = useSettings();

  const dealsProducts = publishedProducts.filter((p) => p.isDeal);
  const featuredProducts = publishedProducts.filter((p) => p.isFeatured || p.isBestseller);
  const customOrOtherProducts = publishedProducts.filter(
    (p) => !p.isFeatured && !p.isBestseller
  );

  return (
    <AppShell>
      {/* Sticky Branded Header */}
      <header className="sticky top-0 z-20 bg-white border-b border-zinc-200 px-4 pt-3 pb-3">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-full border-[1.5px] border-black bg-white flex items-center justify-center overflow-hidden shrink-0">
              <img
                src={settings.logoUri || '/logo.png'}
                alt={settings.storeName}
                className="w-11 h-11 object-contain"
              />
            </div>
            <div className="min-w-0">
              <h1 className="text-[17px] font-extrabold text-black tracking-tight leading-tight truncate">
                {settings.storeName}
              </h1>
              <Link
                to="/account"
                className="flex items-center gap-1 text-xs text-zinc-600 mt-0.5 truncate"
              >
                <MapPin className="w-3 h-3 text-black shrink-0" />
                <span className="truncate">
                  {selectedAddress
                    ? `${selectedAddress.label} • ${selectedAddress.street}, ${selectedAddress.pincode}`
                    : 'Select delivery address'}
                </span>
                <ChevronDown className="w-3 h-3 shrink-0" />
              </Link>
            </div>
          </div>

          <Link
            to="/orders"
            className="w-10 h-10 rounded-full bg-zinc-100 border border-zinc-200 flex items-center justify-center shrink-0 hover:bg-zinc-200 transition"
            title="My Orders"
          >
            <ReceiptText className="w-5 h-5 text-black" />
          </Link>
        </div>

        <button
          type="button"
          onClick={() => navigate('/search')}
          className="w-full flex items-center gap-2.5 bg-zinc-100 border border-zinc-200 rounded-xl px-3.5 py-2.5 text-left text-[13.5px] text-zinc-500 hover:border-zinc-400 transition"
        >
          <Search className="w-4 h-4 text-zinc-400 shrink-0" />
          <span className="truncate">Search rice, atta, dal, oil, biscuits, dry fruits...</span>
        </button>
      </header>

      {/* Packed-Only Assurance Strip */}
      <div className="bg-white border-b border-zinc-200 py-2 px-4 flex items-center justify-center gap-1.5">
        <ShieldCheck className="w-3.5 h-3.5 text-black shrink-0" />
        <p className="text-[11.5px] font-bold text-zinc-900">{settings.notice}</p>
      </div>

      {/* Offers Carousel */}
      <OffersCarousel />

      {/* Shop by Category */}
      <section className="px-4 mt-6">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-[17px] font-extrabold text-zinc-950">Shop by Category</h2>
            <p className="text-xs text-zinc-500">
              {activeCategories.length} packed grocery essentials
            </p>
          </div>
          <Link to="/categories" className="text-xs font-bold text-black hover:underline">
            See All →
          </Link>
        </div>

        <div className="grid grid-cols-4 gap-2.5">
          {activeCategories.slice(0, 8).map((cat) => (
            <Link
              key={cat.id}
              to={`/category/${cat.id}`}
              className="flex flex-col items-center group"
            >
              <div className="w-full aspect-square bg-white rounded-2xl border border-zinc-200 flex items-center justify-center text-3xl overflow-hidden group-hover:border-black transition">
                {cat.imageUri ? (
                  <img src={cat.imageUri} alt={cat.name} className="w-full h-full object-cover" />
                ) : (
                  cat.icon
                )}
              </div>
              <span className="text-[11px] font-bold text-zinc-900 text-center leading-tight mt-1.5">
                {cat.name}
              </span>
            </Link>
          ))}
        </div>

        {activeCategories.length > 8 && (
          <div className="flex gap-2 overflow-x-auto no-scrollbar mt-3 pb-1">
            {activeCategories.slice(8).map((cat) => (
              <Link
                key={cat.id}
                to={`/category/${cat.id}`}
                className="flex items-center gap-1.5 bg-white border border-zinc-200 rounded-full px-3 py-2 shrink-0 hover:border-black transition"
              >
                {cat.imageUri ? (
                  <img
                    src={cat.imageUri}
                    alt={cat.name}
                    className="w-4 h-4 rounded-full object-cover"
                  />
                ) : (
                  <span className="text-base">{cat.icon}</span>
                )}
                <span className="text-xs font-bold text-zinc-900">{cat.name}</span>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Top Deals Rail */}
      {dealsProducts.length > 0 && (
        <section className="mt-6">
          <div className="flex items-center justify-between px-4 mb-3">
            <div>
              <h2 className="text-[17px] font-extrabold text-zinc-950">Top Deals & Savings</h2>
              <p className="text-xs text-zinc-500">Lowest prices on sealed packs</p>
            </div>
            <Link to="/search?deals=1" className="text-xs font-bold text-black hover:underline">
              View Deals →
            </Link>
          </div>

          <div className="flex gap-3 overflow-x-auto no-scrollbar px-4 pb-2">
            {dealsProducts.map((product) => (
              <div key={product.id} className="w-[158px] shrink-0">
                <ProductCard product={product} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Featured & Bestsellers Grid */}
      {featuredProducts.length > 0 && (
        <section className="px-4 mt-6 mb-4">
          <div className="mb-3">
            <h2 className="text-[17px] font-extrabold text-zinc-950">
              Featured & Daily Packed Bestsellers
            </h2>
            <p className="text-xs text-zinc-500">Most ordered at {settings.storeName}</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* Newly Added & All Packed Essentials */}
      {customOrOtherProducts.length > 0 && (
        <section className="px-4 mt-6 mb-4">
          <div className="mb-3">
            <h2 className="text-[17px] font-extrabold text-zinc-950">
              More Packed Essentials
            </h2>
            <p className="text-xs text-zinc-500">
              Freshly stocked sealed products ({customOrOtherProducts.length})
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {customOrOtherProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}
    </AppShell>
  );
}
