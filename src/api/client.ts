export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data: T;
  error?: string;
  pagination?: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface AdminUser {
  name: string;
  email: string;
  role: 'admin';
}

export interface AdminSessionStatus {
  authenticated: boolean;
  admin: AdminUser | null;
}

export interface CloudinarySignatureResponse {
  configured: boolean;
  cloudName?: string;
  apiKey?: string;
  timestamp?: number;
  signature?: string;
  folder?: string;
}

export interface Category {
  id: string;
  _id?: string;
  name: string;
  nameHi?: string;
  slug: string;
  description?: string;
  coverImage?: string;
  images?: string[];
  order?: number;
  isActive?: boolean;
  productCount?: number;
  photoCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Product {
  id: string;
  _id?: string;
  title: string;
  description?: string;
  category: string;
  categoryName: string;
  imageUrl: string;
  images?: string[];
  cloudinaryPublicId?: string;
  finish?: string;
  thickness?: string;
  origin?: string;
  quantity?: string;
  inStock: boolean;
  isFeatured?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardStats {
  totalCategories: number;
  totalProducts: number;
  totalPhotos: number;
  populatedCategories: number;
  emptyCategories: number;
  coveragePercentage: number;
  categoryDistribution: Array<{
    id: string;
    name: string;
    nameHi?: string;
    productCount: number;
    coverImage?: string;
  }>;
}

export interface SlideshowItem {
  id?: string;
  _id?: string;
  url: string;
  alt: string;
  title?: string;
  description?: string;
  enabled?: boolean;
  order: number;
  cloudinaryPublicId?: string;
}

export interface ShopSettings {
  shopName: string;
  shopNameEn?: string;
  locationShort?: string;
  ownerName: string;
  ownerPhone: string;
  secondaryContactName: string;
  secondaryPhone: string;
  address: string;
  notice: string;
  timings: string;
  categoriesEyebrow?: string;
  categoriesHeading?: string;
  showroomEyebrow?: string;
  showroomHeading?: string;
  showroomDescription?: string;
  showroomBadge?: string;
  aboutHeading?: string;
  aboutDescriptionEn?: string;
  footerIntroEn?: string;
  footerIntroHi?: string;
  footerCopyright?: string;
  slideshowImages: SlideshowItem[];
}

const API_BASE = '/api';

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_BASE}${endpoint}`;
  const headers = new Headers(options.headers || {});

  headers.set('X-Requested-With', 'XMLHttpRequest');
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
    cache: 'no-store',
  });

  if (
    response.status === 401 &&
    typeof window !== 'undefined' &&
    window.location.pathname.startsWith('/admin') &&
    window.location.pathname !== '/admin/login'
  ) {
    window.location.replace('/admin/login');
  }

  if (response.status === 413) {
    throw new Error(
      'Image payload was too large for the server (HTTP 413). Please try uploading smaller or fewer photos at once.'
    );
  }

  const json: ApiResponse<T> = await response.json().catch(() => ({
    success: false,
    data: null as any,
    message: `Server returned ${response.status} ${response.statusText}`,
  }));

  if (!response.ok || !json.success) {
    throw new Error(json.message || json.error || `Request failed with status ${response.status}`);
  }

  return json.data;
}

export const api = {
  // --- Admin Auth ---
  adminSession: () => request<AdminSessionStatus>('/admin/session'),
  adminLogin: (email: string, password: string) =>
    request<AdminUser>('/admin/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  adminLogout: () =>
    request<{ authenticated: boolean }>('/admin/logout', {
      method: 'POST',
    }),
  adminChangePassword: (currentPassword: string, newPassword: string) =>
    request<{ updated: boolean; email: string }>('/admin/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),
  getCloudinarySignature: (folder: string = 'lakhalaj_marble') =>
    request<CloudinarySignatureResponse>('/admin/cloudinary-signature', {
      method: 'POST',
      body: JSON.stringify({ folder }),
    }),

  // --- Categories ---
  getCategories: () => request<Category[]>('/categories'),
  getCategoryById: (id: string) => request<Category>(`/categories/${encodeURIComponent(id)}`),
  createCategory: (data: Partial<Category> | FormData) =>
    request<Category>('/categories', {
      method: 'POST',
      body: data instanceof FormData ? data : JSON.stringify(data),
    }),
  uploadCategoryCover: (formData: FormData) =>
    request<{ url: string; publicId?: string }>('/categories/upload', {
      method: 'POST',
      body: formData,
    }),
  updateCategory: (id: string, data: Partial<Category> | FormData) =>
    request<Category>(`/categories/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: data instanceof FormData ? data : JSON.stringify(data),
    }),
  deleteCategory: (
    id: string,
    options?: { photoAction?: 'move' | 'delete'; targetCategoryId?: string }
  ) =>
    request<{ success: boolean; reallocatedCount: number; deletedPhotosCount?: number }>(
      `/categories/${encodeURIComponent(id)}`,
      {
        method: 'DELETE',
        body: options ? JSON.stringify(options) : undefined,
      }
    ),
  getCategoryProducts: (id: string) =>
    request<Product[]>(`/categories/${encodeURIComponent(id)}/products`),
  getCategoryPhotos: (id: string) =>
    request<{
      category: Category;
      photos: Array<{ url: string; label: string; source: 'category' | 'product' | 'cover' }>;
    }>(`/categories/${encodeURIComponent(id)}/photos`),
  uploadCategoryPhotos: (id: string, formData: FormData) =>
    request<{
      category: Category;
      photos: Array<{ url: string; label: string; source: 'category' | 'product' | 'cover' }>;
      uploadedUrls: string[];
    }>(`/categories/${encodeURIComponent(id)}/photos`, {
      method: 'POST',
      body: formData,
    }),
  addCategoryPhotoUrls: (id: string, imageUrls: string[]) =>
    request<{
      category: Category;
      photos: Array<{ url: string; label: string; source: 'category' | 'product' | 'cover' }>;
      uploadedUrls: string[];
    }>(`/categories/${encodeURIComponent(id)}/photos`, {
      method: 'POST',
      body: JSON.stringify({ imageUrls }),
    }),
  deleteCategoryPhoto: (id: string, imageUrl: string) =>
    request<{
      category: Category;
      photos: Array<{ url: string; label: string; source: 'category' | 'product' | 'cover' }>;
    }>(`/categories/${encodeURIComponent(id)}/photos`, {
      method: 'DELETE',
      body: JSON.stringify({ imageUrl }),
    }),

  // --- Products ---
  getProducts: (params?: {
    category?: string;
    search?: string;
    finish?: string;
    page?: number;
    limit?: number;
  }) => {
    const query = new URLSearchParams();
    if (params?.category) query.set('category', params.category);
    if (params?.search) query.set('search', params.search);
    if (params?.finish) query.set('finish', params.finish);
    if (params?.page) query.set('page', params.page.toString());
    if (params?.limit) query.set('limit', params.limit.toString());
    const qs = query.toString();
    return request<Product[]>(`/products${qs ? `?${qs}` : ''}`);
  },
  getProductById: (id: string) => request<Product>(`/products/${encodeURIComponent(id)}`),
  createProduct: (data: Partial<Product> | FormData) =>
    request<Product>('/products', {
      method: 'POST',
      body: data instanceof FormData ? data : JSON.stringify(data),
    }),
  updateProduct: (id: string, data: Partial<Product> | FormData) =>
    request<Product>(`/products/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: data instanceof FormData ? data : JSON.stringify(data),
    }),
  replaceProductImage: (id: string, formData: FormData) =>
    request<Product>(`/products/${encodeURIComponent(id)}/replace-image`, {
      method: 'PUT',
      body: formData,
    }),
  deleteProduct: (id: string) =>
    request<Product>(`/products/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
  uploadImages: (formData: FormData) =>
    request<{ url: string; publicId?: string } | Array<{ url: string; publicId?: string }>>(
      '/products/upload',
      {
        method: 'POST',
        body: formData,
      }
    ),

  // --- Dashboard ---
  getDashboardStats: () => request<DashboardStats>('/dashboard/stats'),
  getRecentUploads: (limit: number = 8) =>
    request<Product[]>(`/dashboard/recent-uploads?limit=${limit}`),

  // --- Shop Settings ---
  getShopSettings: () => request<ShopSettings>('/shop/settings'),
  updateShopSettings: (data: Partial<ShopSettings>) =>
    request<ShopSettings>('/shop/settings', {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
};

export default api;
