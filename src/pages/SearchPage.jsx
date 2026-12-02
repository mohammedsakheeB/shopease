import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Clock, Search, TrendingUp, X } from 'lucide-react';
import AppShell from '../components/AppShell';
import ProductCard from '../components/ProductCard';
import EmptyState from '../components/EmptyState';
import { TRENDING_SEARCHES } from '../data/catalog';
import { useCatalog } from '../context/CatalogContext';
import { getDiscountPercent } from '../utils/format';

const RECENT_KEY = 'sarkar_recent_searches';

export default function SearchPage() {
  const [searchParams] = useSearchParams();
  const { activeCategories, publishedProducts } = useCatalog();
  const [query, setQuery] = useState('');
  const [dealsOnly, setDealsOnly] = useState(searchParams.get('deals') === '1');
  const [under100, setUnder100] = useState(false);
  const [recent, setRecent] = useState(() => {
    try {
      const raw = localStorage.getItem(RECENT_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const saveRecent = (term) => {
    const clean = term.trim();
    if (!clean) return;
    const next = [clean, ...recent.filter((r) => r.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
    setRecent(next);
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
  };

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return publishedProducts.filter((p) => {
      const cat = activeCategories.find((c) => c.id === p.categoryId);
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        (cat?.name.toLowerCase().includes(q) ?? false) ||
        p.tags.some((t) => t.toLowerCase().includes(q));
      const discount = getDiscountPercent(p.variants[0].mrp, p.variants[0].price);
      const matchesDeals = !dealsOnly || discount >= 10;
      const matchesPrice = !under100 || p.variants[0].price <= 100;
      return matchesQuery && matchesDeals && matchesPrice;
    });
  }, [publishedProducts, activeCategories, query, dealsOnly, under100]);

  const showSuggestions = !query.trim() && !dealsOnly && !under100;

  return (
    <AppShell>
      <header className="sticky top-0 z-20 bg-white border-b border-zinc-200 px-4 pt-3 pb-3 space-y-2.5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveRecent(query);
          }}
          className="flex items-center gap-2 bg-zinc-100 border border-zinc-200 rounded-xl px-3 h-11"
        >
          <Search className="w-4 h-4 text-zinc-400 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search packed groceries (no vegetables)..."
            className="flex-1 bg-transparent text-sm text-zinc-950 outline-none placeholder:text-zinc-400"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')}>
              <X className="w-4 h-4 text-zinc-400" />
            </button>
          )}
        </form>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setDealsOnly(!dealsOnly)}
            className={`px-3 py-1.5 rounded-full text-xs font-bold border transition ${
              dealsOnly
                ? 'bg-black text-white border-black'
                : 'bg-zinc-100 text-zinc-800 border-zinc-200'
            }`}
          >
            10%+ Deals
          </button>
          <button
            type="button"
            onClick={() => setUnder100(!under100)}
            className={`px-3 py-1.5 rounded-full text-xs font-bold border transition ${
              under100
                ? 'bg-black text-white border-black'
                : 'bg-zinc-100 text-zinc-800 border-zinc-200'
            }`}
          >
            Under ₹100
          </button>
        </div>
      </header>

      {showSuggestions ? (
        <div className="p-4 space-y-6">
          {recent.length > 0 && (
            <div>
              <h2 className="text-sm font-extrabold text-zinc-950 mb-2.5">Recent Searches</h2>
              <div className="flex flex-wrap gap-2">
                {recent.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setQuery(term)}
                    className="flex items-center gap-1.5 bg-white border border-zinc-200 rounded-full px-3 py-1.5 text-xs font-semibold text-zinc-900"
                  >
                    <Clock className="w-3.5 h-3.5 text-zinc-400" />
                    {term}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <h2 className="text-sm font-extrabold text-zinc-950 mb-2.5">
              Trending Packed Essentials
            </h2>
            <div className="flex flex-wrap gap-2">
              {TRENDING_SEARCHES.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => {
                    setQuery(term);
                    saveRecent(term);
                  }}
                  className="flex items-center gap-1.5 bg-white border border-zinc-200 rounded-full px-3 py-1.5 text-xs font-semibold text-zinc-900 hover:border-black transition"
                >
                  <TrendingUp className="w-3.5 h-3.5 text-black" />
                  {term}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : results.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No packed products found"
          subtitle="Sarkar Super Market carries packed groceries only (no fresh vegetables). Try another search term."
          actionLabel="Reset Search"
          onAction={() => {
            setQuery('');
            setDealsOnly(false);
            setUnder100(false);
          }}
        />
      ) : (
        <div className="p-4">
          <p className="text-xs font-bold text-zinc-500 mb-3">
            {results.length} {results.length === 1 ? 'item' : 'items'} found
          </p>
          <div className="grid grid-cols-2 gap-3">
            {results.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      )}
    </AppShell>
  );
}
