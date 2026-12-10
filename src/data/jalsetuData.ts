import type {
  BulkTier,
  CouponRule,
  OrderQuote,
  PlanTier,
  SearchLocation,
  SubscriptionQuote,
  Supplier,
  SupplierReview,
} from '../types';

export const PLATFORM_FEE_PER_JAR = 2;
export const REDEEM_POINTS_BLOCK = 50;
export const REDEEM_POINTS_VALUE = 15;
export const REFERRAL_WELCOME_OFF = 25;
export const REFERRAL_EARN_CREDIT = 40;

export const AREA_PRESETS: SearchLocation[] = [
  { label: 'Beliaghata, Kolkata', lat: 22.5645, lng: 88.3965 },
  { label: 'Tangra, Kolkata', lat: 22.5538, lng: 88.3872 },
  { label: 'Phoolbagan, Kolkata', lat: 22.5734, lng: 88.3897 },
  { label: 'Salt Lake Sector I, Kolkata', lat: 22.5867, lng: 88.4114 },
  { label: 'Sealdah, Kolkata', lat: 22.5668, lng: 88.3706 },
];

export const BULK_TIERS: BulkTier[] = [
  { min: 5, pct: 5 },
  { min: 10, pct: 10 },
  { min: 20, pct: 15 },
  { min: 35, pct: 20 },
];

export const SUBSCRIPTION_PLANS: PlanTier[] = [
  {
    id: 'lite-m',
    name: 'Lite Home',
    period: 'month',
    jarsPerWeek: 2,
    pctOff: 8,
    freeDelivery: false,
  },
  {
    id: 'family-m',
    name: 'Family Flow',
    period: 'month',
    jarsPerWeek: 4,
    pctOff: 14,
    freeDelivery: true,
    popular: true,
  },
  {
    id: 'office-m',
    name: 'Office & PG',
    period: 'month',
    jarsPerWeek: 8,
    pctOff: 18,
    freeDelivery: true,
  },
  {
    id: 'lite-y',
    name: 'Lite Home',
    period: 'year',
    jarsPerWeek: 2,
    pctOff: 14,
    freeDelivery: true,
  },
  {
    id: 'family-y',
    name: 'Family Flow',
    period: 'year',
    jarsPerWeek: 4,
    pctOff: 20,
    freeDelivery: true,
    popular: true,
  },
  {
    id: 'office-y',
    name: 'Office & PG',
    period: 'year',
    jarsPerWeek: 8,
    pctOff: 25,
    freeDelivery: true,
  },
];

export const COUPON_CODES: CouponRule[] = [
  { code: 'JAL10', title: '10% off jars (min 2 jars)', pctOff: 10, minQty: 2 },
  { code: 'FIRST20', title: '₹20 welcome discount', flatOff: 20, minQty: 1 },
  { code: 'SUMMER15', title: '15% seasonal hydration discount', pctOff: 15, minQty: 3 },
];

export const DAY_SHORT_NAMES: Record<number, string> = {
  1: 'Mon',
  2: 'Tue',
  3: 'Wed',
  4: 'Thu',
  5: 'Fri',
  6: 'Sat',
  7: 'Sun',
};

export const DAY_FULL_NAMES: Record<number, string> = {
  1: 'Monday',
  2: 'Tuesday',
  3: 'Wednesday',
  4: 'Thursday',
  5: 'Friday',
  6: 'Saturday',
  7: 'Sunday',
};

export const SEED_SUPPLIERS: Supplier[] = [
  {
    id: 'sup_ganga_pure_beliaghata',
    ownerUid: 'seed_system_admin',
    businessName: 'Ganga Pure Aqua Depot',
    area: 'Beliaghata',
    city: 'Kolkata',
    serviceArea: 'Beliaghata, Canal South Rd, Beleghata ID',
    address: '42/B Beleghata Main Rd, Near CIT More, Kolkata 700010',
    contact: '+91 98304 11208',
    lat: 22.5642,
    lng: 88.3951,
    price: 38,
    deliveryCharge: 0,
    jarSize: '20 L',
    stockCount: 84,
    isOpen: true,
    openSince: '06:30',
    closesAt: '21:30',
    verified: true,
    wholesaler: false,
    offersDeals: true,
    tdsReading: 68,
    fssaiNo: '12824019001482',
    inspectedOn: '2026-11-18',
    rating: 4.8,
    reviewCount: 46,
  },
  {
    id: 'sup_neer_hub_tangra',
    ownerUid: 'seed_system_admin',
    businessName: 'NeerDhara Water House',
    area: 'Tangra',
    city: 'Kolkata',
    serviceArea: 'Tangra, Topsia, Chingrighata, Beliaghata',
    address: '19 Christopher Rd, Tangra Industrial Estate, Kolkata 700046',
    contact: '+91 98311 45902',
    lat: 22.5561,
    lng: 88.3894,
    price: 35,
    deliveryCharge: 10,
    jarSize: '20 L',
    stockCount: 140,
    isOpen: true,
    openSince: '06:00',
    closesAt: '22:00',
    verified: true,
    wholesaler: true,
    offersDeals: true,
    tdsReading: 72,
    fssaiNo: '12823019000914',
    inspectedOn: '2026-11-24',
    rating: 4.7,
    reviewCount: 62,
  },
  {
    id: 'sup_subham_phoolbagan',
    ownerUid: 'seed_system_admin',
    businessName: 'Subham Mineral & RO Supply',
    area: 'Phoolbagan',
    city: 'Kolkata',
    serviceArea: 'Phoolbagan, Kankurgachi, Narkeldanga',
    address: '118 Narkeldanga Main Rd, Phoolbagan Crossing, Kolkata 700054',
    contact: '+91 90512 88310',
    lat: 22.5724,
    lng: 88.3918,
    price: 42,
    deliveryCharge: 0,
    jarSize: '20 L',
    stockCount: 54,
    isOpen: true,
    openSince: '07:00',
    closesAt: '21:00',
    verified: true,
    wholesaler: false,
    offersDeals: true,
    tdsReading: 64,
    fssaiNo: '12824019002205',
    inspectedOn: '2026-12-01',
    rating: 4.9,
    reviewCount: 38,
  },
  {
    id: 'sup_bengal_springs_saltlake',
    ownerUid: 'seed_system_admin',
    businessName: 'Bengal Springs Wholesale',
    area: 'Salt Lake Sector I',
    city: 'Kolkata',
    serviceArea: 'Salt Lake AE-FD Blocks, Beliaghata, Chingrighata',
    address: 'Plot AE-14, Sector I, Bidhannagar, Kolkata 700064',
    contact: '+91 98742 30917',
    lat: 22.5835,
    lng: 88.4092,
    price: 45,
    deliveryCharge: 0,
    jarSize: '20 L',
    stockCount: 210,
    isOpen: true,
    openSince: '06:30',
    closesAt: '22:00',
    verified: true,
    wholesaler: true,
    offersDeals: true,
    tdsReading: 58,
    fssaiNo: '12822019000551',
    inspectedOn: '2026-11-10',
    rating: 4.8,
    reviewCount: 84,
  },
  {
    id: 'sup_ma_tara_beleghata',
    ownerUid: 'seed_system_admin',
    businessName: 'Ma Tara Chilled Jar Centre',
    area: 'Beliaghata',
    city: 'Kolkata',
    serviceArea: 'Beliaghata, Subhas Sarobar, Chaulpatty',
    address: '7B Chaulpatty Rd, Subhas Sarobar East, Kolkata 700010',
    contact: '+91 97480 62144',
    lat: 22.5681,
    lng: 88.4018,
    price: 36,
    deliveryCharge: 8,
    jarSize: '20 L',
    stockCount: 29,
    isOpen: true,
    openSince: '07:00',
    closesAt: '20:30',
    verified: true,
    wholesaler: false,
    offersDeals: false,
    tdsReading: 79,
    fssaiNo: '12824019001870',
    inspectedOn: '2026-10-29',
    rating: 4.5,
    reviewCount: 24,
  },
  {
    id: 'sup_eastern_aqua_sealdah',
    ownerUid: 'seed_system_admin',
    businessName: 'Eastern Aqua Distributors',
    area: 'Sealdah',
    city: 'Kolkata',
    serviceArea: 'Sealdah, Rajabazar, Entally, Beliaghata West',
    address: '88 APC Rd, Near Rajabazar Tram Depot, Kolkata 700009',
    contact: '+91 98301 77429',
    lat: 22.5698,
    lng: 88.3745,
    price: 40,
    deliveryCharge: 12,
    jarSize: '20 L',
    stockCount: 95,
    isOpen: true,
    openSince: '06:00',
    closesAt: '21:00',
    verified: true,
    wholesaler: true,
    offersDeals: true,
    tdsReading: 71,
    fssaiNo: '12823019001103',
    inspectedOn: '2026-11-28',
    rating: 4.6,
    reviewCount: 51,
  },
  {
    id: 'sup_biswas_kankurgachi',
    ownerUid: 'seed_system_admin',
    businessName: 'Biswas Pure Sip Agency',
    area: 'Kankurgachi',
    city: 'Kolkata',
    serviceArea: 'Kankurgachi, Ultadanga, Phoolbagan',
    address: '23B CIT Rd Scheme VII-M, Kankurgachi, Kolkata 700054',
    contact: '+91 91632 54008',
    lat: 22.5789,
    lng: 88.3932,
    price: 44,
    deliveryCharge: 0,
    jarSize: '20 L',
    stockCount: 0,
    isOpen: false,
    openSince: '07:30',
    closesAt: '20:00',
    verified: true,
    wholesaler: false,
    offersDeals: false,
    tdsReading: 62,
    fssaiNo: '12824019002011',
    inspectedOn: '2026-11-15',
    rating: 4.4,
    reviewCount: 19,
  },
  {
    id: 'sup_jalbindu_entally',
    ownerUid: 'seed_system_admin',
    businessName: 'JalBindu Institutional Supply',
    area: 'Entally',
    city: 'Kolkata',
    serviceArea: 'Entally, Tangra, Moulali, CIT Rd',
    address: '15 Dr Suresh Sarkar Rd, Entally, Kolkata 700014',
    contact: '+91 98365 20491',
    lat: 22.5579,
    lng: 88.3742,
    price: 39,
    deliveryCharge: 5,
    jarSize: '20 L',
    stockCount: 165,
    isOpen: true,
    openSince: '06:00',
    closesAt: '22:30',
    verified: true,
    wholesaler: true,
    offersDeals: true,
    tdsReading: 66,
    fssaiNo: '12823019000778',
    inspectedOn: '2026-12-03',
    rating: 4.7,
    reviewCount: 33,
  },
];

export const SEED_REVIEWS: Record<string, SupplierReview[]> = {
  sup_ganga_pure_beliaghata: [
    {
      id: 'rev_1',
      supplierId: 'sup_ganga_pure_beliaghata',
      authorUid: 'seed_u1',
      authorName: 'Anirban Sen',
      rating: 5,
      comment: 'Consistent morning delivery by 8 AM near CIT More. Seals are always intact.',
      createdAt: '2026-12-02',
    },
    {
      id: 'rev_2',
      supplierId: 'sup_ganga_pure_beliaghata',
      authorUid: 'seed_u2',
      authorName: 'Moumita Das',
      rating: 5,
      comment: 'Zero delivery fee and clean 20L jars. Switched our apartment floor to their Family Flow plan.',
      createdAt: '2026-11-27',
    },
  ],
  sup_neer_hub_tangra: [
    {
      id: 'rev_3',
      supplierId: 'sup_neer_hub_tangra',
      authorUid: 'seed_u3',
      authorName: 'Rohan Chatterjee',
      rating: 5,
      comment: 'Best bulk pricing for our Tangra studio. 20 jars arrived within 45 minutes.',
      createdAt: '2026-12-04',
    },
  ],
  sup_subham_phoolbagan: [
    {
      id: 'rev_4',
      supplierId: 'sup_subham_phoolbagan',
      authorUid: 'seed_u4',
      authorName: 'Sujata Mukherjee',
      rating: 5,
      comment: 'Polite delivery staff and very crisp taste. TDS checked at 64 ppm.',
      createdAt: '2026-12-05',
    },
  ],
};

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export function formatINR(amount: number): string {
  const rounded = Math.round(amount);
  return `₹${rounded.toLocaleString('en-IN')}`;
}

export function getBulkPct(qty: number, offersDeals: boolean): number {
  if (!offersDeals) return 0;
  let pct = 0;
  for (const tier of BULK_TIERS) {
    if (qty >= tier.min) pct = Math.max(pct, tier.pct);
  }
  return pct;
}

export function getNextBulkTier(qty: number, offersDeals: boolean): { min: number; pct: number; more: number } | null {
  if (!offersDeals) return null;
  const current = getBulkPct(qty, true);
  const next = BULK_TIERS.find((t) => t.min > qty && t.pct > current);
  if (!next) return null;
  return { min: next.min, pct: next.pct, more: next.min - qty };
}

export function calculateOrderQuote(params: {
  supplier: Supplier;
  qty: number;
  couponCode: string;
  usePoints: boolean;
  availablePoints: number;
  useWallet: boolean;
  availableWallet: number;
}): OrderQuote {
  const { supplier, qty, couponCode, usePoints, availablePoints, useWallet, availableWallet } = params;
  const jarsSubtotal = supplier.price * qty;
  const bulkPct = getBulkPct(qty, supplier.offersDeals);
  const bulkDiscount = Math.round((jarsSubtotal * bulkPct) / 100);

  let couponDiscount = 0;
  let couponLabel: string | undefined;
  const normalizedCode = couponCode.trim().toUpperCase();
  if (normalizedCode) {
    const rule = COUPON_CODES.find((c) => c.code === normalizedCode);
    if (rule && (!rule.minQty || qty >= rule.minQty)) {
      if (rule.pctOff) {
        couponDiscount = Math.round(((jarsSubtotal - bulkDiscount) * rule.pctOff) / 100);
      } else if (rule.flatOff) {
        couponDiscount = Math.min(rule.flatOff, jarsSubtotal - bulkDiscount);
      }
      couponLabel = `${rule.code} (${rule.title})`;
    }
  }

  const deliveryFee = supplier.deliveryCharge;
  const platformFee = PLATFORM_FEE_PER_JAR * qty;

  let runningTotal = jarsSubtotal - bulkDiscount - couponDiscount + deliveryFee + platformFee;

  let pointsUsed = 0;
  let pointsValue = 0;
  if (usePoints && availablePoints >= REDEEM_POINTS_BLOCK && runningTotal > 10) {
    const blocks = Math.floor(availablePoints / REDEEM_POINTS_BLOCK);
    const maxRedeemable = Math.max(0, runningTotal - 10);
    const desiredValue = blocks * REDEEM_POINTS_VALUE;
    pointsValue = Math.min(desiredValue, maxRedeemable);
    const usedBlocks = Math.ceil(pointsValue / REDEEM_POINTS_VALUE);
    pointsUsed = Math.min(availablePoints, usedBlocks * REDEEM_POINTS_BLOCK);
    runningTotal = Math.max(0, runningTotal - pointsValue);
  }

  let walletUsed = 0;
  if (useWallet && availableWallet > 0 && runningTotal > 0) {
    walletUsed = Math.min(availableWallet, runningTotal);
    runningTotal = Math.max(0, runningTotal - walletUsed);
  }

  const saved = bulkDiscount + couponDiscount + pointsValue + walletUsed;

  return {
    qty,
    listPrice: supplier.price,
    jarsSubtotal,
    bulkPct,
    bulkDiscount,
    couponDiscount,
    couponLabel,
    pointsUsed,
    pointsValue,
    walletUsed,
    deliveryFee,
    platformFee,
    total: Math.round(runningTotal),
    saved: Math.round(saved),
  };
}

export function calculateSubscriptionQuote(
  plan: PlanTier,
  supplier: Supplier,
  deliveryDaysCount: number,
): SubscriptionQuote {
  const weeks = plan.period === 'year' ? 52 : 4;
  const jarsTotal = plan.jarsPerWeek * weeks;
  const clampedDays = Math.max(1, Math.min(deliveryDaysCount, plan.jarsPerWeek));
  const deliveriesTotal = clampedDays * weeks;
  const jarPrice = Math.round(supplier.price * (1 - plan.pctOff / 100) * 100) / 100;
  const deliveryChargePerTrip = plan.freeDelivery ? 0 : supplier.deliveryCharge;
  const platformFeeTotal = PLATFORM_FEE_PER_JAR * jarsTotal;

  const jarsAmount = Math.round(jarPrice * jarsTotal);
  const deliveryAmount = Math.round(deliveryChargePerTrip * deliveriesTotal);
  const amount = jarsAmount + deliveryAmount + platformFeeTotal;

  const regularAmount =
    supplier.price * jarsTotal + supplier.deliveryCharge * deliveriesTotal + platformFeeTotal;
  const saved = Math.max(0, Math.round(regularAmount - amount));

  return {
    jarsTotal,
    deliveriesTotal,
    jarPrice,
    deliveryChargePerTrip,
    platformFeeTotal,
    amount,
    regularAmount,
    saved,
  };
}

export function buildWhatsAppLink(phone: string, message: string): string {
  const digits = phone.replace(/[^\d]/g, '');
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}
