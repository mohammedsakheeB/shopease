import React from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Check, CheckCircle2, RefreshCw, XCircle } from 'lucide-react';
import AppShell from '../components/AppShell';
import EmptyState from '../components/EmptyState';
import { ORDER_STEPS, useOrders } from '../context/OrderContext';
import { useCart } from '../context/CartContext';
import { useCatalog } from '../context/CatalogContext';
import { useSettings } from '../context/SettingsContext';
import { formatDateTime, formatPrice } from '../utils/format';

export default function OrderDetailPage() {
  const { orderId, justPlaced } = { orderId: useParams().orderId, justPlaced: useSearchParams()[0].get('placed') === '1' };
  const navigate = useNavigate();
  const { orders, advanceOrderStatus, cancelOrder } = useOrders();
  const { addToCart } = useCart();
  const { products } = useCatalog();
  const { settings } = useSettings();
  const cSym = settings.currencySymbol;

  const order = orders.find((o) => o.id === orderId);
  if (!order) {
    return (
      <AppShell showBottomNav={false} showFloatingCart={false}>
        <EmptyState title="Order not found" actionLabel="Go Home" onAction={() => navigate('/')} />
      </AppShell>
    );
  }

  const currentStepIdx = ORDER_STEPS.findIndex((s) => s.key === order.status);
  const isCancelled = order.status === 'cancelled';

  const handleReorder = () => {
    order.items.forEach((item) => {
      const prod = products.find((p) => p.id === item.productId);
      const variant = prod?.variants.find((v) => v.id === item.variantId) || prod?.variants[0];
      if (prod && variant) addToCart(prod, variant, item.quantity);
    });
    navigate('/cart');
  };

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
        <h1 className="text-base font-extrabold text-black">{order.orderNumber}</h1>
        <div className="w-9" />
      </header>

      <div className="p-4 space-y-4">
        {justPlaced && (
          <div className="bg-green-50 border border-green-200 rounded-2xl p-3.5 flex items-center gap-3">
            <CheckCircle2 className="w-6 h-6 text-green-600 shrink-0" />
            <div>
              <p className="text-sm font-extrabold text-green-700">Order Confirmed!</p>
              <p className="text-xs text-zinc-700 mt-0.5">
                Sarkar Super Market is packing your sealed groceries now.
              </p>
            </div>
          </div>
        )}

        {/* Tracking Timeline */}
        <div className="bg-white rounded-2xl border border-zinc-200 p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-extrabold text-zinc-950">Order Tracking</h2>
            <span className="text-[11px] text-zinc-400">{formatDateTime(order.createdAt)}</span>
          </div>

          {isCancelled ? (
            <div className="flex items-center gap-2 bg-red-50 text-red-700 rounded-xl p-3 text-xs font-bold">
              <XCircle className="w-5 h-5" /> This order was cancelled.
            </div>
          ) : (
            <div className="space-y-0">
              {ORDER_STEPS.map((step, idx) => {
                const completed = idx <= currentStepIdx;
                const isLast = idx === ORDER_STEPS.length - 1;
                return (
                  <div key={step.key} className="flex gap-3">
                    <div className="flex flex-col items-center w-6">
                      <div
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                          completed ? 'bg-black border-black text-white' : 'bg-white border-zinc-300'
                        }`}
                      >
                        {completed && <Check className="w-3 h-3" />}
                      </div>
                      {!isLast && (
                        <div
                          className={`w-0.5 h-7 ${
                            idx < currentStepIdx ? 'bg-black' : 'bg-zinc-200'
                          }`}
                        />
                      )}
                    </div>
                    <div className="pb-3.5">
                      <p
                        className={`text-xs font-bold ${
                          completed ? 'text-black' : 'text-zinc-400'
                        }`}
                      >
                        {step.label}
                      </p>
                      <p className="text-[11px] text-zinc-500">{step.subtitle}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {!isCancelled && order.status !== 'delivered' && (
            <div className="flex gap-2 mt-2">
              <button
                type="button"
                onClick={() => advanceOrderStatus(order.id)}
                className="flex-1 bg-zinc-100 border border-black text-black text-xs font-bold py-2.5 rounded-xl"
              >
                Update Next Tracking Stage
              </button>
              {order.status === 'placed' && (
                <button
                  type="button"
                  onClick={() => cancelOrder(order.id)}
                  className="bg-red-50 text-red-600 text-xs font-bold px-4 py-2.5 rounded-xl"
                >
                  Cancel
                </button>
              )}
            </div>
          )}
        </div>

        {/* Delivery Info */}
        <div className="bg-white rounded-2xl border border-zinc-200 p-4 text-xs space-y-1.5">
          <h2 className="text-sm font-extrabold text-zinc-950 mb-1">Delivery & Payment</h2>
          <p className="text-zinc-600">
            <strong className="text-zinc-950">Slot:</strong> {order.deliverySlot?.title} (
            {order.deliverySlot?.subtitle})
          </p>
          <p className="text-zinc-600">
            <strong className="text-zinc-950">Payment:</strong> {order.paymentMethod?.title}
          </p>
          <p className="text-zinc-600">
            <strong className="text-zinc-950">Deliver To:</strong> {order.address?.recipientName} —{' '}
            {order.address?.houseNo}, {order.address?.street}, {order.address?.city} -{' '}
            {order.address?.pincode}
          </p>
        </div>

        {/* Items */}
        <div className="bg-white rounded-2xl border border-zinc-200 p-4">
          <h2 className="text-sm font-extrabold text-zinc-950 mb-2">
            Packed Items ({order.items.length})
          </h2>
          <div className="space-y-2">
            {order.items.map((item) => (
              <div key={item.key} className="flex items-center gap-3 text-xs">
                <span className="text-xl">{item.emoji || '📦'}</span>
                <div className="flex-1">
                  <p className="font-bold text-zinc-950">{item.name}</p>
                  <p className="text-zinc-500">
                    {item.variantLabel} × {item.quantity}
                  </p>
                </div>
                <span className="font-extrabold text-black">
                  {formatPrice(item.price * item.quantity, cSym)}
                </span>
              </div>
            ))}
          </div>

          <div className="border-t border-zinc-200 mt-3 pt-2.5 space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="text-zinc-500">Item Total</span>
              <span className="font-bold">{formatPrice(order.itemTotal, cSym)}</span>
            </div>
            {order.couponDiscount > 0 && (
              <div className="flex justify-between">
                <span className="text-zinc-500">Coupon ({order.couponCode})</span>
                <span className="font-bold text-green-600">
                  −{formatPrice(order.couponDiscount, cSym)}
                </span>
              </div>
            )}
            {order.taxAmount > 0 && (
              <div className="flex justify-between">
                <span className="text-zinc-500">Tax / GST</span>
                <span className="font-bold">{formatPrice(order.taxAmount, cSym)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-zinc-500">Delivery Fee</span>
              <span className="font-bold">
                {order.deliveryFee === 0 ? 'FREE' : formatPrice(order.deliveryFee, cSym)}
              </span>
            </div>
            <div className="flex justify-between pt-1.5 text-sm font-extrabold text-black">
              <span>Grand Total</span>
              <span>{formatPrice(order.grandTotal, cSym)}</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleReorder}
          className="w-full flex items-center justify-center gap-2 bg-black text-white text-sm font-extrabold py-3.5 rounded-xl"
        >
          <RefreshCw className="w-4 h-4" /> Reorder All Items
        </button>
      </div>
    </AppShell>
  );
}
