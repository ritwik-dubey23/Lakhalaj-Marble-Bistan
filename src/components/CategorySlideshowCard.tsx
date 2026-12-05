'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { Category } from '@/api/client';
import { formatBilingualCategory } from '@/lib/hindiCategories';
import Icon from './Icon';

interface CategorySlideshowCardProps {
  category: Category;
  images: string[];
}

const FALLBACK_IMAGE =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuC4Ov9c6fgNUB9i_hnBk5I83ZTmJijjBWUtIb1PNMUpD9BOV2NrHfVl5NbgaNpGFPtw3d6T8zTT3zwsM8VmR7kwHPd4dOwp_ofYYBPs1u7tlVml35Yz8b-bua9XURq-FzgXCqXKekB0MrlGq8CkFFjsigR7uxmOlUJ7zR5JkTF_nOjfFlCgPJzde2_1M44JWSAeqBpYYmMLpW1k4d_l_cw2mgrqp7nfbrU8iSBlharOZ5MMyG2ptDk';

export const CategorySlideshowCard: React.FC<CategorySlideshowCardProps> = ({
  category,
  images,
}) => {
  const validImages = useMemo(() => {
    const list = images.filter((img) => typeof img === 'string' && img.trim().length > 0);
    if (list.length > 0) return list;
    if (category.coverImage && category.coverImage.trim()) return [category.coverImage.trim()];
    return [FALLBACK_IMAGE];
  }, [images, category.coverImage]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isMouseHovered, setIsMouseHovered] = useState(false);
  const [isManualPaused, setIsManualPaused] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(false);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pauseTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const touchStartX = useRef<number>(0);
  const touchStartY = useRef<number>(0);
  const didSwipe = useRef<boolean>(false);

  const safeIndex = validImages.length > 0 ? currentIndex % validImages.length : 0;

  const nextSlide = useCallback(() => {
    if (validImages.length <= 1) return;
    setCurrentIndex((prev) => (prev + 1) % validImages.length);
  }, [validImages.length]);

  const prevSlide = useCallback(() => {
    if (validImages.length <= 1) return;
    setCurrentIndex((prev) => (prev - 1 + validImages.length) % validImages.length);
  }, [validImages.length]);

  const pauseTemporarily = useCallback((delay = 4500) => {
    setIsManualPaused(true);
    if (pauseTimeoutRef.current) clearTimeout(pauseTimeoutRef.current);
    pauseTimeoutRef.current = setTimeout(() => {
      setIsManualPaused(false);
    }, delay);
  }, []);

  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsTabHidden(document.hidden);
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  // Reliable automatic slideshow cycling every 3.5s
  useEffect(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    if (validImages.length <= 1 || isMouseHovered || isManualPaused || isTabHidden) {
      return;
    }

    timerRef.current = setInterval(() => {
      nextSlide();
    }, 3500);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [validImages.length, isMouseHovered, isManualPaused, isTabHidden, nextSlide]);

  useEffect(() => {
    return () => {
      if (pauseTimeoutRef.current) clearTimeout(pauseTimeoutRef.current);
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  // Only record touch start coordinates in refs (no state update so mobile taps are never swallowed)
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
    didSwipe.current = false;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (validImages.length <= 1 || e.changedTouches.length !== 1) return;
    const touchEndX = e.changedTouches[0].clientX;
    const touchEndY = e.changedTouches[0].clientY;
    const diffX = touchStartX.current - touchEndX;
    const diffY = touchStartY.current - touchEndY;

    if (Math.abs(diffX) > 45 && Math.abs(diffX) > Math.abs(diffY) * 1.4) {
      didSwipe.current = true;
      if (diffX > 0) nextSlide();
      else prevSlide();
      pauseTemporarily(5000);
    }
  };

  const handlePointerEnter = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse') {
      setIsMouseHovered(true);
    }
  };

  const handlePointerLeave = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse') {
      setIsMouseHovered(false);
    }
  };

  const bilingualTitle = formatBilingualCategory(category.name, category.nameHi);
  const categoryHref = `/categories/${encodeURIComponent(category.slug)}`;

  return (
    <article
      data-category-card={category.slug}
      data-slide-index={safeIndex}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="group relative rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 border border-[#c5c6ca]/40 hover:border-[#755a21]/60 bg-white select-none"
    >
      {/* Clean Slideshow Image Container */}
      <div className="relative w-full aspect-[16/10] sm:aspect-[4/3] overflow-hidden bg-[#06080a]">
        {validImages.map((imgUrl, idx) => {
          const isActive = idx === safeIndex;
          return (
            <div
              key={`${imgUrl}-${idx}`}
              className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                isActive ? 'opacity-100 z-[1]' : 'opacity-0 z-0 pointer-events-none'
              }`}
            >
              {/* Soft ambient backdrop so portrait/landscape photos fill neatly without cropping */}
              <img
                src={imgUrl}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover scale-110 blur-xl opacity-40"
                loading={idx === 0 ? 'eager' : 'lazy'}
              />
              <img
                src={imgUrl}
                alt={`${bilingualTitle} - Photo ${idx + 1}`}
                className="relative w-full h-full object-contain transition-transform duration-700 ease-out"
                loading={idx === 0 ? 'eager' : 'lazy'}
                onError={(e) => {
                  const target = e.currentTarget;
                  if (target.src !== FALLBACK_IMAGE) {
                    target.src = FALLBACK_IMAGE;
                  }
                }}
              />
            </div>
          );
        })}

        {/* Subtle Bottom Gradient for Clean Contrast */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#06080a]/80 via-[#06080a]/15 to-transparent pointer-events-none z-[5]" />

        {/* Full-Card Clickable Next.js App Router Link */}
        <Link
          href={categoryHref}
          aria-label={`Open ${bilingualTitle} category`}
          onClick={(e) => {
            if (didSwipe.current) {
              e.preventDefault();
              didSwipe.current = false;
            }
          }}
          className="absolute inset-0 z-10 cursor-pointer touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-[#fed892] focus-visible:ring-inset"
        />

        {/* Manual Left / Right Navigation Controls (Only if multiple images) */}
        {validImages.length > 1 && (
          <>
            <button
              type="button"
              aria-label={`Previous ${category.name} photo`}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                prevSlide();
                pauseTemporarily();
              }}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-[#06080a]/70 hover:bg-[#06080a] text-white backdrop-blur-sm flex items-center justify-center shadow-md active:scale-90 transition-all opacity-90 sm:opacity-75 sm:group-hover:opacity-100 cursor-pointer touch-manipulation"
            >
              <Icon name="chevron_left" size={18} />
            </button>

            <button
              type="button"
              aria-label={`Next ${category.name} photo`}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                nextSlide();
                pauseTemporarily();
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-[#06080a]/70 hover:bg-[#06080a] text-white backdrop-blur-sm flex items-center justify-center shadow-md active:scale-90 transition-all opacity-90 sm:opacity-75 sm:group-hover:opacity-100 cursor-pointer touch-manipulation"
            >
              <Icon name="chevron_right" size={18} />
            </button>
          </>
        )}

        {/* Subtle Pagination Dots (Only if multiple images) */}
        {validImages.length > 1 && (
          <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[#06080a]/65 backdrop-blur-md">
            {validImages.slice(0, 8).map((_, dotIdx) => (
              <button
                key={dotIdx}
                type="button"
                aria-label={`Go to ${category.name} photo ${dotIdx + 1}`}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setCurrentIndex(dotIdx);
                  pauseTemporarily();
                }}
                className={`h-1.5 rounded-full transition-all cursor-pointer touch-manipulation ${
                  dotIdx === safeIndex
                    ? 'bg-[#fed892] w-3.5'
                    : 'bg-white/55 w-1.5 hover:bg-white'
                }`}
              />
            ))}
          </div>
        )}

        {/* Clean Hindi / English Category Name ONLY (pointer-events-none so clicks go to full-card Link) */}
        <div className="absolute bottom-0 inset-x-0 p-4 z-[15] flex items-center justify-between gap-2 pointer-events-none">
          <h3 className="font-headline text-lg sm:text-xl font-bold text-white group-hover:text-[#fed892] transition-colors tracking-tight leading-snug">
            {bilingualTitle}
          </h3>
          <span className="w-8 h-8 rounded-full bg-white/15 backdrop-blur-sm flex items-center justify-center text-[#fed892] group-hover:bg-[#fed892] group-hover:text-[#06080a] transition-all shrink-0">
            <Icon name="arrow_forward" size={16} />
          </span>
        </div>
      </div>
    </article>
  );
};

export default CategorySlideshowCard;
