'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { SlideshowItem, ShopSettings } from '@/api/client';
import Icon from './Icon';

interface FooterSlideshowProps {
  settings?: ShopSettings | null;
}

const DEFAULT_SLIDES: SlideshowItem[] = [
  {
    url: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCnFwOzrwPT4uSY_an1S-1MuEiQA9L4zokO1Rt3hxxcC4G-DH3S_2ZuS6dVzcL-twEStFIk57N24hf8uFx9NMSlwdPuQkuAGgAFO9j74M68DGKM_ahTWDPPqWbB4_wR7a8a6N_IvgRA2zl11G8YrpIfmtArdNelzgCyE_mIYyn1ehuB6v3Hh4JtPZPrwk4vyxKhbOSttXLvcuUwUCCVeY2TOWNDEa760jPVSk5vmnWBqT9mNUljaiWfqxyPjtV0NXEl',
    alt: 'लखलाज मार्बल शोरूम बिस्टान',
    title: 'शोरूम व्यू',
    order: 0,
  },
  {
    url: 'https://lh3.googleusercontent.com/aida-public/AB6AXuB2Z58AacC_MpcSxJrm-3eNQju2_k5YsHPSyjgoPBbEU6wNeYLuu2R2NYzFrWRHeMToFjuUUH-bsX8ycP1i9GwFa5_TSQWDnfz6ATuReRrSb9t8NYLuKMNXxSH3CX0Qpl8zJbNKcT5iH5tVgGc_DGAvA4Y3F9jHkUc4KSC4ZqKI_fMJfnGRRxJWFQwWu7IVxDM442jqB020x1koORdjjFhjCyiSU2KjgwZvMZceKP_C_oYvhEkmhKz73PH5b8KJQN42',
    alt: 'लखलाज मार्बल प्रोडक्ट बोर्ड व संपर्क',
    title: 'प्रोडक्ट व संपर्क बोर्ड',
    order: 1,
  },
  {
    url: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAlnEhmg0egVOJ_iX7i9lnFnChZABXptdJyXR8ZdCQFoF2oYBqA9_QlNd3j2fGWU08TE0bo0kDG-Y3Avq9em9kZVGNZYxPcBRmavYsNjlWBPuBQV7cltVvTSFOGk6eudmJx32Uqmh0DX2xt2MsLK9cjmeCLHFiWk_mlP4ZKEMQBuO1VPQhPUA5FmbyugTgyh7deMNwtvG1ZcqDxZ6WB1Dk-xa2OE3ZKkSltpBp9eQKkHtqgHNUj2WLyQHbj9X0O5SW9',
    alt: 'लखलाज मार्बल लोगो व ब्रांड',
    title: 'ब्रांड लोगो',
    order: 2,
  },
];

export const FooterSlideshow: React.FC<FooterSlideshowProps> = ({ settings }) => {
  const configuredSlides =
    settings?.slideshowImages && settings.slideshowImages.length > 0
      ? settings.slideshowImages
      : DEFAULT_SLIDES;

  const slides = configuredSlides
    .filter((s) => s.enabled !== false && typeof s.url === 'string' && s.url.trim().length > 0)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  const ownerPhone = settings?.ownerPhone || '7772864837';
  const secondaryPhone = settings?.secondaryPhone || '7804040397';
  const showroomBadge = settings?.showroomBadge || 'बिस्टान शोरूम';

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isMouseHovered, setIsMouseHovered] = useState(false);
  const [isManualPaused, setIsManualPaused] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(false);

  const touchStartX = useRef<number>(0);
  const touchStartY = useRef<number>(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pauseTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const safeIndex = slides.length > 0 ? currentIndex % slides.length : 0;

  const nextSlide = useCallback(() => {
    if (slides.length <= 1) return;
    setCurrentIndex((prev) => (prev + 1) % slides.length);
  }, [slides.length]);

  const prevSlide = useCallback(() => {
    if (slides.length <= 1) return;
    setCurrentIndex((prev) => (prev - 1 + slides.length) % slides.length);
  }, [slides.length]);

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

  useEffect(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    if (slides.length <= 1 || isMouseHovered || isManualPaused || isTabHidden) {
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
  }, [slides.length, isMouseHovered, isManualPaused, isTabHidden, nextSlide]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (pauseTimeoutRef.current) clearTimeout(pauseTimeoutRef.current);
    };
  }, []);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (slides.length <= 1 || e.changedTouches.length !== 1) return;
    const touchEndX = e.changedTouches[0].clientX;
    const touchEndY = e.changedTouches[0].clientY;
    const diffX = touchStartX.current - touchEndX;
    const diffY = touchStartY.current - touchEndY;

    if (Math.abs(diffX) > 40 && Math.abs(diffX) > Math.abs(diffY) * 1.3) {
      if (diffX > 0) nextSlide();
      else prevSlide();
      pauseTemporarily(4500);
    }
  };

  return (
    <div className="w-full rounded-2xl bg-white border border-[#c5c6ca]/40 p-4 sm:p-6 shadow-sm transition-shadow hover:shadow-md">
      {slides.length > 0 && (
        <div
          data-showroom-slideshow
          data-slide-index={safeIndex}
          className="relative w-full overflow-hidden rounded-xl aspect-[16/10] sm:aspect-[16/9] bg-[#0e1013] group select-none"
          onPointerEnter={(e) => {
            if (e.pointerType === 'mouse') setIsMouseHovered(true);
          }}
          onPointerLeave={(e) => {
            if (e.pointerType === 'mouse') setIsMouseHovered(false);
          }}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {slides.map((slide, index) => {
            const isActive = index === safeIndex;
            const isLogoSlide =
              slide.title === 'ब्रांड लोगो' ||
              (typeof slide.url === 'string' && slide.url.includes('AB6AXuAlnEhmg0'));
            return (
              <div
                key={`${slide.url || 'slide'}-${index}`}
                className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                  isActive ? 'opacity-100 z-[10] pointer-events-auto' : 'opacity-0 z-0 pointer-events-none'
                } ${isLogoSlide ? 'bg-white flex items-center justify-center' : 'bg-[#0e1013]'}`}
              >
                {!isLogoSlide && (
                  <img
                    src={slide.url}
                    alt=""
                    aria-hidden="true"
                    className="absolute inset-0 w-full h-full object-cover scale-110 blur-xl opacity-35"
                    loading={index === 0 ? 'eager' : 'lazy'}
                  />
                )}
                <img
                  src={slide.url}
                  alt={slide.alt || `लखलाज मार्बल फोटो ${index + 1}`}
                  className={`relative w-full h-full object-contain ${isLogoSlide ? 'p-4' : ''}`}
                  loading={index === 0 ? 'eager' : 'lazy'}
                />
                {(slide.title || slide.description) && (
                  <div className="absolute bottom-2.5 left-2.5 right-24 z-10 bg-[#06080a]/75 backdrop-blur-sm text-white px-3 py-1.5 rounded-lg max-w-md">
                    {slide.title && (
                      <p className="text-xs sm:text-sm font-semibold tracking-wide leading-snug">
                        {slide.title}
                      </p>
                    )}
                    {slide.description && (
                      <p className="text-[11px] text-white/85 leading-snug mt-0.5 line-clamp-2">
                        {slide.description}
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {slides.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous Slide"
                onClick={(e) => {
                  e.stopPropagation();
                  prevSlide();
                  pauseTemporarily();
                }}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-[#06080a]/70 hover:bg-[#06080a] text-white backdrop-blur-sm flex items-center justify-center shadow-md active:scale-90 transition-all opacity-90 sm:opacity-80 sm:group-hover:opacity-100 cursor-pointer touch-manipulation"
              >
                <Icon name="chevron_left" size={18} />
              </button>

              <button
                type="button"
                aria-label="Next Slide"
                onClick={(e) => {
                  e.stopPropagation();
                  nextSlide();
                  pauseTemporarily();
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-[#06080a]/70 hover:bg-[#06080a] text-white backdrop-blur-sm flex items-center justify-center shadow-md active:scale-90 transition-all opacity-90 sm:opacity-80 sm:group-hover:opacity-100 cursor-pointer touch-manipulation"
              >
                <Icon name="chevron_right" size={18} />
              </button>

              <div className="absolute bottom-2.5 right-2.5 z-20 flex items-center gap-2 px-2.5 py-1.5 rounded-full bg-[#06080a]/60 backdrop-blur-sm">
                <div className="flex items-center gap-1.5">
                  {slides.map((_, dotIdx) => (
                    <button
                      key={dotIdx}
                      type="button"
                      aria-label={`Go to slide ${dotIdx + 1}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setCurrentIndex(dotIdx);
                        pauseTemporarily();
                      }}
                      className={`h-2 rounded-full transition-all cursor-pointer touch-manipulation ${
                        dotIdx === safeIndex ? 'bg-[#fed892] w-4' : 'bg-white/60 w-2 hover:bg-white'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-[10px] font-body font-bold text-white/90 pl-1 border-l border-white/25">
                  {safeIndex + 1}/{slides.length}
                </span>
              </div>
            </>
          )}
        </div>
      )}

      {/* Hindi Shop Details */}
      <div className="flex flex-col gap-3 pt-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="font-headline text-xl sm:text-2xl text-[#06080a] font-bold">
            {settings?.shopName || 'लखलाज मार्बल'}
          </h3>
          {showroomBadge && (
            <span className="px-2.5 py-0.5 rounded-full bg-[#fed892] text-[#785d24] font-body text-xs font-semibold uppercase tracking-wider">
              {showroomBadge}
            </span>
          )}
        </div>

        {/* Preserved Owner & Secondary Contact Details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-1">
          <div className="flex items-center justify-between p-3 rounded-xl bg-[#f6f3ed] border border-[#c5c6ca]/25">
            <div className="flex flex-col min-w-0">
              <span className="font-headline text-sm text-[#06080a] font-semibold truncate">
                {settings?.ownerName || 'प्रो. हरिओम नायक'}
              </span>
              <a
                href={`tel:${ownerPhone}`}
                className="font-body text-sm text-[#44474a] hover:text-[#755a21] font-medium transition-colors"
              >
                {ownerPhone}
              </a>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <a
                href={`https://wa.me/91${ownerPhone}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-9 h-9 rounded-full bg-emerald-600 text-white flex items-center justify-center active:scale-90 transition-transform shadow-sm hover:bg-emerald-700"
                title="WhatsApp Owner"
              >
                <Icon name="whatsapp" size={16} />
              </a>
              <a
                href={`tel:${ownerPhone}`}
                className="w-9 h-9 rounded-full bg-[#755a21] text-white flex items-center justify-center active:scale-90 transition-transform shadow-sm hover:brightness-110"
                title="Call Owner"
              >
                <Icon name="call" size={16} />
              </a>
            </div>
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-[#f6f3ed] border border-[#c5c6ca]/25">
            <div className="flex flex-col min-w-0">
              <span className="font-headline text-sm text-[#06080a] font-semibold truncate">
                {settings?.secondaryContactName || 'अजय नायक'}
              </span>
              <a
                href={`tel:${secondaryPhone}`}
                className="font-body text-sm text-[#44474a] hover:text-[#755a21] font-medium transition-colors"
              >
                {secondaryPhone}
              </a>
            </div>
            <a
              href={`tel:${secondaryPhone}`}
              className="w-9 h-9 rounded-full bg-[#755a21] text-white flex items-center justify-center shrink-0 active:scale-90 transition-transform shadow-sm hover:brightness-110"
              title="Call Contact"
            >
              <Icon name="call" size={16} />
            </a>
          </div>
        </div>

        {/* Address */}
        <div className="flex items-start gap-2 text-[#44474a] font-body text-sm mt-1">
          <Icon name="pin_drop" size={18} className="text-[#755a21] shrink-0 mt-0.5" />
          <p className="leading-snug">
            <strong className="text-[#06080a] font-semibold">पता:</strong>{' '}
            {settings?.address || 'भगवानपुरा रोड, बिस्टान, जिला खरगोन, मध्य प्रदेश।'}
          </p>
        </div>

        {/* Notice */}
        <div className="p-3 rounded-xl bg-[#f1eee7] text-[#1c1c18] font-body text-xs sm:text-sm leading-relaxed border-l-4 border-[#755a21]">
          <p>
            <span className="font-bold text-[#755a21]">नोट:</span>{' '}
            {settings?.notice ||
              'हमारे यहाँ टाइल्स, ग्रेनाइट्स और मार्बल, किचन प्लेटफार्म, स्टेण्ड व एलिवेशन टाइल्स मार्केट से कम रेट में उपलब्ध हैं।'}
          </p>
        </div>
      </div>
    </div>
  );
};

export default FooterSlideshow;
