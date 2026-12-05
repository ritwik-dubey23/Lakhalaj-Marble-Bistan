import { redirect } from 'next/navigation';
import { getAuthenticatedAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminIndexPage() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    redirect('/admin/login');
  }
  redirect('/admin/dashboard');
}
