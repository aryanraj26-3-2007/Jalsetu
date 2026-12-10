import React, { useMemo, useState } from 'react';
import { Check, Lock, Sparkles, Users } from 'lucide-react';
import {
  BULK_TIERS,
  COUPON_CODES,
  DAY_FULL_NAMES,
  DAY_SHORT_NAMES,
  PLATFORM_FEE_PER_JAR,
  REDEEM_POINTS_BLOCK,
  REDEEM_POINTS_VALUE,
  SUBSCRIPTION_PLANS,
  calculateOrderQuote,
  calculateSubscriptionQuote,
  formatINR,
  getBulkPct,
  getNextBulkTier,
} from '../data/jalsetuData';
import type { GoogleContactItem, SupplierWithDistance, UserProfile } from '../types';
import { GoogleContactsPickerModal } from './ContactsComponents';

interface OrderAndSubscribeFormProps {
  mode: 'once' | 'subscribe';
  setMode: (mode: 'once' | 'subscribe') => void;
  suppliers: SupplierWithDistance[];
  selectedSupplierId: string;
  setSelectedSupplierId: (id: string) => void;
  selectedPlanId: string;
  setSelectedPlanId: (id: string) => void;
  qty: number;
  setQty: (qty: number) => void;
  userProfile: UserProfile | null;
  isSignedIn: boolean;
  onRequireSignIn: () => void;
  onSubmitOrder: (payload: {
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
  }) => Promise<void>;
  onSubmitSubscription: (payload: {
    supplier: SupplierWithDistance;
    phone: string;
    address: string;
    planId: string;
    days: number[];
    timeSlot: string;
    instructions: string;
  }) => Promise<void>;
}

export function OrderAndSubscribeForm({
  mode,
  setMode,
  suppliers,
  selectedSupplierId,
  setSelectedSupplierId,
  selectedPlanId,
  setSelectedPlanId,
  qty,
  setQty,
  userProfile,
  isSignedIn,
  onRequireSignIn,
  onSubmitOrder,
  onSubmitSubscription,
}: OrderAndSubscribeFormProps) {
  const openSuppliers = useMemo(
    () => suppliers.filter((s) => s.isOpen && s.stockCount > 0),
    [suppliers],
  );

  const selectedSupplier = useMemo(
    () =>
      openSuppliers.find((s) => s.id === selectedSupplierId) ||
      openSuppliers[0] ||
      null,
    [openSuppliers, selectedSupplierId],
  );

  const [phone, setPhone] = useState(userProfile?.phone || '');
  const [address, setAddress] = useState(userProfile?.defaultAddress || '');
  const [email, setEmail] = useState('');
  const [preferredDate, setPreferredDate] = useState(() => {
    const d = new Date();
    return d.toISOString().slice(0, 10);
  });
  const [preferredTime, setPreferredTime] = useState('09:00');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [couponFeedback, setCouponFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [usePoints, setUsePoints] = useState(false);
  const [useWallet, setUseWallet] = useState(false);

  const [days, setDays] = useState<number[]>([1, 4]);
  const [timeSlot, setTimeSlot] = useState('08:00');
  const [instructions, setInstructions] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickedContactName, setPickedContactName] = useState('');

  const effectivePhone = phone || userProfile?.phone || '';
  const effectiveAddress = address || userProfile?.defaultAddress || '';

  const handlePickContact = (contact: GoogleContactItem) => {
    if (contact.phone) setPhone(contact.phone);
    if (contact.address) setAddress(contact.address);
    if (contact.email && mode === 'once') setEmail(contact.email);
    setPickedContactName(contact.displayName);
  };

  const activePlan = useMemo(
    () =>
      SUBSCRIPTION_PLANS.find((p) => p.id === selectedPlanId) ||
      SUBSCRIPTION_PLANS.find((p) => p.popular) ||
      SUBSCRIPTION_PLANS[0],
    [selectedPlanId],
  );

  const orderQuote = useMemo(() => {
    if (!selectedSupplier) return null;
    return calculateOrderQuote({
      supplier: selectedSupplier,
      qty,
      couponCode: appliedCoupon,
      usePoints,
      availablePoints: userProfile?.points ?? 0,
      useWallet,
      availableWallet: userProfile?.walletBalance ?? 0,
    });
  }, [selectedSupplier, qty, appliedCoupon, usePoints, useWallet, userProfile]);

  const subQuote = useMemo(() => {
    if (!selectedSupplier || !activePlan) return null;
    return calculateSubscriptionQuote(activePlan, selectedSupplier, days.length);
  }, [selectedSupplier, activePlan, days.length]);

  const nextBulk = useMemo(
    () => (selectedSupplier ? getNextBulkTier(qty, selectedSupplier.offersDeals) : null),
    [selectedSupplier, qty],
  );
  const currentBulkPct = selectedSupplier ? getBulkPct(qty, selectedSupplier.offersDeals) : 0;

  const handleApplyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      setAppliedCoupon('');
      setCouponFeedback(null);
      return;
    }
    const found = COUPON_CODES.find((c) => c.code === code);
    if (!found) {
      setAppliedCoupon('');
      setCouponFeedback({
        ok: false,
        msg: 'Code not recognized. Try JAL10, FIRST20, or SUMMER15.',
      });
      return;
    }
    if (found.minQty && qty < found.minQty) {
      setAppliedCoupon('');
      setCouponFeedback({
        ok: false,
        msg: `${found.code} requires at least ${found.minQty} jars.`,
      });
      return;
    }
    setAppliedCoupon(found.code);
    setCouponFeedback({ ok: true, msg: `Applied ${found.code} — ${found.title}` });
  };

  const toggleDay = (dayIndex: number) => {
    const maxDays = activePlan.jarsPerWeek;
    if (days.includes(dayIndex)) {
      if (days.length > 1) {
        setDays(days.filter((d) => d !== dayIndex));
      }
    } else if (days.length < maxDays) {
      setDays([...days, dayIndex].sort((a, b) => a - b));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!isSignedIn) {
      onRequireSignIn();
      return;
    }
    if (!selectedSupplier) {
      setFormError('No supplier with open stock is currently selected.');
      return;
    }
    if (effectivePhone.replace(/[^\d]/g, '').length < 10) {
      setFormError('Please enter a valid 10-digit phone number for delivery updates.');
      return;
    }
    if (effectiveAddress.trim().length < 5) {
      setFormError('Please enter your complete flat, building, and street address.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'once') {
        await onSubmitOrder({
          supplier: selectedSupplier,
          phone: effectivePhone,
          address: effectiveAddress,
          email,
          qty,
          preferredDate,
          preferredTime,
          couponCode: appliedCoupon,
          usePoints,
          useWallet,
        });
      } else {
        await onSubmitSubscription({
          supplier: selectedSupplier,
          phone: effectivePhone,
          address: effectiveAddress,
          planId: activePlan.id,
          days,
          timeSlot,
          instructions,
        });
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to submit request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const subPeriod = activePlan.period;
  const periodPlans = SUBSCRIPTION_PLANS.filter((p) => p.period === subPeriod);

  return (
    <section
      id="order"
      aria-labelledby="order-heading"
      className="py-16 md:py-24 bg-[#0b3a86] text-white"
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2
            id="order-heading"
            className="font-display text-3xl md:text-5xl font-bold tracking-tight text-white [text-wrap:balance]"
          >
            Request delivery in one tap
          </h2>
          <p className="mt-3 text-[#cfe3f6] text-base md:text-lg">
            Compare exact jar charges before confirming. Pay on delivery for one-time orders, or lock in discounted monthly and yearly rates.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="bg-white text-[#0f294d] rounded-2xl border border-[#cfe0f2] shadow-xl p-6 md:p-10"
        >
          {/* Mode Segmented Control */}
          <div className="flex justify-center mb-8">
            <div
              className="inline-flex p-1 rounded-xl bg-[#e8f1fa] border border-[#d4e4f4]"
              role="radiogroup"
              aria-label="Order or subscription mode"
            >
              <button
                type="button"
                role="radio"
                aria-checked={mode === 'once'}
                onClick={() => setMode('once')}
                className={`px-5 py-2.5 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'once'
                    ? 'bg-[#0b3a86] text-white shadow-xs'
                    : 'text-[#1d4f9a] hover:text-[#0b3a86]'
                }`}
              >
                One-time order
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={mode === 'subscribe'}
                onClick={() => setMode('subscribe')}
                className={`px-5 py-2.5 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'subscribe'
                    ? 'bg-[#0b3a86] text-white shadow-xs'
                    : 'text-[#1d4f9a] hover:text-[#0b3a86]'
                }`}
              >
                Subscribe &amp; save
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Form Controls */}
            <div className="lg:col-span-7 space-y-5">
              <div>
                <label htmlFor="rf-supplier" className="block text-sm font-semibold text-[#0b3a86] mb-1.5">
                  Choose verified supplier
                </label>
                <select
                  id="rf-supplier"
                  value={selectedSupplier?.id || ''}
                  onChange={(e) => setSelectedSupplierId(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-[#cfe0f2] bg-[#f8fbff] text-[#0f294d] font-medium focus:outline-none focus:border-[#2563eb]"
                >
                  {openSuppliers.length === 0 ? (
                    <option value="">No supplier currently open with stock</option>
                  ) : (
                    openSuppliers.map((sup) => (
                      <option key={sup.id} value={sup.id}>
                        {sup.businessName} ({sup.area}) · {formatINR(sup.price)}/jar ·{' '}
                        {sup.deliveryCharge === 0 ? 'Free delivery' : `+${formatINR(sup.deliveryCharge)} delivery`} ·{' '}
                        {sup.distanceKm} km
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="text-xs font-medium text-[#4a6f9c]">
                  {pickedContactName
                    ? `Delivering to ${pickedContactName}`
                    : 'Delivery contact details'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (!isSignedIn) {
                      onRequireSignIn();
                    } else {
                      setPickerOpen(true);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563eb] hover:text-[#0b3a86]"
                >
                  <Users className="w-3.5 h-3.5" />
                  Pick recipient from Google Contacts
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="rf-phone" className="block text-sm font-semibold text-[#0b3a86] mb-1.5">
                    Phone for delivery updates
                  </label>
                  <input
                    id="rf-phone"
                    type="tel"
                    placeholder="+91 98300 00000"
                    value={effectivePhone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-[#cfe0f2] bg-[#f8fbff] text-[#0f294d] focus:outline-none focus:border-[#2563eb]"
                  />
                </div>

                <div>
                  <label htmlFor="rf-address" className="block text-sm font-semibold text-[#0b3a86] mb-1.5">
                    Delivery address
                  </label>
                  <input
                    id="rf-address"
                    type="text"
                    placeholder="Flat, building, street, landmark"
                    value={effectiveAddress}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-[#cfe0f2] bg-[#f8fbff] text-[#0f294d] focus:outline-none focus:border-[#2563eb]"
                  />
                </div>
              </div>

              {mode === 'once' ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label htmlFor="rf-qty" className="block text-sm font-semibold text-[#0b3a86] mb-1.5">
                        Number of 20 L jars
                      </label>
                      <select
                        id="rf-qty"
                        value={qty}
                        onChange={(e) => setQty(Number(e.target.value))}
                        className="w-full px-4 py-3 rounded-xl border border-[#cfe0f2] bg-[#f8fbff] font-mono font-semibold text-[#0f294d] focus:outline-none focus:border-[#2563eb]"
                      >
                        {Array.from({ length: 50 }, (_, i) => i + 1).map((n) => (
                          <option key={n} value={n}>
                            {n} {n === 1 ? 'jar' : 'jars'}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="rf-date" className="block text-sm font-semibold text-[#0b3a86] mb-1.5">
                        Preferred date
                      </label>
                      <input
                        id="rf-date"
                        type="date"
                        value={preferredDate}
                        onChange={(e) => setPreferredDate(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-[#cfe0f2] bg-[#f8fbff] text-[#0f294d] focus:outline-none focus:border-[#2563eb]"
                      />
                    </div>

                    <div>
                      <label htmlFor="rf-time" className="block text-sm font-semibold text-[#0b3a86] mb-1.5">
                        Preferred time
                      </label>
                      <input
                        id="rf-time"
                        type="time"
                        value={preferredTime}
                        onChange={(e) => setPreferredTime(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-[#cfe0f2] bg-[#f8fbff] text-[#0f294d] focus:outline-none focus:border-[#2563eb]"
                      />
                    </div>
                  </div>

                  {/* Bulk Discount Progress */}
                  {selectedSupplier?.offersDeals && (
                    <div className="p-4 rounded-xl bg-[#f1f7fd] border border-[#dce9f6]">
                      <div className="flex items-center justify-between gap-2 text-sm mb-2">
                        <span className="font-medium text-[#0b3a86]">
                          {currentBulkPct > 0 ? (
                            <>
                              Bulk discount active: <strong className="font-mono text-[#15803d]">{currentBulkPct}% off</strong>
                            </>
                          ) : (
                            'Bulk savings unlocked from 5+ jars'
                          )}
                        </span>
                        {nextBulk && (
                          <button
                            type="button"
                            onClick={() => setQty(nextBulk.min)}
                            className="text-xs font-semibold text-[#ea580c] hover:underline whitespace-nowrap shrink-0"
                          >
                            Set {nextBulk.min} jars for {nextBulk.pct}% off
                          </button>
                        )}
                      </div>
                      <div className="h-2 rounded-full bg-[#dce9f6] overflow-hidden">
                        <div
                          className="h-full bg-[#0b3a86] transition-all duration-200"
                          style={{ width: `${Math.min(100, (qty / BULK_TIERS[BULK_TIERS.length - 1].min) * 100)}%` }}
                        />
                      </div>
                      <div className="mt-2 flex justify-between text-xs font-mono text-[#4a6f9c] tabular-nums">
                        {BULK_TIERS.map((t) => (
                          <span key={t.min} className={qty >= t.min ? 'text-[#0b3a86] font-bold' : ''}>
                            {t.min}+ ({t.pct}%)
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Coupon & Office Quote */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="rf-coupon" className="block text-sm font-semibold text-[#0b3a86] mb-1.5">
                        Coupon code
                      </label>
                      <div className="flex gap-2">
                        <input
                          id="rf-coupon"
                          type="text"
                          placeholder="JAL10 / FIRST20"
                          value={couponInput}
                          onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                          className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border border-[#cfe0f2] bg-[#f8fbff] font-mono text-sm uppercase focus:outline-none focus:border-[#2563eb]"
                        />
                        <button
                          type="button"
                          onClick={handleApplyCoupon}
                          className="px-4 py-2.5 rounded-xl bg-[#e8f1fa] text-[#0b3a86] font-semibold text-sm hover:bg-[#d5e6f7] transition-colors whitespace-nowrap shrink-0"
                        >
                          Apply
                        </button>
                      </div>
                      {couponFeedback && (
                        <p className={`mt-1.5 text-xs ${couponFeedback.ok ? 'text-[#15803d]' : 'text-[#b91c1c]'}`}>
                          {couponFeedback.msg}
                        </p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="rf-email" className="block text-sm font-semibold text-[#0b3a86] mb-1.5">
                        Office / hostel bulk quote email (optional)
                      </label>
                      <input
                        id="rf-email"
                        type="email"
                        placeholder="ops@company.in"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#cfe0f2] bg-[#f8fbff] text-sm focus:outline-none focus:border-[#2563eb]"
                      />
                    </div>
                  </div>

                  {/* Points & Wallet Toggles */}
                  {userProfile && (userProfile.points >= REDEEM_POINTS_BLOCK || userProfile.walletBalance > 0) && (
                    <div className="space-y-2 pt-1">
                      {userProfile.points >= REDEEM_POINTS_BLOCK && (
                        <label className="flex items-center gap-2.5 text-sm text-[#1d4f9a] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={usePoints}
                            onChange={(e) => setUsePoints(e.target.checked)}
                            className="w-4 h-4 accent-[#0b3a86] rounded"
                          />
                          <span>
                            Redeem loyalty points ({REDEEM_POINTS_BLOCK} pts = {formatINR(REDEEM_POINTS_VALUE)} off · you have{' '}
                            <strong className="font-mono">{userProfile.points}</strong> pts)
                          </span>
                        </label>
                      )}
                      {userProfile.walletBalance > 0 && (
                        <label className="flex items-center gap-2.5 text-sm text-[#1d4f9a] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={useWallet}
                            onChange={(e) => setUseWallet(e.target.checked)}
                            className="w-4 h-4 accent-[#0b3a86] rounded"
                          />
                          <span>
                            Apply JalSetu wallet credit (<strong className="font-mono">{formatINR(userProfile.walletBalance)}</strong> available)
                          </span>
                        </label>
                      )}
                    </div>
                  )}
                </>
              ) : (
                <>
                  {/* Subscription Plan Picker */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-semibold text-[#0b3a86]">Select recurring plan</span>
                      <div className="inline-flex p-0.5 rounded-lg bg-[#e8f1fa]">
                        {(['month', 'year'] as const).map((period) => (
                          <button
                            key={period}
                            type="button"
                            onClick={() => {
                              const matching =
                                SUBSCRIPTION_PLANS.find(
                                  (p) => p.period === period && p.name === activePlan.name,
                                ) || SUBSCRIPTION_PLANS.find((p) => p.period === period);
                              if (matching) setSelectedPlanId(matching.id);
                            }}
                            className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                              subPeriod === period
                                ? 'bg-white text-[#0b3a86] shadow-xs'
                                : 'text-[#4a6f9c]'
                            }`}
                          >
                            {period === 'month' ? 'Monthly' : 'Yearly'}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {periodPlans.map((plan) => {
                        const isSelected = plan.id === activePlan.id;
                        return (
                          <button
                            key={plan.id}
                            type="button"
                            onClick={() => {
                              setSelectedPlanId(plan.id);
                              if (days.length > plan.jarsPerWeek) {
                                setDays(days.slice(0, plan.jarsPerWeek));
                              }
                            }}
                            className={`text-left p-3.5 rounded-xl border transition-all ${
                              isSelected
                                ? 'border-[#0b3a86] bg-[#f1f7fd] ring-1 ring-[#0b3a86]'
                                : 'border-[#d4e4f4] bg-white hover:border-[#9cc6ea]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-display font-bold text-sm text-[#0b3a86]">
                                {plan.name}
                              </span>
                              <span className="font-mono text-xs font-semibold text-[#15803d]">
                                {plan.pctOff}% off
                              </span>
                            </div>
                            <p className="text-xs text-[#4a6f9c] mt-1 font-mono tabular-nums">
                              {plan.jarsPerWeek} jars/wk · {plan.freeDelivery ? 'Free delivery' : 'Standard delivery'}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Delivery Day Picker */}
                  <div>
                    <span className="block text-sm font-semibold text-[#0b3a86] mb-2">
                      Delivery days (up to {activePlan.jarsPerWeek} days/week)
                    </span>
                    <div className="flex flex-wrap gap-2 mb-3">
                      <button
                        type="button"
                        onClick={() => setDays([1])}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                          days.length === 1
                            ? 'bg-[#0b3a86] text-white border-[#0b3a86]'
                            : 'bg-[#f8fbff] text-[#1d4f9a] border-[#cfe0f2]'
                        }`}
                      >
                        Once a week
                      </button>
                      <button
                        type="button"
                        disabled={activePlan.jarsPerWeek < 2}
                        onClick={() => setDays([1, 4])}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                          days.length === 2 && days[0] === 1 && days[1] === 4
                            ? 'bg-[#0b3a86] text-white border-[#0b3a86]'
                            : 'bg-[#f8fbff] text-[#1d4f9a] border-[#cfe0f2]'
                        }`}
                      >
                        Twice a week
                      </button>
                      <button
                        type="button"
                        disabled={activePlan.jarsPerWeek < 3}
                        onClick={() => setDays([1, 3, 5])}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                          days.length >= 3
                            ? 'bg-[#0b3a86] text-white border-[#0b3a86]'
                            : 'bg-[#f8fbff] text-[#1d4f9a] border-[#cfe0f2]'
                        }`}
                      >
                        Mon / Wed / Fri
                      </button>
                    </div>
                    <div className="grid grid-cols-7 gap-1.5" role="group" aria-label="Custom delivery weekdays">
                      {[1, 2, 3, 4, 5, 6, 7].map((d) => {
                        const active = days.includes(d);
                        return (
                          <button
                            key={d}
                            type="button"
                            aria-pressed={active}
                            aria-label={DAY_FULL_NAMES[d]}
                            disabled={!active && days.length >= activePlan.jarsPerWeek}
                            onClick={() => toggleDay(d)}
                            className={`py-2 text-xs font-semibold rounded-lg border transition-colors ${
                              active
                                ? 'bg-[#ea580c] text-white border-[#ea580c]'
                                : 'bg-[#f8fbff] text-[#1d4f9a] border-[#cfe0f2] disabled:opacity-40'
                            }`}
                          >
                            {DAY_SHORT_NAMES[d]}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="sf-slot" className="block text-sm font-semibold text-[#0b3a86] mb-1.5">
                        Preferred time slot
                      </label>
                      <input
                        id="sf-slot"
                        type="time"
                        value={timeSlot}
                        onChange={(e) => setTimeSlot(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl border border-[#cfe0f2] bg-[#f8fbff] text-[#0f294d] focus:outline-none focus:border-[#2563eb]"
                      />
                    </div>
                    <div>
                      <label htmlFor="sf-note" className="block text-sm font-semibold text-[#0b3a86] mb-1.5">
                        Drop-off note (optional)
                      </label>
                      <input
                        id="sf-note"
                        type="text"
                        maxLength={250}
                        placeholder="Leave jars near gate, ring bell"
                        value={instructions}
                        onChange={(e) => setInstructions(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl border border-[#cfe0f2] bg-[#f8fbff] text-[#0f294d] focus:outline-none focus:border-[#2563eb]"
                      />
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Right Live Bill Summary */}
            <div className="lg:col-span-5 bg-[#f8fbff] rounded-2xl border border-[#dce9f6] p-6">
              <h3 className="font-display text-lg font-bold text-[#0b3a86] mb-4">
                {mode === 'once' ? 'Order Summary' : 'Subscription Summary'}
              </h3>

              {mode === 'once' && orderQuote && selectedSupplier ? (
                <div className="space-y-3 text-sm" aria-live="polite">
                  <div className="flex justify-between text-[#355a8a]">
                    <span>
                      {orderQuote.qty} × {formatINR(orderQuote.listPrice)} (20 L jar)
                    </span>
                    <span className="font-mono tabular-nums">{formatINR(orderQuote.jarsSubtotal)}</span>
                  </div>
                  {orderQuote.bulkDiscount > 0 && (
                    <div className="flex justify-between text-[#15803d]">
                      <span>Bulk discount ({orderQuote.bulkPct}%)</span>
                      <span className="font-mono tabular-nums">−{formatINR(orderQuote.bulkDiscount)}</span>
                    </div>
                  )}
                  {orderQuote.couponDiscount > 0 && (
                    <div className="flex justify-between text-[#15803d]">
                      <span>{orderQuote.couponLabel}</span>
                      <span className="font-mono tabular-nums">−{formatINR(orderQuote.couponDiscount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#355a8a]">
                    <span>Delivery charge</span>
                    <span className="font-mono tabular-nums">
                      {orderQuote.deliveryFee === 0 ? 'Free' : formatINR(orderQuote.deliveryFee)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#355a8a]">
                    <span>JalSetu service fee ({formatINR(PLATFORM_FEE_PER_JAR)}/jar)</span>
                    <span className="font-mono tabular-nums">{formatINR(orderQuote.platformFee)}</span>
                  </div>
                  {orderQuote.pointsValue > 0 && (
                    <div className="flex justify-between text-[#15803d]">
                      <span>Loyalty points ({orderQuote.pointsUsed} pts)</span>
                      <span className="font-mono tabular-nums">−{formatINR(orderQuote.pointsValue)}</span>
                    </div>
                  )}
                  {orderQuote.walletUsed > 0 && (
                    <div className="flex justify-between text-[#15803d]">
                      <span>Wallet credit</span>
                      <span className="font-mono tabular-nums">−{formatINR(orderQuote.walletUsed)}</span>
                    </div>
                  )}
                  <div className="border-t border-[#d4e4f4] pt-3 flex justify-between items-baseline">
                    <span className="font-semibold text-[#0b3a86]">Pay on delivery</span>
                    <span className="font-mono text-2xl font-bold text-[#0b3a86] tabular-nums">
                      {formatINR(orderQuote.total)}
                    </span>
                  </div>
                  {orderQuote.saved > 0 && (
                    <p className="text-xs font-semibold text-[#15803d] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      You save {formatINR(orderQuote.saved)} on this order
                    </p>
                  )}
                </div>
              ) : mode === 'subscribe' && subQuote && selectedSupplier ? (
                <div className="space-y-3 text-sm" aria-live="polite">
                  <div className="flex justify-between text-[#355a8a]">
                    <span>
                      {subQuote.jarsTotal} jars × {formatINR(subQuote.jarPrice)}{' '}
                      <s className="text-[#6d89ad]">{formatINR(selectedSupplier.price)}</s>
                    </span>
                    <span className="font-mono tabular-nums">
                      {formatINR(subQuote.jarPrice * subQuote.jarsTotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#355a8a]">
                    <span>{subQuote.deliveriesTotal} scheduled deliveries</span>
                    <span className="font-mono tabular-nums">
                      {subQuote.deliveryChargePerTrip === 0
                        ? 'Free'
                        : formatINR(subQuote.deliveryChargePerTrip * subQuote.deliveriesTotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#355a8a]">
                    <span>JalSetu service fee</span>
                    <span className="font-mono tabular-nums">{formatINR(subQuote.platformFeeTotal)}</span>
                  </div>
                  <div className="border-t border-[#d4e4f4] pt-3 flex justify-between items-baseline">
                    <span className="font-semibold text-[#0b3a86]">
                      Total per {activePlan.period}
                    </span>
                    <span className="font-mono text-2xl font-bold text-[#0b3a86] tabular-nums">
                      {formatINR(subQuote.amount)}
                    </span>
                  </div>
                  <p className="text-xs text-[#4a6f9c]">
                    One-by-one regular cost:{' '}
                    <s className="font-mono tabular-nums">{formatINR(subQuote.regularAmount)}</s>
                  </p>
                  {subQuote.saved > 0 && (
                    <p className="text-xs font-semibold text-[#15803d] flex items-center gap-1.5">
                      <Check className="w-4 h-4" />
                      You save {formatINR(subQuote.saved)} every {activePlan.period} ({activePlan.pctOff}% off jars)
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-sm text-[#6d89ad]">Select an open supplier to view live bill breakdown.</p>
              )}

              {formError && (
                <p role="alert" className="mt-4 text-sm font-medium text-[#b91c1c] bg-[#fef2f2] border border-[#fecaca] rounded-lg px-3 py-2">
                  {formError}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting || !selectedSupplier}
                className="mt-6 w-full py-3.5 px-6 rounded-xl bg-[#ea580c] text-white font-display font-bold text-base hover:bg-[#c2410c] disabled:opacity-50 transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
              >
                {!isSignedIn && <Lock className="w-4 h-4" />}
                {submitting
                  ? 'Submitting request…'
                  : !isSignedIn
                    ? 'Sign in with Google to confirm'
                    : mode === 'once'
                      ? 'Confirm Delivery Request'
                      : 'Request Subscription Plan'}
              </button>

              <p className="mt-3 text-xs text-[#6d89ad] text-center">
                No upfront card payment required for single orders. Track status live in My Requests.
              </p>
            </div>
          </div>
        </form>
      </div>

      <GoogleContactsPickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelectContact={handlePickContact}
      />
    </section>
  );
}
