'use client';

import React from 'react';
import Link from 'next/link';
import { ShopSettings } from '@/api/client';
import Icon from './Icon';

interface PublicHeaderProps {
  showBackButton?: boolean;
  isSidebarOpen?: boolean;
  onOpenSidebar: () => void;
  settings?: ShopSettings | null;
}

const LOGO_URL =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuAlnEhmg0egVOJ_iX7i9lnFnChZABXptdJyXR8ZdCQFoF2oYBqA9_QlNd3j2fGWU08TE0bo0kDG-Y3Avq9em9kZVGNZYxPcBRmavYsNjlWBPuBQV7cltVvTSFOGk6eudmJx32Uqmh0DX2xt2MsLK9cjmeCLHFiWk_mlP4ZKEMQBuO1VPQhPUA5FmbyugTgyh7deMNwtvG1ZcqDxZ6WB1Dk-xa2OE3ZKkSltpBp9eQKkHtqgHNUj2WLyQHbj9X0O5SW9';

export const PublicHeader: React.FC<PublicHeaderProps> = ({
  showBackButton = false,
  isSidebarOpen = false,
  onOpenSidebar,
  settings,
}) => {
  const shopName = settings?.shopName || 'लखलाज मार्बल';
  const locationShort = settings?.locationShort || 'भगवानपुरा रोड, बिस्टान (जिला खरगोन)';
  const ownerPhone = settings?.ownerPhone || '7772864837';

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-[#fcf9f3]/95 backdrop-blur-xl border-b border-[#c5c6ca]/40 shadow-[0_1px_8px_rgba(30,32,34,0.04)]">
      <div className="h-16 sm:h-20 max-w-7xl mx-auto px-3 sm:px-6 flex items-center justify-between gap-2">
        {/* Left: Optional Back Link + Logo & Hindi Business Name */}
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {showBackButton && (
            <Link
              href="/"
              aria-label="Back to Categories"
              className="w-10 h-10 flex items-center justify-center rounded-lg text-[#06080a] hover:bg-[#ebe8e2] active:bg-[#e5e2dc] transition-colors shrink-0 -ml-1 touch-manipulation"
            >
              <Icon name="arrow_back" size={20} />
            </Link>
          )}

          <Link
            href="/"
            aria-label={`${shopName} — मुख्य पृष्ठ`}
            className="flex items-center gap-2.5 text-left focus:outline-none group min-w-0 touch-manipulation"
          >
            <img
              alt={`${shopName} लोगो`}
              className="object-contain shrink-0 group-hover:scale-105 transition-transform h-9 sm:h-11 w-auto"
              src={LOGO_URL}
            />
            <div className="flex flex-col min-w-0">
              <span
                lang="hi"
                className="font-headline font-bold text-lg sm:text-xl md:text-[22px] text-[#06080a] tracking-normal leading-snug truncate"
              >
                {shopName}
              </span>
              <p
                lang="hi"
                className="font-body text-[10px] sm:text-[11px] leading-tight text-[#44474a] truncate hidden sm:block"
              >
                {locationShort}
              </p>
            </div>
          </Link>
        </div>

        {/* Desktop Quick Navigation (Categories & Contact Us — About Us removed from main nav) */}
        <nav className="hidden md:flex items-center gap-6 mr-2" aria-label="Main navigation">
          <Link
            href="/"
            className="font-body text-sm font-medium text-[#44474a] hover:text-[#755a21] transition-colors whitespace-nowrap"
          >
            Home
          </Link>
          <Link
            href="/#categories"
            className="font-body text-sm font-medium text-[#44474a] hover:text-[#755a21] transition-colors whitespace-nowrap"
          >
            Categories
          </Link>
          <Link
            href="/#contact-us"
            className="font-body text-sm font-medium text-[#44474a] hover:text-[#755a21] transition-colors whitespace-nowrap"
          >
            Contact Us
          </Link>
        </nav>

        {/* Right: Quick Call CTA & Sidebar Menu Trigger */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <a
            href={`tel:${ownerPhone}`}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#06080a] text-white hover:bg-[#1e2022] font-body text-xs font-semibold tracking-wide transition-all shadow-sm active:scale-95 whitespace-nowrap"
          >
            <Icon name="call" size={14} className="text-[#fed892]" />
            <span>{ownerPhone}</span>
          </a>

          <button
            type="button"
            aria-label="Open Navigation Menu"
            aria-expanded={isSidebarOpen}
            aria-controls="mobile-navigation-drawer"
            onClick={onOpenSidebar}
            className="relative z-20 min-w-[44px] min-h-[44px] w-11 h-11 flex items-center justify-center rounded-xl text-[#06080a] hover:bg-[#f1eee7] active:bg-[#e5e2dc] active:scale-95 transition-all cursor-pointer touch-manipulation select-none"
          >
            <Icon name="menu" size={24} />
          </button>
        </div>
      </div>
    </header>
  );
};

export default PublicHeader;
