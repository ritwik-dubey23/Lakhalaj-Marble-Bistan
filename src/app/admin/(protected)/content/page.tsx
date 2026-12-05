'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import api, { ShopSettings } from '@/api/client';
import Toast from '@/components/Toast';
import Icon from '@/components/Icon';

export default function AdminWebsiteContentPage() {
  const [form, setForm] = useState<ShopSettings>({
    shopName: 'लखलाज मार्बल',
    shopNameEn: 'Lakhlaj Marble',
    locationShort: 'भगवानपुरा रोड, बिस्टान (जिला खरगोन)',
    ownerName: 'प्रो. हरिओम नायक',
    ownerPhone: '7772864837',
    secondaryContactName: 'अजय नायक',
    secondaryPhone: '7804040397',
    address: 'भगवानपुरा रोड, बिस्टान, जिला खरगोन, मध्य प्रदेश।',
    notice:
      'हमारे यहाँ टाइल्स, ग्रेनाइट्स और मार्बल, किचन प्लेटफार्म, स्टेण्ड व एलिवेशन टाइल्स मार्केट से कम रेट में उपलब्ध हैं।',
    timings: '9:00 AM – 7:30 PM',
    categoriesEyebrow: 'लखलाज मार्बल • बिस्टान',
    categoriesHeading: 'Categories / श्रेणियाँ',
    showroomEyebrow: 'Showroom & Contact / शोरूम एवं संपर्क',
    showroomHeading: 'Visit Lakhalaj Marble Bistan',
    showroomDescription: '',
    showroomBadge: 'बिस्टान शोरूम',
    aboutHeading: 'लखलाज मार्बल — Lakhalaj Marble, Bistan',
    aboutDescriptionEn:
      'Visit our showroom on Bhagwanpura Road, Bistan (District Khargone, Madhya Pradesh) to explore curated Bathroom Tiles, Flooring Marble, Parking Pavers, Kitchen Wall Slabs, and Granite collections.',
    footerIntroEn:
      'Lakhlaj Marble offers a trusted collection of high-quality marble, granite, and wall & floor tiles for modern homes and commercial spaces in Bistan and surrounding regions.',
    footerIntroHi:
      'लखलाज मार्बल में आपके घर एवं व्यापारिक प्रतिष्ठानों के लिए उच्च गुणवत्ता वाले मार्बल, ग्रेनाइट तथा आकर्षक टाइल्स उचित मूल्य पर उपलब्ध हैं।',
    footerCopyright: '© 2026 Lakhlaj Marble. All Rights Reserved.',
    slideshowImages: [],
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(
    null
  );

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const data = await api.getShopSettings();
        if (data) setForm((prev) => ({ ...prev, ...data }));
      } catch (err: any) {
        showToast(err?.message || 'Failed to load website content', 'error');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await api.updateShopSettings({
        shopName: form.shopName,
        shopNameEn: form.shopNameEn,
        locationShort: form.locationShort,
        categoriesEyebrow: form.categoriesEyebrow,
        categoriesHeading: form.categoriesHeading,
        aboutHeading: form.aboutHeading,
        notice: form.notice,
        aboutDescriptionEn: form.aboutDescriptionEn,
        showroomEyebrow: form.showroomEyebrow,
        showroomHeading: form.showroomHeading,
        showroomDescription: form.showroomDescription,
        footerIntroEn: form.footerIntroEn,
        footerIntroHi: form.footerIntroHi,
        footerCopyright: form.footerCopyright,
        address: form.address,
        timings: form.timings,
      });
      setForm((prev) => ({ ...prev, ...updated }));
      showToast('Website content updated and published live!', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to save website content', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="font-body text-xs uppercase tracking-[0.18em] text-[#755a21] font-bold">
            Text &amp; Bilingual Copy Editor
          </p>
          <h1 className="font-headline text-2xl sm:text-3xl font-bold text-[#06080a]">
            Manage Website Content
          </h1>
        </div>

        <Link
          href="/"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#c5c6ca] hover:border-[#755a21] text-xs font-bold text-[#06080a] self-start sm:self-auto"
        >
          <Icon name="open_in_new" size={14} className="text-[#755a21]" />
          <span>View Public Website</span>
        </Link>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl p-8 text-center text-sm text-[#44474a]">
          Loading website content...
        </div>
      ) : (
        <form onSubmit={handleSave} className="space-y-6">
          {/* Brand Names & Main Headings */}
          <section className="bg-white rounded-2xl p-5 sm:p-6 border border-[#c5c6ca]/50 shadow-xs space-y-4">
            <h2 className="font-headline text-lg font-bold text-[#06080a]">
              Shop Name &amp; Homepage Headings
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#06080a] mb-1">
                  Hindi Shop Name (हिन्दी नाम)
                </label>
                <input
                  type="text"
                  value={form.shopName}
                  onChange={(e) => setForm({ ...form, shopName: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#c5c6ca] bg-[#fcf9f3] text-sm focus:outline-none focus:border-[#755a21]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#06080a] mb-1">
                  English Shop Name
                </label>
                <input
                  type="text"
                  value={form.shopNameEn || ''}
                  onChange={(e) => setForm({ ...form, shopNameEn: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#c5c6ca] bg-[#fcf9f3] text-sm focus:outline-none focus:border-[#755a21]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#06080a] mb-1">
                  Categories Section Small Label
                </label>
                <input
                  type="text"
                  value={form.categoriesEyebrow || ''}
                  onChange={(e) => setForm({ ...form, categoriesEyebrow: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#c5c6ca] bg-[#fcf9f3] text-sm focus:outline-none focus:border-[#755a21]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#06080a] mb-1">
                  Categories Main Heading
                </label>
                <input
                  type="text"
                  value={form.categoriesHeading || ''}
                  onChange={(e) => setForm({ ...form, categoriesHeading: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#c5c6ca] bg-[#fcf9f3] text-sm focus:outline-none focus:border-[#755a21]"
                />
              </div>
            </div>
          </section>

          {/* Shop Introduction & Showroom Section */}
          <section className="bg-white rounded-2xl p-5 sm:p-6 border border-[#c5c6ca]/50 shadow-xs space-y-4">
            <h2 className="font-headline text-lg font-bold text-[#06080a]">
              Shop Introduction &amp; Showroom Text
            </h2>

            <div>
              <label className="block text-xs font-semibold text-[#06080a] mb-1">
                Shop Introduction Heading
              </label>
              <input
                type="text"
                value={form.aboutHeading || ''}
                onChange={(e) => setForm({ ...form, aboutHeading: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-[#c5c6ca] bg-[#fcf9f3] text-sm focus:outline-none focus:border-[#755a21]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#06080a] mb-1">
                Hindi Shop Highlight / Introduction (हिन्दी परिचय)
              </label>
              <textarea
                rows={2}
                value={form.notice}
                onChange={(e) => setForm({ ...form, notice: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-[#c5c6ca] bg-[#fcf9f3] text-sm focus:outline-none focus:border-[#755a21]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#06080a] mb-1">
                English Shop Introduction
              </label>
              <textarea
                rows={2}
                value={form.aboutDescriptionEn || ''}
                onChange={(e) => setForm({ ...form, aboutDescriptionEn: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-[#c5c6ca] bg-[#fcf9f3] text-sm focus:outline-none focus:border-[#755a21]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#c5c6ca]/30">
              <div>
                <label className="block text-xs font-semibold text-[#06080a] mb-1">
                  Showroom Section Label
                </label>
                <input
                  type="text"
                  value={form.showroomEyebrow || ''}
                  onChange={(e) => setForm({ ...form, showroomEyebrow: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#c5c6ca] bg-[#fcf9f3] text-sm focus:outline-none focus:border-[#755a21]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#06080a] mb-1">
                  Showroom Section Heading
                </label>
                <input
                  type="text"
                  value={form.showroomHeading || ''}
                  onChange={(e) => setForm({ ...form, showroomHeading: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#c5c6ca] bg-[#fcf9f3] text-sm focus:outline-none focus:border-[#755a21]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#06080a] mb-1">
                Showroom Section Description (Optional)
              </label>
              <input
                type="text"
                value={form.showroomDescription || ''}
                onChange={(e) => setForm({ ...form, showroomDescription: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-[#c5c6ca] bg-[#fcf9f3] text-sm focus:outline-none focus:border-[#755a21]"
              />
            </div>
          </section>

          {/* Footer Text */}
          <section className="bg-white rounded-2xl p-5 sm:p-6 border border-[#c5c6ca]/50 shadow-xs space-y-4">
            <h2 className="font-headline text-lg font-bold text-[#06080a]">
              Footer Content
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#06080a] mb-1">
                  Footer Business Introduction (English)
                </label>
                <textarea
                  rows={2}
                  value={form.footerIntroEn || ''}
                  onChange={(e) => setForm({ ...form, footerIntroEn: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#c5c6ca] bg-[#fcf9f3] text-sm focus:outline-none focus:border-[#755a21]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#06080a] mb-1">
                  Footer Business Introduction (Hindi / हिन्दी)
                </label>
                <textarea
                  rows={2}
                  value={form.footerIntroHi || ''}
                  onChange={(e) => setForm({ ...form, footerIntroHi: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#c5c6ca] bg-[#fcf9f3] text-sm focus:outline-none focus:border-[#755a21]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#06080a] mb-1">
                  Footer Copyright Line
                </label>
                <input
                  type="text"
                  value={form.footerCopyright || ''}
                  onChange={(e) => setForm({ ...form, footerCopyright: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#c5c6ca] bg-[#fcf9f3] text-sm focus:outline-none focus:border-[#755a21]"
                />
              </div>
            </div>
          </section>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              data-save-content-btn
              className="px-6 py-3 rounded-xl bg-[#06080a] hover:bg-[#1e2022] disabled:opacity-60 text-white text-sm font-bold shadow-sm cursor-pointer"
            >
              {saving ? 'Saving Content...' : 'Save Website Content'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
