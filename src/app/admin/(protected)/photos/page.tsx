'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import api, { Category } from '@/api/client';
import { formatBilingualCategory } from '@/lib/hindiCategories';
import { uploadImagesBatch } from '@/lib/imageUpload';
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

export default function AdminPhotosPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCatId, setSelectedCatId] = useState<string>('');
  const [photos, setPhotos] = useState<CategoryPhotoEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingPhotos, setLoadingPhotos] = useState(false);

  const [stagedFiles, setStagedFiles] = useState<StagedFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgressText, setUploadProgressText] = useState('');
  const [deletingUrl, setDeletingUrl] = useState<string | null>(null);
  const [zoomPhoto, setZoomPhoto] = useState<CategoryPhotoEntry | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(
    null
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const loadCategories = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getCategories();
      const active = data.filter((c) => c.name.toLowerCase() !== 'uncategorized');
      setCategories(active);
      setSelectedCatId((prev) => {
        if (prev && active.some((c) => c.id === prev)) return prev;
        return active[0]?.id || '';
      });
    } catch (err: any) {
      showToast(err?.message || 'Failed to load categories', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadPhotos = useCallback(async (catId: string) => {
    if (!catId) {
      setPhotos([]);
      return;
    }
    setLoadingPhotos(true);
    try {
      const res = await api.getCategoryPhotos(catId);
      setPhotos(res.photos || []);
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
      loadPhotos(selectedCatId);
    }
  }, [selectedCatId, loadPhotos]);

  useEffect(() => {
    return () => {
      stagedFiles.forEach((s) => URL.revokeObjectURL(s.previewUrl));
    };
  }, [stagedFiles]);

  const handleStageFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    const added: StagedFile[] = Array.from(fileList).map((file) => ({
      file,
      previewUrl: URL.createObjectURL(file),
    }));
    setStagedFiles((prev) => [...prev, ...added]);
    e.target.value = '';
  };

  const handleUpload = async () => {
    if (!selectedCatId || stagedFiles.length === 0) return;
    const currentCat = categories.find((c) => c.id === selectedCatId);
    const safeSlug = String(currentCat?.slug || 'gallery').replace(/[^a-z0-9_-]/gi, '') || 'gallery';
    const folder = `lakhalaj_marble/categories/${safeSlug}`;

    setUploading(true);
    setUploadProgressText(`Optimizing & uploading 0/${stagedFiles.length}...`);
    try {
      const { uploaded, failed } = await uploadImagesBatch(
        stagedFiles.map((s) => s.file),
        {
          folder,
          fallbackTarget: 'category',
          concurrency: 3,
          onProgress: ({ completed, total }) => {
            setUploadProgressText(`Uploading ${completed}/${total}...`);
          },
        }
      );

      if (uploaded.length === 0) {
        throw new Error(failed[0]?.reason || 'Failed to upload photos');
      }

      setUploadProgressText('Saving to database...');
      const res = await api.addCategoryPhotoUrls(
        selectedCatId,
        uploaded.map((u) => u.url)
      );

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

      setPhotos(res.photos || []);
      await loadCategories();

      if (failed.length > 0) {
        showToast(
          `${uploaded.length} photo(s) saved! ${failed.length} failed (${failed[0].reason}) — kept selected for retry.`,
          'info'
        );
      } else {
        showToast(
          `${uploaded.length} photo${uploaded.length > 1 ? 's' : ''} uploaded & published permanently!`,
          'success'
        );
      }
    } catch (err: any) {
      showToast(err?.message || 'Failed to upload photos', 'error');
    } finally {
      setUploading(false);
      setUploadProgressText('');
    }
  };

  const handleDeletePhoto = async (photoUrl: string) => {
    if (!selectedCatId) return;
    setDeletingUrl(photoUrl);
    try {
      const res = await api.deleteCategoryPhoto(selectedCatId, photoUrl);
      setPhotos(res.photos || []);
      await loadCategories();
      showToast('Photo deleted from category and public website.', 'info');
    } catch (err: any) {
      showToast(err?.message || 'Failed to delete photo', 'error');
    } finally {
      setDeletingUrl(null);
    }
  };

  const selectedCategory = categories.find((c) => c.id === selectedCatId) || null;

  return (
    <div className="space-y-6">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="font-body text-xs uppercase tracking-[0.18em] text-[#755a21] font-bold">
            Cloudinary Gallery Manager
          </p>
          <h1 className="font-headline text-2xl sm:text-3xl font-bold text-[#06080a]">
            Manage Photos / फोटो प्रबंधन
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedCategory && (
            <Link
              href={`/categories/${encodeURIComponent(selectedCategory.slug)}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#c5c6ca] hover:border-[#755a21] text-xs font-bold text-[#06080a]"
            >
              <Icon name="open_in_new" size={14} className="text-[#755a21]" />
              <span>View Public {selectedCategory.name}</span>
            </Link>
          )}
          <Link
            href="/admin/products"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#f1eee7] hover:bg-[#e5e2dc] text-xs font-bold text-[#06080a]"
          >
            <Icon name="inventory_2" size={14} className="text-[#755a21]" />
            <span>Detailed Product Specs</span>
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl p-8 text-center text-sm text-[#44474a]">
          Loading categories...
        </div>
      ) : categories.length === 0 ? (
        <div className="bg-white rounded-2xl p-8 text-center space-y-3 border border-[#c5c6ca]/50">
          <p className="text-sm text-[#44474a]">Create a category first to start uploading photos.</p>
          <Link
            href="/admin/categories"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#06080a] text-white text-xs font-bold"
          >
            <Icon name="add_circle" size={15} className="text-[#fed892]" />
            <span>Go to Manage Categories</span>
          </Link>
        </div>
      ) : (
        <section className="bg-white rounded-2xl border border-[#c5c6ca]/60 shadow-xs p-5 sm:p-6 space-y-6">
          {/* Category Selector */}
          <div className="space-y-2.5">
            <p className="font-body text-xs font-bold uppercase tracking-wider text-[#755a21]">
              1. Select Category / श्रेणी चुनें
            </p>
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => {
                const active = cat.id === selectedCatId;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    data-photos-category-tab={cat.slug}
                    onClick={() => setSelectedCatId(cat.id)}
                    className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer border tabular-nums ${
                      active
                        ? 'bg-[#06080a] text-[#fed892] border-[#06080a] shadow-xs'
                        : 'bg-[#fcf9f3] text-[#1c1c18] border-[#c5c6ca]/60 hover:border-[#755a21]'
                    }`}
                  >
                    {formatBilingualCategory(cat.name, cat.nameHi)} ({cat.photoCount ?? cat.productCount ?? 0})
                  </button>
                );
              })}
            </div>
          </div>

          {/* Upload Zone */}
          {selectedCategory && (
            <div className="space-y-4 pt-2 border-t border-[#c5c6ca]/40">
              <p className="font-body text-xs font-bold uppercase tracking-wider text-[#755a21]">
                2. Upload Photos to {formatBilingualCategory(selectedCategory.name, selectedCategory.nameHi)}
              </p>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                data-photos-file-input
                onChange={handleStageFiles}
                className="hidden"
              />

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex-1 py-4 px-5 rounded-xl border-2 border-dashed border-[#755a21]/60 hover:border-[#755a21] bg-[#fcf9f3] flex items-center justify-center gap-2.5 text-sm font-bold text-[#06080a] transition-colors cursor-pointer"
                >
                  <Icon name="cloud_upload" size={22} className="text-[#755a21]" />
                  <span>Select One or Multiple Photos (JPG, PNG, WEBP)</span>
                </button>

                {stagedFiles.length > 0 && (
                  <button
                    type="button"
                    disabled={uploading}
                    data-photos-upload-btn
                    onClick={handleUpload}
                    className="py-4 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-sm cursor-pointer shrink-0"
                  >
                    <Icon name="check_circle" size={18} />
                    <span>
                      {uploading
                        ? uploadProgressText || `Uploading ${stagedFiles.length}...`
                        : `Upload ${stagedFiles.length} Photo${stagedFiles.length > 1 ? 's' : ''}`}
                    </span>
                  </button>
                )}
              </div>

              {stagedFiles.length > 0 && (
                <div className="p-4 rounded-xl bg-[#f6f3ed] border border-[#755a21]/30 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-[#755a21]">
                      Selected for upload ({stagedFiles.length}) — existing photos remain safe
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        stagedFiles.forEach((s) => URL.revokeObjectURL(s.previewUrl));
                        setStagedFiles([]);
                      }}
                      className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                    >
                      Clear All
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
                          onClick={() => {
                            URL.revokeObjectURL(item.previewUrl);
                            setStagedFiles((prev) => prev.filter((_, i) => i !== idx));
                          }}
                          aria-label={`Remove ${item.file.name}`}
                          className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-red-600 text-white flex items-center justify-center shadow cursor-pointer"
                        >
                          <Icon name="close" size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Photo Gallery Grid */}
          {selectedCategory && (
            <div className="space-y-3 pt-2 border-t border-[#c5c6ca]/40">
              <h2 className="font-headline text-base sm:text-lg font-bold text-[#06080a] tabular-nums">
                Saved Photos in {formatBilingualCategory(selectedCategory.name, selectedCategory.nameHi)} ({photos.length})
              </h2>

              {loadingPhotos ? (
                <p className="text-sm text-[#44474a] py-6">Loading photos...</p>
              ) : photos.length === 0 ? (
                <div className="rounded-xl bg-[#fcf9f3] border border-[#c5c6ca]/40 p-8 text-center text-sm text-[#44474a]">
                  No photos uploaded under this category yet.
                </div>
              ) : (
                <div
                  data-photos-grid
                  className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4"
                >
                  {photos.map((photo, idx) => (
                    <div
                      key={`${photo.url}-${idx}`}
                      className="rounded-xl overflow-hidden border border-[#c5c6ca]/50 bg-white flex flex-col shadow-xs"
                    >
                      <button
                        type="button"
                        onClick={() => setZoomPhoto(photo)}
                        className="relative aspect-[4/3] bg-[#0e1013] cursor-pointer group"
                      >
                        <img
                          src={photo.url}
                          alt={photo.label}
                          className="w-full h-full object-contain"
                          loading="lazy"
                        />
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/75 text-white text-[10px] font-bold tabular-nums">
                          #{idx + 1}
                        </span>
                      </button>
                      <div className="p-2.5 flex items-center justify-between gap-2 bg-[#fcf9f3]">
                        <span className="text-xs font-medium text-[#44474a] truncate">
                          {photo.label}
                        </span>
                        <button
                          type="button"
                          disabled={deletingUrl === photo.url}
                          onClick={() => handleDeletePhoto(photo.url)}
                          data-photos-delete-btn={idx}
                          className="px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer disabled:opacity-50"
                        >
                          <Icon name="delete" size={13} />
                          <span>{deletingUrl === photo.url ? '...' : 'Delete'}</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Full-Size Photo Inspection Modal */}
      {zoomPhoto && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setZoomPhoto(null)}
        >
          <div className="relative max-w-4xl w-full" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setZoomPhoto(null)}
              aria-label="Close preview"
              className="absolute -top-3 -right-3 w-10 h-10 rounded-full bg-white text-[#06080a] flex items-center justify-center shadow-lg cursor-pointer"
            >
              <Icon name="close" size={18} />
            </button>
            <img
              src={zoomPhoto.url}
              alt={zoomPhoto.label}
              className="w-full max-h-[82vh] object-contain rounded-xl bg-black"
            />
            <p className="text-center text-xs text-white/80 mt-2">{zoomPhoto.label}</p>
          </div>
        </div>
      )}
    </div>
  );
}
