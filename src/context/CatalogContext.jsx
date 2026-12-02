import React, { createContext, useContext, useEffect, useState } from 'react';
import { CATEGORIES as INITIAL_CATEGORIES, PRODUCTS as INITIAL_PRODUCTS } from '../data/catalog';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { fetchRemoteSlice, pushRemoteSlice, subscribeToSlice } from '../lib/syncClient';

const PRODUCTS_STORAGE_KEY = 'sarkar_catalog_products_v2';
const CATEGORIES_STORAGE_KEY = 'sarkar_catalog_categories_v2';
const MOVEMENTS_STORAGE_KEY = 'sarkar_stock_movements_v1';

const CatalogContext = createContext(null);

function normalizeProduct(p) {
  const images =
    Array.isArray(p.images) && p.images.length > 0
      ? p.images
      : p.imageUri
      ? [p.imageUri]
      : [];
  const stockQty = typeof p.stockQty === 'number' ? p.stockQty : p.inStock === false ? 0 : 45;
  const lowStockThreshold = typeof p.lowStockThreshold === 'number' ? p.lowStockThreshold : 10;
  return {
    ...p,
    images,
    imageUri: images[0] || null,
    isPublished: p.isPublished !== false,
    isFeatured: typeof p.isFeatured === 'boolean' ? p.isFeatured : Boolean(p.isBestseller),
    stockQty,
    lowStockThreshold,
    inStock: stockQty > 0 && p.inStock !== false,
  };
}

function normalizeCategory(c) {
  return {
    ...c,
    imageUri: c.imageUri || null,
    status: c.status || 'active',
  };
}

function readLocal(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Ignore
  }
  return fallback;
}

export function CatalogProvider({ children }) {
  const [categories, setCategories] = useState(() =>
    readLocal(CATEGORIES_STORAGE_KEY, INITIAL_CATEGORIES).map(normalizeCategory)
  );
  const [products, setProducts] = useState(() =>
    readLocal(PRODUCTS_STORAGE_KEY, INITIAL_PRODUCTS).map(normalizeProduct)
  );
  const [stockMovements, setStockMovements] = useState(() =>
    readLocal(MOVEMENTS_STORAGE_KEY, [])
  );

  // Hydrate from shared server store & subscribe to real-time updates
  useEffect(() => {
    let mounted = true;

    async function hydrate() {
      const [remoteCats, remoteProds, remoteMovs] = await Promise.all([
        fetchRemoteSlice('categories'),
        fetchRemoteSlice('products'),
        fetchRemoteSlice('stockMovements'),
      ]);

      if (!mounted) return;

      if (remoteCats.ok) {
        if (Array.isArray(remoteCats.value) && remoteCats.value.length > 0) {
          const norm = remoteCats.value.map(normalizeCategory);
          setCategories(norm);
          try {
            localStorage.setItem(CATEGORIES_STORAGE_KEY, JSON.stringify(norm));
          } catch {
            // Ignore
          }
        } else {
          pushRemoteSlice('categories', categories, null);
        }
      }

      if (remoteProds.ok) {
        if (Array.isArray(remoteProds.value) && remoteProds.value.length > 0) {
          const norm = remoteProds.value.map(normalizeProduct);
          setProducts(norm);
          try {
            localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(norm));
          } catch {
            // Ignore
          }
        } else {
          pushRemoteSlice('products', products, null);
        }
      }

      if (remoteMovs.ok && Array.isArray(remoteMovs.value)) {
        setStockMovements(remoteMovs.value);
      }

      if (isSupabaseConfigured && supabase) {
        try {
          const [catRes, prodRes] = await Promise.all([
            supabase.from('categories').select('*').order('sort_order', { ascending: true }),
            supabase.from('products').select('*').order('created_at', { ascending: false }),
          ]);
          if (!catRes.error && Array.isArray(catRes.data) && catRes.data.length > 0 && mounted) {
            setCategories(
              catRes.data.map((row) =>
                normalizeCategory({
                  id: row.id,
                  name: row.name,
                  subtitle: row.subtitle || '',
                  icon: row.icon || '📦',
                  imageUri: row.image_url || null,
                  status: row.status || 'active',
                })
              )
            );
          }
          if (!prodRes.error && Array.isArray(prodRes.data) && prodRes.data.length > 0 && mounted) {
            setProducts(
              prodRes.data.map((row) =>
                normalizeProduct({
                  id: row.id,
                  categoryId: row.category_id,
                  name: row.name,
                  brand: row.brand,
                  emoji: row.emoji || '📦',
                  imageUri: row.image_url || null,
                  images: Array.isArray(row.images) ? row.images : [],
                  packType: row.pack_type || 'Sealed Pack',
                  shelfLife: row.shelf_life || '6 Months',
                  description: row.description || '',
                  isBestseller: Boolean(row.is_bestseller),
                  isFeatured: Boolean(row.is_featured ?? row.is_bestseller),
                  isDeal: Boolean(row.is_deal),
                  isPublished: row.is_published !== false,
                  inStock: row.in_stock !== false,
                  stockQty: typeof row.stock_qty === 'number' ? row.stock_qty : 45,
                  lowStockThreshold:
                    typeof row.low_stock_threshold === 'number' ? row.low_stock_threshold : 10,
                  tags: Array.isArray(row.tags) ? row.tags : [],
                  variants:
                    Array.isArray(row.variants) && row.variants.length > 0
                      ? row.variants
                      : [{ id: `${row.id}-v1`, label: '1 Pack', price: 99, mrp: 110 }],
                })
              )
            );
          }
        } catch {
          // Keep local/server store
        }
      }
    }

    hydrate();

    const unsubCats = subscribeToSlice('categories', (val) => {
      if (mounted && Array.isArray(val)) setCategories(val.map(normalizeCategory));
    });
    const unsubProds = subscribeToSlice('products', (val) => {
      if (mounted && Array.isArray(val)) setProducts(val.map(normalizeProduct));
    });
    const unsubMovs = subscribeToSlice('stockMovements', (val) => {
      if (mounted && Array.isArray(val)) setStockMovements(val);
    });

    return () => {
      mounted = false;
      unsubCats();
      unsubProds();
      unsubMovs();
    };
  }, []);

  const persistProducts = (next) => {
    const normalized = next.map(normalizeProduct);
    setProducts(normalized);
    pushRemoteSlice('products', normalized, PRODUCTS_STORAGE_KEY);
    return normalized;
  };

  const persistCategories = (next) => {
    const normalized = next.map(normalizeCategory);
    setCategories(normalized);
    pushRemoteSlice('categories', normalized, CATEGORIES_STORAGE_KEY);
    return normalized;
  };

  const recordStockMovement = ({ productId, productName, previousQty, newQty, reason, actor }) => {
    const change = newQty - previousQty;
    if (change === 0) return;
    const entry = {
      id: `mov-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      productId,
      productName,
      previousQty,
      newQty,
      change,
      reason: reason || 'Manual Adjustment',
      actor: actor || 'Admin',
      createdAt: new Date().toISOString(),
    };
    setStockMovements((prev) => {
      const next = [entry, ...prev].slice(0, 200);
      pushRemoteSlice('stockMovements', next, MOVEMENTS_STORAGE_KEY);
      return next;
    });
  };

  const syncProductToSupabase = async (prod) => {
    if (!isSupabaseConfigured || !supabase) return;
    try {
      await supabase.from('products').upsert({
        id: prod.id,
        category_id: prod.categoryId,
        name: prod.name,
        brand: prod.brand,
        emoji: prod.emoji || '📦',
        image_url: prod.imageUri || null,
        images: prod.images || [],
        description: prod.description || '',
        pack_type: prod.packType || 'Sealed Pack',
        shelf_life: prod.shelfLife || '6 Months',
        is_bestseller: Boolean(prod.isBestseller),
        is_featured: Boolean(prod.isFeatured),
        is_deal: Boolean(prod.isDeal),
        is_published: prod.isPublished !== false,
        in_stock: prod.inStock !== false,
        stock_qty: prod.stockQty ?? 45,
        low_stock_threshold: prod.lowStockThreshold ?? 10,
        variants: prod.variants,
        tags: prod.tags || [],
      });
    } catch {
      // Shared store still keeps changes live
    }
  };

  const addProduct = async (productInput, actor = 'Admin') => {
    const id = `prod-custom-${Date.now()}`;
    const stockQty = Number(productInput.stockQty ?? 45);
    const newProduct = normalizeProduct({
      ...productInput,
      id,
      emoji: productInput.emoji || '📦',
      stockQty,
      inStock: stockQty > 0 && productInput.inStock !== false,
      tags: productInput.tags?.length
        ? productInput.tags
        : [
            productInput.name.toLowerCase(),
            productInput.brand.toLowerCase(),
            productInput.categoryId,
          ],
    });
    persistProducts([newProduct, ...products]);
    if (stockQty > 0) {
      recordStockMovement({
        productId: newProduct.id,
        productName: newProduct.name,
        previousQty: 0,
        newQty: stockQty,
        reason: 'Initial Stock Added',
        actor,
      });
    }
    await syncProductToSupabase(newProduct);
    return newProduct;
  };

  const updateProduct = async (productId, updates, actor = 'Admin') => {
    let updatedItem = null;
    const prevProd = products.find((p) => p.id === productId);
    const next = products.map((p) => {
      if (p.id !== productId) return p;
      updatedItem = normalizeProduct({ ...p, ...updates });
      return updatedItem;
    });
    persistProducts(next);
    if (prevProd && updatedItem && prevProd.stockQty !== updatedItem.stockQty) {
      recordStockMovement({
        productId: updatedItem.id,
        productName: updatedItem.name,
        previousQty: prevProd.stockQty,
        newQty: updatedItem.stockQty,
        reason: 'Product Edit',
        actor,
      });
    }
    if (updatedItem) await syncProductToSupabase(updatedItem);
    return updatedItem;
  };

  const adjustStock = async (
    productId,
    value,
    mode = 'delta',
    reason = 'Manual Update',
    actor = 'Admin'
  ) => {
    const target = products.find((p) => p.id === productId);
    if (!target) return;
    const prevQty = target.stockQty ?? 0;
    const newQty = Math.max(0, mode === 'exact' ? Number(value) || 0 : prevQty + Number(value));
    await updateProduct(productId, { stockQty: newQty, inStock: newQty > 0 }, actor);
    if (newQty !== prevQty) {
      setStockMovements((prev) => {
        if (!prev.length) return prev;
        const [latest, ...rest] = prev;
        const updated = [{ ...latest, reason }, ...rest];
        pushRemoteSlice('stockMovements', updated, MOVEMENTS_STORAGE_KEY);
        return updated;
      });
    }
  };

  const deductStockForOrder = (orderItems, orderNumber) => {
    const countsByProduct = {};
    orderItems.forEach((item) => {
      countsByProduct[item.productId] = (countsByProduct[item.productId] || 0) + item.quantity;
    });
    const next = products.map((p) => {
      const deduct = countsByProduct[p.id];
      if (!deduct) return p;
      const prevQty = p.stockQty ?? 0;
      const newQty = Math.max(0, prevQty - deduct);
      recordStockMovement({
        productId: p.id,
        productName: p.name,
        previousQty: prevQty,
        newQty,
        reason: `Order ${orderNumber}`,
        actor: 'Customer Checkout',
      });
      return normalizeProduct({ ...p, stockQty: newQty, inStock: newQty > 0 });
    });
    persistProducts(next);
  };

  const restockForCancelledOrder = (orderItems, orderNumber) => {
    const countsByProduct = {};
    orderItems.forEach((item) => {
      countsByProduct[item.productId] = (countsByProduct[item.productId] || 0) + item.quantity;
    });
    const next = products.map((p) => {
      const addBack = countsByProduct[p.id];
      if (!addBack) return p;
      const prevQty = p.stockQty ?? 0;
      const newQty = prevQty + addBack;
      recordStockMovement({
        productId: p.id,
        productName: p.name,
        previousQty: prevQty,
        newQty,
        reason: `Cancelled ${orderNumber}`,
        actor: 'Order Restock',
      });
      return normalizeProduct({ ...p, stockQty: newQty, inStock: newQty > 0 });
    });
    persistProducts(next);
  };

  const toggleProductStock = async (productId) => {
    const target = products.find((p) => p.id === productId);
    if (!target) return;
    if (target.inStock) {
      await adjustStock(productId, 0, 'exact', 'Marked Out of Stock', 'Admin');
    } else {
      const restore = target.stockQty > 0 ? target.stockQty : 20;
      await adjustStock(productId, restore, 'exact', 'Marked In Stock', 'Admin');
    }
  };

  const toggleProductPublished = async (productId) => {
    const target = products.find((p) => p.id === productId);
    if (!target) return;
    await updateProduct(productId, { isPublished: !target.isPublished });
  };

  const toggleProductFeatured = async (productId) => {
    const target = products.find((p) => p.id === productId);
    if (!target) return;
    await updateProduct(productId, { isFeatured: !target.isFeatured });
  };

  const deleteProduct = async (productId) => {
    persistProducts(products.filter((p) => p.id !== productId));
    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.from('products').delete().eq('id', productId);
      } catch {
        // Ignore
      }
    }
  };

  const addCategory = async (catInput) => {
    const slug =
      catInput.name
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') || `cat-${Date.now()}`;
    const id = categories.some((c) => c.id === slug) ? `${slug}-${Date.now()}` : slug;
    const newCat = normalizeCategory({
      ...catInput,
      id,
      status: catInput.status || 'active',
    });
    persistCategories([...categories, newCat]);
    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.from('categories').upsert({
          id: newCat.id,
          name: newCat.name,
          subtitle: newCat.subtitle || '',
          icon: newCat.icon || '📦',
          image_url: newCat.imageUri || null,
          status: newCat.status,
          sort_order: categories.length,
        });
      } catch {
        // Ignore
      }
    }
    return newCat;
  };

  const updateCategory = async (categoryId, updates) => {
    let updatedCat = null;
    const next = categories.map((c) => {
      if (c.id !== categoryId) return c;
      updatedCat = normalizeCategory({ ...c, ...updates });
      return updatedCat;
    });
    persistCategories(next);
    if (updatedCat && isSupabaseConfigured && supabase) {
      try {
        await supabase.from('categories').upsert({
          id: updatedCat.id,
          name: updatedCat.name,
          subtitle: updatedCat.subtitle || '',
          icon: updatedCat.icon || '📦',
          image_url: updatedCat.imageUri || null,
          status: updatedCat.status,
        });
      } catch {
        // Ignore
      }
    }
    return updatedCat;
  };

  const toggleCategoryStatus = async (categoryId) => {
    const target = categories.find((c) => c.id === categoryId);
    if (!target) return;
    await updateCategory(categoryId, {
      status: target.status === 'active' ? 'inactive' : 'active',
    });
  };

  const deleteCategory = async (categoryId) => {
    persistCategories(categories.filter((c) => c.id !== categoryId));
    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.from('categories').delete().eq('id', categoryId);
      } catch {
        // Ignore
      }
    }
  };

  const activeCategories = categories.filter((c) => c.status === 'active');
  const activeCategoryIds = new Set(activeCategories.map((c) => c.id));
  const publishedProducts = products.filter(
    (p) => p.isPublished !== false && activeCategoryIds.has(p.categoryId)
  );

  return (
    <CatalogContext.Provider
      value={{
        categories,
        activeCategories,
        products,
        publishedProducts,
        stockMovements,
        addProduct,
        updateProduct,
        toggleProductStock,
        toggleProductPublished,
        toggleProductFeatured,
        adjustStock,
        deductStockForOrder,
        restockForCancelledOrder,
        deleteProduct,
        addCategory,
        updateCategory,
        toggleCategoryStatus,
        deleteCategory,
      }}
    >
      {children}
    </CatalogContext.Provider>
  );
}

export function useCatalog() {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error('useCatalog must be used inside CatalogProvider');
  return ctx;
}
