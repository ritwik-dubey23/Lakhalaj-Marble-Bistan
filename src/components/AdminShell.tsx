'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import api from '@/api/client';
import Icon from './Icon';

interface AdminShellProps {
  admin: {
    name: string;
    email: string;
  };
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: '/admin/dashboard', label: 'Dashboard Overview', icon: 'space_dashboard' },
  { href: '/admin/categories', label: 'Manage Categories', icon: 'category' },
  { href: '/admin/photos', label: 'Manage Photos', icon: 'collections' },
  { href: '/admin/slideshow', label: 'Homepage Slideshow', icon: 'camera_roll' },
  { href: '/admin/settings', label: 'Shop / Showroom Details', icon: 'storefront' },
  { href: '/admin/content', label: 'Website Content', icon: 'article' },
];

export const AdminShell: React.FC<AdminShellProps> = ({ admin, children }) => {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [sessionValid, setSessionValid] = useState(true);

  const verifyActiveSession = useCallback(async () => {
    try {
      const status = await api.adminSession();
      if (!status.authenticated) {
        setSessionValid(false);
        window.location.replace('/admin/login');
      }
    } catch {
      setSessionValid(false);
      window.location.replace('/admin/login');
    }
  }, []);

  useEffect(() => {
    // Re-verify session on initial mount, browser Back/Forward (bfcache pageshow), and history popstate
    verifyActiveSession();

    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        setSessionValid(false);
      }
      verifyActiveSession();
    };

    const handlePopState = () => {
      verifyActiveSession();
    };

    window.addEventListener('pageshow', handlePageShow);
    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('pageshow', handlePageShow);
      window.removeEventListener('popstate', handlePopState);
    };
  }, [verifyActiveSession]);

  const handleLogout = async () => {
    setLoggingOut(true);
    setSessionValid(false);
    try {
      await api.adminLogout();
    } finally {
      window.location.replace('/admin/login');
    }
  };

  if (!sessionValid) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[#f6f3ed] text-[#1c1c18] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-68 lg:flex-col lg:fixed lg:inset-y-0 bg-[#06080a] text-[#f3f0ea] border-r border-white/10">
        <div className="p-5 border-b border-white/10">
          <p className="font-body text-[11px] font-bold uppercase tracking-[0.18em] text-[#fed892]">
            लखलाज मार्बल • Admin
          </p>
          <h1 className="font-headline text-xl font-bold text-white mt-0.5">Owner Dashboard</h1>
          <p className="font-body text-xs text-[#a5a7ab] mt-1 truncate">
            {admin.name} · {admin.email}
          </p>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Admin navigation">
          {NAV_ITEMS.map((item) => {
            const active =
              pathname === item.href ||
              pathname.startsWith(item.href + '/') ||
              (item.href === '/admin/photos' && pathname.startsWith('/admin/products'));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-body text-sm font-semibold transition-all whitespace-nowrap ${
                  active
                    ? 'bg-[#755a21] text-white shadow-sm'
                    : 'text-[#c6c6c9] hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon
                  name={item.icon}
                  size={18}
                  className={active ? 'text-[#fed892]' : 'text-[#a5a7ab]'}
                />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10 space-y-1.5">
          <Link
            href="/"
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-body text-xs font-semibold text-[#fed892] hover:bg-white/10 transition-colors"
          >
            <Icon name="open_in_new" size={16} />
            <span>View Public Website</span>
          </Link>
          <button
            type="button"
            disabled={loggingOut}
            onClick={handleLogout}
            data-admin-logout-btn
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-body text-xs font-semibold text-red-300 hover:bg-red-500/15 transition-colors cursor-pointer"
          >
            <Icon name="logout" size={16} />
            <span>{loggingOut ? 'Logging Out...' : 'Logout'}</span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <header className="lg:hidden sticky top-0 z-40 bg-[#06080a] text-white px-4 h-16 flex items-center justify-between shadow-md">
        <div className="min-w-0">
          <p className="font-body text-[10px] uppercase tracking-widest text-[#fed892] font-bold truncate">
            लखलाज मार्बल
          </p>
          <span className="font-headline text-base font-bold">Owner Dashboard</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/"
            className="px-2.5 py-1.5 rounded-lg bg-white/10 text-[#fed892] text-xs font-semibold whitespace-nowrap"
          >
            Public Site
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Toggle Admin Menu"
            className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center cursor-pointer"
          >
            <Icon name={mobileMenuOpen ? 'close' : 'menu'} size={20} />
          </button>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 top-16 z-30 bg-[#06080a]/70 backdrop-blur-xs"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="bg-[#06080a] text-white p-4 space-y-1.5 border-t border-white/10 shadow-xl max-h-[calc(100dvh-4rem)] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="px-3 py-1.5 text-xs text-[#a5a7ab]">
              Signed in as <strong className="text-white">{admin.name}</strong> ({admin.email})
            </p>
            {NAV_ITEMS.map((item) => {
              const active =
                pathname === item.href ||
                (item.href === '/admin/photos' && pathname.startsWith('/admin/products'));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-semibold ${
                    active ? 'bg-[#755a21] text-white' : 'text-[#c6c6c9] hover:bg-white/10'
                  }`}
                >
                  <Icon name={item.icon} size={18} className="text-[#fed892]" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
            <div className="pt-2 mt-2 border-t border-white/10">
              <button
                type="button"
                disabled={loggingOut}
                onClick={handleLogout}
                data-admin-logout-mobile
                className="w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-semibold text-red-300 hover:bg-red-500/15 cursor-pointer"
              >
                <Icon name="logout" size={18} />
                <span>{loggingOut ? 'Logging Out...' : 'Logout'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Admin Workspace */}
      <main className="flex-1 lg:pl-68 min-w-0">
        <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">{children}</div>
      </main>
    </div>
  );
};

export default AdminShell;
