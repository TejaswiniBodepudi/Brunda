export type UserRole = 'customer' | 'boutique' | 'tailor' | 'delivery_agent' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  avatar: string;
  address: string;
  city: string;
}

export interface Boutique {
  id: string;
  userId: string;
  name: string;
  logo: string;
  coverImage: string;
  location: string;
  city: string;
  openingHours: string;
  rating: number;
  reviewsCount: number;
  followersCount: number;
  isVerified: boolean;
  description: string;
  phone: string;
  shareableSlug: string;
}

export interface Tailor {
  id: string;
  userId: string;
  name: string;
  avatar: string;
  location: string;
  city: string;
  specialties: string[];
  portfolioImages: string[];
  priceRange: string;
  turnaroundTime: string;
  availability: 'Available' | 'Busy' | 'Fully Booked';
  rating: number;
  reviewsCount: number;
  completedOrdersCount: number;
  bio: string;
}

export interface DeliveryAgent {
  id: string;
  userId: string;
  name: string;
  phone: string;
  vehicle: string;
  rating: number;
  activeTasksCount: number;
  totalDeliveries: number;
  status: 'online' | 'offline' | 'in_transit';
}

export interface ProductVariant {
  id: string;
  productId: string;
  size: 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL' | 'Custom' | 'Free Size';
  color: string;
  colorHex: string;
  quantity: number; // Real inventory count
  reservedQuantity: number;
  sku: string;
}

export interface Product {
  id: string;
  boutiqueId: string;
  boutiqueName: string;
  name: string;
  price: number;
  originalPrice?: number;
  category: 'Blouse' | 'Kurti' | 'Saree' | 'Lehenga' | 'Dress' | 'Shirt' | 'Pants' | 'Skirt' | 'Dupatta' | 'Anarkali';
  description: string;
  craft: string;
  fabric: string;
  region: string;
  location: string;
  occasions: string[];
  deliveryEstimate: string;
  images: {
    front: string;
    back?: string;
    side?: string;
    detail?: string;
    fabric?: string;
    model?: string;
  };
  colors: string[];
  tags: string[];
  readyToWear: boolean;
  supportsCustomStitch: boolean;
  supportsMixMatch: boolean;
  variants: ProductVariant[];
  rating: number;
  reviewsCount: number;
  createdAt: string;
}

export interface Collection {
  id: string;
  boutiqueId: string;
  boutiqueName: string;
  name: string; // e.g. "Diwali Festive Collection 2026"
  bannerImage: string;
  description: string;
  tags: string[];
  productIds: string[];
  isPublished: boolean;
  shareableSlug: string;
  createdAt: string;
}

export interface DesignSpec {
  id: string;
  userId: string;
  garmentType: string; // Blouse, Kurti, Dress, Pants, etc.
  neckStyle: string;
  sleeveStyle: string;
  lengthStyle: string;
  fitType: string;
  backDesign: string;
  fabricChoice: string;
  colorChoice: string;
  embroideryDetails: string;
  specialInstructions: string;
  referenceImages: string[];
  selectedTailorId?: string;
  estimatedPrice?: number;
  measurementRecordId?: string;
  createdAt: string;
}

export interface MeasurementValues {
  bust?: number;
  chest?: number;
  waist?: number;
  hips?: number;
  shoulder?: number;
  armhole?: number;
  bicep?: number;
  sleeveLength?: number;
  garmentLength?: number;
  neckDepthFront?: number;
  neckDepthBack?: number;
  inseam?: number;
  outseam?: number;
  thigh?: number;
  [key: string]: number | undefined;
}

export interface MeasurementRecord {
  id: string;
  userId: string;
  garmentType: string;
  values: MeasurementValues;
  unit: 'inches' | 'cm';
  measuredBy: 'self' | 'garment' | 'strip_qr' | 'tailor_assisted';
  verified: boolean;
  updatedAt: string;
}

export interface FitProfile {
  id: string;
  userId: string;
  profileName: string; // e.g., "My Saree Blouse Fit", "Casual Kurti Fit"
  bodyShape?: string;
  heightInches?: number;
  measurements: MeasurementRecord[];
  favoriteTailorId?: string;
  notes?: string;
  isDefault: boolean;
}

export interface CartItem {
  id: string;
  productId: string;
  product: Product;
  variantId: string;
  size: string;
  color: string;
  quantity: number;
  price: number;
  isCustomStitch: boolean;
  designSpec?: DesignSpec;
}

// Section 13 Canonical Order Status Model
export type OrderStatus = 
  | 'placed'
  | 'payment_confirmed'
  | 'tailor_pending'
  | 'tailor_assigned'
  | 'measurement_confirmed'
  | 'cutting'
  | 'in_stitching'
  | 'quality_check'
  | 'ready_for_pickup'
  | 'picked_up'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled'
  | 'pickup_scheduled'
  | 'at_boutique'
  | 'alteration_requested'
  | 'alteration_in_progress';

export interface TrackingEvent {
  step: string;
  title: string;
  description: string;
  timestamp: string;
  completed: boolean;
  location?: string;
  proofImageUrl?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  userName: string;
  userPhone: string;
  items: CartItem[];
  totalAmount: number;
  deliveryFee: number;
  tax: number;
  status: OrderStatus;
  paymentStatus: 'pending' | 'paid' | 'refunded' | 'failed' | 'demo';
  paymentMethod: 'UPI' | 'Card' | 'NetBanking' | 'CashOnDelivery';
  shippingAddress: string;
  boutiqueIds: string[];
  tailorId?: string;
  deliveryAgentId?: string;
  trackingTimeline: TrackingEvent[];
  qrCodeUrl: string;
  isCustomOrder: boolean;
  designSpecId?: string;
  measurementRecordId?: string;
  createdAt: string;
  estimatedDeliveryDate: string;
}

export interface DeliveryTask {
  id: string;
  orderId: string;
  orderNumber: string;
  agentId: string;
  taskType: 'customer_to_tailor' | 'tailor_to_customer' | 'boutique_to_customer' | 'alteration_pickup' | 'return';
  pickupAddress: string;
  deliveryAddress: string;
  senderName: string;
  senderPhone: string;
  recipientName: string;
  recipientPhone: string;
  status: 'assigned' | 'arrived_pickup' | 'qr_scanned' | 'picked_up' | 'in_transit' | 'arrived_delivery' | 'otp_verified' | 'completed';
  packageQrCode: string;
  deliveryOtp: string;
  pickupProofUrl?: string;
  deliveryProofUrl?: string;
  earnings: number;
  assignedAt: string;
}

export interface AlterationRequest {
  id: string;
  orderId: string;
  orderNumber: string;
  customerId: string;
  tailorId: string;
  fitRating: 'minor_adjustment' | 'major_issue';
  issueTypes: string[]; // ['too_tight', 'length_too_long', 'sleeve_fit']
  details: string;
  photos: string[];
  pickupAddress: string;
  status: 'submitted' | 'pickup_assigned' | 'in_alteration' | 'qc_passed' | 'out_for_redelivery' | 'resolved';
  requestedAt: string;
}

export interface SavedOutfit {
  id: string;
  userId: string;
  title: string;
  topProduct?: Product;
  bottomProduct?: Product;
  footwearProduct?: Product;
  accessoryProduct?: Product;
  userPhotoUrl?: string;
  occasion?: string;
  colorPreference?: string;
  accessoryPreference?: string;
  footwearPreference?: string;
  previewImageUrl: string;
  totalPrice: number;
  createdAt: string;
}

export interface Review {
  id: string;
  targetType: 'boutique' | 'product' | 'tailor';
  targetId: string;
  userId: string;
  userName: string;
  userAvatar: string;
  rating: number;
  comment: string;
  fitFeedback?: string;
  images?: string[];
  date: string;
}
