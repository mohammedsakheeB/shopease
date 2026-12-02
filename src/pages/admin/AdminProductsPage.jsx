import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Edit3,
  Eye,
  EyeOff,
  Plus,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import AdminLayout from '../../components/admin/AdminLayout';
import { useCatalog } from '../../context/CatalogContext';
import { useSettings } from '../../context/SettingsContext';
import { formatPrice, getDiscountPercent } from '../../utils/format';

export default function AdminProductsPage() {
  const {
    categories,
    products,
    toggleProductPublished,
    toggleProductFeatured,
    deleteProduct,
  } = useCatalog();
  const { settings } = useSettings();
  const cSym = settings.currencySymbol;

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all'); // all | published | unpublished | featured | low_stock

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q);
      const matchCat = categoryFilter === 'all' || p.categoryId === categoryFilter;
      const matchStatus =
        statusFilter === 'all' ||
        (statusFilter === 'published' && p.isPublished !== false) ||
        (statusFilter === 'unpublished' && p.isPublished === false) ||
        (statusFilter === 'featured' && p.isFeatured) ||
        (statusFilter === 'low_stock' && (p.stockQty ?? 0) <= (p.lowStockThreshold ?? 10));
      return matchQuery && matchCat && matchStatus;
    });
  }, [products, search, categoryFilter, statusFilter]);

  return (
    <AdminLayout
      title="Product Management"
      subtitle={`${products.length} total packed products (no loose vegetables)`}
      actions={
        <Link
          to="/admin/products/new"
          className="flex items-center gap-1.5 bg-black hover:bg-zinc-800 text-white text-xs font-extrabold px-3.5 py-2 rounded-xl transition"
        >
          <Plus className="w-4 h-4" /> Add Product
        </Link>
      }
    >
      {/* Filters */}
      <div className="bg-white rounded-2xl border border-zinc-200 p-4 mb-5 flex flex-col md:flex-row gap-3">
        <div className="flex-1 flex items-center gap-2 bg-zinc-100 border border-zinc-200 rounded-xl px-3 h-10">
          <Search className="w-4 h-4 text-zinc-400 shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by product name or brand..."
            className="flex-1 bg-transparent text-xs outline-none"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="bg-zinc-100 border border-zinc-200 rounded-xl px-3 h-10 text-xs font-bold outline-none"
        >
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-zinc-100 border border-zinc-200 rounded-xl px-3 h-10 text-xs font-bold outline-none"
        >
          <option value="all">All Statuses</option>
          <option value="published">Published Only</option>
          <option value="unpublished">Unpublished (Draft)</option>
          <option value="featured">Featured Only</option>
          <option value="low_stock">Low / Out of Stock</option>
        </select>
      </div>

      {/* Product Table */}
      <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-500 uppercase text-[10.5px]">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Price / Discount</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3 text-center">Featured</th>
                <th className="px-4 py-3 text-center">Published</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-zinc-500 font-semibold">
                    No matching products found.
                  </td>
                </tr>
              ) : (
                filtered.map((prod) => {
                  const cat = categories.find((c) => c.id === prod.categoryId);
                  const firstVar = prod.variants[0];
                  const disc = getDiscountPercent(firstVar?.mrp, firstVar?.price);
                  const stockQty = prod.stockQty ?? 0;
                  const lowThreshold = prod.lowStockThreshold ?? 10;
                  const img = prod.images?.[0] || prod.imageUri;

                  return (
                    <tr key={prod.id} className="hover:bg-zinc-50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-xl bg-zinc-100 border border-zinc-200 flex items-center justify-center overflow-hidden shrink-0">
                            {img ? (
                              <img src={img} alt={prod.name} className="w-full h-full object-cover" />
                            ) : (
                              <span className="text-xl">{prod.emoji || '📦'}</span>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-extrabold text-zinc-950 truncate max-w-[200px]">
                              {prod.name}
                            </p>
                            <p className="text-[11px] text-zinc-500">
                              {prod.brand} • {prod.variants.length} variant(s) •{' '}
                              {(prod.images?.length || (prod.imageUri ? 1 : 0))} img
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-semibold text-zinc-700">
                        {cat?.name || prod.categoryId}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-extrabold text-black">
                          {formatPrice(firstVar?.price, cSym)}{' '}
                          <span className="font-normal text-zinc-500">({firstVar?.label})</span>
                        </p>
                        {disc > 0 && (
                          <p className="text-[10.5px] font-bold text-green-600">
                            {disc}% OFF (MRP {formatPrice(firstVar?.mrp, cSym)})
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block text-[10.5px] font-extrabold px-2.5 py-0.5 rounded-full ${
                            stockQty === 0
                              ? 'bg-red-100 text-red-700'
                              : stockQty <= lowThreshold
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-green-100 text-green-700'
                          }`}
                        >
                          {stockQty === 0 ? 'Out of Stock (0)' : `${stockQty} units`}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            toggleProductFeatured(prod.id);
                            toast.success(
                              prod.isFeatured ? 'Removed from Featured' : 'Marked as Featured'
                            );
                          }}
                          className={`p-1.5 rounded-lg border transition ${
                            prod.isFeatured
                              ? 'bg-black border-black text-white'
                              : 'bg-white border-zinc-200 text-zinc-400 hover:text-black'
                          }`}
                          title="Toggle Featured"
                        >
                          <Star className="w-3.5 h-3.5" fill={prod.isFeatured ? 'currentColor' : 'none'} />
                        </button>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            toggleProductPublished(prod.id);
                            toast.success(
                              prod.isPublished !== false ? 'Product unpublished' : 'Product published'
                            );
                          }}
                          className={`inline-flex items-center gap-1 text-[10.5px] font-extrabold px-2.5 py-1 rounded-full ${
                            prod.isPublished !== false
                              ? 'bg-zinc-900 text-white'
                              : 'bg-zinc-200 text-zinc-600'
                          }`}
                        >
                          {prod.isPublished !== false ? (
                            <>
                              <Eye className="w-3 h-3" /> Published
                            </>
                          ) : (
                            <>
                              <EyeOff className="w-3 h-3" /> Draft
                            </>
                          )}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            to={`/admin/products/${prod.id}`}
                            className="p-1.5 rounded-lg border border-zinc-200 hover:bg-zinc-100 text-black"
                            title="Edit Product"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`Delete "${prod.name}" permanently?`)) {
                                deleteProduct(prod.id);
                                toast.success('Product deleted');
                              }
                            }}
                            className="p-1.5 rounded-lg border border-zinc-200 hover:bg-red-50 text-red-600"
                            title="Delete Product"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}
