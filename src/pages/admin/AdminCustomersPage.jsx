import React, { useMemo, useState } from 'react';
import { Phone, Search, Users, X } from 'lucide-react';
import AdminLayout from '../../components/admin/AdminLayout';
import { useAuth } from '../../context/AuthContext';
import { useOrders } from '../../context/OrderContext';
import { useSettings } from '../../context/SettingsContext';
import { formatDateTime, formatPrice } from '../../utils/format';

export default function AdminCustomersPage() {
  const { customers } = useAuth();
  const { orders } = useOrders();
  const { settings } = useSettings();
  const cSym = settings.currencySymbol;

  const [search, setSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  const enrichedCustomers = useMemo(() => {
    const map = {};
    customers.forEach((c) => {
      map[c.id] = {
        ...c,
        orders: [],
        totalSpent: 0,
      };
    });

    orders.forEach((ord) => {
      const custId = ord.userId === 'guest-user' ? `cust-${ord.address?.phone || ord.id}` : ord.userId;
      if (!map[custId]) {
        map[custId] = {
          id: custId,
          name: ord.address?.recipientName || ord.customerName || 'Customer',
          email: ord.customerEmail || '',
          phone: ord.address?.phone || ord.customerPhone || '',
          addresses: ord.address ? [ord.address] : [],
          createdAt: ord.createdAt,
          orders: [],
          totalSpent: 0,
        };
      }
      map[custId].orders.push(ord);
      if (ord.status !== 'cancelled') {
        map[custId].totalSpent += Number(ord.grandTotal) || 0;
      }
      if (ord.address?.phone && !map[custId].phone) {
        map[custId].phone = ord.address.phone;
      }
      if (ord.address) {
        const exists = (map[custId].addresses || []).some(
          (a) => a.houseNo === ord.address.houseNo && a.pincode === ord.address.pincode
        );
        if (!exists) {
          map[custId].addresses = [...(map[custId].addresses || []), ord.address];
        }
      }
    });

    return Object.values(map).sort((a, b) => b.totalSpent - a.totalSpent);
  }, [customers, orders]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return enrichedCustomers;
    return enrichedCustomers.filter(
      (c) =>
        (c.name || '').toLowerCase().includes(q) ||
        (c.email || '').toLowerCase().includes(q) ||
        (c.phone || '').toLowerCase().includes(q)
    );
  }, [enrichedCustomers, search]);

  return (
    <AdminLayout
      title="Customer Management"
      subtitle={`${enrichedCustomers.length} registered or ordering customer(s)`}
    >
      <div className="bg-white rounded-2xl border border-zinc-200 p-4 mb-5">
        <div className="flex items-center gap-2 bg-zinc-100 border border-zinc-200 rounded-xl px-3 h-10">
          <Search className="w-4 h-4 text-zinc-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customers by name, email, or phone..."
            className="flex-1 bg-transparent text-xs outline-none"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <Users className="w-8 h-8 text-zinc-300 mx-auto mb-2" />
            <p className="text-sm font-bold text-zinc-700">No customers yet</p>
            <p className="text-xs text-zinc-400 mt-1">
              Customers will appear here automatically when they sign up or place orders.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-500 uppercase text-[10.5px]">
                <tr>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Orders</th>
                  <th className="px-4 py-3">Total Spent</th>
                  <th className="px-4 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {filtered.map((cust) => (
                  <tr key={cust.id} className="hover:bg-zinc-50">
                    <td className="px-4 py-3">
                      <p className="font-extrabold text-zinc-950">{cust.name}</p>
                      <p className="text-[11px] text-zinc-400">{cust.email || 'No email'}</p>
                    </td>
                    <td className="px-4 py-3 font-semibold text-zinc-700">
                      {cust.phone || 'N/A'}
                    </td>
                    <td className="px-4 py-3 font-bold">{cust.orders.length}</td>
                    <td className="px-4 py-3 font-black text-black">
                      {formatPrice(cust.totalSpent, cSym)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedCustomer(cust)}
                        className="px-3 py-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-100 font-bold text-black"
                      >
                        View History
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Customer Detail Modal */}
      {selectedCustomer && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white rounded-3xl p-6 max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-black text-black">{selectedCustomer.name}</h2>
                <p className="text-xs text-zinc-500">
                  {selectedCustomer.email || 'No email'} • Joined{' '}
                  {formatDateTime(selectedCustomer.createdAt)}
                </p>
              </div>
              <button type="button" onClick={() => setSelectedCustomer(null)}>
                <X className="w-5 h-5 text-black" />
              </button>
            </div>

            <div className="bg-zinc-100 border border-zinc-200 rounded-2xl p-4 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-zinc-800">
                  📞 {selectedCustomer.phone || 'No phone'}
                </span>
                {selectedCustomer.phone && (
                  <a
                    href={`tel:${selectedCustomer.phone}`}
                    className="inline-flex items-center gap-1 bg-black text-white px-2.5 py-1 rounded-lg font-bold"
                  >
                    <Phone className="w-3 h-3" /> Call
                  </a>
                )}
              </div>
              <div>
                <p className="font-bold text-zinc-900">Saved Addresses:</p>
                {selectedCustomer.addresses?.length > 0 ? (
                  selectedCustomer.addresses.map((a, i) => (
                    <p key={i} className="text-zinc-600 mt-1">
                      • {a.label}: {a.houseNo}, {a.street}, {a.city} - {a.pincode}
                    </p>
                  ))
                ) : (
                  <p className="text-zinc-400 mt-0.5">No saved addresses yet</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-extrabold text-zinc-950">
                Order History ({selectedCustomer.orders.length})
              </h3>
              {selectedCustomer.orders.length === 0 ? (
                <p className="text-xs text-zinc-400 py-4 text-center">No orders placed yet.</p>
              ) : (
                selectedCustomer.orders.map((ord) => (
                  <div
                    key={ord.id}
                    className="border border-zinc-200 rounded-xl p-3 text-xs space-y-1"
                  >
                    <div className="flex justify-between font-extrabold text-black">
                      <span>{ord.orderNumber}</span>
                      <span>{formatPrice(ord.grandTotal, cSym)}</span>
                    </div>
                    <div className="flex justify-between text-zinc-500">
                      <span>{formatDateTime(ord.createdAt)}</span>
                      <span className="uppercase font-bold">{ord.status.replace(/_/g, ' ')}</span>
                    </div>
                    <p className="text-zinc-600">
                      {ord.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
