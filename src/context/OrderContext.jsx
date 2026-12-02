import React, { createContext, useContext, useEffect, useState } from 'react';
import { DEFAULT_ADDRESSES } from '../data/catalog';
import { generateOrderNumber } from '../utils/format';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { fetchRemoteSlice, pushRemoteSlice, subscribeToSlice } from '../lib/syncClient';
import { useAuth } from './AuthContext';
import { useCatalog } from './CatalogContext';

const ORDERS_KEY = 'sarkar_orders_v1';
const ADDRESSES_KEY = 'sarkar_addresses_v1';

const OrderContext = createContext(null);

export const ORDER_STEPS = [
  { key: 'placed', label: 'Order Placed', subtitle: 'Received at Sarkar Super Market' },
  { key: 'packed', label: 'Packed & Sealed', subtitle: 'All packed items quality-checked' },
  { key: 'out_for_delivery', label: 'Out for Delivery', subtitle: 'Rider is on the way' },
  { key: 'delivered', label: 'Delivered', subtitle: 'Order handed over safely' },
];

export function OrderProvider({ children }) {
  const { user, upsertCustomerRecord } = useAuth();
  const { deductStockForOrder, restockForCancelledOrder } = useCatalog();

  const [orders, setOrders] = useState(() => {
    try {
      const raw = localStorage.getItem(ORDERS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore
    }
    return [];
  });

  const [addresses, setAddresses] = useState(() => {
    try {
      const raw = localStorage.getItem(ADDRESSES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore
    }
    return DEFAULT_ADDRESSES;
  });

  const [selectedAddressId, setSelectedAddressId] = useState(
    () => (addresses.find((a) => a.isDefault) || addresses[0])?.id || DEFAULT_ADDRESSES[0].id
  );

  useEffect(() => {
    let mounted = true;
    fetchRemoteSlice('orders').then((res) => {
      if (!mounted || !res.ok) return;
      if (Array.isArray(res.value)) {
        setOrders(res.value);
        try {
          localStorage.setItem(ORDERS_KEY, JSON.stringify(res.value));
        } catch {
          // Ignore
        }
      } else {
        pushRemoteSlice('orders', orders, null);
      }
    });

    const unsub = subscribeToSlice('orders', (val) => {
      if (mounted && Array.isArray(val)) setOrders(val);
    });
    return () => {
      mounted = false;
      unsub();
    };
  }, []);

  const persistOrders = (next) => {
    setOrders(next);
    pushRemoteSlice('orders', next, ORDERS_KEY);
  };

  const persistAddresses = (next) => {
    setAddresses(next);
    try {
      localStorage.setItem(ADDRESSES_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
  };

  const addAddress = (addr) => {
    const newAddr = {
      ...addr,
      id: `addr-${Date.now()}`,
      isDefault: addresses.length === 0 || Boolean(addr.isDefault),
    };
    const next = newAddr.isDefault
      ? [...addresses.map((a) => ({ ...a, isDefault: false })), newAddr]
      : [...addresses, newAddr];
    persistAddresses(next);
    setSelectedAddressId(newAddr.id);
    return newAddr;
  };

  const deleteAddress = (id) => {
    const next = addresses.filter((a) => a.id !== id);
    persistAddresses(next);
    if (selectedAddressId === id && next.length > 0) {
      setSelectedAddressId(next[0].id);
    }
  };

  const placeOrder = async ({ items, summary, address, deliverySlot, paymentMethod, notes }) => {
    const now = new Date().toISOString();
    const orderNumber = generateOrderNumber();
    const order = {
      id: `ord-${Date.now()}`,
      orderNumber,
      userId: user?.id || `cust-${address.phone || Date.now()}`,
      customerName: address.recipientName || user?.name || 'Customer',
      customerEmail: user?.isGuest ? '' : user?.email || '',
      customerPhone: address.phone || user?.phone || '',
      status: 'placed',
      deliverySlot,
      paymentMethod,
      address,
      items,
      itemTotal: summary.itemTotal,
      mrpSavings: summary.mrpSavings,
      taxAmount: summary.taxAmount || 0,
      couponCode: summary.appliedCoupon?.code || null,
      couponDiscount: summary.couponDiscount,
      deliveryFee: summary.deliveryFee,
      grandTotal: summary.grandTotal,
      notes: notes || '',
      createdAt: now,
      updatedAt: now,
    };

    // Record real customer profile for Admin Customer Management
    upsertCustomerRecord({
      id: order.userId === 'guest-user' ? `cust-${address.phone}` : order.userId,
      name: order.customerName,
      email: order.customerEmail,
      phone: order.customerPhone,
      addresses: [address],
      isGuest: false,
    });

    // Deduct stock and record stock movement
    deductStockForOrder(items, orderNumber);

    if (isSupabaseConfigured && supabase && user && !user.isGuest) {
      try {
        await supabase.from('orders').insert({
          order_number: order.orderNumber,
          user_id: user.id,
          status: order.status,
          delivery_slot: deliverySlot.title,
          payment_method: paymentMethod.title,
          address_snapshot: address,
          items_snapshot: items,
          item_total: summary.itemTotal,
          tax_amount: summary.taxAmount || 0,
          discount_amount: summary.couponDiscount,
          coupon_code: order.couponCode,
          delivery_fee: summary.deliveryFee,
          grand_total: summary.grandTotal,
          notes: order.notes,
        });
      } catch {
        // Local order still created
      }
    }

    const next = [order, ...orders];
    persistOrders(next);
    return order;
  };

  const advanceOrderStatus = (orderId) => {
    const sequence = ['placed', 'packed', 'out_for_delivery', 'delivered'];
    const next = orders.map((ord) => {
      if (ord.id !== orderId) return ord;
      const idx = sequence.indexOf(ord.status);
      if (idx < 0 || idx >= sequence.length - 1) return ord;
      return {
        ...ord,
        status: sequence[idx + 1],
        updatedAt: new Date().toISOString(),
      };
    });
    persistOrders(next);
  };

  const cancelOrder = (orderId) => {
    const target = orders.find((o) => o.id === orderId);
    if (!target || target.status === 'cancelled' || target.status === 'delivered') return;
    const next = orders.map((ord) =>
      ord.id === orderId
        ? { ...ord, status: 'cancelled', updatedAt: new Date().toISOString() }
        : ord
    );
    persistOrders(next);
    restockForCancelledOrder(target.items, target.orderNumber);
  };

  const updateOrderStatus = async (orderId, newStatus) => {
    const target = orders.find((o) => o.id === orderId);
    if (!target) return;
    if (newStatus === 'cancelled' && target.status !== 'cancelled') {
      restockForCancelledOrder(target.items, target.orderNumber);
    }
    const now = new Date().toISOString();
    const next = orders.map((ord) =>
      ord.id === orderId ? { ...ord, status: newStatus, updatedAt: now } : ord
    );
    persistOrders(next);
    if (isSupabaseConfigured && supabase) {
      try {
        await supabase
          .from('orders')
          .update({ status: newStatus, updated_at: now })
          .eq('order_number', target.orderNumber);
      } catch {
        // Keep local order status updated
      }
    }
  };

  const selectedAddress = addresses.find((a) => a.id === selectedAddressId) || addresses[0] || null;

  return (
    <OrderContext.Provider
      value={{
        orders,
        addresses,
        selectedAddress,
        selectedAddressId,
        setSelectedAddressId,
        addAddress,
        deleteAddress,
        placeOrder,
        advanceOrderStatus,
        cancelOrder,
        updateOrderStatus,
      }}
    >
      {children}
    </OrderContext.Provider>
  );
}

export function useOrders() {
  const ctx = useContext(OrderContext);
  if (!ctx) throw new Error('useOrders must be used inside OrderProvider');
  return ctx;
}
