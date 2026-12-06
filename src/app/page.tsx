import React from 'react';
import DataService from '@/lib/dataService';
import PublicHomeClient from '@/components/PublicHomeClient';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function HomePage() {
  const [categories, productsRes, settings] = await Promise.all([
    DataService.getCategories(),
    DataService.getProducts({ limit: 1000 }),
    DataService.getShopSettings(),
  ]);

  // Ensure plain JSON-serializable objects for Client Component props
  const serializedCategories = JSON.parse(JSON.stringify(categories));
  const serializedProducts = JSON.parse(JSON.stringify(productsRes.products));
  const serializedSettings = JSON.parse(JSON.stringify(settings));

  return (
    <PublicHomeClient
      initialCategories={serializedCategories}
      initialProducts={serializedProducts}
      initialSettings={serializedSettings}
    />
  );
}
