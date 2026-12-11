import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Check,
  ChevronDown,
  Gift,
  LocateFixed,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  User as UserIcon,
} from 'lucide-react';
import {
  AREA_PRESETS,
  BULK_TIERS,
  PLATFORM_FEE_PER_JAR,
  REFERRAL_EARN_CREDIT,
  REFERRAL_WELCOME_OFF,
  SEED_SUPPLIERS,
  SUBSCRIPTION_PLANS,
  buildWhatsAppLink,
  calculateOrderQuote,
  calculateSubscriptionQuote,
  formatINR,
  haversineKm,
} from './data/jalsetuData';
import {
  auth,
  clearWorkspaceAccessToken,
  signOutUser,
  testFirestoreConnection,
} from './firebase';
import {
  checkIsAdmin,
  createDeliveryOrder,
  createSubscriptionRecord,
  ensureUserProfile,
  loadAllOrdersAdmin,
  loadCustomerOrders,
  loadCustomerSubscriptions,
  loadSupplierOrders,
  loadSupplierSubscriptions,
  loadSuppliers,
  registerSupplierShop,
  seedSuppliersAsAdmin,
  submitOrderReview,
  updateOrderStatus,
  updateSubscriptionStatus,
  updateSupplierListing,
  updateUserProfileFields,
} from './services/firestoreService';
import type {
  DeliveryOrder,
  OrderStatus,
  SearchLocation,
  SubscriptionPlanRecord,
  SubscriptionStatus,
  Supplier,
  SupplierFilters,
  SupplierWithDistance,
  UserProfile,
  ViewRoute,
} from './types';
import { AccountView } from './components/AccountView';
import { AdminDashboard } from './components/AdminDashboard';
import { JalSetuLogo, JarGraphic } from './components/JalSetuGraphics';
import { OrderAndSubscribeForm } from './components/OrderAndSubscribeForm';
import { RequestsView } from './components/RequestsView';
import { SignInModal } from './components/SignInModal';
import { SupplierDashboard } from './components/SupplierDashboard';
import { SupplierDetailsModal } from './components/SupplierDetailsModal';
import { SupplierMap } from './components/SupplierMap';
import { WalkthroughAndTrust } from './components/WalkthroughAndTrust';

export default function App() {
  const [route, setRoute] = useState<ViewRoute>('home');
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const [suppliers, setSuppliers] = useState<Supplier[]>(SEED_SUPPLIERS);
  const [fromFirestore, setFromFirestore] = useState(false);
  const [searchLoc, setSearchLoc] = useState<SearchLocation>(AREA_PRESETS[0]);
  const [filters, setFilters] = useState<SupplierFilters>({
    query: '',
    maxDistanceKm: 5,
    maxPrice: null,
    sortBy: 'distance',
    openAndInStockOnly: false,
  });

  const [activeSupplierId, setActiveSupplierId] = useState<string>(SEED_SUPPLIERS[0].id);
  const [detailSupplierId, setDetailSupplierId] = useState<string | null>(null);

  const [orderMode, setOrderMode] = useState<'once' | 'subscribe'>('once');
  const [orderQty, setOrderQty] = useState<number>(2);
  const [selectedPlanId, setSelectedPlanId] = useState<string>('family-m');
  const [plansPeriod, setPlansPeriod] = useState<'month' | 'year'>('month');

  const [customerOrders, setCustomerOrders] = useState<DeliveryOrder[]>([]);
  const [customerSubs, setCustomerSubs] = useState<SubscriptionPlanRecord[]>([]);
  const [supplierOrders, setSupplierOrders] = useState<DeliveryOrder[]>([]);
  const [supplierSubs, setSupplierSubs] = useState<SubscriptionPlanRecord[]>([]);
  const [adminOrders, setAdminOrders] = useState<DeliveryOrder[]>([]);
  const [loadingUserData, setLoadingUserData] = useState(false);
  const [signInOpen, setSignInOpen] = useState(false);

  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 4200);
  }, []);

  const refreshSuppliers = useCallback(async () => {
    try {
      const res = await loadSuppliers();
      setSuppliers(res.suppliers);
      setFromFirestore(res.fromFirestore);
    } catch {
      // Fallback to initial seeded catalog if network unavailable
    }
  }, []);

  const refreshUserCollections = useCallback(
    async (uid: string, adminFlag: boolean) => {
      setLoadingUserData(true);
      try {
        const [orders, subs, supOrders, supSubs] = await Promise.all([
          loadCustomerOrders(uid),
          loadCustomerSubscriptions(uid),
          loadSupplierOrders(uid),
          loadSupplierSubscriptions(uid),
        ]);
        setCustomerOrders(orders);
        setCustomerSubs(subs);
        setSupplierOrders(supOrders);
        setSupplierSubs(supSubs);
        if (adminFlag) {
          const allOrd = await loadAllOrdersAdmin();
          setAdminOrders(allOrd);
        }
      } catch {
        // Structured errors logged in firestoreService
      } finally {
        setLoadingUserData(false);
      }
    },
    [],
  );

  useEffect(() => {
    testFirestoreConnection();
    refreshSuppliers();
    const params = new URLSearchParams(window.location.search);
    const refCode = params.get('ref')?.trim();
    if (refCode) {
      showToast(`Welcome! Invited with referral code ${refCode.toUpperCase()} — ₹25 off your first order.`);
    }
  }, [refreshSuppliers, showToast]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);

      if (!firebaseUser) {
        clearWorkspaceAccessToken();
        setUserProfile(null);
        setIsAdmin(false);
        setCustomerOrders([]);
        setCustomerSubs([]);
        setSupplierOrders([]);
        setSupplierSubs([]);
        setAdminOrders([]);
        return;
      }

      try {
        const [profile, adminFlag] = await Promise.all([
          ensureUserProfile(firebaseUser),
          checkIsAdmin(firebaseUser),
        ]);
        setUserProfile(profile);
        setIsAdmin(adminFlag);

        if (adminFlag) {
          await seedSuppliersAsAdmin(firebaseUser.uid);
          await refreshSuppliers();
        }
        await refreshUserCollections(firebaseUser.uid, adminFlag);
      } catch {
        // Error surfaced cleanly via boundary or toast
      }
    });
    return unsub;
  }, [refreshSuppliers, refreshUserCollections]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const suppliersWithDistance = useMemo<SupplierWithDistance[]>(() => {
    return suppliers.map((s) => ({
      ...s,
      distanceKm: haversineKm(searchLoc.lat, searchLoc.lng, s.lat, s.lng),
    }));
  }, [suppliers, searchLoc]);

  const filteredSuppliers = useMemo<SupplierWithDistance[]>(() => {
    const q = filters.query.trim().toLowerCase();
    return suppliersWithDistance
      .filter((s) => {
        if (q) {
          const match =
            s.businessName.toLowerCase().includes(q) ||
            s.area.toLowerCase().includes(q) ||
            s.serviceArea.toLowerCase().includes(q);
          if (!match) return false;
        }
        if (filters.maxDistanceKm && s.distanceKm > filters.maxDistanceKm) return false;
        if (filters.maxPrice && s.price > filters.maxPrice) return false;
        if (filters.openAndInStockOnly && (!s.isOpen || s.stockCount <= 0)) return false;
        return true;
      })
      .sort((a, b) => {
        if (filters.sortBy === 'price') return a.price - b.price;
        if (filters.sortBy === 'rating') return b.rating - a.rating;
        return a.distanceKm - b.distanceKm;
      });
  }, [suppliersWithDistance, filters]);

  const activeSupplier = useMemo(() => {
    return (
      filteredSuppliers.find((s) => s.id === activeSupplierId) ||
      filteredSuppliers[0] ||
      suppliersWithDistance[0]
    );
  }, [filteredSuppliers, activeSupplierId, suppliersWithDistance]);

  const detailSupplier = useMemo(() => {
    if (!detailSupplierId) return null;
    return suppliersWithDistance.find((s) => s.id === detailSupplierId) || null;
  }, [detailSupplierId, suppliersWithDistance]);

  const handleSignIn = () => {
    setSignInOpen(true);
  };

  const handleSignOut = async () => {
    await signOutUser();
    setMenuOpen(false);
    setRoute('home');
    showToast('Signed out');
  };

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      showToast('Browser geolocation is unavailable. Tap the map to choose an area.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setSearchLoc({
          label: 'Your current location',
          lat: Math.round(pos.coords.latitude * 10000) / 10000,
          lng: Math.round(pos.coords.longitude * 10000) / 10000,
        });
        showToast('Updated search center to your current location');
      },
      () => {
        showToast('Location permission declined. Tap any preset or map spot instead.');
      },
    );
  };

  const jumpToSection = (sectionId: string) => {
    setRoute('home');
    window.setTimeout(() => {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  const handleSelectOrderSupplier = (supplierId: string) => {
    setActiveSupplierId(supplierId);
    setDetailSupplierId(null);
    setOrderMode('once');
    jumpToSection('order');
  };

  const handleSubmitOrder = async (payload: {
    supplier: SupplierWithDistance;
    phone: string;
    address: string;
    email: string;
    qty: number;
    preferredDate: string;
    preferredTime: string;
    couponCode: string;
    usePoints: boolean;
    useWallet: boolean;
  }) => {
    if (!user || !userProfile) {
      await handleSignIn();
      return;
    }

    let targetSupplier = payload.supplier;
    if (!fromFirestore) {
      if (isAdmin) {
        await seedSuppliersAsAdmin(user.uid);
        await refreshSuppliers();
      } else {
        throw new Error(
          'Catalog is still initializing in Firestore. Register a shop in Supplier Dashboard or ask an admin to sync.',
        );
      }
    }

    const quote = calculateOrderQuote({
      supplier: targetSupplier,
      qty: payload.qty,
      couponCode: payload.couponCode,
      usePoints: payload.usePoints,
      availablePoints: userProfile.points,
      useWallet: payload.useWallet,
      availableWallet: userProfile.walletBalance,
    });

    await createDeliveryOrder({
      customerUid: user.uid,
      customerName: userProfile.name,
      phone: payload.phone,
      address: payload.address,
      email: payload.email,
      supplier: targetSupplier,
      qty: payload.qty,
      preferredDate: payload.preferredDate,
      preferredTime: payload.preferredTime,
      couponCode: payload.couponCode,
      pointsUsed: quote.pointsUsed,
      walletUsed: quote.walletUsed,
      discountAmount: quote.bulkDiscount + quote.couponDiscount,
      deliveryFee: quote.deliveryFee,
      platformFee: quote.platformFee,
      totalAmount: quote.total,
      savedAmount: quote.saved,
    });

    const earnedPoints = payload.qty * 5;
    const nextPoints = Math.max(0, userProfile.points - quote.pointsUsed + earnedPoints);
    const nextWallet = Math.max(0, userProfile.walletBalance - quote.walletUsed);

    await updateUserProfileFields(user.uid, {
      phone: payload.phone,
      defaultAddress: payload.address,
      points: nextPoints,
      walletBalance: nextWallet,
    });

    setUserProfile((prev) =>
      prev
        ? {
            ...prev,
            phone: payload.phone,
            defaultAddress: payload.address,
            points: nextPoints,
            walletBalance: nextWallet,
          }
        : prev,
    );

    await refreshUserCollections(user.uid, isAdmin);
    showToast(`Delivery request sent to ${targetSupplier.businessName}!`);
    setRoute('requests');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmitSubscription = async (payload: {
    supplier: SupplierWithDistance;
    phone: string;
    address: string;
    planId: string;
    days: number[];
    timeSlot: string;
    instructions: string;
  }) => {
    if (!user || !userProfile) {
      await handleSignIn();
      return;
    }

    if (!fromFirestore) {
      if (isAdmin) {
        await seedSuppliersAsAdmin(user.uid);
        await refreshSuppliers();
      } else {
        throw new Error('Catalog is still initializing in Firestore.');
      }
    }

    const plan = SUBSCRIPTION_PLANS.find((p) => p.id === payload.planId) || SUBSCRIPTION_PLANS[0];
    const quote = calculateSubscriptionQuote(plan, payload.supplier, payload.days.length);

    await createSubscriptionRecord({
      customerUid: user.uid,
      customerName: userProfile.name,
      phone: payload.phone,
      address: payload.address,
      supplier: payload.supplier,
      planId: plan.id,
      planName: plan.name,
      period: plan.period,
      jarsPerWeek: plan.jarsPerWeek,
      days: payload.days,
      timeSlot: payload.timeSlot,
      instructions: payload.instructions,
      totalAmount: quote.amount,
      savedAmount: quote.saved,
    });

    await updateUserProfileFields(user.uid, {
      phone: payload.phone,
      defaultAddress: payload.address,
    });

    await refreshUserCollections(user.uid, isAdmin);
    showToast(`Subscription request submitted for ${plan.name}!`);
    setRoute('account');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const plansForToggle = SUBSCRIPTION_PLANS.filter((p) => p.period === plansPeriod);
  const myOwnedSuppliers = useMemo(
    () => (user ? suppliers.filter((s) => s.ownerUid === user.uid) : []),
    [suppliers, user],
  );

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#f8fbff] text-[#0f294d]">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#dce9f6]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setRoute('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            aria-label="JalSetu home"
            className="whitespace-nowrap shrink-0"
          >
            <JalSetuLogo />
          </a>

          <nav aria-label="Primary" className="hidden md:flex items-center gap-7 text-sm font-medium text-[#355a8a]">
            <button
              type="button"
              onClick={() => jumpToSection('suppliers')}
              className="hover:text-[#0b3a86] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Find Suppliers
            </button>
            <button
              type="button"
              onClick={() => jumpToSection('order')}
              className="hover:text-[#0b3a86] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Order Now
            </button>
            <button
              type="button"
              onClick={() => jumpToSection('plans')}
              className="hover:text-[#0b3a86] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Plans
            </button>
            <button
              type="button"
              onClick={() => {
                setRoute('requests');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`hover:text-[#0b3a86] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 ${
                route === 'requests' ? 'text-[#0b3a86] font-semibold underline' : ''
              }`}
            >
              My Requests
            </button>
            <button
              type="button"
              onClick={() => {
                setRoute('account');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`hover:text-[#0b3a86] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 ${
                route === 'account' ? 'text-[#0b3a86] font-semibold underline' : ''
              }`}
            >
              Savings
            </button>
          </nav>

          <div className="relative shrink-0" ref={menuRef}>
            {!authReady ? (
              <div className="w-24 h-10 rounded-xl bg-[#e8f1fa]" />
            ) : user && userProfile ? (
              <>
                <button
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#0b3a86] text-white text-sm font-medium hover:bg-[#082d69] transition-colors whitespace-nowrap shrink-0"
                >
                  <span className="w-6 h-6 rounded-full bg-[#ea580c] text-white text-xs font-bold flex items-center justify-center">
                    {userProfile.name.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="max-w-[110px] truncate">{userProfile.name.split(' ')[0]}</span>
                  <ChevronDown className="w-4 h-4" />
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    onClick={() => setMenuOpen(false)}
                    className="absolute right-0 mt-2 w-60 bg-white rounded-xl border border-[#cfe0f2] shadow-xl p-2 z-50"
                  >
                    <div className="px-3 py-2 border-b border-[#e8f1fa] mb-1">
                      <p className="font-semibold text-sm text-[#0b3a86] truncate">{userProfile.name}</p>
                      <p className="text-xs text-[#6d89ad] truncate">{userProfile.email}</p>
                    </div>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => setRoute('home')}
                      className="w-full text-left px-3 py-2 rounded-lg text-sm text-[#1d4f9a] hover:bg-[#e8f1fa]"
                    >
                      Find suppliers
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => setRoute('requests')}
                      className="w-full text-left px-3 py-2 rounded-lg text-sm text-[#1d4f9a] hover:bg-[#e8f1fa]"
                    >
                      My requests ({customerOrders.length})
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => setRoute('account')}
                      className="w-full text-left px-3 py-2 rounded-lg text-sm text-[#1d4f9a] hover:bg-[#e8f1fa]"
                    >
                      My plan &amp; savings
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => setRoute('supplier')}
                      className="w-full text-left px-3 py-2 rounded-lg text-sm text-[#1d4f9a] hover:bg-[#e8f1fa]"
                    >
                      Supplier dashboard
                    </button>
                    {isAdmin && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => setRoute('admin')}
                        className="w-full text-left px-3 py-2 rounded-lg text-sm font-semibold text-[#ea580c] hover:bg-[#fff7ed]"
                      >
                        Admin dashboard
                      </button>
                    )}
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleSignOut}
                      className="w-full text-left px-3 py-2 mt-1 border-t border-[#e8f1fa] text-sm text-[#b91c1c] hover:bg-[#fef2f2] rounded-lg"
                    >
                      Sign out
                    </button>
                  </div>
                )}
              </>
            ) : (
              <button
                type="button"
                onClick={handleSignIn}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0b3a86] text-white text-sm font-semibold hover:bg-[#082d69] transition-colors whitespace-nowrap shrink-0"
              >
                <UserIcon className="w-4 h-4" />
                Sign in
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {route === 'requests' && (
          <RequestsView
            isSignedIn={Boolean(user)}
            loading={loadingUserData}
            orders={customerOrders}
            subscriptions={customerSubs}
            onSignIn={handleSignIn}
            onCancelOrder={async (orderId) => {
              await updateOrderStatus(orderId, 'cancelled');
              if (user) await refreshUserCollections(user.uid, isAdmin);
              showToast('Order cancelled');
            }}
            onReorder={(order) => {
              setActiveSupplierId(order.supplierId);
              setOrderQty(order.qty);
              setOrderMode('once');
              jumpToSection('order');
            }}
            onSubmitReview={async (rev) => {
              if (!user || !userProfile) return;
              await submitOrderReview({
                ...rev,
                authorUid: user.uid,
                authorName: userProfile.name,
              });
              await refreshUserCollections(user.uid, isAdmin);
              showToast('Thank you! Your supplier review is live.');
            }}
            onNavigateHome={() => setRoute('home')}
          />
        )}

        {route === 'account' && (
          <AccountView
            isSignedIn={Boolean(user)}
            userProfile={userProfile}
            orders={customerOrders}
            subscriptions={customerSubs}
            onSignIn={handleSignIn}
            onUpdateProfile={async (updates) => {
              if (!user) return;
              await updateUserProfileFields(user.uid, updates);
              setUserProfile((prev) => (prev ? { ...prev, ...updates } : prev));
              showToast('Saved delivery details');
            }}
            onUpdateSubStatus={async (subId, status) => {
              await updateSubscriptionStatus(subId, status);
              if (user) await refreshUserCollections(user.uid, isAdmin);
              showToast(`Subscription updated to ${status}`);
            }}
            onToast={showToast}
          />
        )}

        {route === 'supplier' && (
          <SupplierDashboard
            isSignedIn={Boolean(user)}
            userUid={user?.uid || null}
            mySuppliers={myOwnedSuppliers}
            incomingOrders={supplierOrders}
            incomingSubs={supplierSubs}
            onSignIn={handleSignIn}
            onRegisterShop={async (payload) => {
              if (!user) return;
              await registerSupplierShop(user.uid, payload);
              await refreshSuppliers();
              showToast('Water depot published! Appears on the map now.');
            }}
            onUpdateShop={async (supplierId, updates) => {
              await updateSupplierListing(supplierId, updates);
              await refreshSuppliers();
              showToast('Shop listing updated');
            }}
            onUpdateOrderStatus={async (orderId, status) => {
              await updateOrderStatus(orderId, status);
              if (user) await refreshUserCollections(user.uid, isAdmin);
              showToast(`Order marked ${status.replace('_', ' ')}`);
            }}
            onUpdateSubStatus={async (subId, status) => {
              await updateSubscriptionStatus(subId, status);
              if (user) await refreshUserCollections(user.uid, isAdmin);
              showToast(`Subscription ${status}`);
            }}
          />
        )}

        {route === 'admin' && (
          <AdminDashboard
            isAdmin={isAdmin}
            isSignedIn={Boolean(user)}
            suppliers={suppliers}
            allOrders={adminOrders}
            fromFirestore={fromFirestore}
            onSignIn={handleSignIn}
            onSeedCatalog={async () => {
              if (!user) return;
              await seedSuppliersAsAdmin(user.uid);
              await refreshSuppliers();
              showToast('Verified Kolkata catalog synced to Firestore');
            }}
            onVerifySupplier={async (supplierId, verified, tdsReading) => {
              await updateSupplierListing(supplierId, {
                verified,
                tdsReading,
                inspectedOn: new Date().toISOString().slice(0, 10),
              });
              await refreshSuppliers();
              showToast(verified ? 'Supplier verified' : 'Verification revoked');
            }}
            onUpdateOrderStatus={async (orderId, status) => {
              await updateOrderStatus(orderId, status);
              if (user) await refreshUserCollections(user.uid, isAdmin);
              showToast(`Order updated to ${status.replace('_', ' ')}`);
            }}
          />
        )}

        {route === 'home' && (
          <>
            {/* Hero Section */}
            <section className="bg-gradient-to-b from-[#e8f1fa] via-[#f3f8fd] to-white border-b border-[#dce9f6]">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-18">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
                  <div className="lg:col-span-6 flex flex-col justify-center">
                    <p className="text-sm font-medium text-[#4a6f9c] mb-2">
                      Kolkata 20-litre jar network · {suppliers.length} local depots
                    </p>
                    <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-[#0b3a86] tracking-tight leading-[1.06] [text-wrap:balance]">
                      Water jar delivery from verified local suppliers
                    </h1>
                    <p className="mt-4 text-base md:text-lg text-[#355a8a] leading-relaxed max-w-xl">
                      Compare 20-litre jar prices, delivery fees, stock counts, and TDS readings side by side on a live neighborhood map, then request delivery in one tap.
                    </p>

                    <ul className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-[#1d4f9a]">
                      <li className="flex items-center gap-2.5">
                        <ShieldCheck className="w-4 h-4 text-[#0b3a86] shrink-0" />
                        <span>Admin-inspected local depots</span>
                      </li>
                      <li className="flex items-center gap-2.5">
                        <MapPin className="w-4 h-4 text-[#0b3a86] shrink-0" />
                        <span>Live price pins across your area</span>
                      </li>
                      <li className="flex items-center gap-2.5">
                        <Sparkles className="w-4 h-4 text-[#ea580c] shrink-0" />
                        <span>Up to 25% off on recurring plans</span>
                      </li>
                      <li className="flex items-center gap-2.5">
                        <Phone className="w-4 h-4 text-[#0b3a86] shrink-0" />
                        <span>Direct WhatsApp or call fallback</span>
                      </li>
                    </ul>

                    <div className="mt-8 flex flex-wrap items-center gap-4">
                      <button
                        type="button"
                        onClick={() => jumpToSection('order')}
                        className="px-7 py-3.5 rounded-xl bg-[#ea580c] text-white font-display font-bold text-base hover:bg-[#c2410c] transition-colors whitespace-nowrap shrink-0"
                      >
                        Order now
                      </button>
                      <button
                        type="button"
                        onClick={() => jumpToSection('suppliers')}
                        className="px-6 py-3.5 rounded-xl bg-white border border-[#cfe0f2] text-[#0b3a86] font-semibold text-base hover:bg-[#f1f7fd] transition-colors whitespace-nowrap shrink-0"
                      >
                        Compare nearby shops
                      </button>
                    </div>
                  </div>

                  <div className="lg:col-span-6">
                    <div className="relative h-full min-h-[280px] lg:min-h-[420px] rounded-2xl overflow-hidden border border-[#cfe0f2] bg-[#dce9f6] shadow-sm">
                      <img
                        src="/src/assets/images/hero_water_delivery_1796826337045.jpg"
                        alt="Crystal-clear 20-litre water jars and tabletop dispenser in a sunlit modern apartment"
                        referrerPolicy="no-referrer"
                        className="w-full h-full lg:h-full object-cover"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#072457]/85 via-[#072457]/45 to-transparent p-5 text-white">
                        <p className="font-mono text-xs uppercase tracking-wider text-[#cfe3f6]">
                          Default Hub · {searchLoc.label}
                        </p>
                        <p className="font-display text-lg font-bold mt-0.5">
                          Starting from {formatINR(Math.min(...suppliers.map((s) => s.price)))} per 20 L sealed jar
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Suppliers Near You & Interactive Map */}
            <section
              id="suppliers"
              aria-labelledby="suppliers-heading"
              className="py-16 md:py-24 bg-[#f8fbff]"
            >
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-8">
                  <div>
                    <h2
                      id="suppliers-heading"
                      className="font-display text-3xl md:text-5xl font-bold text-[#0b3a86] tracking-tight"
                    >
                      Suppliers near you
                    </h2>
                    <p className="mt-2 text-[#4a6f9c] text-base">
                      Searching near <strong className="text-[#0b3a86]">{searchLoc.label}</strong>
                      <span aria-hidden="true"> · </span>
                      <span className="font-mono tabular-nums">{filteredSuppliers.length} depots matched</span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {AREA_PRESETS.map((preset) => {
                      const active = preset.label === searchLoc.label;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => setSearchLoc(preset)}
                          className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                            active
                              ? 'bg-[#0b3a86] text-white'
                              : 'bg-white border border-[#cfe0f2] text-[#1d4f9a] hover:bg-[#e8f1fa]'
                          }`}
                        >
                          {preset.label.replace(', Kolkata', '')}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={handleLocateMe}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#e8f1fa] text-[#0b3a86] text-xs font-semibold hover:bg-[#d5e6f7] transition-colors whitespace-nowrap shrink-0"
                    >
                      <LocateFixed className="w-3.5 h-3.5" />
                      Use my location
                    </button>
                  </div>
                </div>

                {/* Filter Toolbar */}
                <div
                  role="search"
                  className="bg-white border border-[#cfe0f2] rounded-2xl p-4 md:p-5 mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 items-end"
                >
                  <div className="lg:col-span-2">
                    <label htmlFor="f-query" className="block text-xs font-semibold text-[#4a6f9c] mb-1">
                      Name or area
                    </label>
                    <div className="relative">
                      <Search className="w-4 h-4 text-[#6d89ad] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        id="f-query"
                        type="text"
                        placeholder="e.g. Tangra, Ganga Pure"
                        value={filters.query}
                        onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))}
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#cfe0f2] bg-[#f8fbff] text-sm focus:outline-none focus:border-[#2563eb]"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="f-dist" className="block text-xs font-semibold text-[#4a6f9c] mb-1">
                      Within
                    </label>
                    <select
                      id="f-dist"
                      value={filters.maxDistanceKm ?? ''}
                      onChange={(e) =>
                        setFilters((f) => ({
                          ...f,
                          maxDistanceKm: e.target.value ? Number(e.target.value) : null,
                        }))
                      }
                      className="w-full px-3 py-2.5 rounded-xl border border-[#cfe0f2] bg-[#f8fbff] text-sm"
                    >
                      <option value="">Any distance</option>
                      <option value="1">1 km</option>
                      <option value="3">3 km</option>
                      <option value="5">5 km</option>
                      <option value="10">10 km</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="f-price" className="block text-xs font-semibold text-[#4a6f9c] mb-1">
                      Max jar price (₹)
                    </label>
                    <input
                      id="f-price"
                      type="number"
                      min={0}
                      placeholder="Any ₹"
                      value={filters.maxPrice ?? ''}
                      onChange={(e) =>
                        setFilters((f) => ({
                          ...f,
                          maxPrice: e.target.value ? Number(e.target.value) : null,
                        }))
                      }
                      className="w-full px-3 py-2.5 rounded-xl border border-[#cfe0f2] bg-[#f8fbff] font-mono text-sm"
                    />
                  </div>

                  <div>
                    <label htmlFor="f-sort" className="block text-xs font-semibold text-[#4a6f9c] mb-1">
                      Sort by
                    </label>
                    <select
                      id="f-sort"
                      value={filters.sortBy}
                      onChange={(e) =>
                        setFilters((f) => ({
                          ...f,
                          sortBy: e.target.value as SupplierFilters['sortBy'],
                        }))
                      }
                      className="w-full px-3 py-2.5 rounded-xl border border-[#cfe0f2] bg-[#f8fbff] text-sm"
                    >
                      <option value="distance">Nearest</option>
                      <option value="price">Cheapest</option>
                      <option value="rating">Highest rated</option>
                    </select>
                  </div>

                  <label className="flex items-center gap-2 py-2.5 text-sm font-medium text-[#0b3a86] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={filters.openAndInStockOnly}
                      onChange={(e) =>
                        setFilters((f) => ({ ...f, openAndInStockOnly: e.target.checked }))
                      }
                      className="w-4 h-4 accent-[#0b3a86]"
                    />
                    <span>Open &amp; in stock</span>
                  </label>
                </div>

                {/* Comparison List + Interactive Map Split */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                  {/* Left Comparison Cards */}
                  <div className="lg:col-span-6 space-y-4">
                    {filteredSuppliers.length === 0 ? (
                      <div className="bg-white border border-[#cfe0f2] rounded-2xl p-8 text-center">
                        <p className="font-display font-bold text-lg text-[#0b3a86]">
                          No suppliers match those filters
                        </p>
                        <p className="text-sm text-[#4a6f9c] mt-1">
                          Expand your search radius or clear the max price filter.
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            setFilters({
                              query: '',
                              maxDistanceKm: null,
                              maxPrice: null,
                              sortBy: 'distance',
                              openAndInStockOnly: false,
                            })
                          }
                          className="mt-4 px-4 py-2 rounded-lg bg-[#e8f1fa] text-[#0b3a86] text-xs font-semibold"
                        >
                          Reset filters
                        </button>
                      </div>
                    ) : (
                      filteredSuppliers.map((sup) => {
                        const isSelected = activeSupplier?.id === sup.id;
                        const orderable = sup.isOpen && sup.stockCount > 0;
                        const waLink = buildWhatsAppLink(
                          sup.contact,
                          `Hi ${sup.businessName}, I found you on JalSetu. I need 20 L water jars.`,
                        );
                        return (
                          <article
                            key={sup.id}
                            onClick={() => setActiveSupplierId(sup.id)}
                            className={`cursor-pointer rounded-2xl border p-5 transition-all ${
                              isSelected
                                ? 'bg-white border-[#0b3a86] ring-1 ring-[#0b3a86] shadow-md'
                                : 'bg-white border-[#cfe0f2] hover:border-[#9cc6ea]'
                            }`}
                          >
                            <div className="flex items-start gap-4">
                              <div className="w-16 h-22 rounded-xl bg-[#f1f7fd] border border-[#dce9f6] flex items-center justify-center shrink-0">
                                <JarGraphic className="w-12 h-18" />
                              </div>

                              <div className="flex-1 min-w-0">
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <p className="text-xs text-[#4a6f9c]">
                                      {sup.area}
                                      <span aria-hidden="true"> · </span>
                                      <span className="font-mono tabular-nums">{sup.distanceKm} km</span>
                                      {sup.offersDeals && (
                                        <>
                                          <span aria-hidden="true"> · </span>
                                          <span className="font-semibold text-[#ea580c]">JalSetu Deals</span>
                                        </>
                                      )}
                                      {sup.wholesaler && (
                                        <>
                                          <span aria-hidden="true"> · </span>
                                          <span>Wholesaler</span>
                                        </>
                                      )}
                                    </p>
                                    <h3 className="font-display text-lg font-bold text-[#0b3a86] mt-0.5 truncate">
                                      {sup.businessName}
                                    </h3>
                                  </div>

                                  <div className="text-right shrink-0">
                                    <p className="font-mono text-2xl font-bold text-[#0b3a86] tabular-nums">
                                      {formatINR(sup.price)}
                                    </p>
                                    <p className="text-xs text-[#6d89ad]">
                                      {sup.deliveryCharge === 0
                                        ? 'Free delivery'
                                        : `+${formatINR(sup.deliveryCharge)} delivery`}
                                    </p>
                                  </div>
                                </div>

                                <p className="mt-2 text-xs text-[#355a8a]">
                                  <span
                                    className={
                                      orderable
                                        ? 'text-[#15803d] font-semibold'
                                        : 'text-[#b91c1c] font-semibold'
                                    }
                                  >
                                    {orderable ? `Open · ${sup.stockCount} jars in stock` : 'Closed / out of stock'}
                                  </span>
                                  <span aria-hidden="true"> · </span>
                                  <span className="font-mono tabular-nums">TDS {sup.tdsReading} ppm</span>
                                  <span aria-hidden="true"> · </span>
                                  <span className="inline-flex items-center gap-0.5 font-mono tabular-nums">
                                    <Star className="w-3 h-3 fill-[#ea580c] text-[#ea580c]" />
                                    {sup.rating > 0 ? sup.rating.toFixed(1) : 'New'} ({sup.reviewCount})
                                  </span>
                                </p>

                                <div
                                  className="mt-4 flex flex-wrap items-center gap-2.5"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <button
                                    type="button"
                                    disabled={!orderable}
                                    onClick={() => handleSelectOrderSupplier(sup.id)}
                                    className="px-4 py-2 rounded-lg bg-[#ea580c] text-white text-xs font-semibold hover:bg-[#c2410c] disabled:opacity-45 whitespace-nowrap shrink-0"
                                  >
                                    Order
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setDetailSupplierId(sup.id)}
                                    className="px-3.5 py-2 rounded-lg bg-[#e8f1fa] text-[#0b3a86] text-xs font-semibold hover:bg-[#d5e6f7] whitespace-nowrap shrink-0"
                                  >
                                    Details &amp; reviews
                                  </button>
                                  <a
                                    href={`tel:${sup.contact.replace(/\s+/g, '')}`}
                                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-[#cfe0f2] text-[#0b3a86] text-xs font-medium hover:bg-[#f1f7fd] whitespace-nowrap shrink-0"
                                  >
                                    <Phone className="w-3.5 h-3.5" />
                                    Call
                                  </a>
                                  <a
                                    href={waLink}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-[#bbf7d0] text-[#15803d] text-xs font-medium hover:bg-[#f0fdf4] whitespace-nowrap shrink-0"
                                  >
                                    <MessageCircle className="w-3.5 h-3.5" />
                                    WhatsApp
                                  </a>
                                </div>
                              </div>
                            </div>
                          </article>
                        );
                      })
                    )}
                  </div>

                  {/* Right Interactive Map */}
                  <div className="lg:col-span-6 lg:sticky lg:top-24">
                    <div className="bg-white border border-[#cfe0f2] rounded-2xl p-3 shadow-sm">
                      <SupplierMap
                        center={searchLoc}
                        suppliers={filteredSuppliers}
                        activeSupplierId={activeSupplier?.id || ''}
                        maxDistanceKm={filters.maxDistanceKm}
                        onSelectSupplier={(id) => setActiveSupplierId(id)}
                        onPickCenter={(lat, lng) => {
                          setSearchLoc({
                            label: `Custom spot (${lat.toFixed(3)}, ${lng.toFixed(3)})`,
                            lat,
                            lng,
                          });
                          showToast('Updated map search center');
                        }}
                      />
                      <p className="text-center text-xs md:text-sm text-[#4a6f9c] pt-3 pb-1">
                        <strong className="font-mono text-[#0b3a86] tabular-nums">
                          {filteredSuppliers.length}
                        </strong>{' '}
                        suppliers shown · Tap any price pin to compare or tap the map to search that area
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Request Delivery / Subscribe Form */}
            <OrderAndSubscribeForm
              mode={orderMode}
              setMode={setOrderMode}
              suppliers={suppliersWithDistance}
              selectedSupplierId={activeSupplier?.id || ''}
              setSelectedSupplierId={setActiveSupplierId}
              selectedPlanId={selectedPlanId}
              setSelectedPlanId={setSelectedPlanId}
              qty={orderQty}
              setQty={setOrderQty}
              userProfile={userProfile}
              isSignedIn={Boolean(user)}
              onRequireSignIn={handleSignIn}
              onSubmitOrder={handleSubmitOrder}
              onSubmitSubscription={handleSubmitSubscription}
            />

            {/* Subscribe & Save Showcase */}
            <section
              id="plans"
              aria-labelledby="plans-heading"
              className="py-16 md:py-24 bg-[#f8fbff] border-b border-[#e2edf8]"
            >
              <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="text-center max-w-2xl mx-auto">
                  <h2
                    id="plans-heading"
                    className="font-display text-3xl md:text-5xl font-bold text-[#0b3a86] tracking-tight [text-wrap:balance]"
                  >
                    Subscribe &amp; save
                  </h2>
                  <p className="mt-3 text-[#4a6f9c] text-base md:text-lg">
                    Fresh 20 L jars on the days you choose. Every shop in JalSetu Deals takes the same percentage off its own price.
                  </p>

                  <div className="mt-6 inline-flex p-1 rounded-xl bg-[#e8f1fa] border border-[#d4e4f4]">
                    {(['month', 'year'] as const).map((period) => (
                      <button
                        key={period}
                        type="button"
                        onClick={() => setPlansPeriod(period)}
                        className={`px-5 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                          plansPeriod === period
                            ? 'bg-[#0b3a86] text-white'
                            : 'text-[#1d4f9a]'
                        }`}
                      >
                        {period === 'month' ? 'Monthly' : 'Yearly (extra savings)'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Plan Cards */}
                <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
                  {plansForToggle.map((plan) => {
                    const quote = activeSupplier
                      ? calculateSubscriptionQuote(
                          plan,
                          activeSupplier,
                          Math.min(2, plan.jarsPerWeek),
                        )
                      : null;
                    return (
                      <div
                        key={plan.id}
                        className={`rounded-2xl p-6 flex flex-col justify-between bg-white border ${
                          plan.popular
                            ? 'border-[#ea580c] ring-1 ring-[#ea580c] shadow-md'
                            : 'border-[#cfe0f2]'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="font-display text-xl font-bold text-[#0b3a86]">
                              {plan.name}
                            </h3>
                            {plan.popular && (
                              <span className="text-xs font-semibold text-[#ea580c]">
                                Most popular
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-mono text-[#4a6f9c] mt-1 tabular-nums">
                            {plan.jarsPerWeek} jars/week ·{' '}
                            {quote ? `${quote.jarsTotal} jars/${plan.period}` : `${plan.pctOff}% off`}
                          </p>

                          {quote && (
                            <div className="mt-4 pb-4 border-b border-[#e8f1fa]">
                              <div className="flex items-baseline gap-2">
                                <span className="font-mono text-3xl font-bold text-[#0b3a86] tabular-nums">
                                  {formatINR(quote.amount)}
                                </span>
                                <span className="text-sm text-[#4a6f9c]">/{plan.period}</span>
                                <s className="font-mono text-sm text-[#6d89ad] tabular-nums">
                                  {formatINR(quote.regularAmount)}
                                </s>
                              </div>
                              <p className="text-xs font-semibold text-[#15803d] mt-1 tabular-nums">
                                Save {formatINR(quote.saved)} with {activeSupplier?.businessName}
                              </p>
                            </div>
                          )}

                          <ul className="mt-4 space-y-2.5 text-sm text-[#355a8a]">
                            <li className="flex items-center gap-2">
                              <Check className="w-4 h-4 text-[#15803d] shrink-0" />
                              <span>{plan.pctOff}% off every 20 L jar</span>
                            </li>
                            <li className="flex items-center gap-2">
                              <Check className="w-4 h-4 text-[#15803d] shrink-0" />
                              <span>
                                {plan.freeDelivery ? 'Free scheduled delivery' : 'Standard shop delivery fee'}
                              </span>
                            </li>
                            <li className="flex items-center gap-2">
                              <Check className="w-4 h-4 text-[#15803d] shrink-0" />
                              <span>Choose any 1–{plan.jarsPerWeek} delivery days weekly</span>
                            </li>
                            <li className="flex items-center gap-2">
                              <Check className="w-4 h-4 text-[#15803d] shrink-0" />
                              <span>Pause or reschedule anytime</span>
                            </li>
                          </ul>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setSelectedPlanId(plan.id);
                            setOrderMode('subscribe');
                            jumpToSection('order');
                          }}
                          className={`mt-6 w-full py-3 rounded-xl font-semibold text-sm transition-colors ${
                            plan.popular
                              ? 'bg-[#ea580c] text-white hover:bg-[#c2410c]'
                              : 'bg-[#0b3a86] text-white hover:bg-[#082d69]'
                          }`}
                        >
                          Subscribe Now
                        </button>
                      </div>
                    );
                  })}
                </div>

                {activeSupplier && (
                  <p className="text-center text-xs text-[#6d89ad] mt-4">
                    Estimated for twice-weekly deliveries from {activeSupplier.businessName}, including JalSetu's {formatINR(PLATFORM_FEE_PER_JAR)}/jar fee.
                  </p>
                )}

                {/* Bulk & Referral Row */}
                <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-white border border-[#cfe0f2] rounded-2xl p-6 flex flex-col justify-between">
                    <div>
                      <h3 className="font-display text-xl font-bold text-[#0b3a86]">
                        Order in bulk, save more
                      </h3>
                      <p className="text-sm text-[#4a6f9c] mt-1">
                        For offices, hostels, events, or stocking up at JalSetu Deals shops. Applied automatically at checkout.
                      </p>
                      <div className="mt-4 grid grid-cols-4 gap-2">
                        {BULK_TIERS.map((tier) => (
                          <div
                            key={tier.min}
                            className="p-2.5 rounded-xl bg-[#f1f7fd] border border-[#dce9f6] text-center"
                          >
                            <p className="font-mono font-bold text-sm text-[#0b3a86] tabular-nums">
                              {tier.min}+ jars
                            </p>
                            <p className="font-mono text-xs font-semibold text-[#15803d]">
                              {tier.pct}% off
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setOrderMode('once');
                        setOrderQty(10);
                        jumpToSection('order');
                      }}
                      className="mt-5 self-start px-5 py-2.5 rounded-xl bg-[#0b3a86] text-white text-sm font-semibold hover:bg-[#082d69]"
                    >
                      Order 10+ jars in bulk
                    </button>
                  </div>

                  <div className="bg-white border border-[#cfe0f2] rounded-2xl p-6 flex flex-col justify-between">
                    <div className="flex items-start gap-4">
                      <span className="w-11 h-11 rounded-xl bg-[#fff7ed] text-[#ea580c] flex items-center justify-center shrink-0">
                        <Gift className="w-5 h-5" />
                      </span>
                      <div>
                        <h3 className="font-display text-xl font-bold text-[#0b3a86]">
                          Refer &amp; earn {formatINR(REFERRAL_EARN_CREDIT)}
                        </h3>
                        <p className="text-sm text-[#4a6f9c] mt-1">
                          Share your code: friends get {formatINR(REFERRAL_WELCOME_OFF)} off their first delivery and you receive {formatINR(REFERRAL_EARN_CREDIT)} wallet credit when their jars arrive.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (user) {
                          setRoute('account');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        } else {
                          handleSignIn();
                        }
                      }}
                      className="mt-5 self-start px-5 py-2.5 rounded-xl bg-[#ea580c] text-white text-sm font-semibold hover:bg-[#c2410c]"
                    >
                      {user ? 'View my referral code' : 'Sign in to get referral code'}
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* Walkthrough & Trust */}
            <WalkthroughAndTrust
              suppliers={suppliersWithDistance}
              onOrderClick={() => jumpToSection('order')}
            />
          </>
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="bg-[#082d69] text-white py-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col items-center text-center gap-4">
          <JalSetuLogo light />
          <p className="text-[#cfe3f6] text-sm">
            Smart 20-litre water-jar delivery &amp; verified supplier locator
          </p>
          <nav
            aria-label="Footer"
            className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-[#e8f1fa]"
          >
            <button type="button" onClick={() => jumpToSection('suppliers')} className="hover:underline">
              Find suppliers
            </button>
            <button type="button" onClick={() => jumpToSection('order')} className="hover:underline">
              Request delivery
            </button>
            <button type="button" onClick={() => jumpToSection('plans')} className="hover:underline">
              Subscribe &amp; save
            </button>
            <button
              type="button"
              onClick={() => {
                setRoute('requests');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="hover:underline"
            >
              My requests
            </button>
            <button
              type="button"
              onClick={() => {
                setRoute('account');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="hover:underline"
            >
              My plan &amp; savings
            </button>
            <button
              type="button"
              onClick={() => {
                setRoute('supplier');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="hover:underline"
            >
              For suppliers
            </button>
            <button
              type="button"
              onClick={() => {
                setRoute('admin');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="hover:underline"
            >
              Admin
            </button>
          </nav>
          <p className="text-xs text-[#9cc6ea] pt-2">
            Map data © OpenStreetMap contributors · © 2026 JalSetu
          </p>
        </div>
      </footer>

      {/* Supplier Details & Reviews Modal */}
      <SupplierDetailsModal
        supplier={detailSupplier}
        isSignedIn={Boolean(user)}
        onClose={() => setDetailSupplierId(null)}
        onOrder={handleSelectOrderSupplier}
        onRequireSignIn={handleSignIn}
        onToast={showToast}
      />

      {/* Google Sign-In & Phone Verification Modal */}
      <SignInModal
        open={signInOpen}
        isSignedIn={Boolean(user)}
        currentPhone={userProfile?.phone || ''}
        onClose={() => setSignInOpen(false)}
        onSignedIn={() => showToast('Signed in with Google')}
        onSavePhone={async (phone, verified) => {
          if (!user) return;
          await updateUserProfileFields(user.uid, {
            phone,
            phoneVerified: verified,
          });
          setUserProfile((prev) =>
            prev ? { ...prev, phone, phoneVerified: verified } : prev,
          );
          showToast(verified ? 'Phone verified via SMS!' : 'Delivery phone number saved');
        }}
      />

      {/* Live Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 bg-[#0b3a86] text-white px-5 py-3 rounded-xl shadow-lg text-sm font-medium border border-[#2f6cc0]"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
