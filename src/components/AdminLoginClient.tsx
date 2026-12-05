'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import api from '@/api/client';
import Icon from './Icon';

interface AdminLoginClientProps {
  needsSetup: boolean;
}

const LOGO_URL =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuAlnEhmg0egVOJ_iX7i9lnFnChZABXptdJyXR8ZdCQFoF2oYBqA9_QlNd3j2fGWU08TE0bo0kDG-Y3Avq9em9kZVGNZYxPcBRmavYsNjlWBPuBQV7cltVvTSFOGk6eudmJx32Uqmh0DX2xt2MsLK9cjmeCLHFiWk_mlP4ZKEMQBuO1VPQhPUA5FmbyugTgyh7deMNwtvG1ZcqDxZ6WB1Dk-xa2OE3ZKkSltpBp9eQKkHtqgHNUj2WLyQHbj9X0O5SW9';

export const AdminLoginClient: React.FC<AdminLoginClientProps> = ({ needsSetup }) => {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (needsSetup) {
        await api.adminSetup(name, email.trim(), password.trim());
      } else {
        await api.adminLogin(email.trim(), password);
      }
      router.replace('/admin/dashboard');
      router.refresh();
    } catch (err: any) {
      setError(err?.message || 'Unable to authenticate. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fcf9f3] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl border border-[#c5c6ca]/50 shadow-xl p-6 sm:p-8 space-y-6">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-[#f6f3ed] border border-[#c5c6ca]/40 p-2 flex items-center justify-center shadow-xs">
            <img src={LOGO_URL} alt="Lakhalaj Marble Logo" className="w-full h-full object-contain" />
          </div>
          <div>
            <p className="font-body text-[11px] font-bold uppercase tracking-[0.18em] text-[#755a21]">
              Lakhalaj Marble Bistan
            </p>
            <h1 className="font-headline text-2xl font-bold text-[#06080a] mt-0.5">
              {needsSetup ? 'Initial Admin Setup' : 'Admin Panel Sign In'}
            </h1>
            <p className="font-body text-xs text-[#44474a] mt-1">
              {needsSetup
                ? 'Configure the primary owner account to manage categories, photos, and showroom content.'
                : 'Authorized owner access only. Manage categories, photos, slideshow, and showroom content.'}
            </p>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-start gap-2"
          >
            <Icon name="error" size={16} className="text-red-600 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {needsSetup && (
            <div>
              <label
                htmlFor="admin-name"
                className="block font-body text-xs font-semibold text-[#06080a] mb-1.5"
              >
                Admin Name
              </label>
              <div className="relative">
                <Icon
                  name="person"
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#75777a]"
                />
                <input
                  id="admin-name"
                  type="text"
                  required
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter owner name"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#c5c6ca] bg-[#fcf9f3] text-sm text-[#06080a] focus:outline-none focus:border-[#755a21] focus:bg-white transition-colors"
                />
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="admin-email"
              className="block font-body text-xs font-semibold text-[#06080a] mb-1.5"
            >
              Email Address
            </label>
            <div className="relative">
              <Icon
                name="mail"
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#75777a]"
              />
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@example.com"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#c5c6ca] bg-[#fcf9f3] text-sm text-[#06080a] focus:outline-none focus:border-[#755a21] focus:bg-white transition-colors"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block font-body text-xs font-semibold text-[#06080a] mb-1.5"
            >
              Password
            </label>
            <div className="relative">
              <Icon
                name="lock"
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#75777a]"
              />
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={needsSetup ? 8 : 1}
                autoComplete={needsSetup ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-[#c5c6ca] bg-[#fcf9f3] text-sm text-[#06080a] focus:outline-none focus:border-[#755a21] focus:bg-white transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#75777a] hover:text-[#06080a] cursor-pointer"
              >
                <Icon name={showPassword ? 'eye_off' : 'eye'} size={17} />
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#06080a] hover:bg-[#1e2022] disabled:opacity-60 text-white font-body text-sm font-bold flex items-center justify-center gap-2 transition-all active:scale-[0.98] shadow-sm cursor-pointer"
          >
            <Icon name="shield" size={16} className="text-[#fed892]" />
            <span>
              {loading
                ? 'Verifying...'
                : needsSetup
                ? 'Create Admin Account'
                : 'Sign In to Admin Panel'}
            </span>
          </button>
        </form>

        <div className="pt-3 border-t border-[#c5c6ca]/30 flex items-center justify-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#755a21] hover:text-[#06080a] transition-colors"
          >
            <Icon name="arrow_back" size={14} />
            <span>Back to Public Website</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default AdminLoginClient;
