import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Clock,
  IndianRupee,
  Package,
  ReceiptText,
  TrendingUp,
  Users,
} from 'lucide-react';
import toast from 'react-hot-toast';
import AdminLayout from '../../components/admin/AdminLayout';
import {
  OrderDetailModal,
  PrintableInvoiceModal,
} from '../../components/admin/OrderInvoiceModals';
import { useAuth } from '../../context/AuthContext';
import { useCatalog } from '../../context/CatalogContext';
import { useOrders } from '../../context/OrderContext';
import { useSettings } from '../../context/SettingsContext';
import { formatDateTime, formatPrice } from '../../utils/format';

const STATUS_STYLE = {
  placed: 'bg-zinc-900 text-white',
  packed: 'bg-amber-100 text-amber-800',
  out_for_delivery: 'bg-zinc-200 text-black',
  delivered: 'bg-green-100 text-green-700',
  cancelled: 'bg-red-100 text-red-700',
};

export default function AdminOverviewPage() {
  const { customers } = useAuth();
  const { products } = useCatalog();
  const { orders, updateOrderStatus } = useOrders();
  const { settings } = useSettings();
  const cSym = settings.currencySymbol;

  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [invoiceOrderId, setInvoiceOrderId] = useState(null);

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) || null,
    [orders, selectedOrderId]
  );
  const invoiceOrder = useMemo(
    () => orders.find((o) => o.id === invoiceOrderId) || null,
    [orders, invoiceOrderId]
  );

  const metrics = useMemo(() => {
    const validOrders = orders.filter((o) => o.status !== 'cancelled');
    const totalSales = validOrders.reduce((s, o) => s + (Number(o.grandTotal) || 0), 0);
    const pendingOrders = orders.filter(
      (o) => o.status === 'placed' || o.status === 'packed' || o.status === 'out_for_delivery'
    ).length;
    const lowStockProducts = products.filter(
      (p) => (p.stockQty ?? 0) <= (p.lowStockThreshold ?? 10)
    );
    return {
      totalSales,
      totalOrders: orders.length,
      totalCustomers: customers.length,
      totalProducts: products.length,
      pendingOrders,
      lowStockCount: lowStockProducts.length,
    };
  }, [orders, customers, products]);

  const chartDays = useMemo(() => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-IN', { weekday: 'short' });
      const dayOrders = orders.filter(
        (o) => o.status !== 'cancelled' && (o.createdAt || '').slice(0, 10) === key
      );
      const revenue = dayOrders.reduce((s, o) => s + (Number(o.grandTotal) || 0), 0);
      days.push({ key, label, revenue, count: dayOrders.length });
    }
    return days;
  }, [orders]);

  const maxRevenue = Math.max(1, ...chartDays.map((d) => d.revenue));

  const bestSellers = useMemo(() => {
    const map = {};
    orders
      .filter((o) => o.status !== 'cancelled')
      .forEach((o) => {
        o.items.forEach((item) => {
          if (!map[item.productId]) {
            map[item.productId] = {
              productId: item.productId,
              name: item.name,
              emoji: item.emoji || '📦',
              imageUri: item.imageUri || null,
              unitsSold: 0,
              revenue: 0,
            };
          }
          map[item.productId].unitsSold += item.quantity;
          map[item.productId].revenue += item.price * item.quantity;
        });
      });
    return Object.values(map)
      .sort((a, b) => b.unitsSold - a.unitsSold)
      .slice(0, 5);
  }, [orders]);

  const recentOrders = orders.slice(0, 6);

  const kpis = [
    {
      label: 'Total Sales',
      value: formatPrice(metrics.totalSales, cSym),
      icon: cSym === '₹' ? IndianRupee : null,
      symbol: cSym,
      sub: 'Excludes cancelled orders',
      to: '/admin/orders',
    },
    {
      label: 'Total Orders',
      value: metrics.totalOrders,
      icon: ReceiptText,
      sub: 'All time orders',
      to: '/admin/orders',
    },
    {
      label: 'Total Customers',
      value: metrics.totalCustomers,
      icon: Users,
      sub: 'Registered & ordering shoppers',
      to: '/admin/customers',
    },
    {
      label: 'Total Products',
      value: metrics.totalProducts,
      icon: Package,
      sub: 'Packed grocery SKUs',
      to: '/admin/products',
    },
    {
      label: 'Pending Orders',
      value: metrics.pendingOrders,
      icon: Clock,
      sub: 'Placed, packed & out for delivery',
      to: '/admin/orders?status=pending',
    },
    {
      label: 'Low-Stock Products',
      value: metrics.lowStockCount,
      icon: AlertTriangle,
      sub: 'At or below stock threshold',
      warn: metrics.lowStockCount > 0,
      to: '/admin/inventory?filter=low',
    },
  ];

  const handleStatusChange = async (orderId, newStatus) => {
    await updateOrderStatus(orderId, newStatus);
    toast.success(`Order updated to ${newStatus.replace(/_/g, ' ')}`);
  };

  return (
    <AdminLayout
      title="Dashboard Overview"
      subtitle={`Live store performance for ${settings.storeName}`}
    >
      {/* 6 Clickable KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4 mb-6">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Link
              key={kpi.label}
              to={kpi.to}
              className={`block bg-white rounded-2xl border p-4 transition hover:border-black hover:shadow-sm ${
                kpi.warn ? 'border-amber-300 bg-amber-50/40' : 'border-zinc-200'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-zinc-500">{kpi.label}</span>
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-sm ${
                    kpi.warn ? 'bg-amber-100 text-amber-800' : 'bg-zinc-100 text-black'
                  }`}
                >
                  {Icon ? <Icon className="w-4 h-4" /> : kpi.symbol}
                </div>
              </div>
              <p className="text-2xl font-black text-zinc-950">{kpi.value}</p>
              <p className="text-[11px] text-zinc-400 mt-1">{kpi.sub}</p>
            </Link>
          );
        })}
      </div>

      {/* Sales Chart + Best Selling Products */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-zinc-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-extrabold text-zinc-950 flex items-center gap-2">
                <TrendingUp className="w-4 h-4" /> Sales Chart (Last 7 Days)
              </h2>
              <p className="text-xs text-zinc-500">Daily revenue & order volume</p>
            </div>
            <span className="text-xs font-extrabold bg-zinc-100 px-3 py-1 rounded-full">
              Total: {formatPrice(metrics.totalSales, cSym)}
            </span>
          </div>

          <div className="h-52 flex items-end justify-between gap-3 pt-6 pb-2 border-b border-zinc-200">
            {chartDays.map((day) => {
              const barPct =
                day.revenue > 0 ? Math.max(10, Math.round((day.revenue / maxRevenue) * 100)) : 4;
              return (
                <div
                  key={day.key}
                  className="flex-1 flex flex-col items-center h-full justify-end group"
                >
                  <span className="text-[10px] font-bold text-zinc-500 mb-1 opacity-80">
                    {day.revenue > 0 ? formatPrice(day.revenue, cSym) : `${cSym}0`}
                  </span>
                  <div className="w-full max-w-[44px] flex-1 flex items-end">
                    <div
                      className={`w-full rounded-t-xl transition-all ${
                        day.revenue > 0 ? 'bg-black group-hover:bg-zinc-700' : 'bg-zinc-200'
                      }`}
                      style={{ height: `${barPct}%` }}
                      title={`${day.label}: ${formatPrice(day.revenue, cSym)} (${day.count} orders)`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex justify-between gap-3 pt-2">
            {chartDays.map((day) => (
              <div key={day.key} className="flex-1 text-center">
                <p className="text-xs font-bold text-zinc-700">{day.label}</p>
                <p className="text-[10px] text-zinc-400">{day.count} ord</p>
              </div>
            ))}
          </div>
        </div>

        {/* Best-Selling Products */}
        <div className="bg-white rounded-2xl border border-zinc-200 p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-extrabold text-zinc-950">Best-Selling Products</h2>
            <Link to="/admin/products" className="text-xs font-bold text-black hover:underline">
              All →
            </Link>
          </div>

          {bestSellers.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8">
              <Package className="w-8 h-8 text-zinc-300 mb-2" />
              <p className="text-xs font-bold text-zinc-600">No sales recorded yet</p>
              <p className="text-[11px] text-zinc-400 mt-1">
                Best-selling packed items will rank here as customers place orders.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {bestSellers.map((item, idx) => (
                <Link
                  key={item.productId}
                  to={`/admin/products/${item.productId}`}
                  className="flex items-center gap-3 p-2.5 rounded-xl bg-zinc-50 border border-zinc-200 hover:border-black transition"
                >
                  <span className="text-xs font-black text-zinc-400 w-4">#{idx + 1}</span>
                  <div className="w-10 h-10 rounded-lg bg-white border border-zinc-200 flex items-center justify-center overflow-hidden shrink-0">
                    {item.imageUri ? (
                      <img src={item.imageUri} alt={item.name} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-lg">{item.emoji}</span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-extrabold text-zinc-950 truncate">{item.name}</p>
                    <p className="text-[11px] text-zinc-500">{item.unitsSold} units sold</p>
                  </div>
                  <span className="text-xs font-black text-black">
                    {formatPrice(item.revenue, cSym)}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Orders Table (Click any order to view what the customer ordered) */}
      <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-extrabold text-zinc-950">Recent Orders</h2>
            <p className="text-xs text-zinc-500">
              Click any order row to view full items ordered, phone & delivery address
            </p>
          </div>
          <Link to="/admin/orders" className="text-xs font-bold text-black hover:underline">
            Manage All →
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-bold text-zinc-700">No orders yet</p>
            <p className="text-xs text-zinc-400 mt-1">
              Orders placed from the customer storefront will appear here in real time.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-500 uppercase text-[10.5px]">
                <tr>
                  <th className="px-5 py-3">Order</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Ordered Items</th>
                  <th className="px-5 py-3">Payment</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {recentOrders.map((ord) => (
                  <tr
                    key={ord.id}
                    onClick={() => setSelectedOrderId(ord.id)}
                    className="hover:bg-zinc-100/80 cursor-pointer transition"
                  >
                    <td className="px-5 py-3">
                      <p className="font-extrabold text-black underline decoration-zinc-300">
                        {ord.orderNumber}
                      </p>
                      <p className="text-[11px] text-zinc-400">{formatDateTime(ord.createdAt)}</p>
                    </td>
                    <td className="px-5 py-3">
                      <p className="font-bold text-zinc-900">
                        {ord.address?.recipientName || ord.customerName}
                      </p>
                      <p className="text-[11px] text-zinc-500">{ord.address?.phone}</p>
                    </td>
                    <td className="px-5 py-3 max-w-[240px]">
                      <p className="font-semibold text-zinc-800 line-clamp-2">
                        {ord.items
                          .map((i) => `${i.quantity}× ${i.name} (${i.variantLabel})`)
                          .join(', ')}
                      </p>
                    </td>
                    <td className="px-5 py-3 text-zinc-700">{ord.paymentMethod?.title || 'COD'}</td>
                    <td className="px-5 py-3">
                      <span
                        className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full uppercase ${
                          STATUS_STYLE[ord.status] || STATUS_STYLE.placed
                        }`}
                      >
                        {ord.status.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right font-black text-black">
                      {formatPrice(ord.grandTotal, cSym)}
                    </td>
                  </tr>
                ))}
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
