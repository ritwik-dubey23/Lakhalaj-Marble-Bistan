'use client';

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import api, { Category, Product, ShopSettings } from '@/api/client';
import { formatBilingualCategory } from '@/lib/hindiCategories';
import {
  DEFAULT_HARIOM_PHONE,
  buildWhatsAppShareUrl,
  sharePhotoImageFileNatively,
  supportsNativeFileShare,
} from '@/lib/whatsappShare';
import PublicHeader from './PublicHeader';
import PublicSidebar from './PublicSidebar';
import PublicFooter from './PublicFooter';
import FullScreenPhotoViewer, { CategoryPhotoItem } from './FullScreenPhotoViewer';
import Icon from './Icon';

interface CategoryDetailClientProps {
  category: Category;
  allCategories: Category[];
  products: Product[];
  settings: ShopSettings | null;
}

export const CategoryDetailClient: React.FC<CategoryDetailClientProps> = ({
  category: initialCategory,
  allCategories: initialAllCategories,
  products: initialProducts,
  settings,
}) => {
  const [category, setCategory] = useState<Category>(initialCategory);
  const [allCategories, setAllCategories] = useState<Category[]>(initialAllCategories);
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [canShareFile, setCanShareFile] = useState(false);
  const [sharingIdx, setSharingIdx] = useState<number | null>(null);

  // Preserve Hariom's existing saved phone number (7772864837)
  const ownerPhone = settings?.ownerPhone || DEFAULT_HARIOM_PHONE;

  useEffect(() => {
    setCategory(initialCategory);
  }, [initialCategory]);

  useEffect(() => {
    setAllCategories(initialAllCategories);
  }, [initialAllCategories]);

  useEffect(() => {
    setProducts(initialProducts);
  }, [initialProducts]);

  const refreshCategoryData = useCallback(async () => {
    try {
      const [latestCats, latestCat, latestProds] = await Promise.all([
        api.getCategories(),
        api.getCategoryById(initialCategory.id || initialCategory.slug),
        api.getProducts({ category: initialCategory.id, limit: 1000 }),
      ]);
      if (Array.isArray(latestCats)) setAllCategories(latestCats);
      if (latestCat) setCategory(latestCat);
      if (Array.isArray(latestProds)) setProducts(latestProds);
    } catch {
      // Keep SSR initial data on transient offline error
    }
  }, [initialCategory.id, initialCategory.slug]);

  useEffect(() => {
    setCanShareFile(supportsNativeFileShare());
    refreshCategoryData();
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        refreshCategoryData();
      }
    };
    window.addEventListener('focus', refreshCategoryData);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('focus', refreshCategoryData);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [refreshCategoryData]);

  const visibleCategories = useMemo(
    () =>
      allCategories.filter(
        (c) => c.name.toLowerCase() !== 'uncategorized' && c.isActive !== false
      ),
    [allCategories]
  );

  // Unified list of ALL photos uploaded under this category (direct category images + existing product images)
  const categoryPhotos: CategoryPhotoItem[] = useMemo(() => {
    const seen = new Set<string>();
    const list: CategoryPhotoItem[] = [];
    let genericCounter = 1;

    const pushPhoto = (rawUrl: string | undefined, preferredLabel?: string) => {
      const url = typeof rawUrl === 'string' ? rawUrl.trim() : '';
      if (!url || seen.has(url)) return;
      seen.add(url);
      const label =
        preferredLabel && preferredLabel.trim()
          ? preferredLabel.trim()
          : `${category.name} Photo ${genericCounter}`;
      genericCounter++;
      list.push({ url, label });
    };

    // 1. Direct multi-photo gallery on the category (newest uploads / owner category gallery)
    if (Array.isArray(category.images) && category.images.length > 0) {
      category.images.forEach((imgUrl, idx) => {
        pushPhoto(imgUrl, `${category.name} Photo ${idx + 1}`);
      });
    }

    // 2. Product photos uploaded under this category
    products.forEach((product) => {
      const imgs =
        Array.isArray(product.images) && product.images.length > 0
          ? product.images
          : product.imageUrl
          ? [product.imageUrl]
          : [];
      imgs.forEach((imgUrl, idx) => {
        const baseTitle = product.title?.trim() || category.name;
        const label = imgs.length > 1 ? `${baseTitle} - Photo ${idx + 1}` : baseTitle;
        pushPhoto(imgUrl, label);
      });
    });

    // 3. Category cover image (if not already included)
    if (category.coverImage && category.coverImage.trim()) {
      pushPhoto(category.coverImage, `${category.name} Cover Photo`);
    }

    return list;
  }, [category, products]);

  const bilingualTitle = formatBilingualCategory(category.name, category.nameHi);

  const handleCardNativeFileShare = async (photo: CategoryPhotoItem, idx: number, waUrl: string) => {
    setSharingIdx(idx);
    try {
      const result = await sharePhotoImageFileNatively({
        categoryName: category.name,
        photoLabel: photo.label,
        photoUrl: photo.url,
      });
      if (result === 'unsupported') {
        window.location.href = waUrl;
      }
    } finally {
      setSharingIdx(null);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#fcf9f3] text-[#1c1c18]">
      <PublicHeader
        showBackButton
        isSidebarOpen={sidebarOpen}
        onOpenSidebar={() => setSidebarOpen(true)}
        settings={settings}
      />
      <PublicSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        categories={visibleCategories}
        activeSlug={category.slug}
        settings={settings}
      />

      <main className="flex-1 pt-20 sm:pt-24 pb-12">
        {/* Top Section: ONLY Simple Category Heading */}
        <section className="max-w-3xl mx-auto px-4 sm:px-6 pt-4 pb-6">
          <h1
            data-category-heading
            className="font-headline text-2xl sm:text-4xl font-bold text-[#06080a] tracking-tight text-center sm:text-left"
          >
            {bilingualTitle}
          </h1>
        </section>

        {/* Main Section: Clean Vertical Photo Gallery preserving original aspect ratio */}
        <section className="max-w-3xl mx-auto px-4 sm:px-6">
          {categoryPhotos.length === 0 ? (
            <div className="rounded-2xl bg-white border border-[#c5c6ca]/40 p-10 text-center">
              <p className="font-body text-sm text-[#44474a]">
                इस श्रेणी में अभी फोटो अपलोड की जा रही हैं / Photos for this category will appear here soon.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-6 sm:gap-8" data-category-photo-list>
              {categoryPhotos.map((photo, idx) => {
                const waUrl = buildWhatsAppShareUrl({
                  ownerPhone,
                  categoryName: category.name,
                  photoLabel: photo.label,
                  photoUrl: photo.url,
                });

                return (
                  <article
                    key={`${photo.url}-${idx}`}
                    data-photo-card={idx}
                    className="bg-white rounded-2xl overflow-hidden border border-[#c5c6ca]/45 shadow-sm"
                  >
                    {/* Clickable Original-Proportion Photo */}
                    <button
                      type="button"
                      onClick={() => setViewerIndex(idx)}
                      aria-label={`View ${photo.label} full screen`}
                      data-photo-trigger={idx}
                      className="block w-full bg-[#0e1013] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#755a21] touch-manipulation relative group"
                    >
                      <img
                        src={photo.url}
                        alt={photo.label}
                        className="w-full h-auto max-h-[82vh] object-contain mx-auto block"
                        loading={idx < 2 ? 'eager' : 'lazy'}
                      />
                    </button>

                    {/* WhatsApp Share Action Bar */}
                    <div className="p-3.5 sm:p-4 bg-white border-t border-[#c5c6ca]/30 flex flex-col gap-2">
                      <div className="flex items-center gap-2">
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          data-card-whatsapp-share={idx}
                          className="flex-1 min-h-[50px] px-4 py-3 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] active:scale-[0.99] text-white font-body text-sm sm:text-[15px] font-bold flex items-center justify-center gap-2.5 shadow-sm transition-all touch-manipulation"
                        >
                          <Icon name="whatsapp" size={22} className="shrink-0 text-white" />
                          <span className="leading-snug text-center">
                            व्हाट्सएप पर फोटो शेयर करें / Share Photo on WhatsApp
                          </span>
                        </a>

                        {canShareFile && (
                          <button
                            type="button"
                            disabled={sharingIdx === idx}
                            onClick={() => handleCardNativeFileShare(photo, idx, waUrl)}
                            aria-label={`Share ${photo.label} image file`}
                            title="Share actual photo file"
                            className="min-w-[50px] min-h-[50px] px-3.5 rounded-xl bg-[#f1eee7] hover:bg-[#e5e2dc] text-[#06080a] flex items-center justify-center gap-1.5 text-xs font-bold transition-colors cursor-pointer touch-manipulation shrink-0"
                          >
                            <Icon name="share" size={18} className="text-[#755a21]" />
                          </button>
                        )}
                      </div>

                      <p className="font-body text-xs text-[#44474a] text-center leading-snug">
                        इस फोटो को हरिओम जी के साथ शेयर करें / Share this photo with Hariom Ji.
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* Dedicated Full-Screen Mobile Photo Viewer */}
      <FullScreenPhotoViewer
        photos={categoryPhotos}
        activeIndex={viewerIndex}
        categoryName={category.name}
        bilingualCategoryTitle={bilingualTitle}
        ownerPhone={ownerPhone}
        onClose={() => setViewerIndex(null)}
        onChangeIndex={(nextIdx) => setViewerIndex(nextIdx)}
      />

      <PublicFooter settings={settings} />
    </div>
  );
};

export default CategoryDetailClient;
