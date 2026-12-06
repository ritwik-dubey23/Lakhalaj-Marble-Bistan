'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import api, { Category } from '@/api/client';
import { formatBilingualCategory } from '@/lib/hindiCategories';
import { uploadImagesBatch, uploadSingleImageSmart } from '@/lib/imageUpload';
import Toast from '@/components/Toast';
import Icon from '@/components/Icon';

interface CategoryPhotoEntry {
  url: string;
  label: string;
  source: 'category' | 'product' | 'cover';
}

interface StagedFile {
  file: File;
  previewUrl: string;
}

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(
    null
  );

  // Selected Category Multi-Photo Manager State
  const [selectedCatId, setSelectedCatId] = useState<string>('');
  const [categoryPhotos, setCategoryPhotos] = useState<CategoryPhotoEntry[]>([]);
  const [loadingPhotos, setLoadingPhotos] = useState(false);
  const [stagedFiles, setStagedFiles] = useState<StagedFile[]>([]);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [uploadProgressText, setUploadProgressText] = useState('');
  const [deletingPhotoUrl, setDeletingPhotoUrl] = useState<string | null>(null);
  const multiPhotoInputRef = useRef<HTMLInputElement>(null);

  // Create/Edit Category Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [name, setName] = useState('');
  const [nameHi, setNameHi] = useState('');
  const [description, setDescription] = useState('');
  const [order, setOrder] = useState<number>(0);
  const [coverImage, setCoverImage] = useState('');
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState('');
  const [saving, setSaving] = useState(false);
  const [reorderingId, setReorderingId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Delete Category Confirmation Modal State (handles photos safely without window.confirm)
  const [deleteModalCat, setDeleteModalCat] = useState<Category | null>(null);
  const [deletePhotoAction, setDeletePhotoAction] = useState<'move' | 'delete'>('move');
  const [deleteTargetCatId, setDeleteTargetCatId] = useState<string>('');
  const [deletingCategory, setDeletingCategory] = useState(false);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const loadCategories = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getCategories();
      setCategories(data);
      const valid = data.filter((c) => c.name.toLowerCase() !== 'uncategorized');
      setSelectedCatId((prev) => {
        if (prev && valid.some((c) => c.id === prev)) return prev;
        return valid[0]?.id || '';
      });
    } catch (err: any) {
      showToast(err?.message || 'Failed to load categories', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadCategoryPhotos = useCallback(async (catId: string) => {
    if (!catId) {
      setCategoryPhotos([]);
      return;
    }
    setLoadingPhotos(true);
    try {
      const data = await api.getCategoryPhotos(catId);
      setCategoryPhotos(data.photos || []);
    } catch (err: any) {
      showToast(err?.message || 'Failed to load category photos', 'error');
    } finally {
      setLoadingPhotos(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    if (selectedCatId) {
      loadCategoryPhotos(selectedCatId);
    }
  }, [selectedCatId, loadCategoryPhotos]);

  useEffect(() => {
    return () => {
      stagedFiles.forEach((s) => URL.revokeObjectURL(s.previewUrl));
    };
  }, [stagedFiles]);

  const handleStageMultiFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    const added: StagedFile[] = Array.from(fileList).map((file) => ({
      file,
      previewUrl: URL.createObjectURL(file),
    }));
    setStagedFiles((prev) => [...prev, ...added]);
    e.target.value = '';
  };

  const handleRemoveStagedFile = (idx: number) => {
    setStagedFiles((prev) => {
      const item = prev[idx];
      if (item) URL.revokeObjectURL(item.previewUrl);
      return prev.filter((_, i) => i !== idx);
    });
  };

  const handleUploadCategoryPhotos = async () => {
    if (!selectedCatId || stagedFiles.length === 0) return;

    const currentCat = categories.find((c) => c.id === selectedCatId);
    const safeSlug = String(currentCat?.slug || 'gallery').replace(/[^a-z0-9_-]/gi, '') || 'gallery';
    const folder = `lakhalaj_marble/categories/${safeSlug}`;

    setUploadingPhotos(true);
    setUploadProgressText(`Optimizing & uploading 0/${stagedFiles.length}...`);
    try {
      const filesToUpload = stagedFiles.map((s) => s.file);
      const { uploaded, failed } = await uploadImagesBatch(filesToUpload, {
        folder,
        fallbackTarget: 'category',
        concurrency: 3,
        onProgress: ({ completed, total }) => {
          setUploadProgressText(`Uploading ${completed}/${total}...`);
        },
      });

      if (uploaded.length === 0) {
        const firstReason = failed[0]?.reason || 'Failed to upload photos';
        throw new Error(firstReason);
      }

      setUploadProgressText('Saving to database...');
      const res = await api.addCategoryPhotoUrls(
        selectedCatId,
        uploaded.map((u) => u.url)
      );

      // Clear succeeded files from staged queue; keep failed files if any so admin can retry
      const failedNames = new Set(failed.map((f) => f.fileName));
      setStagedFiles((prev) => {
        const remaining: StagedFile[] = [];
        prev.forEach((s) => {
          if (failedNames.has(s.file.name)) {
            remaining.push(s);
          } else {
            URL.revokeObjectURL(s.previewUrl);
          }
        });
        return remaining;
      });

      setCategoryPhotos(res.photos || []);
      await loadCategories();

      if (failed.length > 0) {
        showToast(
          `${uploaded.length} photo(s) saved! ${failed.length} failed (${failed[0].reason}) — kept selected for retry.`,
          'info'
        );
      } else {
        showToast(
          `${uploaded.length} photo${uploaded.length > 1 ? 's' : ''} uploaded & published to public website!`,
          'success'
        );
      }
    } catch (err: any) {
      showToast(err?.message || 'Failed to upload photos', 'error');
    } finally {
      setUploadingPhotos(false);
      setUploadProgressText('');
    }
  };

  const handleDeleteCategoryPhoto = async (photoUrl: string) => {
    if (!selectedCatId) return;
    setDeletingPhotoUrl(photoUrl);
    try {
      const res = await api.deleteCategoryPhoto(selectedCatId, photoUrl);
      setCategoryPhotos(res.photos || []);
      await loadCategories();
      showToast('Photo deleted from category', 'info');
    } catch (err: any) {
      showToast(err?.message || 'Failed to delete photo', 'error');
    } finally {
      setDeletingPhotoUrl(null);
    }
  };

  const openCreateModal = () => {
    setEditingCat(null);
    setName('');
    setNameHi('');
    setDescription('');
    setOrder(categories.length + 1);
    setCoverImage('');
    setCoverFile(null);
    setCoverPreview('');
    setModalOpen(true);
  };

  const openEditModal = (cat: Category) => {
    setEditingCat(cat);
    setName(cat.name);
    setNameHi(cat.nameHi || '');
    setDescription(cat.description || '');
    setOrder(cat.order || 0);
    setCoverImage(cat.coverImage || '');
    setCoverFile(null);
    setCoverPreview(cat.coverImage || '');
    setModalOpen(true);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast('Category English name is required', 'error');
      return;
    }

    setSaving(true);
    try {
      let finalCoverUrl = coverImage.trim();
      let cloudinaryPublicId = '';

      if (coverFile) {
        const uploaded = await uploadSingleImageSmart(coverFile, {
          folder: 'lakhalaj_marble/categories',
          fallbackTarget: 'category',
        });
        finalCoverUrl = uploaded.url;
        cloudinaryPublicId = uploaded.publicId || '';
      }

      const payload: any = {
        name: name.trim(),
        nameHi: nameHi.trim(),
        description: description.trim(),
        order: Number(order) || 0,
        coverImage: finalCoverUrl,
      };
      if (cloudinaryPublicId) payload.cloudinaryPublicId = cloudinaryPublicId;

      if (editingCat) {
        await api.updateCategory(editingCat.id, payload);
        showToast('Category updated successfully', 'success');
        setModalOpen(false);
        await loadCategories();
      } else {
        const created = await api.createCategory(payload);
        showToast(`Category "${created.name}" created & published to public website!`, 'success');
        setModalOpen(false);
        await loadCategories();
        if (created?.id) {
          setSelectedCatId(created.id);
        }
      }
    } catch (err: any) {
      showToast(err?.message || 'Could not save category', 'error');
    } finally {
      setSaving(false);
    }
  };

  const openDeleteModal = (cat: Category) => {
    const others = categories.filter(
      (c) => c.id !== cat.id && c.name.toLowerCase() !== 'uncategorized'
    );
    setDeleteModalCat(cat);
    setDeletePhotoAction('move');
    setDeleteTargetCatId(others[0]?.id || '');
  };

  const handleConfirmDeleteCategory = async () => {
    if (!deleteModalCat) return;
    setDeletingCategory(true);
    try {
      const hasPhotos = (deleteModalCat.photoCount ?? deleteModalCat.productCount ?? 0) > 0;
      const res = await api.deleteCategory(
        deleteModalCat.id,
        hasPhotos
          ? {
              photoAction: deletePhotoAction,
              targetCategoryId: deletePhotoAction === 'move' ? deleteTargetCatId : undefined,
            }
          : { photoAction: 'delete' }
      );
      setDeleteModalCat(null);
      if (hasPhotos && deletePhotoAction === 'move') {
        showToast(
          `Category deleted. ${res.reallocatedCount} photo(s)/item(s) moved safely.`,
          'info'
        );
      } else {
        showToast('Category deleted permanently.', 'info');
      }
      await loadCategories();
    } catch (err: any) {
      showToast(err?.message || 'Failed to delete category', 'error');
    } finally {
      setDeletingCategory(false);
    }
  };

  const handleMoveOrder = async (cat: Category, direction: -1 | 1) => {
    const ordered = [...activeCategories].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    const idx = ordered.findIndex((c) => c.id === cat.id);
    const swapIdx = idx + direction;
    if (idx === -1 || swapIdx < 0 || swapIdx >= ordered.length) return;

    const current = ordered[idx];
    const neighbor = ordered[swapIdx];
    const currentOrder = current.order ?? idx + 1;
    const neighborOrder = neighbor.order ?? swapIdx + 1;
    const nextCurrentOrder = currentOrder === neighborOrder ? swapIdx + 1 : neighborOrder;
    const nextNeighborOrder = currentOrder === neighborOrder ? idx + 1 : currentOrder;

    setReorderingId(cat.id);
    try {
      await Promise.all([
        api.updateCategory(current.id, { order: nextCurrentOrder }),
        api.updateCategory(neighbor.id, { order: nextNeighborOrder }),
      ]);
      await loadCategories();
      showToast('Category display order updated', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Could not update display order', 'error');
    } finally {
      setReorderingId(null);
    }
  };

  const activeCategories = categories.filter((c) => c.name.toLowerCase() !== 'uncategorized');
  const selectedCategory = activeCategories.find((c) => c.id === selectedCatId) || null;

  const filtered = activeCategories.filter((c) => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      (c.nameHi && c.nameHi.toLowerCase().includes(q)) ||
      (c.slug && c.slug.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-8">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="font-body text-xs uppercase tracking-[0.18em] text-[#755a21] font-bold">
            Category &amp; Multi-Photo Management
          </p>
          <h1 className="font-headline text-2xl sm:text-3xl font-bold text-[#06080a]">
            Categories &amp; Photos / श्रेणियाँ एवं फोटो
          </h1>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#06080a] hover:bg-[#1e2022] text-white text-xs sm:text-sm font-bold shadow-xs cursor-pointer"
        >
          <Icon name="add_circle" size={17} className="text-[#fed892]" />
          <span>Add New Category</span>
        </button>
      </div>

      {/* Category Multi-Photo Upload & Gallery Manager */}
      <section
        id="category-photo-manager"
        className="bg-white rounded-2xl border border-[#c5c6ca]/60 shadow-xs p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-[#c5c6ca]/40">
          <div>
            <h2 className="font-headline text-lg sm:text-xl font-bold text-[#06080a]">
              Upload Multiple Photos Under a Category
            </h2>
            <p className="font-body text-xs sm:text-sm text-[#44474a] mt-0.5">
              Select a category (e.g. Bathroom, Floor, Kitchen Wall, Granite) and upload multiple photos together or add more later.
            </p>
          </div>

          {selectedCategory && (
            <Link
              href={`/categories/${encodeURIComponent(selectedCategory.slug)}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#f6f3ed] hover:bg-[#ebe8e2] border border-[#c5c6ca]/60 text-xs font-bold text-[#06080a] shrink-0"
            >
              <Icon name="open_in_new" size={14} className="text-[#755a21]" />
              <span>View Public {selectedCategory.name} Page</span>
            </Link>
          )}
        </div>

        {/* Category Selector Tabs */}
        <div className="space-y-2">
          <label
            htmlFor="admin-category-select"
            className="block font-body text-xs font-bold uppercase tracking-wider text-[#755a21]"
          >
            Select Category / श्रेणी चुनें
          </label>
          <div className="flex flex-wrap gap-2">
            {activeCategories.map((cat) => {
              const isSelected = cat.id === selectedCatId;
              return (
                <button
                  key={cat.id}
                  type="button"
                  data-select-category={cat.slug}
                  onClick={() => setSelectedCatId(cat.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer border ${
                    isSelected
                      ? 'bg-[#06080a] text-[#fed892] border-[#06080a] shadow-xs'
                      : 'bg-[#fcf9f3] text-[#1c1c18] border-[#c5c6ca]/60 hover:border-[#755a21]'
                  }`}
                >
                  {formatBilingualCategory(cat.name, cat.nameHi)} ({cat.photoCount ?? cat.productCount ?? 0})
                </button>
              );
            })}
          </div>
          <select
            id="admin-category-select"
            value={selectedCatId}
            onChange={(e) => setSelectedCatId(e.target.value)}
            className="sr-only"
            aria-label="Select Category"
          >
            {activeCategories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {formatBilingualCategory(cat.name, cat.nameHi)}
              </option>
            ))}
          </select>
        </div>

        {/* Multi-Image File Picker */}
        {selectedCategory && (
          <div className="space-y-4">
            <input
              ref={multiPhotoInputRef}
              type="file"
              accept="image/*"
              multiple
              data-multi-photo-input
              onChange={handleStageMultiFiles}
              className="hidden"
            />

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <button
                type="button"
                onClick={() => multiPhotoInputRef.current?.click()}
                className="flex-1 py-4 px-5 rounded-xl border-2 border-dashed border-[#755a21]/60 hover:border-[#755a21] bg-[#fcf9f3] flex items-center justify-center gap-2.5 text-sm font-bold text-[#06080a] transition-colors cursor-pointer"
              >
                <Icon name="cloud_upload" size={22} className="text-[#755a21]" />
                <span>
                  Select Multiple Photos for {formatBilingualCategory(selectedCategory.name, selectedCategory.nameHi)}
                </span>
              </button>

              {stagedFiles.length > 0 && (
                <button
                  type="button"
                  disabled={uploadingPhotos}
                  data-upload-staged-btn
                  onClick={handleUploadCategoryPhotos}
                  className="py-4 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-sm cursor-pointer shrink-0"
                >
                  <Icon name="check_circle" size={18} />
                  <span>
                    {uploadingPhotos
                      ? uploadProgressText || `Uploading ${stagedFiles.length}...`
                      : `Upload ${stagedFiles.length} Selected Photo${stagedFiles.length > 1 ? 's' : ''}`}
                  </span>
                </button>
              )}
            </div>

            {/* Staged Preview Grid Before Uploading */}
            {stagedFiles.length > 0 && (
              <div className="p-4 rounded-xl bg-[#f6f3ed] border border-[#755a21]/30 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="font-body text-xs font-bold text-[#755a21]">
                    Ready to upload ({stagedFiles.length} photo{stagedFiles.length > 1 ? 's' : ''} — existing photos will be preserved)
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      stagedFiles.forEach((s) => URL.revokeObjectURL(s.previewUrl));
                      setStagedFiles([]);
                    }}
                    className="text-xs font-semibold text-red-600 hover:underline"
                  >
                    Clear Selection
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
                  {stagedFiles.map((item, idx) => (
                    <div
                      key={`${item.file.name}-${idx}`}
                      className="relative rounded-xl overflow-hidden aspect-square bg-[#0e1013] border border-[#c5c6ca]"
                    >
                      <img
                        src={item.previewUrl}
                        alt={item.file.name}
                        className="w-full h-full object-contain"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveStagedFile(idx)}
                        aria-label={`Remove ${item.file.name}`}
                        className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-red-600 text-white flex items-center justify-center shadow"
                      >
                        <Icon name="close" size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Uploaded Photos Currently In This Category */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <h3 className="font-headline text-sm sm:text-base font-bold text-[#06080a]">
                  Uploaded Photos in {formatBilingualCategory(selectedCategory.name, selectedCategory.nameHi)} ({categoryPhotos.length})
                </h3>
              </div>

              {loadingPhotos ? (
                <p className="text-xs text-[#44474a] py-4">Loading category photos...</p>
              ) : categoryPhotos.length === 0 ? (
                <div className="rounded-xl bg-[#fcf9f3] border border-[#c5c6ca]/40 p-6 text-center text-xs sm:text-sm text-[#44474a]">
                  No photos uploaded in this category yet. Click &ldquo;Select Multiple Photos&rdquo; above to add photos.
                </div>
              ) : (
                <div
                  data-admin-category-photos
                  className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5"
                >
                  {categoryPhotos.map((photo, idx) => (
                    <div
                      key={`${photo.url}-${idx}`}
                      className="rounded-xl overflow-hidden border border-[#c5c6ca]/50 bg-white flex flex-col shadow-xs"
                    >
                      <div className="relative aspect-[4/3] bg-[#0e1013]">
                        <img
                          src={photo.url}
                          alt={photo.label}
                          className="w-full h-full object-contain"
                          loading="lazy"
                        />
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/75 text-white text-[10px] font-bold">
                          #{idx + 1}
                        </span>
                      </div>
                      <div className="p-2 flex items-center justify-between gap-2 bg-[#fcf9f3]">
                        <span className="text-[11px] font-medium text-[#44474a] truncate">
                          {photo.label}
                        </span>
                        <button
                          type="button"
                          disabled={deletingPhotoUrl === photo.url}
                          onClick={() => handleDeleteCategoryPhoto(photo.url)}
                          aria-label={`Delete ${photo.label}`}
                          data-delete-photo-btn={idx}
                          className="px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer disabled:opacity-50"
                        >
                          <Icon name="delete" size={13} />
                          <span>{deletingPhotoUrl === photo.url ? '...' : 'Delete'}</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Search Categories */}
      <div className="relative max-w-md">
        <Icon
          name="search"
          size={17}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#75777a]"
        />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search categories in Hindi or English..."
          className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-[#c5c6ca] text-sm focus:outline-none focus:border-[#755a21]"
        />
      </div>

      {/* Categories Grid */}
      {loading ? (
        <div className="bg-white rounded-2xl p-8 text-center text-sm text-[#44474a]">
          Loading categories...
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((cat, idx) => (
            <div
              key={cat.id}
              data-admin-category-card={cat.slug}
              className="bg-white rounded-2xl overflow-hidden border border-[#c5c6ca]/50 shadow-xs flex flex-col"
            >
              <div className="relative aspect-[16/10] bg-[#0e1013]">
                {cat.coverImage ? (
                  <img
                    src={cat.coverImage}
                    alt={cat.name}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[#75777a]">
                    <Icon name="category" size={32} />
                  </div>
                )}
                <span className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-lg bg-[#06080a]/85 text-[#fed892] text-xs font-bold tabular-nums">
                  {cat.photoCount ?? cat.productCount ?? 0} photos
                </span>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="font-headline text-lg font-bold text-[#06080a] truncate">
                      {formatBilingualCategory(cat.name, cat.nameHi)}
                    </h2>
                    <p className="font-body text-xs text-[#75777a] mt-0.5 tabular-nums">
                      /categories/{cat.slug} · Order {cat.order ?? 0}
                    </p>
                  </div>

                  {!searchTerm.trim() && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0 || reorderingId !== null}
                        onClick={() => handleMoveOrder(cat, -1)}
                        aria-label={`Move ${cat.name} earlier`}
                        className="w-8 h-8 rounded-lg bg-[#f6f3ed] hover:bg-[#ebe8e2] disabled:opacity-40 text-[#06080a] flex items-center justify-center cursor-pointer"
                      >
                        <Icon name="arrow_up" size={14} />
                      </button>
                      <button
                        type="button"
                        disabled={idx === filtered.length - 1 || reorderingId !== null}
                        onClick={() => handleMoveOrder(cat, 1)}
                        aria-label={`Move ${cat.name} later`}
                        className="w-8 h-8 rounded-lg bg-[#f6f3ed] hover:bg-[#ebe8e2] disabled:opacity-40 text-[#06080a] flex items-center justify-center cursor-pointer"
                      >
                        <Icon name="arrow_down" size={14} />
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2 pt-2 border-t border-[#c5c6ca]/30">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCatId(cat.id);
                      document
                        .getElementById('category-photo-manager')
                        ?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="w-full py-2.5 px-3 rounded-xl bg-[#06080a] hover:bg-[#1e2022] text-[#fed892] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Icon name="collections" size={14} />
                    <span>Upload / Manage Photos ({cat.photoCount ?? cat.productCount ?? 0})</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      data-edit-category-btn={cat.slug}
                      onClick={() => openEditModal(cat)}
                      className="flex-1 py-2 px-3 rounded-xl bg-[#f6f3ed] hover:bg-[#ebe8e2] text-[#06080a] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Icon name="edit" size={14} className="text-[#755a21]" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      data-delete-category-btn={cat.slug}
                      onClick={() => openDeleteModal(cat)}
                      className="py-2 px-3 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Icon name="delete" size={14} />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Category Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#06080a]/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-headline text-xl font-bold text-[#06080a]">
                {editingCat ? 'Edit Category' : 'Add New Category'}
              </h2>
              <button
                type="button"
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
                    English Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Bathroom"
                    className="w-full px-3 py-2 rounded-xl border border-[#c5c6ca] bg-[#fcf9f3] text-sm focus:outline-none focus:border-[#755a21]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#06080a] mb-1">
                    Hindi Name (हिन्दी नाम)
                  </label>
                  <input
                    type="text"
                    value={nameHi}
                    onChange={(e) => setNameHi(e.target.value)}
                    placeholder="e.g. बाथरूम"
                    className="w-full px-3 py-2 rounded-xl border border-[#c5c6ca] bg-[#fcf9f3] text-sm focus:outline-none focus:border-[#755a21]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#06080a] mb-1">
                  Display Order
                </label>
                <input
                  type="number"
                  value={order}
                  onChange={(e) => setOrder(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-[#c5c6ca] bg-[#fcf9f3] text-sm focus:outline-none focus:border-[#755a21]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#06080a] mb-1">
                  Category Cover Photo (Cloudinary)
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />

                {coverPreview ? (
                  <div className="relative rounded-xl overflow-hidden aspect-[16/10] bg-[#0e1013] border border-[#c5c6ca]/40">
                    <img
                      src={coverPreview}
                      alt="Cover preview"
                      className="w-full h-full object-contain"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="absolute bottom-2.5 right-2.5 px-3 py-1.5 rounded-lg bg-[#06080a]/80 text-white text-xs font-semibold"
                    >
                      Change Photo
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full py-6 px-4 rounded-xl border-2 border-dashed border-[#c5c6ca] hover:border-[#755a21] bg-[#fcf9f3] flex flex-col items-center gap-1.5"
                  >
                    <Icon name="cloud_upload" size={24} className="text-[#755a21]" />
                    <span className="text-xs font-semibold text-[#06080a]">
                      Upload Cover Image
                    </span>
                  </button>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-[#f1eee7] text-[#06080a] text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  data-save-category-btn
                  className="px-5 py-2.5 rounded-xl bg-[#06080a] hover:bg-[#1e2022] disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
                >
                  {saving ? 'Saving...' : editingCat ? 'Update Category' : 'Create Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Category Confirmation Modal (with Photo Handling Choice) */}
      {deleteModalCat && (
        <div
          data-delete-category-modal
          className="fixed inset-0 z-50 bg-[#06080a]/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !deletingCategory && setDeleteModalCat(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                <Icon name="warning" size={20} />
              </div>
              <div>
                <h2 className="font-headline text-lg font-bold text-[#06080a]">
                  Delete Category?
                </h2>
                <p className="font-body text-xs sm:text-sm text-[#44474a] mt-1">
                  You are about to delete{' '}
                  <strong className="text-[#06080a]">
                    {formatBilingualCategory(deleteModalCat.name, deleteModalCat.nameHi)}
                  </strong>
                  . This will immediately remove it from the public website.
                </p>
              </div>
            </div>

            {(deleteModalCat.photoCount ?? deleteModalCat.productCount ?? 0) > 0 && (
              <div className="p-3.5 rounded-xl bg-[#fcf9f3] border border-[#c5c6ca]/60 space-y-3">
                <p className="font-body text-xs font-bold text-[#755a21]">
                  This category contains {deleteModalCat.photoCount ?? deleteModalCat.productCount} photo(s). How would you like to handle them?
                </p>

                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="radio"
                    name="deletePhotoAction"
                    checked={deletePhotoAction === 'move'}
                    onChange={() => setDeletePhotoAction('move')}
                    className="mt-0.5 accent-[#06080a]"
                  />
                  <div className="flex-1 space-y-1.5">
                    <span className="block text-xs font-semibold text-[#06080a]">
                      Move photos to another category (Recommended)
                    </span>
                    {deletePhotoAction === 'move' && (
                      <select
                        value={deleteTargetCatId}
                        onChange={(e) => setDeleteTargetCatId(e.target.value)}
                        className="w-full px-2.5 py-2 rounded-lg border border-[#c5c6ca] bg-white text-xs text-[#06080a] focus:outline-none focus:border-[#755a21]"
                      >
                        {activeCategories
                          .filter((c) => c.id !== deleteModalCat.id)
                          .map((c) => (
                            <option key={c.id} value={c.id}>
                              {formatBilingualCategory(c.name, c.nameHi)}
                            </option>
                          ))}
                        <option value="">Archive in Uncategorized</option>
                      </select>
                    )}
                  </div>
                </label>

                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="radio"
                    name="deletePhotoAction"
                    checked={deletePhotoAction === 'delete'}
                    onChange={() => setDeletePhotoAction('delete')}
                    className="mt-0.5 accent-red-600"
                  />
                  <span className="text-xs font-semibold text-red-700">
                    Permanently delete this category and all photos inside it
                  </span>
                </label>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={deletingCategory}
                onClick={() => setDeleteModalCat(null)}
                className="px-4 py-2.5 rounded-xl bg-[#f1eee7] text-[#06080a] text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingCategory}
                data-confirm-delete-category-btn
                onClick={handleConfirmDeleteCategory}
                className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
              >
                {deletingCategory ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
