'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import api, { ShopSettings } from '@/api/client';
import Toast from '@/components/Toast';
import Icon from '@/components/Icon';

export default function AdminSettingsPage() {
  const [formData, setFormData] = useState<ShopSettings>({
    shopName: 'लखलाज मार्बल',
    shopNameEn: 'Lakhlaj Marble',
    locationShort: 'भगवानपुरा रोड, बिस्टान (जिला खरगोन)',
    ownerName: 'प्रो. हरिओम नायक',
    ownerPhone: '7772864837',
    secondaryContactName: 'अजय नायक',
    secondaryPhone: '7804040397',
    address: 'भगवानपुरा रोड, बिस्टान, जिला खरगोन, मध्य प्रदेश।',
    notice:
      'हमारे यहाँ टाइल्स, ग्रेनाइट्स और मार्बल, किचन प्लेटफार्म, स्टेण्ड व एलिवेशन टाइल्स मार्केट से कम रेट में उपलब्ध हैं।',
    timings: '9:00 AM – 7:30 PM',
    showroomBadge: 'बिस्टान शोरूम',
    slideshowImages: [],
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(
    null
  );

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    const loadSettings = async () => {
      setLoading(true);
      try {
        const data = await api.getShopSettings();
        if (data) setFormData((prev) => ({ ...prev, ...data }));
      } catch (err: any) {
        showToast(err?.message || 'Failed to load shop settings', 'error');
      } finally {
        setLoading(false);
      }
    };
    loadSettings();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await api.updateShopSettings({
        shopName: formData.shopName,
        shopNameEn: formData.shopNameEn,
        locationShort: formData.locationShort,
        ownerName: formData.ownerName,
        ownerPhone: formData.ownerPhone,
        secondaryContactName: formData.secondaryContactName,
        secondaryPhone: formData.secondaryPhone,
        address: formData.address,
        timings: formData.timings,
        notice: formData.notice,
        showroomBadge: formData.showroomBadge,
      });
      setFormData((prev) => ({ ...prev, ...updated }));
      showToast('Shop & showroom details saved to website!', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to update showroom details', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedNew = newPassword.trim();
    if (!currentPassword) {
      showToast('Please enter your current password.', 'error');
      return;
    }
    if (trimmedNew.length < 8) {
      showToast('New password must be at least 8 characters long.', 'error');
      return;
    }
    if (trimmedNew !== confirmPassword.trim()) {
      showToast('New password and confirmation do not match.', 'error');
      return;
    }

    setUpdatingPassword(true);
    try {
      await api.adminChangePassword(currentPassword, trimmedNew);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast('Admin password updated successfully!', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Could not update admin password', 'error');
    } finally {
      setUpdatingPassword(false);
    }
  };

  return (
    <div className="space-y-6">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="font-body text-xs uppercase tracking-[0.18em] text-[#755a21] font-bold">
            Showroom Information
          </p>
          <h1 className="font-headline text-2xl sm:text-3xl font-bold text-[#06080a]">
            Manage Shop / Showroom Details
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/slideshow"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#c5c6ca] hover:border-[#755a21] text-xs font-bold text-[#06080a]"
          >
            <Icon name="camera_roll" size={15} className="text-[#755a21]" />
            <span>Homepage Slideshow</span>
          </Link>
          <Link
            href="/admin/content"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#c5c6ca] hover:border-[#755a21] text-xs font-bold text-[#06080a]"
          >
            <Icon name="article" size={15} className="text-[#755a21]" />
            <span>Website Content</span>
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl p-8 text-center text-sm text-[#44474a]">
          Loading showroom details...
        </div>
      ) : (
        <form onSubmit={handleSave} className="space-y-6">
          {/* Shop Identity & Timings */}
          <section className="bg-white rounded-2xl p-5 sm:p-6 border border-[#c5c6ca]/50 shadow-xs space-y-4">
            <h2 className="font-headline text-lg font-bold text-[#06080a]">
              Shop Name &amp; Showroom Location
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#06080a] mb-1">
                  Shop Name in Hindi (दुकान का हिन्दी नाम)
                </label>
                <input
                  type="text"
                  value={formData.shopName}
                  onChange={(e) => setFormData({ ...formData, shopName: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#c5c6ca] bg-[#fcf9f3] text-sm focus:outline-none focus:border-[#755a21]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#06080a] mb-1">
                  Shop Name in English
                </label>
                <input
                  type="text"
                  value={formData.shopNameEn || ''}
                  onChange={(e) => setFormData({ ...formData, shopNameEn: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#c5c6ca] bg-[#fcf9f3] text-sm focus:outline-none focus:border-[#755a21]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#06080a] mb-1">
                  Showroom Timings
                </label>
                <input
                  type="text"
                  value={formData.timings}
                  onChange={(e) => setFormData({ ...formData, timings: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#c5c6ca] bg-[#fcf9f3] text-sm focus:outline-none focus:border-[#755a21]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#06080a] mb-1">
                  Showroom Badge Label
                </label>
                <input
                  type="text"
                  value={formData.showroomBadge || ''}
                  onChange={(e) => setFormData({ ...formData, showroomBadge: e.target.value })}
                  placeholder="बिस्टान शोरूम"
                  className="w-full px-3 py-2.5 rounded-xl border border-[#c5c6ca] bg-[#fcf9f3] text-sm focus:outline-none focus:border-[#755a21]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#06080a] mb-1">
                Header Short Location Line
              </label>
              <input
                type="text"
                value={formData.locationShort || ''}
                onChange={(e) => setFormData({ ...formData, locationShort: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-[#c5c6ca] bg-[#fcf9f3] text-sm focus:outline-none focus:border-[#755a21]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#06080a] mb-1">
                Complete Showroom Address (पता)
              </label>
              <input
                type="text"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-[#c5c6ca] bg-[#fcf9f3] text-sm focus:outline-none focus:border-[#755a21]"
              />
            </div>
          </section>

          {/* Owner & Contact Numbers */}
          <section className="bg-white rounded-2xl p-5 sm:p-6 border border-[#c5c6ca]/50 shadow-xs space-y-4">
            <div>
              <h2 className="font-headline text-lg font-bold text-[#06080a]">
                Contact Numbers &amp; Showroom Notice
              </h2>
              <p className="font-body text-xs text-[#44474a]">
                Primary owner phone is used for Call &amp; WhatsApp buttons across the public website.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#06080a] mb-1">
                  Primary Owner Name
                </label>
                <input
                  type="text"
                  value={formData.ownerName}
                  onChange={(e) => setFormData({ ...formData, ownerName: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#c5c6ca] bg-[#fcf9f3] text-sm focus:outline-none focus:border-[#755a21]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#06080a] mb-1">
                  Primary Owner Phone
                </label>
                <input
                  type="tel"
                  value={formData.ownerPhone}
                  onChange={(e) => setFormData({ ...formData, ownerPhone: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#c5c6ca] bg-[#fcf9f3] text-sm focus:outline-none focus:border-[#755a21]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#06080a] mb-1">
                  Secondary Contact Name
                </label>
                <input
                  type="text"
                  value={formData.secondaryContactName}
                  onChange={(e) =>
                    setFormData({ ...formData, secondaryContactName: e.target.value })
                  }
                  className="w-full px-3 py-2.5 rounded-xl border border-[#c5c6ca] bg-[#fcf9f3] text-sm focus:outline-none focus:border-[#755a21]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#06080a] mb-1">
                  Secondary Contact Phone
                </label>
                <input
                  type="tel"
                  value={formData.secondaryPhone}
                  onChange={(e) => setFormData({ ...formData, secondaryPhone: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#c5c6ca] bg-[#fcf9f3] text-sm focus:outline-none focus:border-[#755a21]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#06080a] mb-1">
                Showroom Notice / Highlight Message (नोट)
              </label>
              <textarea
                rows={3}
                value={formData.notice}
                onChange={(e) => setFormData({ ...formData, notice: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-[#c5c6ca] bg-[#fcf9f3] text-sm focus:outline-none focus:border-[#755a21]"
              />
            </div>
          </section>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              data-save-settings-btn
              className="px-6 py-3 rounded-xl bg-[#06080a] hover:bg-[#1e2022] disabled:opacity-60 text-white text-sm font-bold shadow-sm cursor-pointer"
            >
              {saving ? 'Saving Details...' : 'Save Showroom Details'}
            </button>
          </div>
        </form>
      )}

      {/* Owner Account Security: Update Admin Password */}
      <form
        onSubmit={handlePasswordUpdate}
        data-change-password-form
        className="bg-white rounded-2xl p-5 sm:p-6 border border-[#c5c6ca]/50 shadow-xs space-y-4"
      >
        <div>
          <h2 className="font-headline text-lg font-bold text-[#06080a]">
            Admin Password Security / एडमिन पासवर्ड बदलें
          </h2>
          <p className="font-body text-xs text-[#44474a]">
            Update your owner login password anytime. Takes effect immediately across future sign-ins.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label
              htmlFor="settings-current-password"
              className="block text-xs font-semibold text-[#06080a] mb-1"
            >
              Current Password *
            </label>
            <input
              id="settings-current-password"
              type="password"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Enter current password"
              className="w-full px-3 py-2.5 rounded-xl border border-[#c5c6ca] bg-[#fcf9f3] text-sm focus:outline-none focus:border-[#755a21]"
            />
          </div>

          <div>
            <label
              htmlFor="settings-new-password"
              className="block text-xs font-semibold text-[#06080a] mb-1"
            >
              New Password (min 8 chars) *
            </label>
            <input
              id="settings-new-password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Enter new password"
              className="w-full px-3 py-2.5 rounded-xl border border-[#c5c6ca] bg-[#fcf9f3] text-sm focus:outline-none focus:border-[#755a21]"
            />
          </div>

          <div>
            <label
              htmlFor="settings-confirm-password"
              className="block text-xs font-semibold text-[#06080a] mb-1"
            >
              Confirm New Password *
            </label>
            <input
              id="settings-confirm-password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              className="w-full px-3 py-2.5 rounded-xl border border-[#c5c6ca] bg-[#fcf9f3] text-sm focus:outline-none focus:border-[#755a21]"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={updatingPassword}
            data-update-password-btn
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#06080a] hover:bg-[#1e2022] disabled:opacity-60 text-[#fed892] text-xs sm:text-sm font-bold shadow-sm cursor-pointer"
          >
            <Icon name="lock" size={15} className="text-[#fed892]" />
            <span>{updatingPassword ? 'Updating Password...' : 'Update Admin Password'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
