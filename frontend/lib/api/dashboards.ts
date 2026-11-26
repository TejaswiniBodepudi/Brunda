import { apiRequest } from './client';
import { PaginatedResponse, ProductItem, ServiceCategory, TailorServiceItem } from './catalog';

function unpackList<T>(data: PaginatedResponse<T> | T[]): T[] {
  return Array.isArray(data) ? data : data.results || [];
}

export interface NotificationItem {
  id: string;
  event_type: string;
  channel: string;
  title_en: string;
  title_te: string;
  body_en: string;
  body_te: string;
  is_read: boolean;
  delivery_status: string;
  created_at: string;
}

export interface AddressItem {
  id: string;
  label: string;
  recipient_name: string;
  phone: string;
  line1: string;
  line2: string;
  landmark: string;
  area: string;
  city: string;
  state: string;
  pincode: string;
  is_default: boolean;
}

export interface MeasurementValueItem {
  id?: string;
  metric_key: string;
  label_en: string;
  label_te: string;
  value: string;
}

export interface MeasurementProfileItem {
  id: string;
  profile_name: string;
  garment_type: string;
  unit: 'inches' | 'cm';
  capture_method: 'self' | 'sample_garment' | 'home_assisted' | 'tailor_verified';
  is_default: boolean;
  is_verified: boolean;
  notes: string;
  values: MeasurementValueItem[];
  updated_at: string;
}

export interface OrderHistoryEvent {
  id: string;
  from_status: string;
  to_status: string;
  note: string;
  created_at: string;
}

export interface OrderRecord {
  id: string;
  order_number: string;
  customer: string;
  customer_name: string;
  tailor: string | null;
  tailor_name: string | null;
  boutique: string | null;
  boutique_name: string | null;
  measurement_profile: string | null;
  measurement_profile_summary: {
    id: string;
    profile_name: string;
    garment_type: string;
    unit: string;
    values: MeasurementValueItem[];
  } | null;
  pickup_address: string | null;
  pickup_address_text: string;
  delivery_address: string | null;
  delivery_address_text: string;
  order_type: string;
  garment_type: string;
  status: string;
  city: string;
  subtotal_inr: string;
  delivery_fee_inr: string;
  discount_inr: string;
  tax_inr: string;
  total_inr: string;
  quoted_amount_inr: string | null;
  quotation_notes: string;
  quotation_sent_at: string | null;
  quotation_approved_at: string | null;
  commission_detail: {
    gross_amount_inr: string;
    platform_rate_percent: string;
    platform_fee_inr: string;
    partner_net_inr: string;
  } | null;
  scheduled_pickup_slot: string;
  estimated_due_date: string | null;
  customer_instructions: string;
  reference_image_urls: string[];
  delivery_address_snapshot?: Record<string, string>;
  payments?: Array<{
    id: string;
    provider: string;
    provider_order_id: string;
    provider_payment_id: string;
    amount_inr: string;
    status: string;
    verified_at: string | null;
    created_at: string;
  }>;
  refunds?: Array<{
    id: string;
    amount_inr: string;
    reason: string;
    status: string;
    provider_refund_id: string;
    created_at: string;
  }>;
  items: Array<{
    id: string;
    item_title: string;
    product_name_snapshot?: string;
    variant_snapshot?: { sku?: string; size?: string; color_name?: string };
    quantity: number;
    unit_price_inr: string;
    line_total_inr: string;
    customization_spec?: Record<string, string | string[] | number | boolean | null>;
  }>;
  status_history: OrderHistoryEvent[];
  created_at: string;
}

export interface ServerCartSummary {
  items: Array<{
    id: string;
    product: string;
    variant: string | null;
    quantity: number;
    product_detail: ProductItem;
    variant_detail: {
      id: string;
      sku: string;
      size: string;
      color_name: string;
      color_hex: string;
      price_override_inr: string | null;
      stock_quantity: number;
    } | null;
  }>;
  item_count: number;
  subtotal_inr: string;
  delivery_fee_inr: string;
  free_delivery_threshold_inr: string;
  total_inr: string;
  stock_issues: Array<{ cart_item_id: string; product_name?: string; reason: string }>;
}

export async function fetchServerCartSummary(): Promise<ServerCartSummary> {
  return apiRequest<ServerCartSummary>('/catalog/cart/summary/');
}

export async function syncServerCart(items: Array<{ product: string; variant?: string | null; quantity: number }>) {
  return apiRequest<ServerCartSummary>('/catalog/cart/sync/', {
    method: 'POST',
    body: JSON.stringify({ items }),
    retries: 0,
  });
}

export async function addServerCartItem(product: string, variant: string | null, quantity: number) {
  return apiRequest('/catalog/cart/', {
    method: 'POST',
    body: JSON.stringify({ product, variant, quantity }),
    retries: 0,
  });
}

export async function updateServerCartItem(cartItemId: string, quantity: number) {
  return apiRequest(`/catalog/cart/${cartItemId}/`, {
    method: 'PATCH',
    body: JSON.stringify({ quantity }),
    retries: 0,
  });
}

export async function deleteServerCartItem(cartItemId: string) {
  return apiRequest(`/catalog/cart/${cartItemId}/`, { method: 'DELETE', retries: 0 });
}

export async function toggleServerWishlist(productId: string) {
  return apiRequest<{ wishlisted: boolean; product: string }>('/catalog/wishlist/toggle/', {
    method: 'POST',
    body: JSON.stringify({ product: productId }),
    retries: 0,
  });
}

export async function syncServerWishlist(productIds: string[]) {
  return apiRequest<{ items: Array<{ id: string; product: string }> }>('/catalog/wishlist/sync/', {
    method: 'POST',
    body: JSON.stringify({ product_ids: productIds }),
    retries: 0,
  });
}

export async function checkoutBoutiqueOrder(payload: {
  address_id: string;
  coupon_code?: string;
  idempotency_key: string;
}) {
  return apiRequest<{ order: OrderRecord; created: boolean }>('/orders/checkout/', {
    method: 'POST',
    body: JSON.stringify(payload),
    retries: 0,
  });
}

export async function initiateOrderPayment(orderId: string) {
  return apiRequest<{
    integration_mode: 'razorpay' | 'unconfigured';
    payment: { id: string; status: string; amount_inr: string; provider: string };
    checkout: {
      key_id: string;
      razorpay_order_id: string;
      amount_paise: number;
      currency: string;
      order_number: string;
      prefill: { name: string; contact: string; email: string };
    } | null;
    note?: string;
  }>('/orders/payments/initiate/', {
    method: 'POST',
    body: JSON.stringify({ order_id: orderId }),
    retries: 0,
  });
}

export async function verifyOrderPayment(payload: {
  order_id: string;
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}) {
  return apiRequest<{ order: OrderRecord }>('/orders/payments/verify/', {
    method: 'POST',
    body: JSON.stringify(payload),
    retries: 0,
  });
}

export async function markOrderPaymentFailed(orderId: string, reason: string) {
  return apiRequest<OrderRecord>('/orders/payments/mark-failed/', {
    method: 'POST',
    body: JSON.stringify({ order_id: orderId, reason }),
    retries: 0,
  });
}

export async function fetchPaymentHistory() {
  return unpackList(
    await apiRequest<
      PaginatedResponse<{
        id: string;
        order: string;
        order_number: string;
        provider: string;
        provider_order_id: string;
        provider_payment_id: string;
        amount_inr: string;
        status: string;
        verified_at: string | null;
        created_at: string;
      }>
    >('/orders/payments/')
  );
}

export async function fetchRefundList() {
  return unpackList(
    await apiRequest<
      PaginatedResponse<{
        id: string;
        payment: string;
        order: string;
        order_number: string;
        amount_inr: string;
        reason: string;
        status: string;
        provider_refund_id: string;
        processed_at: string | null;
        created_at: string;
      }>
    >('/orders/refunds/')
  );
}

export async function requestOrderRefund(orderId: string, reason: string) {
  return apiRequest(`/orders/${orderId}/request-refund/`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
    retries: 0,
  });
}

export async function processAdminRefund(refundId: string, decision: 'approve' | 'reject') {
  return apiRequest(`/orders/refunds/${refundId}/process/`, {
    method: 'POST',
    body: JSON.stringify({ decision }),
    retries: 0,
  });
}

export async function uploadImageFile(
  file: File,
  options?: { visibility?: 'public' | 'private'; category?: string }
): Promise<string> {
  const formData = new FormData();
  formData.append('file', file);
  if (options?.visibility) formData.append('visibility', options.visibility);
  if (options?.category) formData.append('category', options.category);
  const res = await apiRequest<{ url: string; path: string; visibility: string }>('/uploads/image/', {
    method: 'POST',
    body: formData,
    retries: 0,
  });
  return res.url;
}

export async function fetchNotifications(): Promise<NotificationItem[]> {
  const res = await apiRequest<PaginatedResponse<NotificationItem> | NotificationItem[]>('/notifications/');
  return unpackList(res);
}

export async function markNotificationRead(id: string) {
  return apiRequest<NotificationItem>(`/notifications/${id}/read/`, { method: 'POST', retries: 0 });
}

export async function markAllNotificationsRead() {
  return apiRequest<{ marked_read: number }>('/notifications/read-all/', { method: 'POST', retries: 0 });
}

// Customer
export async function fetchCustomerOverview() {
  return apiRequest<{
    profile_completion_percent: number;
    active_orders_count: number;
    ready_to_deliver_count: number;
    completed_orders_count: number;
    measurements_count: number;
    addresses_count: number;
    wishlist_count: number;
    unread_notifications_count: number;
  }>('/dashboard/customer/overview/');
}

export async function fetchAddresses(): Promise<AddressItem[]> {
  return unpackList(await apiRequest<PaginatedResponse<AddressItem> | AddressItem[]>('/profiles/addresses/'));
}

export async function createAddress(payload: Omit<AddressItem, 'id'>) {
  return apiRequest<AddressItem>('/profiles/addresses/', {
    method: 'POST',
    body: JSON.stringify(payload),
    retries: 0,
  });
}

export async function deleteAddress(id: string) {
  return apiRequest(`/profiles/addresses/${id}/`, { method: 'DELETE', retries: 0 });
}

export async function fetchMeasurementProfiles(): Promise<MeasurementProfileItem[]> {
  return unpackList(
    await apiRequest<PaginatedResponse<MeasurementProfileItem> | MeasurementProfileItem[]>('/measurements/profiles/')
  );
}

export async function createMeasurementProfile(payload: {
  profile_name: string;
  garment_type: string;
  unit: 'inches' | 'cm';
  capture_method: string;
  is_default: boolean;
  notes: string;
  values: MeasurementValueItem[];
}) {
  return apiRequest<MeasurementProfileItem>('/measurements/profiles/', {
    method: 'POST',
    body: JSON.stringify(payload),
    retries: 0,
  });
}

export async function updateMeasurementProfile(id: string, payload: Record<string, unknown>) {
  return apiRequest<MeasurementProfileItem>(`/measurements/profiles/${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
    retries: 0,
  });
}

export async function deleteMeasurementProfile(id: string) {
  return apiRequest(`/measurements/profiles/${id}/`, { method: 'DELETE', retries: 0 });
}

export async function fetchOrders(): Promise<OrderRecord[]> {
  return unpackList(await apiRequest<PaginatedResponse<OrderRecord> | OrderRecord[]>('/orders/'));
}

export async function createStitchingOrder(payload: {
  order_type: 'custom_stitching' | 'boutique';
  garment_type: string;
  tailor?: string;
  measurement_profile?: string;
  pickup_address?: string;
  delivery_address?: string;
  city: string;
  scheduled_pickup_slot?: string;
  estimated_due_date?: string;
  customer_instructions?: string;
  reference_image_urls?: string[];
  items: Array<{
    tailor_service?: string;
    item_title: string;
    quantity: number;
    unit_price_inr: string;
    customization_spec?: Record<string, unknown>;
  }>;
}) {
  return apiRequest<OrderRecord>('/orders/', {
    method: 'POST',
    body: JSON.stringify(payload),
    retries: 0,
  });
}

export async function respondToQuotation(orderId: string, decision: 'approve' | 'reject') {
  return apiRequest<OrderRecord>(`/orders/${orderId}/respond-quotation/`, {
    method: 'POST',
    body: JSON.stringify({ decision }),
    retries: 0,
  });
}

export async function transitionOrderStatus(orderId: string, toStatus: string, note = '') {
  return apiRequest<OrderRecord>(`/orders/${orderId}/transition/`, {
    method: 'POST',
    body: JSON.stringify({ to_status: toStatus, note }),
    retries: 0,
  });
}

export async function addOrderReferenceImage(orderId: string, imageUrl: string) {
  return apiRequest<OrderRecord>(`/orders/${orderId}/add-reference/`, {
    method: 'POST',
    body: JSON.stringify({ image_url: imageUrl }),
    retries: 0,
  });
}

export async function fetchCustomerWishlist(): Promise<Array<{ id: string; product: string; product_detail: ProductItem }>> {
  return unpackList(await apiRequest('/catalog/wishlist/'));
}

export async function removeWishlistEntry(id: string) {
  return apiRequest(`/catalog/wishlist/${id}/`, { method: 'DELETE', retries: 0 });
}

// Tailor
export async function fetchTailorOverview() {
  return apiRequest<{
    today_orders_count: number;
    new_requests_count: number;
    pending_quotations_count: number;
    in_progress_count: number;
    completed_orders_count: number;
    monthly_earnings_inr: string;
    rating_avg: string;
    reviews_count: number;
    verification_status: string;
    upcoming_deadlines: Array<{
      id: string;
      order_number: string;
      garment_type: string;
      estimated_due_date: string;
      status: string;
    }>;
  }>('/dashboard/tailor/overview/');
}

export async function sendTailorQuotation(
  orderId: string,
  payload: { quoted_amount_inr: string; estimated_due_date?: string; quotation_notes?: string }
) {
  return apiRequest<OrderRecord>(`/orders/${orderId}/quote/`, {
    method: 'POST',
    body: JSON.stringify(payload),
    retries: 0,
  });
}

export async function fetchTailorServices(): Promise<Array<TailorServiceItem & { is_active: boolean }>> {
  return unpackList(await apiRequest('/catalog/tailor-services/'));
}

export async function createTailorService(payload: {
  category: string;
  title: string;
  title_te?: string;
  description?: string;
  price_inr: string;
  estimated_days: number;
  is_active: boolean;
}) {
  return apiRequest('/catalog/tailor-services/', {
    method: 'POST',
    body: JSON.stringify(payload),
    retries: 0,
  });
}

export async function deleteTailorService(id: string) {
  return apiRequest(`/catalog/tailor-services/${id}/`, { method: 'DELETE', retries: 0 });
}

export async function fetchTailorEarnings() {
  return apiRequest<{
    total_completed_gross_inr: string;
    total_commission_inr: string;
    total_net_earnings_inr: string;
    completed_payouts_inr: string;
    pending_payments_inr: string;
    transactions: Array<{
      order_id: string;
      order_number: string;
      gross_amount_inr: string;
      platform_fee_inr: string;
      partner_net_inr: string;
      status: string;
      created_at: string;
    }>;
  }>('/tailor/earnings/');
}

export async function fetchTailorSelfProfile() {
  return apiRequest<{
    id: string;
    display_name: string;
    display_name_te: string;
    bio: string;
    bio_te: string;
    experience_years: number;
    service_area: string;
    city: string;
    availability: 'available' | 'busy' | 'offline';
    starting_price_inr: string;
    working_hours: string;
    max_active_orders: number;
    portfolio_images: string[];
    portfolio_items: Array<{ id: string; url: string; category: string; description: string; is_cover?: boolean }>;
    shg_name: string | null;
    verification_status: string;
    upi_id: string;
  }>('/tailor/profile/');
}

export async function updateTailorSelfProfile(payload: Record<string, unknown>) {
  return apiRequest('/tailor/profile/', { method: 'PATCH', body: JSON.stringify(payload), retries: 0 });
}

// Boutique
export async function fetchBoutiqueOverview() {
  return apiRequest<{
    total_products: number;
    active_products: number;
    out_of_stock_products: number;
    new_orders_count: number;
    processing_orders_count: number;
    total_sales_inr: string;
    verification_status: string;
  }>('/dashboard/boutique/overview/');
}

export async function fetchBoutiqueProducts(): Promise<ProductItem[]> {
  return unpackList(await apiRequest<PaginatedResponse<ProductItem> | ProductItem[]>('/catalog/boutique-products/'));
}

export async function createBoutiqueProduct(payload: Record<string, unknown>) {
  return apiRequest<ProductItem>('/catalog/boutique-products/', {
    method: 'POST',
    body: JSON.stringify(payload),
    retries: 0,
  });
}

export async function updateBoutiqueProduct(id: string, payload: Record<string, unknown>) {
  return apiRequest<ProductItem>(`/catalog/boutique-products/${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
    retries: 0,
  });
}

export async function deleteBoutiqueProduct(id: string) {
  return apiRequest(`/catalog/boutique-products/${id}/`, { method: 'DELETE', retries: 0 });
}

export async function fetchBoutiqueSelfProfile() {
  return apiRequest<{
    id: string;
    business_name: string;
    business_name_te: string;
    description: string;
    address_line: string;
    city: string;
    opening_hours: string;
    contact_phone: string;
    contact_email: string;
    verification_status: string;
  }>('/boutique/profile/');
}

export async function updateBoutiqueSelfProfile(payload: Record<string, unknown>) {
  return apiRequest('/boutique/profile/', { method: 'PATCH', body: JSON.stringify(payload), retries: 0 });
}

// Delivery
export interface DeliveryAssignmentItem {
  id: string;
  order: string;
  order_number: string;
  order_status: string;
  city: string;
  customer_name?: string;
  customer_contact_phone?: string;
  task_type: string;
  status: string;
  pickup_address_snapshot: string;
  delivery_address_snapshot: string;
  pickup_map_url: string;
  delivery_map_url: string;
  proof_image_url: string;
  notes: string;
  delivery_fee_inr: string;
  created_at: string;
}

export async function fetchDeliveryOverview() {
  return apiRequest<{
    today_assignments_count: number;
    pending_pickups_count: number;
    items_to_deliver_count: number;
    completed_deliveries_count: number;
    earnings_inr: string;
    duty_status: string;
    verification_status: string;
  }>('/dashboard/delivery/overview/');
}

export async function fetchDeliveryAssignments(): Promise<DeliveryAssignmentItem[]> {
  return unpackList(await apiRequest('/orders/deliveries/'));
}

export async function transitionDeliveryStatus(
  id: string,
  payload: { to_status: string; proof_image_url?: string; notes?: string }
) {
  return apiRequest<DeliveryAssignmentItem>(`/orders/deliveries/${id}/transition/`, {
    method: 'POST',
    body: JSON.stringify(payload),
    retries: 0,
  });
}

export async function fetchDeliverySelfProfile() {
  return apiRequest<{
    vehicle_type: string;
    vehicle_number: string;
    city: string;
    duty_status: 'available' | 'on_delivery' | 'offline';
    total_deliveries: number;
    verification_status: string;
  }>('/delivery/profile/');
}

export async function updateDeliverySelfProfile(payload: Record<string, unknown>) {
  return apiRequest('/delivery/profile/', { method: 'PATCH', body: JSON.stringify(payload), retries: 0 });
}

// Admin
export async function fetchAdminOverview() {
  return apiRequest<{
    total_customers: number;
    total_tailors: number;
    total_boutiques: number;
    total_delivery_agents: number;
    pending_verifications: number;
    total_orders: number;
    active_orders: number;
    completed_orders: number;
    platform_gmv_inr: string;
    platform_commission_inr: string;
    analytics: {
      orders_by_day: Array<{ day: string; count: number; revenue_inr: string }>;
      orders_by_status: Array<{ status: string; count: number }>;
      top_tailors: Array<{
        id: string;
        display_name: string;
        city: string;
        completed_orders_count: number;
        rating_avg: string;
        verification_status: string;
      }>;
    };
    recent_audits: Array<{
      id: string;
      action: string;
      resource_type: string;
      resource_id: string;
      created_at: string;
      actor__full_name: string | null;
    }>;
  }>('/admin/overview/');
}

export async function fetchAdminUsers(params?: { role?: string; search?: string }) {
  const q = new URLSearchParams();
  if (params?.role) q.set('role', params.role);
  if (params?.search) q.set('search', params.search);
  return unpackList(
    await apiRequest<
      PaginatedResponse<{
        id: string;
        full_name: string;
        phone: string;
        email: string | null;
        role: string;
        city: string;
        is_active: boolean;
      }>
    >(`/admin/users/${q.toString() ? `?${q.toString()}` : ''}`)
  );
}

export async function toggleAdminUserActive(userId: string) {
  return apiRequest<{ id: string; is_active: boolean }>(`/admin/users/${userId}/toggle-active/`, {
    method: 'POST',
    retries: 0,
  });
}

export async function fetchAdminVerifications() {
  return apiRequest<{
    items: Array<{
      entity_type: 'tailor' | 'boutique' | 'shg' | 'delivery_agent';
      id: string;
      name: string;
      city: string;
      phone: string;
      verification_status: string;
    }>;
  }>('/admin/verifications/');
}

export async function reviewAdminVerification(payload: {
  entity_type: string;
  entity_id: string;
  decision: 'verified' | 'rejected' | 'suspended';
}) {
  return apiRequest('/admin/verifications/review/', {
    method: 'POST',
    body: JSON.stringify(payload),
    retries: 0,
  });
}

export async function fetchAdminCategories(): Promise<ServiceCategory[]> {
  return unpackList(await apiRequest<PaginatedResponse<ServiceCategory>>('/admin/categories/'));
}

export async function createAdminCategory(payload: {
  name: string;
  name_te: string;
  slug: string;
  base_starting_price_inr: string;
}) {
  return apiRequest<ServiceCategory>('/admin/categories/', {
    method: 'POST',
    body: JSON.stringify(payload),
    retries: 0,
  });
}

export async function assignOrderDelivery(orderId: string, agentId: string) {
  return apiRequest(`/admin/orders/${orderId}/assign-delivery/`, {
    method: 'POST',
    body: JSON.stringify({ agent_id: agentId }),
    retries: 0,
  });
}

export async function updateBoutiqueVariantStock(
  productId: string,
  variantId: string,
  stockQuantity: number
) {
  return apiRequest<ProductItem>(`/catalog/products-manage/${productId}/update-stock/`, {
    method: 'POST',
    body: JSON.stringify({ variant_id: variantId, stock_quantity: Math.max(0, stockQuantity) }),
    retries: 0,
  });
}

// Phase 5: Notifications consent, Delivery logs, Maps & Health readiness
export interface NotificationPreferencesData {
  preferences: {
    whatsapp_opt_in: boolean;
    sms_opt_in: boolean;
    email_opt_in: boolean;
    preferred_language: 'en' | 'te' | 'hi';
  };
  providers: {
    whatsapp: { configured: boolean; webhook_verification_configured: boolean; provider: string };
    email: { configured: boolean; provider: string };
    sms: { configured: boolean; provider: string };
  };
}

export interface NotificationDeliveryLogItem {
  id: string;
  channel: string;
  provider: string;
  event_type: string;
  template_name: string;
  recipient_masked: string;
  status: string;
  attempt_count: number;
  error_message: string;
  created_at: string;
}

export async function fetchNotificationPreferences(): Promise<NotificationPreferencesData> {
  return apiRequest<NotificationPreferencesData>('/notifications/preferences/');
}

export async function updateNotificationPreferences(
  payload: Partial<NotificationPreferencesData['preferences']>
): Promise<NotificationPreferencesData> {
  return apiRequest<NotificationPreferencesData>('/notifications/preferences/', {
    method: 'PATCH',
    body: JSON.stringify(payload),
    retries: 0,
  });
}

export async function fetchNotificationDeliveryLogs(): Promise<NotificationDeliveryLogItem[]> {
  return unpackList(
    await apiRequest<PaginatedResponse<NotificationDeliveryLogItem> | NotificationDeliveryLogItem[]>(
      '/notifications/delivery-logs/'
    )
  );
}

export interface MapsDistanceResult {
  configured: boolean;
  mode: 'google_maps' | 'fallback';
  origin: string;
  destination: string;
  distance_km: number | null;
  duration_minutes: number | null;
  directions_url: string;
}

export async function estimateOrderRouteDistance(orderId: string): Promise<MapsDistanceResult> {
  return apiRequest<MapsDistanceResult>('/maps/distance/', {
    method: 'POST',
    body: JSON.stringify({ order_id: orderId }),
    retries: 0,
  });
}

export async function fetchSystemIntegrationsHealth(): Promise<{
  status: string;
  database: { connected: boolean; engine: string };
  integrations: Record<string, boolean>;
}> {
  return apiRequest('/health/');
}
