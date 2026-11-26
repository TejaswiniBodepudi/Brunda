import { apiRequest } from './client';

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface ServiceCategory {
  id: string;
  name: string;
  name_te: string;
  slug: string;
  description: string;
  description_te: string;
  icon_name: string;
  image_url: string;
  base_starting_price_inr: string;
}

export interface TailorServiceItem {
  id: string;
  category: string;
  category_name: string;
  category_name_te: string;
  title: string;
  title_te: string;
  description: string;
  price_inr: string;
  estimated_days: number;
}

export interface TailorItem {
  id: string;
  full_name: string;
  avatar_url: string;
  shg_name: string | null;
  shg_name_te: string | null;
  display_name: string;
  display_name_te: string;
  bio: string;
  bio_te: string;
  experience_years: number;
  specialties: string[];
  portfolio_images: string[];
  service_area: string;
  city: string;
  state: string;
  availability: 'available' | 'busy' | 'offline';
  starting_price_inr: string;
  average_turnaround_days: number;
  rating_avg: string;
  reviews_count: number;
  completed_orders_count: number;
  verification_status: 'pending' | 'verified' | 'rejected' | 'suspended';
  services: TailorServiceItem[];
}

export interface BoutiqueItem {
  id: string;
  business_name: string;
  business_name_te: string;
  slug: string;
  description: string;
  logo_url: string;
  cover_image_url: string;
  address_line: string;
  city: string;
  state: string;
  opening_hours: string;
  rating_avg: string;
  reviews_count: number;
  verification_status: string;
}

export interface ProductVariantItem {
  id: string;
  sku: string;
  size: string;
  color_name: string;
  color_hex: string;
  price_override_inr: string | null;
  stock_quantity: number;
}

export interface ProductImageItem {
  id: string;
  image_url: string;
  alt_text: string;
  is_primary: boolean;
  sort_order: number;
}

export interface ProductItem {
  id: string;
  boutique: string;
  boutique_name: string;
  boutique_city?: string;
  boutique_state?: string;
  boutique_verified?: boolean;
  category: string;
  category_name: string;
  category_name_te?: string;
  category_slug?: string;
  name: string;
  name_te: string;
  slug: string;
  description: string;
  fabric: string;
  craft_style: string;
  regional_tradition?: string;
  occasion?: string;
  is_handloom_verified?: boolean;
  price_inr: string;
  compare_at_price_inr: string | null;
  ready_to_wear: boolean;
  supports_custom_stitch: boolean;
  city: string;
  is_active?: boolean;
  rating_avg: string;
  reviews_count: number;
  variants: ProductVariantItem[];
  images: ProductImageItem[];
}

function unpackList<T>(data: PaginatedResponse<T> | T[]): T[] {
  return Array.isArray(data) ? data : data.results || [];
}

let categoriesCache: { data: ServiceCategory[]; expiresAt: number } | null = null;
let categoriesInFlight: Promise<ServiceCategory[]> | null = null;

export async function fetchCategories(): Promise<ServiceCategory[]> {
  const now = Date.now();
  if (categoriesCache && categoriesCache.expiresAt > now) {
    return categoriesCache.data;
  }
  if (categoriesInFlight) {
    return categoriesInFlight;
  }
  categoriesInFlight = apiRequest<PaginatedResponse<ServiceCategory> | ServiceCategory[]>('/catalog/categories/', {
    skipAuth: true,
  })
    .then((res) => {
      const list = unpackList(res);
      categoriesCache = { data: list, expiresAt: Date.now() + 60_000 };
      return list;
    })
    .finally(() => {
      categoriesInFlight = null;
    });
  return categoriesInFlight;
}

export async function fetchTailors(params?: {
  city?: string;
  service?: string;
  min_rating?: string;
  max_price?: string;
  availability?: string;
  search?: string;
  ordering?: string;
}): Promise<TailorItem[]> {
  const query = new URLSearchParams();
  if (params?.city) query.set('city', params.city);
  if (params?.service) query.set('service', params.service);
  if (params?.min_rating) query.set('min_rating', params.min_rating);
  if (params?.max_price) query.set('max_price', params.max_price);
  if (params?.availability) query.set('availability', params.availability);
  if (params?.search) query.set('search', params.search);
  if (params?.ordering) query.set('ordering', params.ordering);
  const qs = query.toString();
  const res = await apiRequest<PaginatedResponse<TailorItem> | TailorItem[]>(
    `/catalog/tailors/${qs ? `?${qs}` : ''}`,
    { skipAuth: true }
  );
  return unpackList(res);
}

export async function fetchBoutiques(params?: {
  city?: string;
  state?: string;
  search?: string;
}): Promise<BoutiqueItem[]> {
  const query = new URLSearchParams();
  if (params?.city) query.set('city', params.city);
  if (params?.state) query.set('state', params.state);
  if (params?.search) query.set('search', params.search);
  const qs = query.toString();
  const res = await apiRequest<PaginatedResponse<BoutiqueItem> | BoutiqueItem[]>(
    `/catalog/boutiques/${qs ? `?${qs}` : ''}`,
    { skipAuth: true }
  );
  return unpackList(res);
}

export async function fetchBoutiqueDetail(id: string): Promise<BoutiqueItem> {
  return apiRequest<BoutiqueItem>(`/catalog/boutiques/${id}/`, { skipAuth: true });
}

export interface CatalogFacets {
  fabrics: string[];
  occasions: string[];
  cities: string[];
  traditions: string[];
  sizes: string[];
  colors: Array<{ name: string; hex: string }>;
  min_price_inr: string;
  max_price_inr: string;
}

export async function fetchCatalogFacets(): Promise<CatalogFacets> {
  return apiRequest<CatalogFacets>('/catalog/facets/', { skipAuth: true });
}

export async function fetchProductDetail(id: string): Promise<ProductItem> {
  return apiRequest<ProductItem>(`/catalog/products/${id}/`, { skipAuth: true });
}

export interface SearchSuggestionItem {
  type: 'product' | 'category' | 'tailor' | 'boutique';
  id: string;
  label: string;
  label_te: string;
  sub: string;
  href: string;
}

export async function fetchSearchSuggestions(q: string): Promise<SearchSuggestionItem[]> {
  if (!q || q.trim().length < 2) return [];
  const res = await apiRequest<{ suggestions: SearchSuggestionItem[] }>(
    `/catalog/suggestions/?q=${encodeURIComponent(q.trim())}`,
    { skipAuth: true }
  );
  return res.suggestions || [];
}

export interface ProductQueryParams {
  city?: string;
  category?: string;
  category_slug?: string;
  boutique?: string;
  ready_to_wear?: boolean;
  supports_custom_stitch?: boolean;
  regional_tradition?: string;
  fabric?: string;
  occasion?: string;
  color?: string;
  size?: string;
  in_stock?: boolean;
  min_price?: string;
  max_price?: string;
  search?: string;
  ordering?: string;
  page?: number;
  page_size?: number;
}

function buildProductQuery(params?: ProductQueryParams): string {
  const query = new URLSearchParams();
  if (params?.city) query.set('city', params.city);
  if (params?.category) query.set('category', params.category);
  if (params?.category_slug) query.set('category_slug', params.category_slug);
  if (params?.boutique) query.set('boutique', params.boutique);
  if (params?.ready_to_wear !== undefined) query.set('ready_to_wear', String(params.ready_to_wear));
  if (params?.supports_custom_stitch !== undefined) {
    query.set('supports_custom_stitch', String(params.supports_custom_stitch));
  }
  if (params?.regional_tradition) query.set('regional_tradition', params.regional_tradition);
  if (params?.fabric) query.set('fabric', params.fabric);
  if (params?.occasion) query.set('occasion', params.occasion);
  if (params?.color) query.set('color', params.color);
  if (params?.size) query.set('size', params.size);
  if (params?.in_stock !== undefined) query.set('in_stock', String(params.in_stock));
  if (params?.min_price) query.set('min_price', params.min_price);
  if (params?.max_price) query.set('max_price', params.max_price);
  if (params?.search) query.set('search', params.search);
  if (params?.ordering) query.set('ordering', params.ordering);
  if (params?.page) query.set('page', String(params.page));
  if (params?.page_size) query.set('page_size', String(params.page_size));
  return query.toString();
}

export async function fetchProductsPage(
  params?: ProductQueryParams
): Promise<PaginatedResponse<ProductItem>> {
  const qs = buildProductQuery(params);
  const res = await apiRequest<PaginatedResponse<ProductItem> | ProductItem[]>(
    `/catalog/products/${qs ? `?${qs}` : ''}`,
    { skipAuth: true }
  );
  if (Array.isArray(res)) {
    return { count: res.length, next: null, previous: null, results: res };
  }
  return res;
}

export async function fetchProducts(params?: ProductQueryParams): Promise<ProductItem[]> {
  const page = await fetchProductsPage(params);
  return page.results || [];
}

export async function submitSupportTicket(payload: {
  subject: string;
  category: string;
  description: string;
}) {
  return apiRequest('/support/tickets/', {
    method: 'POST',
    body: JSON.stringify(payload),
    retries: 0,
  });
}
