import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Phone, Printer, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import AdminLayout from '../../components/admin/AdminLayout';
import {
  OrderDetailModal,
  PrintableInvoiceModal,
} from '../../components/admin/OrderInvoiceModals';
import { useOrders } from '../../context/OrderContext';
import { useSettings } from '../../context/SettingsContext';
import { formatDateTime, formatPrice } from '../../utils/format';

const STATUS_FILTERS = [
  { id: 'all', label: 'All Orders' },
  { id: 'pending', label: 'Pending' },
  { id: 'placed', label: 'Placed' },
  { id: 'packed', label: 'Packed' },
  { id: 'out_for_delivery', label: 'Out for Delivery' },
  { id: 'delivered', label: 'Delivered' },
  { id: 'cancelled', label: 'Cancelled' },
];

const STATUS_STYLE = {
  placed: 'bg-zinc-900 text-white',
  packed: 'bg-amber-100 text-amber-800',
  out_for_delivery: 'bg-zinc-200 text-black',
  delivered: 'bg-green-100 text-green-700',
  cancelled: 'bg-red-100 text-red-700',
};

export default function AdminOrdersPage() {
  const [searchParams] = useSearchParams();
  const { orders, updateOrderStatus } = useOrders();
  const { settings } = useSettings();
  const cSym = settings.currencySymbol;

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || 'all');
  const [selectedOrderId, setSelectedOrderId] = useState(searchParams.get('order') || null);
  const [invoiceOrderId, setInvoiceOrderId] = useState(null);

  useEffect(() => {
    const s = searchParams.get('status');
    if (s) setStatusFilter(s);
    const ordId = searchParams.get('order');
    if (ordId) setSelectedOrderId(ordId);
  }, [searchParams]);

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) || null,
    [orders, selectedOrderId]
  );
  const invoiceOrder = useMemo(
    () => orders.find((o) => o.id === invoiceOrderId) || null,
    [orders, invoiceOrderId]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      const matchStatus =
        statusFilter === 'all' ||
        (statusFilter === 'pending' &&
          (o.status === 'placed' || o.status === 'packed' || o.status === 'out_for_delivery')) ||
        o.status === statusFilter;
      const addr = o.address || {};
      const matchQuery =
        !q ||
        o.orderNumber.toLowerCase().includes(q) ||
        (addr.recipientName || o.customerName || '').toLowerCase().includes(q) ||
        (addr.phone || o.customerPhone || '').toLowerCase().includes(q) ||
        (addr.pincode || '').toLowerCase().includes(q) ||
        o.items.some((i) => i.name.toLowerCase().includes(q));
      return matchStatus && matchQuery;
    });
  }, [orders, search, statusFilter]);

  const handleStatusChange = async (orderId, newStatus) => {
    await updateOrderStatus(orderId, newStatus);
    toast.success(`Order updated to ${newStatus.replace(/_/g, ' ')}`);
  };

  return (
    <AdminLayout
      title="Order Management"
      subtitle={`${orders.length} total orders • Click any order to view full items, phone & print invoice`}
    >
      {/* Search & Filter Bar */}
      <div className="bg-white rounded-2xl border border-zinc-200 p-4 mb-5 space-y-3">
        <div className="flex items-center gap-2 bg-zinc-100 border border-zinc-200 rounded-xl px-3 h-10">
          <Search className="w-4 h-4 text-zinc-400 shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by order #, customer name, phone, item, or pincode..."
            className="flex-1 bg-transparent text-xs outline-none"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold border shrink-0 transition ${
                statusFilter === f.id
                  ? 'bg-black border-black text-white'
                  : 'bg-zinc-100 border-zinc-200 text-zinc-800'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-bold text-zinc-700">No matching orders found</p>
            <p className="text-xs text-zinc-400 mt-1">
              Customer orders will show here with ordered items, delivery address, phone number &
              printable invoice.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-500 uppercase text-[10.5px]">
                <tr>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Customer & Phone</th>
                  <th className="px-4 py-3">Items Ordered</th>
                  <th className="px-4 py-3">Delivery Address</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {filtered.map((ord) => {
                  const addr = ord.address || {};
                  return (
                    <tr
                      key={ord.id}
                      onClick={() => setSelectedOrderId(ord.id)}
                      className="hover:bg-zinc-100/80 cursor-pointer transition"
                    >
                      <td className="px-4 py-3">
                        <p className="font-extrabold text-black underline decoration-zinc-300">
                          {ord.orderNumber}
                        </p>
                        <p className="text-[11px] text-zinc-400">{formatDateTime(ord.createdAt)}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-bold text-zinc-950">
                          {addr.recipientName || ord.customerName}
                        </p>
                        <div
                          className="flex items-center gap-2 mt-0.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <span className="text-[11px] text-zinc-600">{addr.phone || 'N/A'}</span>
                          {addr.phone && (
                            <a
                              href={`tel:${addr.phone}`}
                              className="inline-flex items-center gap-1 bg-black text-white text-[10px] font-bold px-2 py-0.5 rounded"
                            >
                              <Phone className="w-2.5 h-2.5" /> Call
                            </a>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 max-w-[200px]">
                        <p className="font-semibold text-zinc-800 line-clamp-2">
                          {ord.items
                            .map((i) => `${i.quantity}× ${i.name} (${i.variantLabel})`)
                            .join(', ')}
                        </p>
                      </td>
                      <td className="px-4 py-3 max-w-[200px]">
                        <p className="text-zinc-700 line-clamp-2">
                          {addr.houseNo}, {addr.street}, {addr.city} - {addr.pincode}
                        </p>
                      </td>
                      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                        <select
                          value={ord.status}
                          onChange={(e) => handleStatusChange(ord.id, e.target.value)}
                          className={`text-[10.5px] font-extrabold px-2.5 py-1 rounded-full uppercase outline-none cursor-pointer ${
                            STATUS_STYLE[ord.status] || STATUS_STYLE.placed
                          }`}
                        >
                          <option value="placed" className="bg-white text-black">
                            Placed
                          </option>
                          <option value="packed" className="bg-white text-black">
                            Packed
                          </option>
                          <option value="out_for_delivery" className="bg-white text-black">
                            Out for Delivery
                          </option>
                          <option value="delivered" className="bg-white text-black">
                            Delivered
                          </option>
                          <option value="cancelled" className="bg-white text-black">
                            Cancelled
                          </option>
                        </select>
                      </td>
                      <td className="px-4 py-3 font-black text-black">
                        {formatPrice(ord.grandTotal, cSym)}
                      </td>
                      <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedOrderId(ord.id)}
                            className="px-2.5 py-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-100 text-xs font-bold text-black"
                          >
                            View Items
                          </button>
                          <button
                            type="button"
                            onClick={() => setInvoiceOrderId(ord.id)}
                            className="p-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-100 text-black"
                            title="Print Invoice"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <OrderDetailModal
        order={selectedOrder}
        currencySymbol={cSym}
        onClose={() => setSelectedOrderId(null)}
        onStatusChange={handleStatusChange}
        onOpenInvoice={(ord) => {
          setSelectedOrderId(null);
          setInvoiceOrderId(ord.id);
        }}
      />

      <PrintableInvoiceModal
        order={invoiceOrder}
        settings={settings}
        onClose={() => setInvoiceOrderId(null)}
      />
    </AdminLayout>
  );
}
