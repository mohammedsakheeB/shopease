import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import AppShell from '../components/AppShell';
import { useCatalog } from '../context/CatalogContext';
import { useSettings } from '../context/SettingsContext';

export default function CategoriesPage() {
  const { activeCategories, publishedProducts } = useCatalog();
  const { settings } = useSettings();

  return (
    <AppShell>
      <header className="sticky top-0 z-20 bg-white border-b border-zinc-200 px-4 py-3.5">
        <h1 className="text-xl font-extrabold text-black">All Categories</h1>
        <p className="text-xs text-zinc-500 mt-0.5">{settings.tagline}</p>
      </header>

      <div className="p-4 grid grid-cols-2 gap-3">
        {activeCategories.map((cat) => {
          const count = publishedProducts.filter((p) => p.categoryId === cat.id).length;
          return (
            <Link
              key={cat.id}
              to={`/category/${cat.id}`}
              className="bg-white rounded-2xl border border-zinc-200 p-3.5 hover:border-black transition flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <div className="w-12 h-12 rounded-full bg-zinc-100 flex items-center justify-center text-2xl overflow-hidden">
                    {cat.imageUri ? (
                      <img src={cat.imageUri} alt={cat.name} className="w-full h-full object-cover" />
                    ) : (
                      cat.icon
                    )}
                  </div>
                  <ChevronRight className="w-4 h-4 text-zinc-400" />
                </div>
                <h2 className="text-[15px] font-extrabold text-zinc-950">{cat.name}</h2>
                <p className="text-[11.5px] text-zinc-500 mt-1 line-clamp-2 min-h-[30px]">
                  {cat.subtitle}
                </p>
              </div>
              <span className="mt-3 self-start inline-block bg-zinc-100 text-black text-[10.5px] font-bold px-2 py-1 rounded-md">
                {count} Packed Items
              </span>
            </Link>
          );
        })}
      </div>
    </AppShell>
  );
}
