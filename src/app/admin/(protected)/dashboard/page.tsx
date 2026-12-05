'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import api, { DashboardStats, Product } from '@/api/client';
import { formatBilingualCategory } from '@/lib/hindiCategories';
import Toast from '@/components/Toast';
import Icon from '@/components/Icon';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentUploads, setRecentUploads] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(
    null
  );

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchAll = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [statsData, recentData] = await Promise.all([
        api.getDashboardStats(),
        api.getRecentUploads(8),
      ]);
      setStats(statsData);
      setRecentUploads(recentData);
    } catch (err: any) {
      if (!silent) showToast(err?.message || 'Failed to load dashboard data', 'error');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll(false);
  }, [fetchAll]);

  return (
    <div className="space-y-6">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="font-body text-xs uppercase tracking-[0.18em] text-[#755a21] font-bold">
            Dashboard Overview
          </p>
          <h1 className="font-headline text-2xl sm:text-3xl font-bold text-[#06080a]">
            Lakhlaj Marble Owner Dashboard
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/photos"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#06080a] hover:bg-[#1e2022] text-white text-xs font-bold transition-colors whitespace-nowrap"
          >
            <Icon name="collections" size={16} className="text-[#fed892]" />
            <span>Manage Photos</span>
          </Link>
          <Link
            href="/admin/categories"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-[#c5c6ca] hover:border-[#755a21] text-[#06080a] text-xs font-bold transition-colors whitespace-nowrap"
          >
            <Icon name="category" size={16} className="text-[#755a21]" />
            <span>Categories</span>
          </Link>
          <Link
            href="/admin/slideshow"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-[#c5c6ca] hover:border-[#755a21] text-[#06080a] text-xs font-bold transition-colors whitespace-nowrap"
          >
            <Icon name="camera_roll" size={16} className="text-[#755a21]" />
            <span>Slideshow</span>
          </Link>
          <Link
            href="/admin/content"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-[#c5c6ca] hover:border-[#755a21] text-[#06080a] text-xs font-bold transition-colors whitespace-nowrap"
          >
            <Icon name="article" size={16} className="text-[#755a21]" />
            <span>Website Content</span>
          </Link>
        </div>
      </div>

      {/* Key Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#c5c6ca]/40 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#44474a]">Total Categories</span>
            <Icon name="category" size={18} className="text-[#755a21]" />
          </div>
          <p className="font-headline text-2xl sm:text-3xl font-bold text-[#06080a] mt-2 tabular-nums">
            {loading ? '—' : stats?.totalCategories ?? 0}
          </p>
        </div>

        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#c5c6ca]/40 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#44474a]">Uploaded Photos</span>
            <Icon name="collections" size={18} className="text-[#755a21]" />
          </div>
          <p className="font-headline text-2xl sm:text-3xl font-bold text-[#06080a] mt-2 tabular-nums">
            {loading ? '—' : stats?.totalPhotos ?? 0}
          </p>
        </div>

        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#c5c6ca]/40 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#44474a]">Total Listings</span>
            <Icon name="inventory_2" size={18} className="text-[#755a21]" />
          </div>
          <p className="font-headline text-2xl sm:text-3xl font-bold text-[#06080a] mt-2 tabular-nums">
            {loading ? '—' : stats?.totalProducts ?? 0}
          </p>
        </div>
      </div>

      {/* Category Distribution */}
      {stats && stats.categoryDistribution.length > 0 && (
        <section className="bg-white rounded-2xl p-5 border border-[#c5c6ca]/40 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-lg font-bold text-[#06080a]">Categories Summary</h2>
            <Link
              href="/admin/categories"
              className="text-xs font-semibold text-[#755a21] hover:underline"
            >
              Manage All →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {stats.categoryDistribution
              .filter((c) => c.name.toLowerCase() !== 'uncategorized')
              .map((cat) => (
                <div
                  key={cat.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-[#fcf9f3] border border-[#c5c6ca]/40"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {cat.coverImage ? (
                      <img
                        src={cat.coverImage}
                        alt={cat.name}
                        className="w-11 h-11 rounded-lg object-cover shrink-0"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-lg bg-[#ebe8e2] flex items-center justify-center shrink-0">
                        <Icon name="category" size={18} className="text-[#755a21]" />
                      </div>
                    )}
                    <span className="font-headline text-sm font-bold text-[#06080a] truncate">
                      {formatBilingualCategory(cat.name, cat.nameHi)}
                    </span>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-[#fed892] text-[#785d24] text-xs font-bold shrink-0 tabular-nums">
                    {cat.productCount}
                  </span>
                </div>
              ))}
          </div>
        </section>
      )}

      {/* Recently Uploaded Products */}
      <section className="bg-white rounded-2xl p-5 border border-[#c5c6ca]/40 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-lg font-bold text-[#06080a]">
            Recently Uploaded Items
          </h2>
          <Link
            href="/admin/photos"
            className="text-xs font-semibold text-[#755a21] hover:underline"
          >
            Manage Photos →
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {recentUploads.map((prod) => (
            <Link
              key={prod.id}
              href="/admin/photos"
              className="group rounded-xl overflow-hidden border border-[#c5c6ca]/40 bg-[#fcf9f3] hover:border-[#755a21] transition-colors"
            >
              <div className="relative aspect-[4/3] bg-[#ebe8e2]">
                <img
                  src={prod.imageUrl}
                  alt={prod.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                />
                {Array.isArray(prod.images) && prod.images.length > 1 && (
                  <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-[#06080a]/80 text-[#fed892] text-[10px] font-bold">
                    {prod.images.length} photos
                  </span>
                )}
              </div>
              <div className="p-2.5">
                <p className="font-headline text-xs font-bold text-[#06080a] truncate">
                  {prod.title}
                </p>
                <p className="font-body text-[11px] text-[#755a21] truncate">
                  {prod.categoryName}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* GitHub & Vercel Complete Project ZIP Export (Owner-Only) */}
      <section className="bg-white rounded-2xl p-5 border border-[#c5c6ca]/50 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="font-body text-xs uppercase tracking-[0.16em] text-[#755a21] font-bold">
            GitHub &amp; Vercel Ready Export
          </p>
          <h2 className="font-headline text-lg font-bold text-[#06080a]">
            Download Complete Next.js Project ZIP
          </h2>
          <p className="font-body text-xs sm:text-sm text-[#44474a]">
            Downloads the complete runnable project source code with `.env.example` and deployment guide — excluding private `.env` secrets and build caches.
          </p>
        </div>
        <a
          href="/api/admin/export-zip"
          download="lakhlaj-marble-nextjs-vercel.zip"
          data-export-project-zip
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#06080a] hover:bg-[#1e2022] text-[#fed892] text-xs sm:text-sm font-bold shadow-sm transition-colors shrink-0 whitespace-nowrap"
        >
          <Icon name="cloud_upload" size={16} className="text-[#fed892]" />
          <span>Download Project ZIP</span>
        </a>
      </section>
    </div>
  );
}
