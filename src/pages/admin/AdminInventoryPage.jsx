import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertTriangle, History, Minus, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import AdminLayout from '../../components/admin/AdminLayout';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useCatalog } from '../../context/CatalogContext';
import { formatDateTime } from '../../utils/format';

export default function AdminInventoryPage() {
  const [searchParams] = useSearchParams();
  const { adminUser } = useAdminAuth();
  const { products, stockMovements, adjustStock } = useCatalog();
  const [tab, setTab] = useState('stock'); // 'stock' | 'history'
  const [filter, setFilter] = useState(searchParams.get('filter') || 'all'); // 'all' | 'low' | 'out'
  const [search, setSearch] = useState('');
  const [draftQty, setDraftQty] = useState({});

  useEffect(() => {
    const f = searchParams.get('filter');
    if (f) {
      setTab('stock');
      setFilter(f);
    }
  }, [searchParams]);

  const counts = useMemo(() => {
    const out = products.filter((p) => (p.stockQty ?? 0) === 0).length;
    const low = products.filter(
      (p) => (p.stockQty ?? 0) > 0 && (p.stockQty ?? 0) <= (p.lowStockThreshold ?? 10)
    ).length;
    return { out, low, healthy: products.length - out - low };
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchSearch =
        !q || p.name.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q);
      const qty = p.stockQty ?? 0;
      const thr = p.lowStockThreshold ?? 10;
      const matchFilter =
        filter === 'all' ||
        (filter === 'out' && qty === 0) ||
        (filter === 'low' && qty <= thr);
      return matchSearch && matchFilter;
    });
  }, [products, search, filter]);

  const handleExactSave = async (prod) => {
    const val = draftQty[prod.id];
    if (val === undefined || val === '') return;
    await adjustStock(prod.id, Number(val), 'exact', 'Manual Stock Update', adminUser?.name || 'Admin');
    setDraftQty((prev) => {
      const next = { ...prev };
      delete next[prod.id];
      return next;
    });
    toast.success(`Updated stock for ${prod.name}`);
  };

  return (
    <AdminLayout
      title="Inventory Management"
      subtitle="Track stock levels, low-stock alerts, out-of-stock SKUs & movement history"
    >
      {/* Alert Summary */}
      <div className="grid grid-cols-3 gap-4 mb-5">
        <div className="bg-white rounded-2xl border border-zinc-200 p-4">
          <p className="text-xs font-bold text-zinc-500">Healthy Stock</p>
          <p className="text-2xl font-black text-green-600 mt-1">{counts.healthy}</p>
        </div>
        <div className="bg-amber-50 rounded-2xl border border-amber-200 p-4">
          <p className="text-xs font-bold text-amber-800 flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5" /> Low-Stock Alerts
          </p>
          <p className="text-2xl font-black text-amber-900 mt-1">{counts.low}</p>
        </div>
        <div className="bg-red-50 rounded-2xl border border-red-200 p-4">
          <p className="text-xs font-bold text-red-700">Out of Stock</p>
          <p className="text-2xl font-black text-red-700 mt-1">{counts.out}</p>
        </div>
      </div>

      {/* Mode Switch */}
      <div className="flex gap-2 mb-5">
        <button
          type="button"
          onClick={() => setTab('stock')}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold border transition ${
            tab === 'stock'
              ? 'bg-black border-black text-white'
              : 'bg-white border-zinc-200 text-zinc-800'
          }`}
        >
          Live Stock Levels
        </button>
        <button
          type="button"
          onClick={() => setTab('history')}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold border transition ${
            tab === 'history'
              ? 'bg-black border-black text-white'
              : 'bg-white border-zinc-200 text-zinc-800'
          }`}
        >
          <History className="w-3.5 h-3.5" /> Stock Movement History ({stockMovements.length})
        </button>
      </div>

      {tab === 'stock' ? (
        <>
          <div className="bg-white rounded-2xl border border-zinc-200 p-4 mb-5 flex flex-col sm:flex-row gap-3">
            <div className="flex-1 flex items-center gap-2 bg-zinc-100 border border-zinc-200 rounded-xl px-3 h-10">
              <Search className="w-4 h-4 text-zinc-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search SKU or brand..."
                className="flex-1 bg-transparent text-xs outline-none"
              />
            </div>
            <div className="flex gap-2">
              {[
                { id: 'all', label: 'All SKUs' },
                { id: 'low', label: 'Low / Out Alert' },
                { id: 'out', label: 'Out of Stock' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold border ${
                    filter === f.id
                      ? 'bg-black border-black text-white'
                      : 'bg-zinc-100 border-zinc-200 text-zinc-800'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-500 uppercase text-[10.5px]">
                  <tr>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Current Stock</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Quick Adjust / Set Exact</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {filtered.map((prod) => {
                    const qty = prod.stockQty ?? 0;
                    const thr = prod.lowStockThreshold ?? 10;
                    const img = prod.images?.[0] || prod.imageUri;
                    return (
                      <tr key={prod.id} className="hover:bg-zinc-50">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-zinc-100 flex items-center justify-center overflow-hidden shrink-0">
                              {img ? (
                                <img src={img} alt={prod.name} className="w-full h-full object-cover" />
                              ) : (
                                <span className="text-lg">{prod.emoji || '📦'}</span>
                              )}
                            </div>
                            <div>
                              <p className="font-extrabold text-zinc-950">{prod.name}</p>
                              <p className="text-[11px] text-zinc-500">
                                {prod.brand} • Alert ≤ {thr}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-black text-sm text-black">{qty}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`text-[10.5px] font-extrabold px-2.5 py-1 rounded-full ${
                              qty === 0
                                ? 'bg-red-100 text-red-700'
                                : qty <= thr
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-green-100 text-green-700'
                            }`}
                          >
                            {qty === 0 ? 'Out of Stock' : qty <= thr ? 'Low Stock' : 'In Stock'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                adjustStock(prod.id, -1, 'delta', 'Manual -1', adminUser?.name)
                              }
                              className="w-7 h-7 rounded-lg border border-zinc-200 bg-white flex items-center justify-center hover:bg-zinc-100"
                              title="-1"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                adjustStock(prod.id, 10, 'delta', 'Restock +10', adminUser?.name)
                              }
                              className="px-2.5 h-7 rounded-lg border border-zinc-200 bg-white text-[11px] font-bold hover:bg-zinc-100"
                            >
                              +10
                            </button>
                            <input
                              type="number"
                              min="0"
                              value={draftQty[prod.id] ?? ''}
                              onChange={(e) =>
                                setDraftQty((prev) => ({ ...prev, [prod.id]: e.target.value }))
                              }
                              placeholder={String(qty)}
                              className="w-16 h-7 bg-zinc-100 border border-zinc-200 rounded-lg px-2 text-xs text-center outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => handleExactSave(prod)}
                              className="px-2.5 h-7 rounded-lg bg-black text-white text-[11px] font-bold"
                            >
                              Set
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden">
          {stockMovements.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-bold text-zinc-700">No stock movements recorded yet</p>
              <p className="text-xs text-zinc-400 mt-1">
                Stock updates, restocks, and customer order deductions will appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-500 uppercase text-[10.5px]">
                  <tr>
                    <th className="px-4 py-3">Date / Time</th>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Change</th>
                    <th className="px-4 py-3">Stock</th>
                    <th className="px-4 py-3">Reason</th>
                    <th className="px-4 py-3">By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {stockMovements.map((m) => (
                    <tr key={m.id}>
                      <td className="px-4 py-3 text-zinc-500">{formatDateTime(m.createdAt)}</td>
                      <td className="px-4 py-3 font-bold text-zinc-950">{m.productName}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`font-extrabold ${
                            m.change > 0 ? 'text-green-600' : 'text-red-600'
                          }`}
                        >
                          {m.change > 0 ? `+${m.change}` : m.change}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-zinc-700">
                        {m.previousQty} → <strong>{m.newQty}</strong>
                      </td>
                      <td className="px-4 py-3 text-zinc-600">{m.reason}</td>
                      <td className="px-4 py-3 text-zinc-500">{m.actor}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </AdminLayout>
  );
}
