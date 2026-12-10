export type ViewRoute = 'home' | 'requests' | 'account' | 'supplier' | 'admin';

export type OrderStatus =
  | 'requested'
  | 'accepted'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled'
  | 'rejected';

export type SubscriptionStatus =
  | 'requested'
  | 'awaiting_payment'
  | 'active'
  | 'paused'
  | 'completed'
  | 'cancelled'
  | 'rejected';

export interface Supplier {
  id: string;
  ownerUid: string;
  businessName: string;
  area: string;
  city: string;
  serviceArea: string;
  address: string;
  contact: string;
  lat: number;
  lng: number;
  price: number;
  deliveryCharge: number;
  jarSize: string;
  stockCount: number;
  isOpen: boolean;
  openSince?: string;
  closesAt?: string;
  verified: boolean;
  wholesaler: boolean;
  offersDeals: boolean;
  tdsReading: number;
  fssaiNo?: string;
  inspectedOn?: string;
  rating: number;
  reviewCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SupplierWithDistance extends Supplier {
  distanceKm: number;
}

export interface SupplierReview {
  id: string;
  supplierId: string;
  authorUid: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  phone: string;
  phoneVerified?: boolean;
  defaultAddress: string;
  role: 'user';
  points: number;
  walletBalance: number;
  referralCode: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DeliveryOrder {
  id: string;
  customerUid: string;
  customerName: string;
  phone: string;
  address: string;
  email?: string;
  supplierId: string;
  supplierName: string;
  supplierOwnerUid: string;
  qty: number;
  preferredDate?: string;
  preferredTime?: string;
  couponCode?: string;
  pointsUsed: number;
  walletUsed: number;
  discountAmount: number;
  deliveryFee: number;
  platformFee: number;
  totalAmount: number;
  savedAmount: number;
  status: OrderStatus;
  rated: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SubscriptionPlanRecord {
  id: string;
  customerUid: string;
  customerName: string;
  phone: string;
  address: string;
  supplierId: string;
  supplierName: string;
  supplierOwnerUid: string;
  planId: string;
  planName: string;
  period: 'month' | 'year';
  jarsPerWeek: number;
  days: number[];
  timeSlot: string;
  instructions?: string;
  totalAmount: number;
  savedAmount: number;
  status: SubscriptionStatus;
  createdAt: string;
  updatedAt: string;
}

export interface PlanTier {
  id: string;
  name: string;
  period: 'month' | 'year';
  jarsPerWeek: number;
  pctOff: number;
  freeDelivery: boolean;
  popular?: boolean;
}

export interface BulkTier {
  min: number;
  pct: number;
}

export interface CouponRule {
  code: string;
  title: string;
  pctOff?: number;
  flatOff?: number;
  minQty?: number;
}

export interface OrderQuote {
  qty: number;
  listPrice: number;
  jarsSubtotal: number;
  bulkPct: number;
  bulkDiscount: number;
  couponDiscount: number;
  couponLabel?: string;
  pointsUsed: number;
  pointsValue: number;
  walletUsed: number;
  deliveryFee: number;
  platformFee: number;
  total: number;
  saved: number;
}

export interface SubscriptionQuote {
  jarsTotal: number;
  deliveriesTotal: number;
  jarPrice: number;
  deliveryChargePerTrip: number;
  platformFeeTotal: number;
  amount: number;
  regularAmount: number;
  saved: number;
}

export interface SearchLocation {
  label: string;
  lat: number;
  lng: number;
}

export interface SupplierFilters {
  query: string;
  maxDistanceKm: number | null;
  maxPrice: number | null;
  sortBy: 'distance' | 'price' | 'rating';
  openAndInStockOnly: boolean;
}

export interface GoogleContactItem {
  resourceName: string;
  etag: string;
  displayName: string;
  givenName: string;
  familyName: string;
  phone: string;
  email: string;
  address: string;
  organization: string;
  birthday: string;
  gender: string;
  notes: string;
  sourceType: 'profile' | 'contact' | 'other' | 'directory';
}

