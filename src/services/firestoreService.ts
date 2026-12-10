import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import {
  BOOTSTRAP_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import { SEED_REVIEWS, SEED_SUPPLIERS } from '../data/jalsetuData';
import type {
  DeliveryOrder,
  OrderStatus,
  SubscriptionPlanRecord,
  SubscriptionStatus,
  Supplier,
  SupplierReview,
  UserProfile,
} from '../types';

function formatTimestamp(ts: unknown): string {
  if (ts instanceof Timestamp) {
    return ts.toDate().toISOString();
  }
  if (typeof ts === 'string') return ts;
  return new Date().toISOString();
}

export async function checkIsAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email === BOOTSTRAP_ADMIN_EMAIL) return true;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data() as UserProfile;
      return data;
    }
    const codePrefix = (user.displayName || 'JAL')
      .replace(/[^a-zA-Z0-9]/g, '')
      .slice(0, 4)
      .toUpperCase() || 'JALS';
    const referralCode = `${codePrefix}${user.uid.slice(0, 4).toUpperCase()}`;
    const newProfile: UserProfile = {
      uid: user.uid,
      name: (user.displayName || 'JalSetu Customer').slice(0, 100),
      email: (user.email || 'user@jalsetu.local').slice(0, 120),
      phone: '',
      phoneVerified: false,
      defaultAddress: '',
      role: 'user',
      points: 100,
      walletBalance: 50,
      referralCode,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, newProfile);
    return newProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfileFields(
  uid: string,
  updates: Partial<
    Pick<
      UserProfile,
      'name' | 'phone' | 'phoneVerified' | 'defaultAddress' | 'points' | 'walletBalance'
    >
  >,
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function loadSuppliers(): Promise<{ suppliers: Supplier[]; fromFirestore: boolean }> {
  const path = 'suppliers';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    if (snap.empty) {
      return { suppliers: SEED_SUPPLIERS, fromFirestore: false };
    }
    const list: Supplier[] = snap.docs.map((d) => d.data() as Supplier);
    return { suppliers: list, fromFirestore: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function seedSuppliersAsAdmin(adminUid: string): Promise<void> {
  const path = 'suppliers';
  try {
    const existing = await getDocs(query(collection(db, path), limit(1)));
    if (!existing.empty) return;

    const batch = writeBatch(db);
    for (const sup of SEED_SUPPLIERS) {
      const ref = doc(db, 'suppliers', sup.id);
      batch.set(ref, {
        ...sup,
        ownerUid: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      const reviews = SEED_REVIEWS[sup.id] || [];
      for (const rev of reviews) {
        const revRef = doc(db, 'suppliers', sup.id, 'reviews', rev.id);
        batch.set(revRef, {
          supplierId: sup.id,
          authorUid: adminUid,
          authorName: rev.authorName,
          rating: rev.rating,
          comment: rev.comment,
          createdAt: serverTimestamp(),
        });
      }
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function registerSupplierShop(
  ownerUid: string,
  payload: {
    businessName: string;
    area: string;
    serviceArea: string;
    address: string;
    contact: string;
    lat: number;
    lng: number;
    price: number;
    deliveryCharge: number;
    stockCount: number;
    wholesaler: boolean;
    offersDeals: boolean;
    tdsReading: number;
  },
): Promise<Supplier> {
  const cleanId = `sup_${Date.now()}_${ownerUid.slice(0, 6).replace(/[^a-zA-Z0-9]/g, '')}`;
  const path = `suppliers/${cleanId}`;
  const newSupplier: Supplier = {
    id: cleanId,
    ownerUid,
    businessName: payload.businessName.trim().slice(0, 120),
    area: payload.area.trim().slice(0, 80),
    city: 'Kolkata',
    serviceArea: payload.serviceArea.trim().slice(0, 160),
    address: payload.address.trim().slice(0, 220),
    contact: payload.contact.trim().slice(0, 30),
    lat: payload.lat,
    lng: payload.lng,
    price: payload.price,
    deliveryCharge: payload.deliveryCharge,
    jarSize: '20 L',
    stockCount: payload.stockCount,
    isOpen: true,
    openSince: '07:00',
    closesAt: '21:00',
    verified: false,
    wholesaler: payload.wholesaler,
    offersDeals: payload.offersDeals,
    tdsReading: payload.tdsReading,
    fssaiNo: 'Pending inspection',
    inspectedOn: '',
    rating: 0,
    reviewCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'suppliers', cleanId), newSupplier);
    return newSupplier;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateSupplierListing(
  supplierId: string,
  updates: Partial<Supplier>,
): Promise<void> {
  const path = `suppliers/${supplierId}`;
  try {
    await updateDoc(doc(db, 'suppliers', supplierId), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function loadSupplierReviews(supplierId: string): Promise<SupplierReview[]> {
  const path = `suppliers/${supplierId}/reviews`;
  try {
    const q = query(
      collection(db, 'suppliers', supplierId, 'reviews'),
      orderBy('createdAt', 'desc'),
      limit(25),
    );
    const snap = await getDocs(q);
    if (snap.empty) {
      return SEED_REVIEWS[supplierId] || [];
    }
    return snap.docs.map((d) => {
      const raw = d.data();
      return {
        id: d.id,
        supplierId: String(raw.supplierId || supplierId),
        authorUid: String(raw.authorUid || ''),
        authorName: String(raw.authorName || 'Customer'),
        rating: Number(raw.rating || 5),
        comment: String(raw.comment || ''),
        createdAt: formatTimestamp(raw.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createDeliveryOrder(params: {
  customerUid: string;
  customerName: string;
  phone: string;
  address: string;
  email?: string;
  supplier: Supplier;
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
}): Promise<string> {
  const orderId = `ord_${Date.now()}_${params.customerUid.slice(0, 6).replace(/[^a-zA-Z0-9]/g, '')}`;
  const path = `orders/${orderId}`;

  const docData: Record<string, unknown> = {
    customerUid: params.customerUid,
    customerName: params.customerName.slice(0, 100),
    phone: params.phone.trim().slice(0, 30),
    address: params.address.trim().slice(0, 240),
    supplierId: params.supplier.id,
    supplierName: params.supplier.businessName.slice(0, 120),
    supplierOwnerUid: params.supplier.ownerUid,
    qty: params.qty,
    pointsUsed: params.pointsUsed,
    walletUsed: params.walletUsed,
    discountAmount: params.discountAmount,
    deliveryFee: params.deliveryFee,
    platformFee: params.platformFee,
    totalAmount: params.totalAmount,
    savedAmount: params.savedAmount,
    status: 'requested',
    rated: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (params.email?.trim()) docData.email = params.email.trim().slice(0, 120);
  if (params.preferredDate?.trim()) docData.preferredDate = params.preferredDate.trim().slice(0, 30);
  if (params.preferredTime?.trim()) docData.preferredTime = params.preferredTime.trim().slice(0, 20);
  if (params.couponCode?.trim()) docData.couponCode = params.couponCode.trim().toUpperCase().slice(0, 30);

  try {
    await setDoc(doc(db, 'orders', orderId), docData);
    return orderId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createSubscriptionRecord(params: {
  customerUid: string;
  customerName: string;
  phone: string;
  address: string;
  supplier: Supplier;
  planId: string;
  planName: string;
  period: 'month' | 'year';
  jarsPerWeek: number;
  days: number[];
  timeSlot: string;
  instructions?: string;
  totalAmount: number;
  savedAmount: number;
}): Promise<string> {
  const subId = `sub_${Date.now()}_${params.customerUid.slice(0, 6).replace(/[^a-zA-Z0-9]/g, '')}`;
  const path = `subscriptions/${subId}`;

  const docData: Record<string, unknown> = {
    customerUid: params.customerUid,
    customerName: params.customerName.slice(0, 100),
    phone: params.phone.trim().slice(0, 30),
    address: params.address.trim().slice(0, 240),
    supplierId: params.supplier.id,
    supplierName: params.supplier.businessName.slice(0, 120),
    supplierOwnerUid: params.supplier.ownerUid,
    planId: params.planId,
    planName: params.planName.slice(0, 60),
    period: params.period,
    jarsPerWeek: params.jarsPerWeek,
    days: params.days,
    timeSlot: params.timeSlot.slice(0, 20),
    totalAmount: params.totalAmount,
    savedAmount: params.savedAmount,
    status: 'requested',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (params.instructions?.trim()) {
    docData.instructions = params.instructions.trim().slice(0, 300);
  }

  try {
    await setDoc(doc(db, 'subscriptions', subId), docData);
    return subId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function loadCustomerOrders(uid: string): Promise<DeliveryOrder[]> {
  const path = 'orders';
  try {
    const q = query(
      collection(db, path),
      where('customerUid', '==', uid),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const raw = d.data();
        return {
          ...(raw as Omit<DeliveryOrder, 'id' | 'createdAt' | 'updatedAt'>),
          id: d.id,
          createdAt: formatTimestamp(raw.createdAt),
          updatedAt: formatTimestamp(raw.updatedAt),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadSupplierOrders(ownerUid: string): Promise<DeliveryOrder[]> {
  const path = 'orders';
  try {
    const q = query(
      collection(db, path),
      where('supplierOwnerUid', '==', ownerUid),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const raw = d.data();
        return {
          ...(raw as Omit<DeliveryOrder, 'id' | 'createdAt' | 'updatedAt'>),
          id: d.id,
          createdAt: formatTimestamp(raw.createdAt),
          updatedAt: formatTimestamp(raw.updatedAt),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadAllOrdersAdmin(): Promise<DeliveryOrder[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const raw = d.data();
        return {
          ...(raw as Omit<DeliveryOrder, 'id' | 'createdAt' | 'updatedAt'>),
          id: d.id,
          createdAt: formatTimestamp(raw.createdAt),
          updatedAt: formatTimestamp(raw.updatedAt),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadCustomerSubscriptions(uid: string): Promise<SubscriptionPlanRecord[]> {
  const path = 'subscriptions';
  try {
    const q = query(
      collection(db, path),
      where('customerUid', '==', uid),
      limit(30),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const raw = d.data();
        return {
          ...(raw as Omit<SubscriptionPlanRecord, 'id' | 'createdAt' | 'updatedAt'>),
          id: d.id,
          createdAt: formatTimestamp(raw.createdAt),
          updatedAt: formatTimestamp(raw.updatedAt),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadSupplierSubscriptions(ownerUid: string): Promise<SubscriptionPlanRecord[]> {
  const path = 'subscriptions';
  try {
    const q = query(
      collection(db, path),
      where('supplierOwnerUid', '==', ownerUid),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const raw = d.data();
        return {
          ...(raw as Omit<SubscriptionPlanRecord, 'id' | 'createdAt' | 'updatedAt'>),
          id: d.id,
          createdAt: formatTimestamp(raw.createdAt),
          updatedAt: formatTimestamp(raw.updatedAt),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateOrderStatus(orderId: string, status: OrderStatus): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateSubscriptionStatus(
  subId: string,
  status: SubscriptionStatus,
): Promise<void> {
  const path = `subscriptions/${subId}`;
  try {
    await updateDoc(doc(db, 'subscriptions', subId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function submitOrderReview(params: {
  orderId: string;
  supplierId: string;
  authorUid: string;
  authorName: string;
  rating: number;
  comment: string;
}): Promise<void> {
  const reviewId = `rev_${Date.now()}_${params.authorUid.slice(0, 6).replace(/[^a-zA-Z0-9]/g, '')}`;
  const reviewPath = `suppliers/${params.supplierId}/reviews/${reviewId}`;
  try {
    await setDoc(doc(db, 'suppliers', params.supplierId, 'reviews', reviewId), {
      supplierId: params.supplierId,
      authorUid: params.authorUid,
      authorName: params.authorName.slice(0, 80),
      rating: params.rating,
      comment: params.comment.trim().slice(0, 500),
      createdAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'orders', params.orderId), {
      rated: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, reviewPath);
  }
}
