import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Search, Tag } from 'lucide-react';
import AppShell from '../components/AppShell';
import ProductCard from '../components/ProductCard';
import EmptyState from '../components/EmptyState';
import { useCatalog } from '../context/CatalogContext';
import { getDiscountPercent } from '../utils/format';

const SORT_OPTIONS = [
  { id: 'relevance', label: 'Popular' },
  { id: 'price_asc', label: 'Price: Low-High' },
  { id: 'price_desc', label: 'Price: High-Low' },
  { id: 'discount', label: 'Best Discount' },
];

export default function CategoryProductsPage() {
  const { categoryId } = useParams();
  const navigate = useNavigate();
  const { activeCategories, publishedProducts } = useCatalog();
  const [sortBy, setSortBy] = useState('relevance');
  const [dealsOnly, setDealsOnly] = useState(false);

  const category = activeCategories.find((c) => c.id === categoryId) || activeCategories[0];

  const filtered = useMemo(() => {
    if (!category) return [];
    let list = publishedProducts.filter((p) => p.categoryId === category.id);
    if (dealsOnly) {
      list = list.filter((p) => getDiscountPercent(p.variants[0].mrp, p.variants[0].price) >= 10);
    }
    if (sortBy === 'price_asc') {
      list = [...list].sort((a, b) => a.variants[0].price - b.variants[0].price);
    } else if (sortBy === 'price_desc') {
      list = [...list].sort((a, b) => b.variants[0].price - a.variants[0].price);
    } else if (sortBy === 'discount') {
      list = [...list].sort(
        (a, b) =>
          getDiscountPercent(b.variants[0].mrp, b.variants[0].price) -
          getDiscountPercent(a.variants[0].mrp, a.variants[0].price)
      );
    }
    return list;
  }, [publishedProducts, category, sortBy, dealsOnly]);

  return (
    <AppShell showBottomNav={false}>
      <header className="sticky top-0 z-20 bg-white border-b border-zinc-200">
        <div className="flex items-center gap-3 px-4 py-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="w-9 h-9 rounded-full bg-zinc-100 flex items-center justify-center"
          >
            <ArrowLeft className="w-5 h-5 text-black" />
          </button>
          <div className="flex-1 min-w-0">
            <h1 className="text-[17px] font-extrabold text-black truncate">
              {category.icon} {category.name}
            </h1>
            <p className="text-xs text-zinc-500 truncate">{category.subtitle}</p>
          </div>
          <Link
            to="/search"
            className="w-9 h-9 rounded-full bg-zinc-100 flex items-center justify-center"
          >
            <Search className="w-4 h-4 text-black" />
          </Link>
        </div>

        <div className="flex gap-2 overflow-x-auto no-scrollbar px-4 pb-3">
          <button
            type="button"
            onClick={() => setDealsOnly(!dealsOnly)}
            className={`px-3 py-1.5 rounded-full text-xs font-bold border shrink-0 transition ${
              dealsOnly
                ? 'bg-black text-white border-black'
                : 'bg-zinc-100 text-zinc-800 border-zinc-200'
            }`}
          >
            10%+ Off
          </button>
          {SORT_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSortBy(opt.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold border shrink-0 transition ${
                sortBy === opt.id
                  ? 'bg-black text-white border-black'
                  : 'bg-zinc-100 text-zinc-800 border-zinc-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </header>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Tag}
          title="No matching packed items"
          subtitle="Try turning off the discount filter to view all items in this category."
          actionLabel="Show All Items"
          onAction={() => setDealsOnly(false)}
        />
      ) : (
        <div className="p-4 grid grid-cols-2 gap-3 pb-24">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </AppShell>
  );
}
