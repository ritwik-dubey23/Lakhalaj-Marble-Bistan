'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { Category, ShopSettings } from '@/api/client';
import { formatBilingualCategory } from '@/lib/hindiCategories';
import Icon from './Icon';

interface PublicSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  categories: Category[];
  activeSlug?: string;
  settings?: ShopSettings | null;
}

const DEFAULT_OWNER_PHONE = '7772864837';
const DEFAULT_SECONDARY_PHONE = '7804040397';

export const PublicSidebar: React.FC<PublicSidebarProps> = ({
  isOpen,
  onClose,
  categories,
  activeSlug,
  settings,
}) => {
  const visibleCategories = categories.filter(
    (c) => c.name.toLowerCase() !== 'uncategorized' && c.isActive !== false
  );

  const shopName = settings?.shopName || 'लखलाज मार्बल';
  const ownerName = settings?.ownerName || 'हरिओम नायक';
  const ownerPhone = settings?.ownerPhone || DEFAULT_OWNER_PHONE;
  const secondaryContactName = settings?.secondaryContactName || 'अजय नायक';
  const secondaryPhone = settings?.secondaryPhone || DEFAULT_SECONDARY_PHONE;
  const address = settings?.address || 'भगवानपुरा रोड, बिस्टान, जिला खरगोन, मध्य प्रदेश।';

  // Lock background body scrolling while sidebar is open & restore on close/unmount
  useEffect(() => {
    if (!isOpen) return;

    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  return (
    <div
      id="mobile-navigation-drawer"
      role="dialog"
      aria-modal={isOpen ? 'true' : undefined}
      aria-label="Navigation Menu"
      aria-hidden={!isOpen}
      className={`fixed inset-0 z-[100] flex transition-[visibility] duration-300 ${
        isOpen ? 'visible pointer-events-auto' : 'invisible pointer-events-none'
      }`}
    >
      {/* Backdrop Overlay */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className={`fixed inset-0 bg-[#06080a]/60 backdrop-blur-sm transition-opacity duration-300 ease-out ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      />

      {/* Left Slide-In Drawer — Pinned Bottom Admin Login never scrolls out of view */}
      <aside
        className={`relative z-10 w-[85vw] max-w-xs bg-[#fcf9f3] h-[100dvh] shadow-2xl flex flex-col overflow-hidden transition-transform duration-300 ease-out will-change-transform ${
          isOpen ? 'translate-x-0 pointer-events-auto' : '-translate-x-full pointer-events-none'
        }`}
      >
        {/* Top Brand Bar */}
        <div className="shrink-0 p-4 sm:p-5 border-b border-[#c5c6ca]/40 flex items-center justify-between bg-[#f6f3ed]">
          <div className="min-w-0">
            <h2
              lang="hi"
              className="font-headline font-bold text-lg text-[#06080a] leading-tight truncate"
            >
              {shopName}
            </h2>
            <p lang="hi" className="font-body text-xs text-[#755a21] font-semibold mt-0.5 truncate">
              बिस्टान (जिला खरगोन)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Menu"
            className="min-w-[44px] min-h-[44px] w-11 h-11 rounded-xl hover:bg-[#e5e2dc] active:bg-[#dcdad4] flex items-center justify-center text-[#06080a] transition-colors cursor-pointer touch-manipulation shrink-0"
          >
            <Icon name="close" size={22} />
          </button>
        </div>

        {/* Scrollable Middle Navigation + Categories + Showroom Contact */}
        <div className="flex-1 overflow-y-auto overscroll-contain">
          {/* Primary Navigation (Categories & Contact Us — About Us removed from main nav) */}
          <nav className="p-4 space-y-1" aria-label="Sidebar primary navigation">
            <Link
              href="/"
              onClick={onClose}
              tabIndex={isOpen ? 0 : -1}
              className={`flex items-center gap-3 px-3 py-3 rounded-xl font-body text-sm font-semibold transition-colors touch-manipulation ${
                !activeSlug
                  ? 'bg-[#06080a] text-white'
                  : 'text-[#1c1c18] hover:bg-[#f1eee7]'
              }`}
            >
              <Icon
                name="home"
                size={18}
                className={!activeSlug ? 'text-[#fed892]' : 'text-[#755a21]'}
              />
              <span>Home / मुख्य पृष्ठ</span>
            </Link>

            <Link
              href="/#categories"
              onClick={onClose}
              tabIndex={isOpen ? 0 : -1}
              className="flex items-center gap-3 px-3 py-3 rounded-xl font-body text-sm font-medium text-[#1c1c18] hover:bg-[#f1eee7] transition-colors touch-manipulation"
            >
              <Icon name="category" size={18} className="text-[#755a21]" />
              <span>Categories / श्रेणियाँ</span>
            </Link>

            <Link
              href="/#contact-us"
              onClick={onClose}
              tabIndex={isOpen ? 0 : -1}
              className="flex items-center gap-3 px-3 py-3 rounded-xl font-body text-sm font-medium text-[#1c1c18] hover:bg-[#f1eee7] transition-colors touch-manipulation"
            >
              <Icon name="pin_drop" size={18} className="text-[#755a21]" />
              <span>Contact Us / संपर्क करें</span>
            </Link>
          </nav>

          {/* Categories List */}
          <div className="px-4 pt-2 pb-4 border-t border-[#c5c6ca]/30">
            <p className="px-3 py-2 font-body text-[11px] font-bold uppercase tracking-widest text-[#755a21]">
              Categories / श्रेणियाँ
            </p>
            <div className="space-y-1">
              {visibleCategories.map((cat) => {
                const isActive = activeSlug === cat.slug;
                return (
                  <Link
                    key={cat.id}
                    href={`/categories/${encodeURIComponent(cat.slug)}`}
                    onClick={onClose}
                    tabIndex={isOpen ? 0 : -1}
                    className={`flex items-center justify-between px-3 py-2.5 rounded-xl font-body text-sm transition-colors touch-manipulation ${
                      isActive
                        ? 'bg-[#fed892]/40 text-[#06080a] font-bold border border-[#755a21]/30'
                        : 'text-[#1c1c18] hover:bg-[#f1eee7] font-medium'
                    }`}
                  >
                    <span className="truncate">{formatBilingualCategory(cat.name, cat.nameHi)}</span>
                    <Icon name="chevron_right" size={16} className="text-[#755a21] shrink-0" />
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Showroom Contact Card */}
          <div className="px-4 pb-4">
            <div className="rounded-xl bg-white p-3 border border-[#c5c6ca]/40 space-y-2">
              <p className="font-headline text-xs font-bold text-[#06080a]">
                बिस्टान शोरूम संपर्क
              </p>
              <p className="font-body text-xs text-[#44474a] leading-snug">{address}</p>
              <div className="space-y-1 text-xs pt-0.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#44474a] truncate">{ownerName}:</span>
                  <a
                    href={`tel:${ownerPhone}`}
                    tabIndex={isOpen ? 0 : -1}
                    className="text-[#755a21] font-semibold hover:underline shrink-0"
                  >
                    {ownerPhone}
                  </a>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#44474a] truncate">{secondaryContactName}:</span>
                  <a
                    href={`tel:${secondaryPhone}`}
                    tabIndex={isOpen ? 0 : -1}
                    className="text-[#755a21] font-semibold hover:underline shrink-0"
                  >
                    {secondaryPhone}
                  </a>
                </div>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <a
                  href={`tel:${ownerPhone}`}
                  tabIndex={isOpen ? 0 : -1}
                  className="flex-1 py-2.5 px-2.5 rounded-lg bg-[#06080a] text-white text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-[#1e2022] transition-colors touch-manipulation"
                >
                  <Icon name="call" size={14} className="text-[#fed892]" />
                  <span>Call</span>
                </a>
                <a
                  href={`https://wa.me/91${ownerPhone}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  tabIndex={isOpen ? 0 : -1}
                  className="flex-1 py-2.5 px-2.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-emerald-700 transition-colors touch-manipulation"
                >
                  <Icon name="whatsapp" size={14} />
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Absolute Bottom Owner Admin Login — Final Sidebar Item on Desktop & Mobile */}
        <div className="shrink-0 px-4 py-3.5 border-t border-[#c5c6ca]/60 bg-[#f6f3ed]">
          <Link
            href="/admin/login"
            prefetch={false}
            onClick={onClose}
            tabIndex={isOpen ? 0 : -1}
            data-sidebar-admin-link
            className="w-full min-h-[48px] py-2.5 px-3 rounded-xl bg-[#06080a] hover:bg-[#1e2022] active:scale-[0.99] text-[#fed892] border border-[#755a21]/40 font-body text-xs font-semibold flex items-center justify-center gap-2.5 shadow-sm transition-all touch-manipulation"
          >
            <Icon name="shield_person" size={19} className="text-[#fed892] shrink-0" />
            <span className="leading-snug text-left">
              Admin Login (Hariom Nayak) / एडमिन लॉगिन (हरिओम नायक)
            </span>
          </Link>
        </div>
      </aside>
    </div>
  );
};

export default PublicSidebar;
