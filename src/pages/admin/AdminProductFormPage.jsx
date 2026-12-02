import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUp, ImagePlus, Plus, Trash2, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import AdminLayout from '../../components/admin/AdminLayout';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useCatalog } from '../../context/CatalogContext';
import { useSettings } from '../../context/SettingsContext';
import { compressImageToDataUrl } from '../../utils/imageHelpers';

const EMOJI_CHOICES = ['📦', '🌾', '🫘', '🫙', '🌶️', '🥨', '🍪', '☕', '🥛', '🍜', '🥫', '🧴', '🧼', '🍼', '🥜'];

export default function AdminProductFormPage() {
  const { productId } = useParams();
  const navigate = useNavigate();
  const { adminUser } = useAdminAuth();
  const { categories, products, addProduct, updateProduct } = useCatalog();
  const { settings } = useSettings();
  const cSym = settings.currencySymbol;

  const editingProduct = productId ? products.find((p) => p.id === productId) : null;

  const initialImages = editingProduct
    ? Array.isArray(editingProduct.images) && editingProduct.images.length > 0
      ? editingProduct.images
      : editingProduct.imageUri
      ? [editingProduct.imageUri]
      : []
    : [];

  const [name, setName] = useState(editingProduct?.name || '');
  const [brand, setBrand] = useState(editingProduct?.brand || '');
  const [categoryId, setCategoryId] = useState(
    editingProduct?.categoryId || categories[0]?.id || 'rice-atta'
  );
  const [packType, setPackType] = useState(editingProduct?.packType || 'Sealed Pouch');
  const [shelfLife, setShelfLife] = useState(editingProduct?.shelfLife || '6 Months');
  const [description, setDescription] = useState(editingProduct?.description || '');
  const [images, setImages] = useState(initialImages);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [emoji, setEmoji] = useState(editingProduct?.emoji || '📦');
  const [stockQty, setStockQty] = useState(
    String(editingProduct?.stockQty ?? 45)
  );
  const [lowStockThreshold, setLowStockThreshold] = useState(
    String(editingProduct?.lowStockThreshold ?? 10)
  );
  const [isPublished, setIsPublished] = useState(
    editingProduct ? editingProduct.isPublished !== false : true
  );
  const [isFeatured, setIsFeatured] = useState(Boolean(editingProduct?.isFeatured));
  const [isDeal, setIsDeal] = useState(Boolean(editingProduct?.isDeal));
  const [variants, setVariants] = useState(
    editingProduct?.variants?.length
      ? editingProduct.variants.map((v) => ({
          id: v.id,
          label: v.label,
          price: String(v.price),
          mrp: String(v.mrp),
          discountPct:
            v.mrp > v.price ? String(Math.round(((v.mrp - v.price) / v.mrp) * 100)) : '0',
        }))
      : [{ id: `v-${Date.now()}`, label: '1 kg', price: '', mrp: '', discountPct: '0' }]
  );
  const [saving, setSaving] = useState(false);

  const handleMultiFileChange = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    try {
      const compressed = await Promise.all(files.map((f) => compressImageToDataUrl(f, 680, 0.8)));
      setImages((prev) => [...prev, ...compressed]);
      toast.success(`${compressed.length} image(s) uploaded!`);
    } catch {
      toast.error('Failed to process selected images.');
    }
    e.target.value = '';
  };

  const handleAddImageUrl = () => {
    const clean = imageUrlInput.trim();
    if (!clean) return;
    setImages((prev) => [...prev, clean]);
    setImageUrlInput('');
  };

  const moveImageFirst = (idx) => {
    if (idx === 0) return;
    setImages((prev) => {
      const chosen = prev[idx];
      return [chosen, ...prev.filter((_, i) => i !== idx)];
    });
  };

  const removeImage = (idx) => {
    setImages((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateVariantField = (idx, field, val) => {
    setVariants((prev) =>
      prev.map((v, i) => {
        if (i !== idx) return v;
        const next = { ...v, [field]: val };
        if (field === 'discountPct' && Number(next.mrp) > 0) {
          const pct = Math.min(95, Math.max(0, Number(val) || 0));
          next.price = String(Math.round(Number(next.mrp) * (1 - pct / 100)));
        } else if ((field === 'price' || field === 'mrp') && Number(next.mrp) > 0 && Number(next.price) > 0) {
          const mrpVal = Number(next.mrp);
          const priceVal = Number(next.price);
          next.discountPct =
            mrpVal > priceVal ? String(Math.round(((mrpVal - priceVal) / mrpVal) * 100)) : '0';
        }
        return next;
      })
    );
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!name.trim() || !brand.trim()) {
      toast.error('Please enter product name and brand.');
      return;
    }
    const cleanVariants = variants
      .map((v, i) => ({
        id: v.id || `var-${Date.now()}-${i}`,
        label: v.label.trim() || '1 Pack',
        price: Number(v.price),
        mrp: Number(v.mrp) || Number(v.price),
      }))
      .filter((v) => v.price > 0);

    if (cleanVariants.length === 0) {
      toast.error('Enter at least one pack size with a valid selling price.');
      return;
    }

    setSaving(true);
    try {
      const numericStock = Math.max(0, Number(stockQty) || 0);
      const payload = {
        name: name.trim(),
        brand: brand.trim(),
        categoryId,
        packType: packType.trim() || 'Sealed Pack',
        shelfLife: shelfLife.trim() || '6 Months',
        description:
          description.trim() ||
          `Factory-sealed ${name.trim()} by ${brand.trim()}, packed fresh for ${settings.storeName}.`,
        images,
        imageUri: images[0] || null,
        emoji,
        stockQty: numericStock,
        lowStockThreshold: Math.max(0, Number(lowStockThreshold) || 10),
        inStock: numericStock > 0,
        isPublished,
        isFeatured,
        isBestseller: isFeatured,
        isDeal,
        variants: cleanVariants,
      };

      if (editingProduct) {
        await updateProduct(editingProduct.id, payload, adminUser?.name || 'Admin');
        toast.success('Product updated!');
      } else {
        await addProduct(payload, adminUser?.name || 'Admin');
        toast.success('Product added to catalog!');
      }
      navigate('/admin/products');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout
      title={editingProduct ? `Edit: ${editingProduct.name}` : 'Add New Packed Product'}
      subtitle="Upload multiple images, set variants, discounts, stock & publish status"
      actions={
        <button
          type="button"
          onClick={() => navigate('/admin/products')}
          className="flex items-center gap-1.5 border border-zinc-200 bg-white text-xs font-bold px-3 py-2 rounded-xl"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back
        </button>
      }
    >
      <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns */}
        <div className="lg:col-span-2 space-y-6">
          {/* Multiple Images Card */}
          <div className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-extrabold text-zinc-950">
                  Product Images ({images.length})
                </h2>
                <p className="text-xs text-zinc-500">
                  Upload multiple product photos. First image is used as the cover image.
                </p>
              </div>
              <label className="flex items-center gap-1.5 bg-black hover:bg-zinc-800 text-white text-xs font-extrabold px-3.5 py-2 rounded-xl cursor-pointer transition">
                <ImagePlus className="w-4 h-4" /> Upload Images
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleMultiFileChange}
                  className="hidden"
                />
              </label>
            </div>

            {images.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                {images.map((img, idx) => (
                  <div
                    key={`${img.slice(0, 30)}-${idx}`}
                    className={`relative rounded-xl border overflow-hidden aspect-square bg-zinc-50 ${
                      idx === 0 ? 'border-2 border-black' : 'border-zinc-200'
                    }`}
                  >
                    <img src={img} alt={`Product ${idx + 1}`} className="w-full h-full object-cover" />
                    {idx === 0 && (
                      <span className="absolute top-1 left-1 bg-black text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded">
                        COVER
                      </span>
                    )}
                    <div className="absolute bottom-1 right-1 flex gap-1">
                      {idx > 0 && (
                        <button
                          type="button"
                          onClick={() => moveImageFirst(idx)}
                          className="bg-white/95 border border-zinc-200 p-1 rounded-md text-black"
                          title="Set as Cover"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => removeImage(idx)}
                        className="bg-white/95 border border-zinc-200 p-1 rounded-md text-red-600"
                        title="Remove"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex gap-2">
              <input
                type="text"
                value={imageUrlInput}
                onChange={(e) => setImageUrlInput(e.target.value)}
                placeholder="Or paste an image URL and click Add..."
                className="flex-1 bg-zinc-100 border border-zinc-200 rounded-xl px-3 h-10 text-xs outline-none"
              />
              <button
                type="button"
                onClick={handleAddImageUrl}
                className="bg-zinc-900 text-white text-xs font-bold px-4 rounded-xl"
              >
                Add URL
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1.5">
                Fallback Icon (shown if no image uploaded)
              </label>
              <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                {EMOJI_CHOICES.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setEmoji(em)}
                    className={`w-9 h-9 rounded-xl border text-lg shrink-0 flex items-center justify-center ${
                      emoji === em ? 'border-2 border-black bg-zinc-100' : 'border-zinc-200'
                    }`}
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Basic Details */}
          <div className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-4">
            <h2 className="text-sm font-extrabold text-zinc-950">Basic Product Information</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-zinc-800 mb-1">Product Name *</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Royal Classic Basmati Rice"
                  className="w-full bg-zinc-100 border border-zinc-200 rounded-xl px-3.5 h-10 text-sm outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-800 mb-1">Brand *</label>
                <input
                  type="text"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="e.g. India Gate"
                  className="w-full bg-zinc-100 border border-zinc-200 rounded-xl px-3.5 h-10 text-sm outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-800 mb-1">Category</label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full bg-zinc-100 border border-zinc-200 rounded-xl px-3 h-10 text-sm font-semibold outline-none"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.icon} {cat.name} ({cat.status})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-zinc-800 mb-1">Pack Type</label>
                  <input
                    type="text"
                    value={packType}
                    onChange={(e) => setPackType(e.target.value)}
                    className="w-full bg-zinc-100 border border-zinc-200 rounded-xl px-3 h-10 text-xs outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-800 mb-1">Shelf Life</label>
                  <input
                    type="text"
                    value={shelfLife}
                    onChange={(e) => setShelfLife(e.target.value)}
                    className="w-full bg-zinc-100 border border-zinc-200 rounded-xl px-3 h-10 text-xs outline-none"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-800 mb-1">Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                placeholder="Describe pack quality, weight, usage, storage instructions..."
                className="w-full bg-zinc-100 border border-zinc-200 rounded-xl p-3 text-xs outline-none resize-none"
              />
            </div>
          </div>

          {/* Pricing, Discounts & Variants */}
          <div className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-extrabold text-zinc-950">
                  Pack Variants, Prices & Discounts
                </h2>
                <p className="text-xs text-zinc-500">
                  Enter MRP & Selling Price, or enter MRP + Discount % to auto-calculate price.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setVariants((prev) => [
                    ...prev,
                    {
                      id: `v-${Date.now()}-${prev.length}`,
                      label: '',
                      price: '',
                      mrp: '',
                      discountPct: '0',
                    },
                  ])
                }
                className="flex items-center gap-1 text-xs font-extrabold text-black hover:underline"
              >
                <Plus className="w-3.5 h-3.5" /> Add Variant
              </button>
            </div>

            <div className="space-y-2.5">
              {variants.map((v, idx) => (
                <div key={v.id} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    type="text"
                    value={v.label}
                    onChange={(e) => updateVariantField(idx, 'label', e.target.value)}
                    placeholder="Size (1 kg)"
                    className="col-span-4 bg-zinc-100 border border-zinc-200 rounded-xl px-3 h-10 text-xs outline-none"
                  />
                  <input
                    type="number"
                    value={v.mrp}
                    onChange={(e) => updateVariantField(idx, 'mrp', e.target.value)}
                    placeholder={`MRP ${cSym}`}
                    className="col-span-3 bg-zinc-100 border border-zinc-200 rounded-xl px-3 h-10 text-xs outline-none"
                  />
                  <input
                    type="number"
                    value={v.price}
                    onChange={(e) => updateVariantField(idx, 'price', e.target.value)}
                    placeholder={`Price ${cSym} *`}
                    className="col-span-2 bg-zinc-100 border border-zinc-200 rounded-xl px-2.5 h-10 text-xs outline-none"
                  />
                  <input
                    type="number"
                    value={v.discountPct}
                    onChange={(e) => updateVariantField(idx, 'discountPct', e.target.value)}
                    placeholder="% Off"
                    className="col-span-2 bg-zinc-100 border border-zinc-200 rounded-xl px-2.5 h-10 text-xs outline-none"
                  />
                  <div className="col-span-1 flex justify-end">
                    {variants.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setVariants((prev) => prev.filter((_, i) => i !== idx))}
                      >
                        <XCircle className="w-5 h-5 text-red-600" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Inventory & Visibility */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-4">
            <h2 className="text-sm font-extrabold text-zinc-950">Inventory & Stock</h2>
            <div>
              <label className="block text-xs font-bold text-zinc-800 mb-1">
                Stock Quantity (Units)
              </label>
              <input
                type="number"
                min="0"
                value={stockQty}
                onChange={(e) => setStockQty(e.target.value)}
                className="w-full bg-zinc-100 border border-zinc-200 rounded-xl px-3.5 h-10 text-sm font-bold outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-800 mb-1">
                Low-Stock Alert Threshold
              </label>
              <input
                type="number"
                min="0"
                value={lowStockThreshold}
                onChange={(e) => setLowStockThreshold(e.target.value)}
                className="w-full bg-zinc-100 border border-zinc-200 rounded-xl px-3.5 h-10 text-sm outline-none"
              />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-3 text-xs font-bold text-zinc-900">
            <h2 className="text-sm font-extrabold text-zinc-950 mb-1">Visibility & Merchandising</h2>
            <label className="flex items-center justify-between cursor-pointer py-1">
              <span>Published (Visible in Store)</span>
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="w-4 h-4 accent-black"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer py-1">
              <span>Featured / Bestseller</span>
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="w-4 h-4 accent-black"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer py-1">
              <span>Show in Top Deals</span>
              <input
                type="checkbox"
                checked={isDeal}
                onChange={(e) => setIsDeal(e.target.checked)}
                className="w-4 h-4 accent-black"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full bg-black hover:bg-zinc-800 text-white text-sm font-extrabold py-3.5 rounded-xl disabled:opacity-60 transition"
          >
            {saving
              ? 'Saving...'
              : editingProduct
              ? 'Save Product Changes'
              : 'Publish Product'}
          </button>
        </div>
      </form>
    </AdminLayout>
  );
}
