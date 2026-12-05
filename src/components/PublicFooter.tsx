'use client';

import React from 'react';
import Link from 'next/link';
import { ShopSettings } from '@/api/client';
import Icon from './Icon';

interface PublicFooterProps {
  settings?: ShopSettings | null;
}

// Developer Contact (Ritwik Dubey — updated from 9669834343 to 9669834243)
const DEVELOPER_PHONE = '9669834243';

const LOGO_URL =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuAlnEhmg0egVOJ_iX7i9lnFnChZABXptdJyXR8ZdCQFoF2oYBqA9_QlNd3j2fGWU08TE0bo0kDG-Y3Avq9em9kZVGNZYxPcBRmavYsNjlWBPuBQV7cltVvTSFOGk6eudmJx32Uqmh0DX2xt2MsLK9cjmeCLHFiWk_mlP4ZKEMQBuO1VPQhPUA5FmbyugTgyh7deMNwtvG1ZcqDxZ6WB1Dk-xa2OE3ZKkSltpBp9eQKkHtqgHNUj2WLyQHbj9X0O5SW9';

export const PublicFooter: React.FC<PublicFooterProps> = ({ settings }) => {
  // Preserve Hariom Nayak's & Ajay Nayak's existing business contact numbers untouched
  const shopName = settings?.shopName || 'लखलाज मार्बल';
  const shopNameEn = settings?.shopNameEn || 'Lakhlaj Marble';
  const ownerName = settings?.ownerName || 'प्रो. हरिओम नायक';
  const ownerPhone = settings?.ownerPhone || '7772864837';
  const secondaryContactName = settings?.secondaryContactName || 'अजय नायक';
  const secondaryPhone = settings?.secondaryPhone || '7804040397';
  const address =
    settings?.address || 'भगवानपुरा रोड, बिस्टान, जिला खरगोन, मध्य प्रदेश।';
  const timings = settings?.timings || '9:00 AM – 7:30 PM';
  const footerIntroEn =
    settings?.footerIntroEn ||
    'Lakhlaj Marble offers a trusted collection of high-quality marble, granite, and wall & floor tiles for modern homes and commercial spaces in Bistan and surrounding regions.';
  const footerIntroHi =
    settings?.footerIntroHi ||
    'लखलाज मार्बल में आपके घर एवं व्यापारिक प्रतिष्ठानों के लिए उच्च गुणवत्ता वाले मार्बल, ग्रेनाइट तथा आकर्षक टाइल्स उचित मूल्य पर उपलब्ध हैं।';
  const footerCopyright =
    settings?.footerCopyright || '© 2026 Lakhlaj Marble. All Rights Reserved.';

  return (
    <footer className="mt-16 bg-[#06080a] text-[#f3f0ea] border-t-4 border-[#755a21] pb-24 sm:pb-10">
      {/* Main Footer Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8">
          {/* 1. Business Information */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-white p-1.5 flex items-center justify-center shrink-0 shadow-sm">
                <img
                  src={LOGO_URL}
                  alt={`${shopNameEn} Logo`}
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <h2 className="font-headline text-xl sm:text-2xl font-bold text-white tracking-tight">
                  {shopNameEn}
                </h2>
                <p className="font-body text-xs font-semibold text-[#fed892] tracking-wide">
                  {shopName} • बिस्टान (खरगोन)
                </p>
              </div>
            </div>

            <div className="space-y-2.5 text-sm leading-relaxed text-[#c6c6c9]">
              <p>{footerIntroEn}</p>
              <p className="text-[#e2e2e5]">{footerIntroHi}</p>
            </div>

            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#1e2022] border border-white/10 text-xs text-[#fed892]">
              <Icon name="clock" size={14} />
              <span>Showroom Timings: {timings}</span>
            </div>
          </div>

          {/* 2. Quick Links */}
          <div className="lg:col-span-3 space-y-4">
            <div>
              <h3 className="font-headline text-sm font-bold uppercase tracking-widest text-[#fed892]">
                Quick Links
              </h3>
              <div className="w-10 h-0.5 bg-[#755a21] mt-2 rounded-full" />
            </div>

            <ul className="space-y-2.5 font-body text-sm">
              {[
                { label: 'Home', hi: 'मुख्य पृष्ठ', href: '/' },
                { label: 'Categories', hi: 'श्रेणियाँ', href: '/#categories' },
                { label: 'Contact Us', hi: 'संपर्क करें', href: '/#contact-us' },
              ].map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="group inline-flex items-center gap-2 text-[#c6c6c9] hover:text-[#fed892] transition-colors"
                  >
                    <Icon
                      name="chevron_right"
                      size={14}
                      className="text-[#755a21] group-hover:translate-x-0.5 transition-transform"
                    />
                    <span>{link.label}</span>
                    <span className="text-xs text-[#86878a] group-hover:text-[#fed892]/80 transition-colors">
                      / {link.hi}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* 3. Contact Information (Preserved Business Contacts — Hariom & Ajay) */}
          <div className="lg:col-span-4 space-y-4">
            <div>
              <h3 className="font-headline text-sm font-bold uppercase tracking-widest text-[#fed892]">
                Contact Information
              </h3>
              <div className="w-10 h-0.5 bg-[#755a21] mt-2 rounded-full" />
            </div>

            <div className="space-y-3 font-body text-sm text-[#c6c6c9]">
              <div className="flex items-start gap-2.5">
                <Icon name="pin_drop" size={16} className="text-[#fed892] mt-0.5 shrink-0" />
                <span className="leading-relaxed">{address}</span>
              </div>

              <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#1e2022] border border-white/10">
                <div className="flex items-center gap-2 min-w-0">
                  <Icon name="person" size={15} className="text-[#fed892] shrink-0" />
                  <span className="text-xs sm:text-sm text-[#e2e2e5] truncate">{ownerName}</span>
                </div>
                <a
                  href={`tel:${ownerPhone}`}
                  className="text-sm font-semibold text-white hover:text-[#fed892] transition-colors tracking-wide shrink-0"
                >
                  {ownerPhone}
                </a>
              </div>

              <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#1e2022] border border-white/10">
                <div className="flex items-center gap-2 min-w-0">
                  <Icon name="person" size={15} className="text-[#fed892] shrink-0" />
                  <span className="text-xs sm:text-sm text-[#e2e2e5] truncate">
                    {secondaryContactName}
                  </span>
                </div>
                <a
                  href={`tel:${secondaryPhone}`}
                  className="text-sm font-semibold text-white hover:text-[#fed892] transition-colors tracking-wide shrink-0"
                >
                  {secondaryPhone}
                </a>
              </div>
            </div>

            {/* Clickable Call & WhatsApp Action Buttons for Business Owner */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <a
                href={`tel:${ownerPhone}`}
                className="flex-1 min-w-[130px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#755a21] hover:bg-[#8d6d28] text-white font-body text-xs sm:text-sm font-semibold transition-all active:scale-[0.98] shadow-sm"
              >
                <Icon name="call" size={15} />
                <span>Call Now</span>
              </a>

              <a
                href={`https://wa.me/91${ownerPhone}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 min-w-[130px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-body text-xs sm:text-sm font-semibold transition-all active:scale-[0.98] shadow-sm"
              >
                <Icon name="whatsapp" size={15} />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Bilingual Developer Credit (Ritwik Dubey — 9669834243) & 5. Copyright Bar */}
      <div className="border-t border-white/10 bg-[#050709]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col lg:flex-row items-center justify-between gap-4 text-center lg:text-left">
          {/* Copyright */}
          <p className="font-body text-xs sm:text-sm text-[#c6c6c9] font-medium">
            {footerCopyright}
          </p>

          {/* Bilingual Developer Credit + Ritwik Dubey's Updated Contact Number */}
          <div className="flex flex-col items-center lg:items-end gap-1.5 text-xs sm:text-[13px] text-[#c6c6c9]">
            <p className="leading-snug">
              इस वेबसाइट का डिज़ाइन एवं विकास{' '}
              <a
                href={`tel:${DEVELOPER_PHONE}`}
                className="text-[#fed892] font-semibold underline decoration-[#755a21] underline-offset-4 hover:text-white hover:decoration-[#fed892] transition-colors"
              >
                ऋत्विक दुबे
              </a>{' '}
              द्वारा किया गया है।
            </p>
            <p className="leading-snug text-[#a5a7ab]">
              Designed &amp; Developed by{' '}
              <a
                href={`tel:${DEVELOPER_PHONE}`}
                className="inline-flex items-center gap-0.5 text-[#fed892] font-semibold underline decoration-[#fed892]/60 underline-offset-4 hover:text-white hover:decoration-white transition-colors"
              >
                <span>Ritwik Dubey</span>
                <Icon name="arrow_up_right" size={12} className="text-[#fed892]" />
              </a>
              .
            </p>
            <div className="flex flex-wrap items-center justify-center lg:justify-end gap-3 text-xs text-[#a5a7ab] pt-0.5">
              <span>Developer Contact:</span>
              <a
                href={`tel:${DEVELOPER_PHONE}`}
                className="inline-flex items-center gap-1 text-[#fed892] hover:text-white font-semibold transition-colors"
              >
                <Icon name="call" size={12} />
                <span>{DEVELOPER_PHONE}</span>
              </a>
              <span className="text-white/20">•</span>
              <a
                href={`https://wa.me/91${DEVELOPER_PHONE}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-emerald-400 hover:text-emerald-300 font-semibold transition-colors"
              >
                <Icon name="whatsapp" size={12} />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default PublicFooter;
