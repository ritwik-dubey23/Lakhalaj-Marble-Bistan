'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import api, { ShopSettings, SlideshowItem } from '@/api/client';
import { uploadImagesBatch, uploadSingleImageSmart } from '@/lib/imageUpload';
import Toast from '@/components/Toast';
import Icon from '@/components/Icon';

export default function AdminSlideshowPage() {
  const [settings, setSettings] = useState<ShopSettings | null>(null);
  const [showroomEyebrow, setShowroomEyebrow] = useState('Showroom & Contact / शोरूम एवं संपर्क');
  const [showroomHeading, setShowroomHeading] = useState('Visit Lakhalaj Marble Bistan');
  const [showroomDescription, setShowroomDescription] = useState('');
  const [showroomBadge, setShowroomBadge] = useState('बिस्टान शोरूम');
  const [slides, setSlides] = useState<SlideshowItem[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingNew, setUploadingNew] = useState(false);
  const [replacingIndex, setReplacingIndex] = useState<number | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(
    null
  );

  const addFileInputRef = useRef<HTMLInputElement>(null);
  const replaceFileInputRef = useRef<HTMLInputElement>(null);
  const replaceTargetIdxRef = useRef<number | null>(null);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const data = await api.getShopSettings();
        if (data) {
          setSettings(data);
          setShowroomEyebrow(data.showroomEyebrow || 'Showroom & Contact / शोरूम एवं संपर्क');
          setShowroomHeading(data.showroomHeading || 'Visit Lakhalaj Marble Bistan');
          setShowroomDescription(data.showroomDescription || '');
          setShowroomBadge(data.showroomBadge || 'बिस्टान शोरूम');
          setSlides(
            (data.slideshowImages || []).map((s, idx) => ({
              ...s,
              enabled: s.enabled !== false,
              description: s.description || '',
              order: typeof s.order === 'number' ? s.order : idx,
            }))
          );
        }
      } catch (err: any) {
        showToast(err?.message || 'Failed to load slideshow settings', 'error');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleUploadNewSlides = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploadingNew(true);
    try {
      const { uploaded, failed } = await uploadImagesBatch(Array.from(files), {
        folder: 'lakhalaj_marble/slideshow',
        fallbackTarget: 'category',
        concurrency: 3,
      });

      if (uploaded.length === 0) {
        throw new Error(failed[0]?.reason || 'Failed to upload slideshow image');
      }

      const addedSlides: SlideshowItem[] = uploaded.map((item, idx) => ({
        url: item.url,
        alt: settings?.shopName || 'लखलाज मार्बल शोरूम',
        title: 'Showroom View / शोरूम व्यू',
        description: '',
        enabled: true,
        order: slides.length + idx,
        cloudinaryPublicId: item.publicId || '',
      }));

      const nextSlides = [...slides, ...addedSlides].map((s, idx) => ({ ...s, order: idx }));
      setSlides(nextSlides);
      showToast(
        `${addedSlides.length} slide image${addedSlides.length > 1 ? 's' : ''} uploaded!${
          failed.length > 0 ? ` (${failed.length} failed)` : ''
        } Click "Save & Publish Slideshow" to update the homepage.`,
        'info'
      );
    } catch (err: any) {
      showToast(err?.message || 'Failed to upload slideshow image', 'error');
    } finally {
      setUploadingNew(false);
      e.target.value = '';
    }
  };

  const triggerReplaceImage = (idx: number) => {
    replaceTargetIdxRef.current = idx;
    replaceFileInputRef.current?.click();
  };

  const handleReplaceImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const targetIdx = replaceTargetIdxRef.current;
    if (!file || targetIdx === null) return;

    setReplacingIndex(targetIdx);
    try {
      const uploaded = await uploadSingleImageSmart(file, {
        folder: 'lakhalaj_marble/slideshow',
        fallbackTarget: 'category',
      });
      setSlides((prev) =>
        prev.map((s, idx) =>
          idx === targetIdx
            ? {
                ...s,
                url: uploaded.url,
                cloudinaryPublicId: uploaded.publicId || '',
              }
            : s
        )
      );
      showToast('Slide image replaced! Click "Save & Publish Slideshow" to apply.', 'info');
    } catch (err: any) {
      showToast(err?.message || 'Failed to replace slide image', 'error');
    } finally {
      setReplacingIndex(null);
      replaceTargetIdxRef.current = null;
      e.target.value = '';
    }
  };

  const moveSlide = (idx: number, direction: -1 | 1) => {
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= slides.length) return;
    setSlides((prev) => {
      const copy = [...prev];
      const temp = copy[idx];
      copy[idx] = copy[targetIdx];
      copy[targetIdx] = temp;
      return copy.map((s, i) => ({ ...s, order: i }));
    });
  };

  const updateSlideField = (
    idx: number,
    field: 'title' | 'description' | 'alt' | 'enabled',
    value: string | boolean
  ) => {
    setSlides((prev) =>
      prev.map((s, i) => (i === idx ? { ...s, [field]: value } : s))
    );
  };

  const removeSlide = (idx: number) => {
    setSlides((prev) =>
      prev.filter((_, i) => i !== idx).map((s, i) => ({ ...s, order: i }))
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const normalizedSlides = slides.map((s, idx) => ({
        ...s,
        order: idx,
        enabled: s.enabled !== false,
      }));
      const updated = await api.updateShopSettings({
        showroomEyebrow: showroomEyebrow.trim(),
        showroomHeading: showroomHeading.trim(),
        showroomDescription: showroomDescription.trim(),
        showroomBadge: showroomBadge.trim(),
        slideshowImages: normalizedSlides,
      });
      setSettings(updated);
      setSlides(
        (updated.slideshowImages || []).map((s, idx) => ({
          ...s,
          enabled: s.enabled !== false,
          description: s.description || '',
          order: idx,
        }))
      );
      showToast('Homepage slideshow and showroom heading published!', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to save slideshow changes', 'error');
    } finally {
      setSaving(false);
    }
  };

  const activeCount = slides.filter((s) => s.enabled !== false).length;

  return (
    <div className="space-y-6">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="font-body text-xs uppercase tracking-[0.18em] text-[#755a21] font-bold">
            Homepage Showroom &amp; Brand Visit Gallery
          </p>
          <h1 className="font-headline text-2xl sm:text-3xl font-bold text-[#06080a]">
            Manage Homepage Slideshow
          </h1>
        </div>

        <Link
          href="/#contact-us"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#c5c6ca] hover:border-[#755a21] text-xs font-bold text-[#06080a] self-start sm:self-auto"
        >
          <Icon name="open_in_new" size={14} className="text-[#755a21]" />
          <span>View Live Homepage Slideshow</span>
        </Link>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl p-8 text-center text-sm text-[#44474a]">
          Loading slideshow settings...
        </div>
      ) : (
        <form onSubmit={handleSave} className="space-y-6">
          {/* Section Headings & Labels */}
          <section className="bg-white rounded-2xl p-5 sm:p-6 border border-[#c5c6ca]/50 shadow-xs space-y-4">
            <div>
              <h2 className="font-headline text-lg font-bold text-[#06080a]">
                Showroom Section Heading &amp; Description
              </h2>
              <p className="font-body text-xs text-[#44474a]">
                Edit the title, eyebrow label, badge, and optional description shown above the homepage showroom slideshow.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#06080a] mb-1">
                  Section Label (e.g. Showroom View / Brand Visit)
                </label>
                <input
                  type="text"
                  data-slideshow-eyebrow-input
                  value={showroomEyebrow}
                  onChange={(e) => setShowroomEyebrow(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#c5c6ca] bg-[#fcf9f3] text-sm focus:outline-none focus:border-[#755a21]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#06080a] mb-1">
                  Main Heading
                </label>
                <input
                  type="text"
                  data-slideshow-heading-input
                  value={showroomHeading}
                  onChange={(e) => setShowroomHeading(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#c5c6ca] bg-[#fcf9f3] text-sm focus:outline-none focus:border-[#755a21]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#06080a] mb-1">
                  Showroom Card Tag (e.g. बिस्टान शोरूम)
                </label>
                <input
                  type="text"
                  data-slideshow-badge-input
                  value={showroomBadge}
                  onChange={(e) => setShowroomBadge(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#c5c6ca] bg-[#fcf9f3] text-sm focus:outline-none focus:border-[#755a21]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#06080a] mb-1">
                  Optional Section Description
                </label>
                <input
                  type="text"
                  data-slideshow-desc-input
                  value={showroomDescription}
                  onChange={(e) => setShowroomDescription(e.target.value)}
                  placeholder="Short description shown under the heading..."
                  className="w-full px-3 py-2.5 rounded-xl border border-[#c5c6ca] bg-[#fcf9f3] text-sm focus:outline-none focus:border-[#755a21]"
                />
              </div>
            </div>
          </section>

          {/* Slideshow Images Manager */}
          <section className="bg-white rounded-2xl p-5 sm:p-6 border border-[#c5c6ca]/50 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#c5c6ca]/40">
              <div>
                <h2 className="font-headline text-lg font-bold text-[#06080a] tabular-nums">
                  Slideshow Images ({slides.length} total · {activeCount} active on homepage)
                </h2>
                <p className="font-body text-xs text-[#44474a]">
                  Upload new images, replace existing photos, reorder slides, edit titles, or hide individual slides.
                </p>
              </div>

              <input
                ref={addFileInputRef}
                type="file"
                accept="image/*"
                multiple
                data-slideshow-add-input
                onChange={handleUploadNewSlides}
                className="hidden"
              />
              <input
                ref={replaceFileInputRef}
                type="file"
                accept="image/*"
                data-slideshow-replace-input
                onChange={handleReplaceImageFile}
                className="hidden"
              />

              <button
                type="button"
                disabled={uploadingNew}
                onClick={() => addFileInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#755a21] hover:bg-[#8d6d28] disabled:opacity-60 text-white text-xs font-bold cursor-pointer shrink-0"
              >
                <Icon name="add_a_photo" size={16} />
                <span>{uploadingNew ? 'Uploading...' : 'Upload New Slide Image'}</span>
              </button>
            </div>

            {slides.length === 0 ? (
              <div className="rounded-xl bg-[#fcf9f3] border border-[#c5c6ca]/40 p-8 text-center text-sm text-[#44474a]">
                No slideshow images configured yet. Click &ldquo;Upload New Slide Image&rdquo; to add one.
              </div>
            ) : (
              <div className="space-y-4" data-admin-slides-list>
                {slides.map((slide, idx) => {
                  const isEnabled = slide.enabled !== false;
                  return (
                    <div
                      key={`${slide.url}-${idx}`}
                      data-admin-slide-item={idx}
                      className={`rounded-2xl border p-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-start transition-colors ${
                        isEnabled
                          ? 'bg-[#fcf9f3] border-[#c5c6ca]/60'
                          : 'bg-[#f1eee7]/70 border-dashed border-[#c5c6ca] opacity-80'
                      }`}
                    >
                      {/* Slide Thumbnail + Replace */}
                      <div className="md:col-span-4 space-y-2">
                        <div className="relative aspect-[16/10] rounded-xl overflow-hidden bg-[#0e1013] border border-[#c5c6ca]/40">
                          <img
                            src={slide.url}
                            alt={slide.alt || `Slide ${idx + 1}`}
                            className="w-full h-full object-contain"
                          />
                          <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/80 text-white text-[10px] font-bold tabular-nums">
                            Slide #{idx + 1}
                          </span>
                          <span
                            className={`absolute top-2 right-2 px-2 py-0.5 rounded text-[10px] font-bold ${
                              isEnabled
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-700 text-slate-100'
                            }`}
                          >
                            {isEnabled ? 'Visible' : 'Hidden'}
                          </span>
                        </div>

                        <button
                          type="button"
                          disabled={replacingIndex === idx}
                          onClick={() => triggerReplaceImage(idx)}
                          data-replace-slide-btn={idx}
                          className="w-full py-2 px-3 rounded-xl bg-white border border-[#c5c6ca] hover:border-[#755a21] text-xs font-bold text-[#06080a] flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Icon name="sync_alt" size={14} className="text-[#755a21]" />
                          <span>
                            {replacingIndex === idx ? 'Uploading Replacement...' : 'Replace Image'}
                          </span>
                        </button>
                      </div>

                      {/* Slide Metadata Controls */}
                      <div className="md:col-span-8 space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-semibold text-[#06080a] mb-1">
                              Slide Title (e.g. Showroom View / Brand Visit)
                            </label>
                            <input
                              type="text"
                              data-slide-title-input={idx}
                              value={slide.title || ''}
                              onChange={(e) => updateSlideField(idx, 'title', e.target.value)}
                              placeholder="Enter slide heading..."
                              className="w-full px-3 py-2 rounded-xl border border-[#c5c6ca] bg-white text-sm focus:outline-none focus:border-[#755a21]"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-[#06080a] mb-1">
                              Image Alt Text
                            </label>
                            <input
                              type="text"
                              value={slide.alt || ''}
                              onChange={(e) => updateSlideField(idx, 'alt', e.target.value)}
                              placeholder="Accessibility description..."
                              className="w-full px-3 py-2 rounded-xl border border-[#c5c6ca] bg-white text-sm focus:outline-none focus:border-[#755a21]"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-[#06080a] mb-1">
                            Optional Slide Description
                          </label>
                          <input
                            type="text"
                            value={slide.description || ''}
                            onChange={(e) => updateSlideField(idx, 'description', e.target.value)}
                            placeholder="Short subtitle shown on the slide..."
                            className="w-full px-3 py-2 rounded-xl border border-[#c5c6ca] bg-white text-sm focus:outline-none focus:border-[#755a21]"
                          />
                        </div>

                        {/* Order, Enable/Disable & Delete Row */}
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#c5c6ca]/40">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveSlide(idx, -1)}
                              className="px-2.5 py-1.5 rounded-lg bg-white border border-[#c5c6ca] hover:border-[#755a21] disabled:opacity-40 text-xs font-bold text-[#06080a] flex items-center gap-1 cursor-pointer"
                            >
                              <Icon name="arrow_up" size={13} />
                              <span>Up</span>
                            </button>
                            <button
                              type="button"
                              disabled={idx === slides.length - 1}
                              onClick={() => moveSlide(idx, 1)}
                              className="px-2.5 py-1.5 rounded-lg bg-white border border-[#c5c6ca] hover:border-[#755a21] disabled:opacity-40 text-xs font-bold text-[#06080a] flex items-center gap-1 cursor-pointer"
                            >
                              <Icon name="arrow_down" size={13} />
                              <span>Down</span>
                            </button>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              data-toggle-slide-btn={idx}
                              onClick={() => updateSlideField(idx, 'enabled', !isEnabled)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer border ${
                                isEnabled
                                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                                  : 'bg-white border-[#c5c6ca] text-[#44474a] hover:bg-[#ebe8e2]'
                              }`}
                            >
                              <Icon name={isEnabled ? 'eye' : 'eye_off'} size={14} />
                              <span>{isEnabled ? 'Enabled' : 'Disabled'}</span>
                            </button>

                            <button
                              type="button"
                              data-delete-slide-btn={idx}
                              onClick={() => removeSlide(idx)}
                              className="px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <Icon name="delete" size={14} />
                              <span>Delete</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              data-save-slideshow-btn
              className="px-6 py-3 rounded-xl bg-[#06080a] hover:bg-[#1e2022] disabled:opacity-60 text-white text-sm font-bold shadow-sm cursor-pointer"
            >
              {saving ? 'Saving Slideshow...' : 'Save & Publish Slideshow'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
