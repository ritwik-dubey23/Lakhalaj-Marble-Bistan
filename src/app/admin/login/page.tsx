import React from 'react';
import { redirect } from 'next/navigation';
import { getAuthenticatedAdmin } from '@/lib/auth';
import AdminLoginClient from '@/components/AdminLoginClient';

export const dynamic = 'force-dynamic';

export default async function AdminLoginPage() {
  const session = await getAuthenticatedAdmin();
  if (session) {
    redirect('/admin/dashboard');
  }

  return <AdminLoginClient />;
}
