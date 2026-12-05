import React from 'react';
import { redirect } from 'next/navigation';
import { getAuthenticatedAdmin, getConfiguredAdminRecord } from '@/lib/auth';
import AdminLoginClient from '@/components/AdminLoginClient';

export const dynamic = 'force-dynamic';

export default async function AdminLoginPage() {
  const session = await getAuthenticatedAdmin();
  if (session) {
    redirect('/admin/dashboard');
  }

  const configured = await getConfiguredAdminRecord();
  return <AdminLoginClient needsSetup={!configured} />;
}
