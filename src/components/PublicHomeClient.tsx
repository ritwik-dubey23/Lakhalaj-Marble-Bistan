'use client';

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import api, { Category, Product, ShopSettings } from '@/api/client';
import PublicHeader from './PublicHeader';
import PublicSidebar from './PublicSidebar';
import CategorySlideshowCard from './CategorySlideshowCard';
import FooterSlideshow from './FooterSlideshow';
import PublicFooter from './PublicFooter';
import Icon from './Icon';

interface PublicHomeClientProps {
  initialCategories: Category[];
  initialProducts: Product[];
  initialSettings: ShopSettings | null;
}

const DEFAULT_OWNER_PHONE = '7772864837';

export const PublicHomeClient: React.FC<PublicHomeClientProps> = ({
  initialCategories,
  initialProducts,
  initialSettings,
}) => {
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [shopSettings, setShopSettings] = useState<ShopSettings | null>(initialSettings);
  const ownerPhone = shopSettings?.ownerPhone || DEFAULT_OWNER_PHONE;

  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Sync when Next.js server props refresh
  useEffect(() => {
    setCategories(initialCategories);
  }, [initialCategories]);

  useEffect(() => {
    setProducts(initialProducts);
  }, [initialProducts]);

  useEffect(() => {
    setShopSettings(initialSettings);
  }, [initialSettings]);

  // Keep categories & photos fresh after admin navigation or returning to tab
  const refreshLatest = useCallback(async () => {
    try {
      const [latestCats, latestProds] = await Promise.all([
        api.getCategories(),
        api.getProducts({ limit: 1000 }),
      ]);
      if (Array.isArray(latestCats)) setCategories(latestCats);
      if (Array.isArray(latestProds)) setProducts(latestProds);
    } catch {
      // Keep SSR initial data on transient offline error
    }
  }, []);

  useEffect(() => {
    refreshLatest();
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        refreshLatest();
      }
    };
    window.addEventListener('focus', refreshLatest);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('focus', refreshLatest);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [refreshLatest]);

  const visibleCategories = useMemo(
    () =>
      categories.filter(
        (c) => c.name.toLowerCase() !== 'uncategorized' && c.isActive !== false
      ),
    [categories]
  );

  // Build per-category image gallery strictly from that category's images + cover + products
  const getCategoryImages = (cat: Category): string[] => {
    const imgSet = new Set<string>();
    if (Array.isArray(cat.images) && cat.images.length > 0) {
      cat.images.forEach((u) => {
        if (typeof u === 'string' && u.trim()) imgSet.add(u.trim());
      });
    }
    if (cat.coverImage && cat.coverImage.trim()) {
      imgSet.add(cat.coverImage.trim());
    }
    const catNameLower = cat.name.toLowerCase();
    products.forEach((p) => {
      const matchByName = p.categoryName?.toLowerCase() === catNameLower;
      const matchById =
        (p.category === cat.id || p.category === cat._id) &&
        (!p.categoryName || p.categoryName.toLowerCase() === catNameLower);

      if (matchByName || matchById) {
        if (Array.isArray(p.images) && p.images.length > 0) {
          p.images.forEach((u) => {
            if (u && u.trim()) imgSet.add(u.trim());
          });
        } else if (p.imageUrl && p.imageUrl.trim()) {
          imgSet.add(p.imageUrl.trim());
        }
      }
    });
    return Array.from(imgSet);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#fcf9f3] text-[#1c1c18]">
      <PublicHeader
        isSidebarOpen={sidebarOpen}
        onOpenSidebar={() => setSidebarOpen(true)}
        settings={shopSettings}
      />
      <PublicSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        categories={visibleCategories}
        settings={shopSettings}
      />

      <main className="flex-1 pt-20 sm:pt-24">
        {/* Clean Brand Intro Header */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 pb-6 sm:pt-6 sm:pb-8">
          <div>
            <p className="font-body text-xs uppercase tracking-[0.18em] text-[#755a21] font-bold">
              {shopSettings?.categoriesEyebrow || 'लखलाज मार्बल • बिस्टान'}
            </p>
            <h1 className="font-headline text-2xl sm:text-4xl font-bold text-[#06080a] tracking-tight mt-1">
              {shopSettings?.categoriesHeading || 'Categories / श्रेणियाँ'}
            </h1>
          </div>
        </section>

        {/* Simplified Clean Category Grid (Only Slideshow Image + Hindi / English Name) */}
        <section id="categories" className="max-w-7xl mx-auto px-4 sm:px-6 pb-10">
          {visibleCategories.length === 0 ? (
            <div className="rounded-2xl bg-white border border-[#c5c6ca]/40 p-10 text-center">
              <p className="font-body text-sm text-[#44474a]">
                Categories are being updated. Please check back shortly.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
              {visibleCategories.map((cat) => (
                <CategorySlideshowCard
                  key={cat.id}
                  category={cat}
                  images={getCategoryImages(cat)}
                />
              ))}
            </div>
          )}
        </section>

        {/* Showroom Intro Section */}
        <section id="about-us" className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 pb-4">
          <div className="rounded-2xl bg-white border border-[#c5c6ca]/40 p-6 sm:p-8 shadow-xs">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-7 space-y-3">
                <p className="font-body text-xs uppercase tracking-[0.18em] text-[#755a21] font-bold">
                  {shopSettings?.shopName || 'लखलाज मार्बल'} • {shopSettings?.shopNameEn || 'Lakhlaj Marble'}
                </p>
                <h2 className="font-headline text-2xl sm:text-3xl font-bold text-[#06080a]">
                  {shopSettings?.aboutHeading ||
                    `${shopSettings?.shopName || 'लखलाज मार्बल'} — Lakhalaj Marble, Bistan`}
                </h2>
                <p className="font-body text-sm sm:text-base text-[#44474a] leading-relaxed">
                  {shopSettings?.notice ||
                    'हमारे यहाँ टाइल्स, ग्रेनाइट्स और मार्बल, किचन प्लेटफार्म, स्टेण्ड व एलिवेशन टाइल्स मार्केट से कम रेट में उपलब्ध हैं।'}
                </p>
                <p className="font-body text-sm text-[#44474a] leading-relaxed">
                  {shopSettings?.aboutDescriptionEn ||
                    'Visit our showroom on Bhagwanpura Road, Bistan (District Khargone, Madhya Pradesh) to explore curated Bathroom Tiles, Flooring Marble, Parking Pavers, Kitchen Wall Slabs, and Granite collections.'}
                </p>
              </div>

              <div className="lg:col-span-5 grid grid-cols-2 gap-3">
                <div className="p-4 rounded-xl bg-[#f6f3ed] border border-[#c5c6ca]/30">
                  <Icon name="verified" size={20} className="text-[#755a21] mb-2" />
                  <p className="font-headline text-sm font-bold text-[#06080a]">Quality Assured</p>
                  <p className="font-body text-xs text-[#44474a] mt-0.5">
                    Hand-selected marble, granite &amp; vitrified tiles
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#f6f3ed] border border-[#c5c6ca]/30">
                  <Icon name="storefront" size={20} className="text-[#755a21] mb-2" />
                  <p className="font-headline text-sm font-bold text-[#06080a]">Direct Yard Rates</p>
                  <p className="font-body text-xs text-[#44474a] mt-0.5">
                    Transparent pricing at Bistan Showroom
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Contact & Showroom Gallery Section */}
        <section id="contact-us" className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-4">
          <div className="mb-4">
            <p
              data-showroom-eyebrow
              className="font-body text-xs uppercase tracking-[0.18em] text-[#755a21] font-bold"
            >
              {shopSettings?.showroomEyebrow || 'Showroom & Contact / शोरूम एवं संपर्क'}
            </p>
            <h2
              data-showroom-heading
              className="font-headline text-2xl sm:text-3xl font-bold text-[#06080a] mt-1"
            >
              {shopSettings?.showroomHeading || 'Visit Lakhalaj Marble Bistan'}
            </h2>
            {shopSettings?.showroomDescription && (
              <p
                data-showroom-description
                className="font-body text-sm text-[#44474a] mt-1.5 max-w-2xl"
              >
                {shopSettings.showroomDescription}
              </p>
            )}
          </div>
          <FooterSlideshow settings={shopSettings} />
        </section>
      </main>

      {/* Professional Bilingual Footer */}
      <PublicFooter settings={shopSettings} />

      {/* Mobile Floating Bottom Bar — Clean Call & WhatsApp Only */}
      <div className="fixed bottom-3 inset-x-3 z-40 sm:hidden">
        <div className="bg-[#06080a]/95 backdrop-blur-lg rounded-2xl p-2 shadow-2xl border border-white/10 flex items-center gap-2">
          <a
            href={`https://wa.me/91${ownerPhone}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-600 text-white font-body text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-transform"
          >
            <Icon name="whatsapp" size={16} />
            <span>WhatsApp</span>
          </a>

          <a
            href={`tel:${ownerPhone}`}
            className="flex-1 py-2.5 px-3 rounded-xl bg-[#755a21] text-white font-body text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-transform"
            aria-label="Call Lakhalaj Marble"
          >
            <Icon name="call" size={16} />
            <span>Call Now</span>
          </a>
        </div>
      </div>
    </div>
  );
};

export default PublicHomeClient;
