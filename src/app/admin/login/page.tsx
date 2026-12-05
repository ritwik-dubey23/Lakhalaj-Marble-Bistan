import React from 'react';
import AdminLoginClient from '@/components/AdminLoginClient';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default function AdminLoginPage() {
  return <AdminLoginClient />;
}
