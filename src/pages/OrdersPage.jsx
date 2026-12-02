import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ReceiptText } from 'lucide-react';
import AppShell from '../components/AppShell';
import EmptyState from '../components/EmptyState';
import { useOrders } from '../context/OrderContext';
import { useSettings } from '../context/SettingsContext';
import { formatDateTime, formatPrice } from '../utils/format';

const STATUS_META = {
  placed: 'bg-zinc-100 text-zinc-900',
  packed: 'bg-amber-100 text-amber-800',
  out_for_delivery: 'bg-zinc-200 text-black',
  delivered: 'bg-green-100 text-green-700',
  cancelled: 'bg-red-100 text-red-700',
};

const STATUS_LABEL = {
  placed: 'Placed',
  packed: 'Packed',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export default function OrdersPage() {
  const navigate = useNavigate();
  const { orders } = useOrders();
  const { settings } = useSettings();

  return (
    <AppShell showBottomNav={false} showFloatingCart={false}>
      <header className="sticky top-0 z-20 bg-white border-b border-zinc-200 px-4 py-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="w-9 h-9 rounded-full bg-zinc-100 flex items-center justify-center"
        >
          <ArrowLeft className="w-5 h-5 text-black" />
        </button>
        <h1 className="text-base font-extrabold text-black">My Orders</h1>
        <div className="w-9" />
      </header>

      {orders.length === 0 ? (
        <EmptyState
          icon={ReceiptText}
          title="No orders yet"
          subtitle="Your Sarkar Super Market orders and live tracking updates will appear here."
          actionLabel="Browse Packed Groceries"
          onAction={() => navigate('/')}
        />
      ) : (
        <div className="p-4 space-y-3">
          {orders.map((order) => (
            <Link
              key={order.id}
              to={`/orders/${order.id}`}
              className="block bg-white rounded-2xl border border-zinc-200 p-3.5 hover:border-black transition"
            >
              <div className="flex items-start justify-between mb-2">
                <div>
                  <p className="text-sm font-extrabold text-black">{order.orderNumber}</p>
                  <p className="text-[11px] text-zinc-400">{formatDateTime(order.createdAt)}</p>
                </div>
                <span
                  className={`text-[11px] font-extrabold px-2.5 py-1 rounded-full ${
                    STATUS_META[order.status] || STATUS_META.placed
                  }`}
                >
                  {STATUS_LABEL[order.status] || 'Placed'}
                </span>
              </div>
              <p className="text-xs text-zinc-600 line-clamp-2 mb-3">
                {order.items.map((i) => `${i.quantity}x ${i.name} (${i.variantLabel})`).join(', ')}
              </p>
              <div className="flex items-center justify-between pt-2.5 border-t border-zinc-200 text-xs">
                <span className="font-extrabold text-zinc-900">
                  Total: {formatPrice(order.grandTotal, settings.currencySymbol)}
                </span>
                <span className="font-extrabold text-black">Track Order →</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </AppShell>
  );
}
