'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Icon from './Icon';
import {
  buildWhatsAppShareUrl,
  sharePhotoImageFileNatively,
  supportsNativeFileShare,
} from '@/lib/whatsappShare';

export interface CategoryPhotoItem {
  url: string;
  label: string;
}

interface FullScreenPhotoViewerProps {
  photos: CategoryPhotoItem[];
  activeIndex: number | null;
  categoryName: string;
  bilingualCategoryTitle: string;
  ownerPhone: string;
  onClose: () => void;
  onChangeIndex: (newIndex: number) => void;
}

export const FullScreenPhotoViewer: React.FC<FullScreenPhotoViewerProps> = ({
  photos,
  activeIndex,
  categoryName,
  bilingualCategoryTitle,
  ownerPhone,
  onClose,
  onChangeIndex,
}) => {
  const [zoomed, setZoomed] = useState(false);
  const [canShareFile, setCanShareFile] = useState(false);
  const [sharingFile, setSharingFile] = useState(false);

  const touchStartX = useRef<number>(0);
  const touchStartY = useRef<number>(0);

  const isOpen = activeIndex !== null && photos.length > 0 && activeIndex >= 0 && activeIndex < photos.length;
  const currentPhoto = isOpen ? photos[activeIndex!] : null;

  useEffect(() => {
    setCanShareFile(supportsNativeFileShare());
  }, []);

  useEffect(() => {
    setZoomed(false);
  }, [activeIndex]);

  const goNext = useCallback(() => {
    if (!isOpen || photos.length <= 1) return;
    onChangeIndex((activeIndex! + 1) % photos.length);
  }, [isOpen, activeIndex, photos.length, onChangeIndex]);

  const goPrev = useCallback(() => {
    if (!isOpen || photos.length <= 1) return;
    onChangeIndex((activeIndex! - 1 + photos.length) % photos.length);
  }, [isOpen, activeIndex, photos.length, onChangeIndex]);

  // Lock background scrolling without resetting scroll position; restore cleanly on close
  useEffect(() => {
    if (!isOpen) return;

    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose, goNext, goPrev]);

  if (!isOpen || !currentPhoto) return null;

  const waUrl = buildWhatsAppShareUrl({
    ownerPhone,
    categoryName,
    photoLabel: currentPhoto.label,
    photoUrl: currentPhoto.url,
  });

  const handleTouchStart = (e: React.TouchEvent) => {
    if (zoomed || e.touches.length !== 1) return;
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (zoomed || photos.length <= 1 || e.changedTouches.length !== 1) return;
    const diffX = touchStartX.current - e.changedTouches[0].clientX;
    const diffY = touchStartY.current - e.changedTouches[0].clientY;

    if (Math.abs(diffX) > 45 && Math.abs(diffX) > Math.abs(diffY) * 1.3) {
      if (diffX > 0) goNext();
      else goPrev();
    }
  };

  const handleNativeFileShare = async () => {
    setSharingFile(true);
    try {
      const result = await sharePhotoImageFileNatively({
        categoryName,
        photoLabel: currentPhoto.label,
        photoUrl: currentPhoto.url,
      });
      if (result === 'unsupported') {
        window.location.href = waUrl;
      }
    } finally {
      setSharingFile(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${bilingualCategoryTitle} - ${currentPhoto.label}`}
      data-fullscreen-photo-viewer
      data-photo-index={activeIndex}
      className="fixed inset-0 z-[120] w-screen h-[100dvh] bg-black text-white flex flex-col select-none"
    >
      {/* Top Bar — Separate from image so photo is never covered */}
      <div className="shrink-0 flex items-center justify-between gap-2 px-3 sm:px-5 py-2.5 bg-black/95 border-b border-white/15">
        <div className="min-w-0 flex items-center gap-2.5">
          <span className="px-2.5 py-1 rounded-full bg-white/15 text-[#fed892] font-body text-xs font-bold shrink-0">
            {activeIndex! + 1} / {photos.length}
          </span>
          <p className="font-headline text-sm sm:text-base font-bold text-white truncate">
            {bilingualCategoryTitle}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setZoomed((z) => !z)}
            aria-label={zoomed ? 'Reset Zoom' : 'Zoom Photo'}
            className="min-w-[44px] min-h-[44px] w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer touch-manipulation"
          >
            <Icon name={zoomed ? 'zoom_out' : 'zoom_in'} size={20} />
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Full Screen Viewer"
            data-viewer-close
            className="min-w-[44px] min-h-[44px] w-11 h-11 rounded-full bg-white text-[#06080a] hover:bg-[#fed892] flex items-center justify-center shadow-lg transition-colors cursor-pointer touch-manipulation"
          >
            <Icon name="close" size={22} />
          </button>
        </div>
      </div>

      {/* Main Full-Screen Image Stage — object-fit: contain preserves complete original photo */}
      <div
        className="flex-1 relative min-h-0 w-full flex items-center justify-center overflow-auto bg-black"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <img
          key={currentPhoto.url}
          src={currentPhoto.url}
          alt={currentPhoto.label}
          data-viewer-image
          onClick={() => setZoomed((z) => !z)}
          className={`transition-transform duration-300 ${
            zoomed
              ? 'max-w-none w-auto h-auto min-w-[140%] sm:min-w-[120%] object-contain cursor-zoom-out'
              : 'w-full h-full max-w-full max-h-full object-contain cursor-zoom-in'
          }`}
          style={{ objectFit: 'contain' }}
        />

        {/* Previous / Next Controls */}
        {photos.length > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous Photo"
              data-viewer-prev
              className="fixed sm:absolute left-2.5 sm:left-4 top-1/2 -translate-y-1/2 z-20 min-w-[44px] min-h-[44px] w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-black/70 hover:bg-black/90 border border-white/25 text-white flex items-center justify-center shadow-xl active:scale-90 transition-all cursor-pointer touch-manipulation"
            >
              <Icon name="chevron_left" size={24} />
            </button>

            <button
              type="button"
              onClick={goNext}
              aria-label="Next Photo"
              data-viewer-next
              className="fixed sm:absolute right-2.5 sm:right-4 top-1/2 -translate-y-1/2 z-20 min-w-[44px] min-h-[44px] w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-black/70 hover:bg-black/90 border border-white/25 text-white flex items-center justify-center shadow-xl active:scale-90 transition-all cursor-pointer touch-manipulation"
            >
              <Icon name="chevron_right" size={24} />
            </button>
          </>
        )}
      </div>

      {/* Bottom Action Bar — Dedicated bar below photo with WhatsApp Share */}
      <div className="shrink-0 px-3 sm:px-5 py-3 bg-black/95 border-t border-white/15">
        <div className="max-w-2xl mx-auto flex flex-col gap-2">
          <p className="font-body text-[11px] sm:text-xs text-[#e2e2e5] text-center leading-snug">
            इस फोटो को हरिओम जी के साथ शेयर करें / Share this photo with Hariom Ji.
          </p>

          <div className="flex items-center gap-2">
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-viewer-whatsapp-share
              className="flex-1 min-h-[48px] px-4 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] active:scale-[0.99] text-white font-body text-xs sm:text-sm font-bold flex items-center justify-center gap-2.5 shadow-lg transition-all touch-manipulation"
            >
              <Icon name="whatsapp" size={22} className="shrink-0 text-white" />
              <span className="leading-snug text-center">
                व्हाट्सएप पर फोटो शेयर करें / Share Photo on WhatsApp
              </span>
            </a>

            {canShareFile && (
              <button
                type="button"
                disabled={sharingFile}
                onClick={handleNativeFileShare}
                aria-label="Share Image File"
                title="Share actual photo file"
                className="min-w-[48px] min-h-[48px] px-3.5 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center gap-1.5 text-xs font-bold transition-colors cursor-pointer touch-manipulation shrink-0"
              >
                <Icon name="share" size={18} />
                <span className="hidden sm:inline">{sharingFile ? '...' : 'Photo File'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default FullScreenPhotoViewer;
