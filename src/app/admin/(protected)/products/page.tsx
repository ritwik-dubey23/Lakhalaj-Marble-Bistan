'use client';

import React, { useState, useEffect, useRef } from 'react';
import api, { Category, Product } from '@/api/client';
import { formatBilingualCategory } from '@/lib/hindiCategories';
import { uploadImagesBatch } from '@/lib/imageUpload';
import Toast from '@/components/Toast';
import Icon from '@/components/Icon';

interface QueuedPhoto {
  file: File;
  previewUrl: string;
}

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(
    null
  );

  // Create / Edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [finish, setFinish] = useState('Polished');
  const [thickness, setThickness] = useState('18mm');
  const [origin, setOrigin] = useState('Bistan Yard');
  const [quantity, setQuantity] = useState('');
  const [description, setDescription] = useState('');
  const [inStock, setInStock] = useState(true);

  // Multi-image management
  const [savedImages, setSavedImages] = useState<string[]>([]);
  const [queuedPhotos, setQueuedPhotos] = useState<QueuedPhoto[]>([]);
  const [saving, setSaving] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string>('');
  const multiFileInputRef = useRef<HTMLInputElement>(null);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [catsData, prodsData] = await Promise.all([
        api.getCategories(),
        api.getProducts({ limit: 1000 }),
      ]);
      setCategories(catsData);
      setProducts(prodsData);
    } catch (err: any) {
      showToast(err?.message || 'Failed to load products', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const clearQueuedPreviews = (items: QueuedPhoto[]) => {
    items.forEach((item) => URL.revokeObjectURL(item.previewUrl));
  };

  const openCreateModal = () => {
    clearQueuedPreviews(queuedPhotos);
    setEditingProduct(null);
    setTitle('');
    const firstActive = categories.find((c) => c.name.toLowerCase() !== 'uncategorized');
    setCategoryId(firstActive?.id || '');
    setFinish('Polished');
    setThickness('18mm');
    setOrigin('Bistan Yard');
    setQuantity('');
    setDescription('');
    setInStock(true);
    setSavedImages([]);
    setQueuedPhotos([]);
    setUploadProgress('');
    setModalOpen(true);
  };

  const openEditModal = (prod: Product) => {
    clearQueuedPreviews(queuedPhotos);
    setEditingProduct(prod);
    setTitle(prod.title);
    const matchingCat = categories.find(
      (c) =>
        c.id === prod.category ||
        c.name.toLowerCase() === (prod.categoryName || '').toLowerCase()
    );
    setCategoryId(matchingCat?.id || prod.category || '');
    setFinish(prod.finish || 'Polished');
    setThickness(prod.thickness || '18mm');
    setOrigin(prod.origin || 'Bistan Yard');
    setQuantity(prod.quantity || '');
    setDescription(prod.description || '');
    setInStock(prod.inStock !== false);

    const existingList =
      Array.isArray(prod.images) && prod.images.length > 0
        ? [...prod.images]
        : prod.imageUrl
        ? [prod.imageUrl]
        : [];
    setSavedImages(existingList);
    setQueuedPhotos([]);
    setUploadProgress('');
    setModalOpen(true);
  };

  const handleSelectFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const nextItems: QueuedPhoto[] = files.map((file) => ({
      file,
      previewUrl: URL.createObjectURL(file),
    }));
    // Append new selections without overwriting previously queued or saved images
    setQueuedPhotos((prev) => [...prev, ...nextItems]);
    e.target.value = '';
  };

  const removeQueuedPhoto = (idx: number) => {
    setQueuedPhotos((prev) => {
      const target = prev[idx];
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, i) => i !== idx);
    });
  };

  const removeSavedPhoto = (idx: number) => {
    setSavedImages((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      showToast('Product title is required', 'error');
      return;
    }

    if (savedImages.length === 0 && queuedPhotos.length === 0) {
      showToast('Please upload at least one photo for this listing', 'error');
      return;
    }

    setSaving(true);
    try {
      const uploadedUrls: string[] = [];

      // Upload queued photos with browser compression & direct Cloudinary upload (no 413 limit)
      if (queuedPhotos.length > 0) {
        setUploadProgress(`Optimizing & uploading 0 of ${queuedPhotos.length} photos...`);
        const { uploaded, failed } = await uploadImagesBatch(
          queuedPhotos.map((q) => q.file),
          {
            folder: 'lakhalaj_marble/products',
            fallbackTarget: 'product',
            concurrency: 3,
            onProgress: ({ completed, total }) => {
              setUploadProgress(`Uploading ${completed} of ${total} photos...`);
            },
          }
        );
        uploaded.forEach((item) => item?.url && uploadedUrls.push(item.url));
        if (uploaded.length === 0 && savedImages.length === 0) {
          throw new Error(failed[0]?.reason || 'No photos were uploaded successfully.');
        }
        if (failed.length > 0) {
          showToast(
            `${uploaded.length} photo(s) uploaded, ${failed.length} failed (${failed[0].reason}).`,
            'info'
          );
        }
      }

      // Append new URLs after existing saved URLs (never overwrite existing photos!)
      const finalImages = [...savedImages, ...uploadedUrls];
      if (finalImages.length === 0) {
        throw new Error('No photos were uploaded successfully.');
      }

      setUploadProgress('Saving listing to database...');
      const selectedCatObj = categories.find((c) => c.id === categoryId);
      const payload = {
        title: title.trim(),
        category: selectedCatObj?.id || categoryId,
        categoryName: selectedCatObj?.name || editingProduct?.categoryName || 'Uncategorized',
        finish: finish.trim() || 'Polished',
        thickness: thickness.trim() || '18mm',
        origin: origin.trim() || 'Bistan Yard',
        quantity: quantity.trim(),
        description: description.trim(),
        inStock,
        imageUrl: finalImages[0],
        images: finalImages,
      };

      if (editingProduct) {
        await api.updateProduct(editingProduct.id, payload);
        showToast('Listing & photos updated successfully!', 'success');
      } else {
        await api.createProduct(payload);
        showToast('New listing created with all photos!', 'success');
      }

      clearQueuedPreviews(queuedPhotos);
      setQueuedPhotos([]);
      setModalOpen(false);
      await loadData();
    } catch (err: any) {
      showToast(err?.message || 'Upload or save failed. Please try again.', 'error');
    } finally {
      setSaving(false);
      setUploadProgress('');
    }
  };

  const handleDelete = async (prod: Product) => {
    if (confirmDeleteId !== prod.id) {
      setConfirmDeleteId(prod.id);
      return;
    }
    try {
      await api.deleteProduct(prod.id);
      setConfirmDeleteId(null);
      showToast('Product deleted', 'info');
      setProducts((prev) => prev.filter((p) => p.id !== prod.id));
    } catch (err: any) {
      showToast(err?.message || 'Failed to delete product', 'error');
    }
  };

  const activeCategories = categories.filter((c) => c.name.toLowerCase() !== 'uncategorized');

  const filteredProducts = products.filter((p) => {
    const matchesCat =
      selectedCategory === 'All' ||
      p.categoryName?.toLowerCase() === selectedCategory.toLowerCase();
    if (!matchesCat) return false;
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      p.title.toLowerCase().includes(q) ||
      (p.categoryName && p.categoryName.toLowerCase().includes(q)) ||
      (p.finish && p.finish.toLowerCase().includes(q)) ||
      (p.quantity && p.quantity.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="font-body text-xs uppercase tracking-[0.18em] text-[#755a21] font-bold">
            Inventory &amp; Multi-Photo Gallery
          </p>
          <h1 className="font-headline text-2xl sm:text-3xl font-bold text-[#06080a]">
            Products &amp; Photos
          </h1>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#06080a] hover:bg-[#1e2022] text-white text-xs sm:text-sm font-bold shadow-xs"
        >
          <Icon name="add_a_photo" size={17} className="text-[#fed892]" />
          <span>Add Product / Upload Photos</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Icon
            name="search"
            size={17}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#75777a]"
          />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search products, finishes, or quantity..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-[#c5c6ca] text-sm focus:outline-none focus:border-[#755a21]"
          />
        </div>

        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="px-4 py-2.5 rounded-xl bg-white border border-[#c5c6ca] text-sm font-medium focus:outline-none focus:border-[#755a21]"
        >
          <option value="All">All Categories ({products.length})</option>
          {activeCategories.map((c) => (
            <option key={c.id} value={c.name}>
              {formatBilingualCategory(c.name, c.nameHi)}
            </option>
          ))}
        </select>
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="bg-white rounded-2xl p-8 text-center text-sm text-[#44474a]">
          Loading products...
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 text-center text-sm text-[#44474a]">
          No products found matching your filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredProducts.map((prod) => {
            const imgs =
              Array.isArray(prod.images) && prod.images.length > 0
                ? prod.images
                : prod.imageUrl
                ? [prod.imageUrl]
                : [];
            return (
              <div
                key={prod.id}
                className="bg-white rounded-2xl overflow-hidden border border-[#c5c6ca]/50 shadow-xs flex flex-col"
              >
                <div className="relative aspect-[4/3] bg-[#ebe8e2]">
                  <img
                    src={imgs[0] || prod.imageUrl}
                    alt={prod.title}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#06080a]/80 text-white text-[11px] font-semibold">
                    {prod.categoryName}
                  </span>
                  <span className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full bg-[#fed892] text-[#785d24] text-[11px] font-bold">
                    {imgs.length} {imgs.length === 1 ? 'Photo' : 'Photos'}
                  </span>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-1">
                    <h2 className="font-headline text-base font-bold text-[#06080a]">
                      {prod.title}
                    </h2>
                    <p className="font-body text-xs text-[#44474a]">
                      {prod.finish || 'Polished'} • {prod.thickness || '18mm'} •{' '}
                      {prod.origin || 'Bistan Yard'}
                    </p>
                    {prod.quantity && (
                      <p className="font-body text-xs font-semibold text-[#755a21]">
                        Quantity: {prod.quantity}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-[#c5c6ca]/30">
                    <button
                      type="button"
                      onClick={() => openEditModal(prod)}
                      className="flex-1 py-2 px-3 rounded-xl bg-[#f6f3ed] hover:bg-[#ebe8e2] text-[#06080a] text-xs font-bold flex items-center justify-center gap-1.5"
                    >
                      <Icon name="edit" size={14} className="text-[#755a21]" />
                      <span>Edit / Photos</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(prod)}
                      className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition-colors ${
                        confirmDeleteId === prod.id
                          ? 'bg-red-600 text-white hover:bg-red-700'
                          : 'bg-red-50 hover:bg-red-100 text-red-700'
                      }`}
                    >
                      <Icon name="delete" size={14} />
                      <span>{confirmDeleteId === prod.id ? 'Confirm?' : 'Delete'}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Listing Modal with Unrestricted Multi-Photo Upload */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#06080a]/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !saving && setModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full p-5 sm:p-6 shadow-2xl max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-headline text-xl font-bold text-[#06080a]">
                  {editingProduct ? 'Edit Product & Photos' : 'Create Product Listing'}
                </h2>
                <p className="font-body text-xs text-[#44474a]">
                  Upload unlimited photos to Cloudinary; existing saved images are preserved.
                </p>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => setModalOpen(false)}
                className="w-8 h-8 rounded-full bg-[#f1eee7] flex items-center justify-center"
              >
                <Icon name="close" size={16} />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#06080a] mb-1">
                    Product Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Royal Statuario White"
                    className="w-full px-3 py-2 rounded-xl border border-[#c5c6ca] bg-[#fcf9f3] text-sm focus:outline-none focus:border-[#755a21]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#06080a] mb-1">
                    Category *
                  </label>
                  <select
                    required
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#c5c6ca] bg-[#fcf9f3] text-sm focus:outline-none focus:border-[#755a21]"
                  >
                    {activeCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {formatBilingualCategory(c.name, c.nameHi)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#06080a] mb-1">Finish</label>
                  <input
                    type="text"
                    value={finish}
                    onChange={(e) => setFinish(e.target.value)}
                    placeholder="Polished / Matte"
                    className="w-full px-3 py-2 rounded-xl border border-[#c5c6ca] bg-[#fcf9f3] text-sm focus:outline-none focus:border-[#755a21]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#06080a] mb-1">
                    Size / Thickness
                  </label>
                  <input
                    type="text"
                    value={thickness}
                    onChange={(e) => setThickness(e.target.value)}
                    placeholder="600x1200mm / 18mm"
                    className="w-full px-3 py-2 rounded-xl border border-[#c5c6ca] bg-[#fcf9f3] text-sm focus:outline-none focus:border-[#755a21]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#06080a] mb-1">
                    Quantity / Stock Info
                  </label>
                  <input
                    type="text"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    placeholder="e.g. 250 Boxes / 1200 sq ft"
                    className="w-full px-3 py-2 rounded-xl border border-[#c5c6ca] bg-[#fcf9f3] text-sm focus:outline-none focus:border-[#755a21]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                <div>
                  <label className="block text-xs font-semibold text-[#06080a] mb-1">Origin</label>
                  <input
                    type="text"
                    value={origin}
                    onChange={(e) => setOrigin(e.target.value)}
                    placeholder="Bistan Yard"
                    className="w-full px-3 py-2 rounded-xl border border-[#c5c6ca] bg-[#fcf9f3] text-sm focus:outline-none focus:border-[#755a21]"
                  />
                </div>
                <label className="flex items-center gap-2 pt-4 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={inStock}
                    onChange={(e) => setInStock(e.target.checked)}
                    className="w-4 h-4 accent-[#755a21]"
                  />
                  <span className="text-sm font-semibold text-[#06080a]">In Stock at Bistan</span>
                </label>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#06080a] mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Optional tile or slab details..."
                  className="w-full px-3 py-2 rounded-xl border border-[#c5c6ca] bg-[#fcf9f3] text-sm focus:outline-none focus:border-[#755a21]"
                />
              </div>

              {/* Multi-Photo Upload Section */}
              <div className="space-y-3 p-4 rounded-xl bg-[#fcf9f3] border border-[#c5c6ca]/60">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-headline text-sm font-bold text-[#06080a]">
                      Listing Photos ({savedImages.length + queuedPhotos.length})
                    </p>
                    <p className="font-body text-[11px] text-[#44474a]">
                      Select multiple photos at once or append more anytime.
                    </p>
                  </div>

                  <input
                    ref={multiFileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleSelectFiles}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => multiFileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#755a21] hover:bg-[#8d6d28] text-white text-xs font-bold"
                  >
                    <Icon name="add_a_photo" size={15} />
                    <span>Add Multiple Photos</span>
                  </button>
                </div>

                {/* Saved Photos Preview */}
                {savedImages.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#755a21]">
                      Saved Photos ({savedImages.length})
                    </p>
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                      {savedImages.map((url, idx) => (
                        <div
                          key={url + idx}
                          className="relative aspect-square rounded-lg overflow-hidden border border-[#c5c6ca]/60 bg-white group"
                        >
                          <img src={url} alt={`Saved ${idx + 1}`} className="w-full h-full object-cover" />
                          {idx === 0 && (
                            <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-[#06080a]/80 text-[#fed892] text-[9px] font-bold">
                              Cover
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => removeSavedPhoto(idx)}
                            aria-label="Remove saved photo"
                            className="absolute top-1 right-1 w-6 h-6 rounded-full bg-red-600 text-white flex items-center justify-center shadow"
                          >
                            <Icon name="close" size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Queued New Photos Preview */}
                {queuedPhotos.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                      New Photos Ready to Upload ({queuedPhotos.length})
                    </p>
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                      {queuedPhotos.map((item, idx) => (
                        <div
                          key={item.previewUrl}
                          className="relative aspect-square rounded-lg overflow-hidden border-2 border-emerald-500/60 bg-white"
                        >
                          <img
                            src={item.previewUrl}
                            alt={`Queued ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => removeQueuedPhoto(idx)}
                            aria-label="Remove queued photo"
                            className="absolute top-1 right-1 w-6 h-6 rounded-full bg-red-600 text-white flex items-center justify-center shadow"
                          >
                            <Icon name="close" size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {uploadProgress && (
                <div className="p-3 rounded-xl bg-[#06080a] text-[#fed892] text-xs font-semibold flex items-center gap-2">
                  <Icon name="cloud_upload" size={16} />
                  <span>{uploadProgress}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-[#f1eee7] text-[#06080a] text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-[#06080a] hover:bg-[#1e2022] disabled:opacity-60 text-white text-xs font-bold"
                >
                  {saving
                    ? 'Uploading & Saving...'
                    : editingProduct
                    ? 'Save Changes'
                    : 'Create Listing'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
