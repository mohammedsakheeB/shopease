import React from 'react';
import { Phone, Printer, X, XCircle } from 'lucide-react';
import { formatDateTime, formatPrice } from '../../utils/format';

export function OrderDetailModal({
  order,
  currencySymbol = '₹',
  onClose,
  onStatusChange,
  onOpenInvoice,
}) {
  if (!order) return null;

  return (
    <div
      className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white rounded-3xl p-6 max-h-[90vh] overflow-y-auto space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-black text-black">{order.orderNumber}</h2>
            <p className="text-xs text-zinc-400">{formatDateTime(order.createdAt)}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-zinc-100 flex items-center justify-center"
          >
            <X className="w-4 h-4 text-black" />
          </button>
        </div>

        {/* Customer Contact & Delivery Address */}
        <div className="bg-zinc-100 border border-zinc-200 rounded-2xl p-4 text-xs space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <p className="font-extrabold text-zinc-950">
              {order.address?.recipientName || order.customerName} (
              {order.address?.label || 'Home'})
            </p>
            {order.address?.phone && (
              <a
                href={`tel:${order.address.phone}`}
                className="inline-flex items-center gap-1 bg-black text-white px-2.5 py-1 rounded-lg font-bold"
              >
                <Phone className="w-3 h-3" /> {order.address.phone}
              </a>
            )}
          </div>
          <p className="text-zinc-700 leading-relaxed">
            📍 {order.address?.houseNo}, {order.address?.street}
            {order.address?.landmark ? `, ${order.address.landmark}` : ''},{' '}
            {order.address?.city} - {order.address?.pincode}
          </p>
          <p className="text-zinc-800 font-semibold">
            🕒 {order.deliverySlot?.title || 'Express'} • 💳{' '}
            {order.paymentMethod?.title || 'Cash on Delivery'}
          </p>
          {order.notes && <p className="text-zinc-500 italic">Note: {order.notes}</p>}
        </div>

        {/* Detailed Items Ordered by Customer */}
        <div className="border border-zinc-200 rounded-2xl p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-zinc-950">
              Items Ordered ({order.items.length})
            </h3>
            <span className="uppercase text-[10px] font-extrabold bg-zinc-100 px-2.5 py-0.5 rounded-full">
              {order.status.replace(/_/g, ' ')}
            </span>
          </div>

          <div className="divide-y divide-zinc-100">
            {order.items.map((item) => (
              <div key={item.key} className="py-2.5 flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-zinc-100 border border-zinc-200 flex items-center justify-center overflow-hidden shrink-0">
                  {item.imageUri ? (
                    <img
                      src={item.imageUri}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-xl">{item.emoji || '📦'}</span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-zinc-950 truncate">{item.name}</p>
                  <p className="text-[11px] text-zinc-500">
                    {item.brand ? `${item.brand} • ` : ''}
                    {item.variantLabel} × {item.quantity} @{' '}
                    {formatPrice(item.price, currencySymbol)}
                  </p>
                </div>
                <span className="font-extrabold text-black shrink-0">
                  {formatPrice(item.price * item.quantity, currencySymbol)}
                </span>
              </div>
            ))}
          </div>

          <div className="border-t border-zinc-200 pt-2.5 space-y-1">
            <div className="flex justify-between text-zinc-600">
              <span>Item Total</span>
              <span className="font-bold">{formatPrice(order.itemTotal, currencySymbol)}</span>
            </div>
            {order.couponDiscount > 0 && (
              <div className="flex justify-between text-green-600">
                <span>Coupon ({order.couponCode})</span>
                <span className="font-bold">
                  −{formatPrice(order.couponDiscount, currencySymbol)}
                </span>
              </div>
            )}
            {order.taxAmount > 0 && (
              <div className="flex justify-between text-zinc-600">
                <span>Tax / GST</span>
                <span className="font-bold">{formatPrice(order.taxAmount, currencySymbol)}</span>
              </div>
            )}
            <div className="flex justify-between text-zinc-600">
              <span>Delivery Fee</span>
              <span className="font-bold">
                {order.deliveryFee === 0
                  ? 'FREE'
                  : formatPrice(order.deliveryFee, currencySymbol)}
              </span>
            </div>
            <div className="flex justify-between font-black text-sm text-black pt-1 border-t border-zinc-200">
              <span>Grand Total</span>
              <span>{formatPrice(order.grandTotal, currencySymbol)}</span>
            </div>
          </div>
        </div>

        {/* Status Progression & Invoice Actions */}
        {order.status !== 'delivered' && order.status !== 'cancelled' && (
          <div className="flex flex-wrap gap-2">
            {order.status === 'placed' && (
              <button
                type="button"
                onClick={() => onStatusChange(order.id, 'packed')}
                className="flex-1 bg-black text-white text-xs font-extrabold py-2.5 rounded-xl"
              >
                Mark Packed
              </button>
            )}
            {(order.status === 'placed' || order.status === 'packed') && (
              <button
                type="button"
                onClick={() => onStatusChange(order.id, 'out_for_delivery')}
                className="flex-1 bg-black text-white text-xs font-extrabold py-2.5 rounded-xl"
              >
                Out for Delivery
              </button>
            )}
            <button
              type="button"
              onClick={() => onStatusChange(order.id, 'delivered')}
              className="flex-1 bg-green-100 text-green-700 text-xs font-extrabold py-2.5 rounded-xl"
            >
              Mark Delivered
            </button>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onOpenInvoice(order)}
            className="flex-1 flex items-center justify-center gap-1.5 bg-zinc-900 text-white text-xs font-extrabold py-2.5 rounded-xl"
          >
            <Printer className="w-4 h-4" /> Print Invoice
          </button>
          {order.status !== 'cancelled' && order.status !== 'delivered' && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Cancel this order and restock items?')) {
                  onStatusChange(order.id, 'cancelled');
                }
              }}
              className="flex items-center gap-1 bg-red-50 text-red-600 text-xs font-extrabold px-4 py-2.5 rounded-xl"
            >
              <XCircle className="w-4 h-4" /> Cancel Order
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function PrintableInvoiceModal({ order, settings, onClose }) {
  if (!order) return null;
  const cSym = settings.currencySymbol;

  return (
    <div
      className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white rounded-3xl p-6 max-h-[92vh] overflow-y-auto space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between no-print">
          <h2 className="text-sm font-extrabold text-zinc-950">Invoice Preview</h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="flex items-center gap-1.5 bg-black text-white text-xs font-extrabold px-4 py-2 rounded-xl"
            >
              <Printer className="w-3.5 h-3.5" /> Print Invoice
            </button>
            <button type="button" onClick={onClose}>
              <X className="w-5 h-5 text-black" />
            </button>
          </div>
        </div>

        <div id="printable-invoice" className="border border-zinc-200 rounded-2xl p-6 space-y-5 text-xs">
          <div className="flex items-start justify-between border-b border-zinc-200 pb-4">
            <div className="flex items-center gap-3">
              <img
                src={settings.logoUri || '/logo.png'}
                alt={settings.storeName}
                className="w-12 h-12 object-contain"
              />
              <div>
                <h3 className="text-lg font-black text-black">{settings.storeName}</h3>
                <p className="text-zinc-500">{settings.address}</p>
                <p className="text-zinc-500">
                  {settings.phone} • {settings.email}
                </p>
                {settings.gstNumber && (
                  <p className="font-bold text-zinc-700 mt-0.5">GSTIN: {settings.gstNumber}</p>
                )}
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm font-black uppercase">TAX INVOICE</p>
              <p className="font-bold mt-1">{order.orderNumber}</p>
              <p className="text-zinc-500">{formatDateTime(order.createdAt)}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="font-extrabold text-zinc-500 uppercase text-[10px]">
                Billed & Shipped To
              </p>
              <p className="font-bold text-zinc-950 mt-1">
                {order.address?.recipientName || order.customerName}
              </p>
              <p className="text-zinc-600">
                {order.address?.houseNo}, {order.address?.street}
              </p>
              <p className="text-zinc-600">
                {order.address?.city} - {order.address?.pincode}
              </p>
              <p className="text-zinc-600">Phone: {order.address?.phone}</p>
            </div>
            <div className="text-right">
              <p className="font-extrabold text-zinc-500 uppercase text-[10px]">Order Info</p>
              <p className="mt-1">
                <strong>Payment:</strong> {order.paymentMethod?.title}
              </p>
              <p>
                <strong>Slot:</strong> {order.deliverySlot?.title}
              </p>
              <p className="uppercase">
                <strong>Status:</strong> {order.status.replace(/_/g, ' ')}
              </p>
            </div>
          </div>

          <table className="w-full text-left border-t border-b border-zinc-200">
            <thead className="bg-zinc-50 text-[10px] uppercase text-zinc-500">
              <tr>
                <th className="py-2 px-2">Item</th>
                <th className="py-2 px-2">Pack</th>
                <th className="py-2 px-2 text-right">Qty</th>
                <th className="py-2 px-2 text-right">Rate</th>
                <th className="py-2 px-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {order.items.map((item) => (
                <tr key={item.key}>
                  <td className="py-2 px-2 font-semibold">{item.name}</td>
                  <td className="py-2 px-2 text-zinc-500">{item.variantLabel}</td>
                  <td className="py-2 px-2 text-right">{item.quantity}</td>
                  <td className="py-2 px-2 text-right">{formatPrice(item.price, cSym)}</td>
                  <td className="py-2 px-2 text-right font-bold">
                    {formatPrice(item.price * item.quantity, cSym)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex justify-end">
            <div className="w-56 space-y-1">
              <div className="flex justify-between">
                <span className="text-zinc-500">Subtotal</span>
                <span>{formatPrice(order.itemTotal, cSym)}</span>
              </div>
              {order.couponDiscount > 0 && (
                <div className="flex justify-between">
                  <span className="text-zinc-500">Discount</span>
                  <span>−{formatPrice(order.couponDiscount, cSym)}</span>
                </div>
              )}
              {order.taxAmount > 0 && (
                <div className="flex justify-between">
                  <span className="text-zinc-500">Tax / GST</span>
                  <span>{formatPrice(order.taxAmount, cSym)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-zinc-500">Delivery Fee</span>
                <span>
                  {order.deliveryFee === 0 ? 'FREE' : formatPrice(order.deliveryFee, cSym)}
                </span>
              </div>
              <div className="flex justify-between border-t border-zinc-300 pt-1.5 text-sm font-black">
                <span>Grand Total</span>
                <span>{formatPrice(order.grandTotal, cSym)}</span>
              </div>
            </div>
          </div>

          <p className="text-center text-[10.5px] text-zinc-400 pt-3 border-t border-zinc-100">
            Thank you for shopping at {settings.storeName} • {settings.tagline}
          </p>
        </div>
      </div>
    </div>
  );
}

