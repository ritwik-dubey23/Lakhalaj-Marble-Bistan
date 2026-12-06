import React from 'react';
import { notFound } from 'next/navigation';
import DataService from '@/lib/dataService';
import CategoryDetailClient from '@/components/CategoryDetailClient';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
}

export default async function CategoriesDetailPage({ params }: CategoryPageProps) {
  const { slug } = await params;
  const decodedSlug = decodeURIComponent(slug);

  const [category, allCategories, settings] = await Promise.all([
    DataService.getCategoryById(decodedSlug),
    DataService.getCategories(),
    DataService.getShopSettings(),
  ]);

  if (!category) {
    notFound();
  }

  const productsRes = await DataService.getProducts({
    category: category.id,
    limit: 1000,
  });

  return (
    <CategoryDetailClient
      category={JSON.parse(JSON.stringify(category))}
      allCategories={JSON.parse(JSON.stringify(allCategories))}
      products={JSON.parse(JSON.stringify(productsRes.products))}
      settings={JSON.parse(JSON.stringify(settings))}
    />
  );
}
