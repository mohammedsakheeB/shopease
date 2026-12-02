import React, { useState } from 'react';
import { Edit3, ImagePlus, Plus, Trash2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import AdminLayout from '../../components/admin/AdminLayout';
import { useCatalog } from '../../context/CatalogContext';
import { compressImageToDataUrl } from '../../utils/imageHelpers';

export default function AdminCategoriesPage() {
  const {
    categories,
    products,
    addCategory,
    updateCategory,
    toggleCategoryStatus,
    deleteCategory,
  } = useCatalog();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState(null);
  const [name, setName] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [icon, setIcon] = useState('📦');
  const [imageUri, setImageUri] = useState('');
  const [status, setStatus] = useState('active');

  const openNew = () => {
    setEditingCat(null);
    setName('');
    setSubtitle('');
    setIcon('📦');
    setImageUri('');
    setStatus('active');
    setModalOpen(true);
  };

  const openEdit = (cat) => {
    setEditingCat(cat);
    setName(cat.name);
    setSubtitle(cat.subtitle || '');
    setIcon(cat.icon || '📦');
    setImageUri(cat.imageUri || '');
    setStatus(cat.status || 'active');
    setModalOpen(true);
  };

  const handleUploadImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file, 480, 0.8);
      setImageUri(dataUrl);
      toast.success('Category image uploaded');
    } catch {
      toast.error('Unable to read image');
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Category name is required.');
      return;
    }
    const payload = {
      name: name.trim(),
      subtitle: subtitle.trim(),
      icon: icon.trim() || '📦',
      imageUri: imageUri.trim() || null,
      status,
    };
    if (editingCat) {
      await updateCategory(editingCat.id, payload);
      toast.success('Category updated!');
    } else {
      await addCategory(payload);
      toast.success('Category created!');
    }
    setModalOpen(false);
  };

  return (
    <AdminLayout
      title="Category Management"
      subtitle={`${categories.length} categories • Manage images & active visibility`}
      actions={
        <button
          type="button"
          onClick={openNew}
          className="flex items-center gap-1.5 bg-black hover:bg-zinc-800 text-white text-xs font-extrabold px-3.5 py-2 rounded-xl transition"
        >
          <Plus className="w-4 h-4" /> Add Category
        </button>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.map((cat) => {
          const itemCount = products.filter((p) => p.categoryId === cat.id).length;
          return (
            <div
              key={cat.id}
              className="bg-white rounded-2xl border border-zinc-200 p-4 flex flex-col justify-between gap-3"
            >
              <div className="flex items-start gap-3">
                <div className="w-14 h-14 rounded-2xl bg-zinc-100 border border-zinc-200 flex items-center justify-center overflow-hidden shrink-0 text-2xl">
                  {cat.imageUri ? (
                    <img src={cat.imageUri} alt={cat.name} className="w-full h-full object-cover" />
                  ) : (
                    cat.icon
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-extrabold text-zinc-950 truncate">{cat.name}</h2>
                    <button
                      type="button"
                      onClick={() => toggleCategoryStatus(cat.id)}
                      className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full uppercase ${
                        cat.status === 'active'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-zinc-200 text-zinc-600'
                      }`}
                    >
                      {cat.status}
                    </button>
                  </div>
                  <p className="text-xs text-zinc-500 mt-0.5 line-clamp-2">{cat.subtitle}</p>
                  <p className="text-[11px] font-bold text-zinc-700 mt-1.5">
                    {itemCount} product(s)
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-100">
                <button
                  type="button"
                  onClick={() => openEdit(cat)}
                  className="flex items-center gap-1 text-xs font-bold text-black bg-zinc-100 hover:bg-zinc-200 px-3 py-1.5 rounded-lg"
                >
                  <Edit3 className="w-3.5 h-3.5" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(`Delete category "${cat.name}"?`)) {
                      deleteCategory(cat.id);
                      toast.success('Category deleted');
                    }
                  }}
                  className="flex items-center gap-1 text-xs font-bold text-red-600 bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded-lg"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add / Edit Category Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-black">
                {editingCat ? 'Edit Category' : 'Add New Category'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="w-5 h-5 text-black" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-16 h-16 rounded-2xl bg-zinc-100 border border-zinc-200 flex items-center justify-center overflow-hidden shrink-0 text-3xl">
                  {imageUri ? (
                    <img src={imageUri} alt="Cat" className="w-full h-full object-cover" />
                  ) : (
                    icon
                  )}
                </div>
                <div className="flex-1 space-y-1.5">
                  <label className="inline-flex items-center gap-1.5 bg-black text-white text-xs font-bold px-3 py-2 rounded-xl cursor-pointer">
                    <ImagePlus className="w-3.5 h-3.5" /> Upload Category Image
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleUploadImage}
                      className="hidden"
                    />
                  </label>
                  {imageUri && (
                    <button
                      type="button"
                      onClick={() => setImageUri('')}
                      className="block text-[11px] font-bold text-red-600"
                    >
                      Remove Image
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-800 mb-1">Category Name *</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Breakfast Cereals"
                  className="w-full bg-zinc-100 border border-zinc-200 rounded-xl px-3 h-10 text-sm outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-800 mb-1">Subtitle</label>
                <input
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="e.g. Oats, Cornflakes & Muesli"
                  className="w-full bg-zinc-100 border border-zinc-200 rounded-xl px-3 h-10 text-sm outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-zinc-800 mb-1">Emoji Icon</label>
                  <input
                    type="text"
                    value={icon}
                    onChange={(e) => setIcon(e.target.value)}
                    className="w-full bg-zinc-100 border border-zinc-200 rounded-xl px-3 h-10 text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-800 mb-1">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full bg-zinc-100 border border-zinc-200 rounded-xl px-3 h-10 text-sm font-bold outline-none"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-black text-white text-sm font-extrabold py-3 rounded-xl mt-2"
              >
                {editingCat ? 'Save Category' : 'Create Category'}
              </button>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
