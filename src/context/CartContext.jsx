import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { COUPONS } from '../data/catalog';
import { useSettings } from './SettingsContext';

const CART_STORAGE_KEY = 'sarkar_cart_v1';
const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { settings } = useSettings();

  const [items, setItems] = useState(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed.items) ? parsed.items : [];
      }
    } catch {
      // Ignore
    }
    return [];
  });

  const [couponCode, setCouponCode] = useState(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return parsed.couponCode || '';
      }
    } catch {
      // Ignore
    }
    return '';
  });

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify({ items, couponCode }));
    } catch {
      // Ignore
    }
  }, [items, couponCode]);

  const addToCart = (product, variant, qty = 1) => {
    const chosenVariant = variant || product.variants[0];
    const key = `${product.id}__${chosenVariant.id}`;
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.key === key);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + qty };
        return next;
      }
      return [
        ...prev,
        {
          key,
          productId: product.id,
          variantId: chosenVariant.id,
          name: product.name,
          brand: product.brand,
          emoji: product.emoji,
          imageUri: product.images?.[0] || product.imageUri || null,
          packType: product.packType,
          variantLabel: chosenVariant.label,
          price: chosenVariant.price,
          mrp: chosenVariant.mrp,
          quantity: qty,
        },
      ];
    });
  };

  const updateQuantity = (key, delta) => {
    setItems((prev) =>
      prev
        .map((item) => (item.key === key ? { ...item, quantity: item.quantity + delta } : item))
        .filter((item) => item.quantity > 0)
    );
  };

  const removeItem = (key) => {
    setItems((prev) => prev.filter((item) => item.key !== key));
  };

  const clearCart = () => {
    setItems([]);
    setCouponCode('');
  };

  const getItemQuantity = (productId, variantId) => {
    const key = `${productId}__${variantId}`;
    const found = items.find((i) => i.key === key);
    return found ? found.quantity : 0;
  };

  const summary = useMemo(() => {
    const totalCount = items.reduce((s, i) => s + i.quantity, 0);
    const itemTotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
    const mrpTotal = items.reduce((s, i) => s + i.mrp * i.quantity, 0);
    const mrpSavings = Math.max(0, mrpTotal - itemTotal);

    let appliedCoupon = null;
    let couponDiscount = 0;

    if (couponCode) {
      const found = COUPONS.find((c) => c.code === couponCode.toUpperCase());
      if (found && itemTotal >= found.minOrder) {
        appliedCoupon = found;
        if (found.discountType === 'percent') {
          couponDiscount = Math.min(
            Math.round((itemTotal * found.discountValue) / 100),
            found.maxDiscount || Infinity
          );
        } else {
          couponDiscount = found.discountValue;
        }
      }
    }

    const subtotalAfterCoupon = Math.max(0, itemTotal - couponDiscount);
    const freeThreshold = Number(settings.freeDeliveryThreshold) || 0;
    const baseDeliveryFee = Number(settings.deliveryFee) || 0;
    const deliveryFee =
      itemTotal === 0 || (freeThreshold > 0 && itemTotal >= freeThreshold) ? 0 : baseDeliveryFee;

    let taxAmount = 0;
    if (settings.taxEnabled && subtotalAfterCoupon > 0) {
      const rate = Number(settings.taxRate) || 0;
      if (settings.taxInclusive) {
        taxAmount = Math.round((subtotalAfterCoupon * rate) / (100 + rate));
      } else {
        taxAmount = Math.round((subtotalAfterCoupon * rate) / 100);
      }
    }

    const addedTax = settings.taxEnabled && !settings.taxInclusive ? taxAmount : 0;
    const grandTotal = subtotalAfterCoupon + deliveryFee + addedTax;
    const amountForFreeDelivery =
      freeThreshold > 0 ? Math.max(0, freeThreshold - itemTotal) : 0;
    const minOrderAmount = Number(settings.minOrderAmount) || 0;
    const belowMinOrder = itemTotal > 0 && itemTotal < minOrderAmount;

    return {
      totalCount,
      itemTotal,
      mrpTotal,
      mrpSavings,
      appliedCoupon,
      couponDiscount,
      deliveryFee,
      taxAmount,
      taxInclusive: settings.taxInclusive,
      taxEnabled: settings.taxEnabled,
      taxRate: settings.taxRate,
      grandTotal,
      amountForFreeDelivery,
      minOrderAmount,
      belowMinOrder,
    };
  }, [items, couponCode, settings]);

  const applyCoupon = (code) => {
    const clean = (code || '').trim().toUpperCase();
    const found = COUPONS.find((c) => c.code === clean);
    if (!found) {
      return { ok: false, message: 'Invalid coupon code. Try SARKAR10, SAVE50 or WELCOME20.' };
    }
    if (summary.itemTotal < found.minOrder) {
      return {
        ok: false,
        message: `Add ${settings.currencySymbol}${found.minOrder - summary.itemTotal} more to apply ${found.code}.`,
      };
    }
    setCouponCode(found.code);
    return { ok: true, message: `Coupon ${found.code} applied!` };
  };

  const removeCoupon = () => setCouponCode('');

  return (
    <CartContext.Provider
      value={{
        items,
        couponCode,
        summary,
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
        getItemQuantity,
        applyCoupon,
        removeCoupon,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
