import React, { useEffect, useState } from 'react';
import { Check, Copy, Link2, MessageCircle, Printer, Save, ShieldCheck, Users } from 'lucide-react';
import { DAY_SHORT_NAMES, REFERRAL_EARN_CREDIT, REFERRAL_WELCOME_OFF, formatINR } from '../data/jalsetuData';
import { connectGoogleContacts, getWorkspaceAccessToken } from '../firebase';
import { fetchMyGoogleProfile } from '../services/contactsService';
import {
  getOtpConfigStatus,
  requestServerOtp,
  verifyServerOtp,
  type OtpConfigStatus,
} from '../services/otpService';
import type {
  DeliveryOrder,
  GoogleContactItem,
  SubscriptionPlanRecord,
  SubscriptionStatus,
  UserProfile,
} from '../types';
import { GoogleContactsBookPanel } from './ContactsComponents';

interface AccountViewProps {
  isSignedIn: boolean;
  userProfile: UserProfile | null;
  orders: DeliveryOrder[];
  subscriptions: SubscriptionPlanRecord[];
  onSignIn: () => void;
  onUpdateProfile: (updates: {
    name: string;
    phone: string;
    phoneVerified?: boolean;
    defaultAddress: string;
  }) => Promise<void>;
  onUpdateSubStatus: (subId: string, status: SubscriptionStatus) => Promise<void>;
  onToast: (message: string) => void;
}

export function AccountView({
  isSignedIn,
  userProfile,
  orders,
  subscriptions,
  onSignIn,
  onUpdateProfile,
  onUpdateSubStatus,
  onToast,
}: AccountViewProps) {
  const [name, setName] = useState(userProfile?.name || '');
  const [phone, setPhone] = useState(userProfile?.phone || '');
  const [defaultAddress, setDefaultAddress] = useState(userProfile?.defaultAddress || '');
  const [saving, setSaving] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [otpConfig, setOtpConfig] = useState<OtpConfigStatus>({ configured: false, provider: null });
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpBusy, setOtpBusy] = useState(false);
  const [otpFeedback, setOtpFeedback] = useState('');

  useEffect(() => {
    getOtpConfigStatus().then(setOtpConfig);
  }, []);

  if (!isSignedIn || !userProfile) {
    return (
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
        <h1 className="font-display text-3xl md:text-4xl font-bold text-[#0b3a86]">
          My Plan &amp; Savings
        </h1>
        <p className="mt-3 text-[#4a6f9c] max-w-md mx-auto">
          Sign in with Google to view your loyalty points, wallet balance, active water subscriptions, and invoices.
        </p>
        <button
          type="button"
          onClick={onSignIn}
          className="mt-6 px-6 py-3 rounded-xl bg-[#ea580c] text-white font-semibold text-sm hover:bg-[#c2410c]"
        >
          Sign in with Google
        </button>
      </section>
    );
  }

  const totalSavedOrders = orders.reduce((acc, o) => acc + (o.savedAmount || 0), 0);
  const totalSavedSubs = subscriptions.reduce((acc, s) => acc + (s.savedAmount || 0), 0);
  const totalJars = orders
    .filter((o) => o.status !== 'cancelled' && o.status !== 'rejected')
    .reduce((acc, o) => acc + o.qty, 0);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const nextPhone = phone || userProfile.phone;
    const phoneChanged = nextPhone !== userProfile.phone;
    try {
      await onUpdateProfile({
        name: name || userProfile.name,
        phone: nextPhone,
        phoneVerified: phoneChanged ? false : Boolean(userProfile.phoneVerified),
        defaultAddress: defaultAddress || userProfile.defaultAddress,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSendPhoneOtp = async () => {
    const targetPhone = phone || userProfile.phone;
    setOtpFeedback('');
    setOtpBusy(true);
    try {
      const res = await requestServerOtp(targetPhone);
      setPhone(res.phone);
      setOtpSent(true);
      setOtpFeedback(`6-digit code sent to ${res.phone}.`);
    } catch (err) {
      setOtpFeedback(err instanceof Error ? err.message : 'Unable to send OTP.');
    } finally {
      setOtpBusy(false);
    }
  };

  const handleConfirmPhoneOtp = async () => {
    const targetPhone = phone || userProfile.phone;
    setOtpFeedback('');
    setOtpBusy(true);
    try {
      const res = await verifyServerOtp(targetPhone, otpCode.trim());
      await onUpdateProfile({
        name: name || userProfile.name,
        phone: res.phone,
        phoneVerified: true,
        defaultAddress: defaultAddress || userProfile.defaultAddress,
      });
      setOtpSent(false);
      setOtpCode('');
      setOtpFeedback('Mobile number verified via SMS.');
    } catch (err) {
      setOtpFeedback(err instanceof Error ? err.message : 'Invalid code.');
    } finally {
      setOtpBusy(false);
    }
  };

  const shareOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  const shareUrl = `${shareOrigin}/?ref=${encodeURIComponent(userProfile.referralCode)}`;

  const handleCopyReferral = () => {
    navigator.clipboard?.writeText(userProfile.referralCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleCopyShareLink = () => {
    navigator.clipboard?.writeText(shareUrl);
    setCopiedLink(true);
    onToast('Copied shareable friend link!');
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleImportGoogleProfile = async () => {
    try {
      const tok = getWorkspaceAccessToken() || (await connectGoogleContacts());
      const prof = await fetchMyGoogleProfile(tok);
      if (prof.displayName) setName(prof.displayName);
      if (prof.phone) setPhone(prof.phone);
      if (prof.address) setDefaultAddress(prof.address);
      onToast(
        prof.phone || prof.address
          ? 'Imported details from your Google Profile'
          : 'Connected Google Profile (no phone or address saved on profile)',
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to import Google Profile.');
    }
  };

  const handleUseContactForDelivery = (contact: GoogleContactItem) => {
    if (contact.displayName) setName(contact.displayName);
    if (contact.phone) setPhone(contact.phone);
    if (contact.address) setDefaultAddress(contact.address);
    onToast(`Loaded ${contact.displayName} into delivery details — click Save details to apply`);
  };

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 space-y-10">
      <div>
        <h1 className="font-display text-3xl md:text-4xl font-bold text-[#0b3a86] tracking-tight">
          My Plan &amp; Savings
        </h1>
        <p className="text-[#4a6f9c] mt-1">
          Subscriptions, wallet balance, loyalty rewards, and delivery receipts for {userProfile.email}.
        </p>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#cfe0f2] rounded-2xl p-5">
          <p className="text-xs font-medium text-[#6d89ad]">Total Saved</p>
          <p className="font-mono text-2xl md:text-3xl font-bold text-[#15803d] tabular-nums mt-1">
            {formatINR(totalSavedOrders + totalSavedSubs)}
          </p>
        </div>
        <div className="bg-white border border-[#cfe0f2] rounded-2xl p-5">
          <p className="text-xs font-medium text-[#6d89ad]">Loyalty Points</p>
          <p className="font-mono text-2xl md:text-3xl font-bold text-[#0b3a86] tabular-nums mt-1">
            {userProfile.points} pts
          </p>
        </div>
        <div className="bg-white border border-[#cfe0f2] rounded-2xl p-5">
          <p className="text-xs font-medium text-[#6d89ad]">Wallet Credit</p>
          <p className="font-mono text-2xl md:text-3xl font-bold text-[#0b3a86] tabular-nums mt-1">
            {formatINR(userProfile.walletBalance)}
          </p>
        </div>
        <div className="bg-white border border-[#cfe0f2] rounded-2xl p-5">
          <p className="text-xs font-medium text-[#6d89ad]">20 L Jars Ordered</p>
          <p className="font-mono text-2xl md:text-3xl font-bold text-[#0b3a86] tabular-nums mt-1">
            {totalJars}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Profile & Referral */}
        <div className="lg:col-span-5 space-y-6">
          <form
            onSubmit={handleSaveProfile}
            className="bg-white border border-[#cfe0f2] rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-xl font-bold text-[#0b3a86]">
                Saved Delivery Details
              </h2>
              <button
                type="button"
                onClick={handleImportGoogleProfile}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563eb] hover:text-[#0b3a86]"
              >
                <Users className="w-3.5 h-3.5" />
                Fill from Google
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#4a6f9c] mb-1">Full name</label>
              <input
                type="text"
                value={name || userProfile.name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#cfe0f2] bg-[#f8fbff] text-sm"
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-[#4a6f9c]">Phone number</label>
                {userProfile.phone && (
                  <span
                    className={`text-xs font-semibold ${
                      userProfile.phoneVerified ? 'text-[#15803d]' : 'text-[#6d89ad]'
                    }`}
                  >
                    {userProfile.phoneVerified ? 'SMS verified' : 'Saved for delivery updates'}
                  </span>
                )}
              </div>
              <div className="flex gap-2">
                <input
                  type="tel"
                  placeholder="+91 98300 00000"
                  value={phone || userProfile.phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border border-[#cfe0f2] bg-[#f8fbff] font-mono text-sm"
                />
                {otpConfig.configured && !userProfile.phoneVerified && (phone || userProfile.phone) && (
                  <button
                    type="button"
                    disabled={otpBusy}
                    onClick={handleSendPhoneOtp}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#ea580c] text-white text-xs font-semibold hover:bg-[#c2410c] whitespace-nowrap shrink-0"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {otpBusy ? 'Sending…' : 'Verify OTP'}
                  </button>
                )}
              </div>
              {otpSent && (
                <div className="mt-2.5 flex gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="6-digit OTP"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/[^\d]/g, ''))}
                    className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-[#cfe0f2] bg-white font-mono text-sm"
                  />
                  <button
                    type="button"
                    disabled={otpBusy}
                    onClick={handleConfirmPhoneOtp}
                    className="px-3.5 py-2 rounded-lg bg-[#15803d] text-white text-xs font-semibold whitespace-nowrap"
                  >
                    Confirm
                  </button>
                </div>
              )}
              {otpFeedback && (
                <p className="mt-1.5 text-xs text-[#1d4f9a]">{otpFeedback}</p>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#4a6f9c] mb-1">Default address</label>
              <textarea
                rows={2}
                placeholder="Flat, building, street, landmark"
                value={defaultAddress || userProfile.defaultAddress}
                onChange={(e) => setDefaultAddress(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#cfe0f2] bg-[#f8fbff] text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0b3a86] text-white text-sm font-semibold hover:bg-[#082d69] disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving…' : 'Save details'}
            </button>
          </form>

          <div className="bg-[#f1f7fd] border border-[#cfe0f2] rounded-2xl p-6 space-y-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0b3a86]">
                Refer &amp; earn {formatINR(REFERRAL_EARN_CREDIT)}
              </h2>
              <p className="text-sm text-[#355a8a] mt-1">
                Share your code or invite link with friends: they get {formatINR(REFERRAL_WELCOME_OFF)} off their first delivery and you earn {formatINR(REFERRAL_EARN_CREDIT)} in wallet credit.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <code className="flex-1 px-4 py-2.5 rounded-xl bg-white border border-[#cfe0f2] font-mono font-bold text-[#0b3a86] tracking-wider">
                {userProfile.referralCode}
              </code>
              <button
                type="button"
                onClick={handleCopyReferral}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#ea580c] text-white text-xs font-semibold hover:bg-[#c2410c] whitespace-nowrap"
              >
                {copiedCode ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copiedCode ? 'Copied' : 'Copy code'}
              </button>
            </div>

            <div className="pt-2 border-t border-[#d4e4f4] space-y-2">
              <p className="text-xs font-semibold text-[#0b3a86]">Shareable friend URL</p>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  aria-label="Shareable friend URL"
                  value={shareUrl}
                  className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-white border border-[#cfe0f2] font-mono text-xs text-[#355a8a] truncate"
                />
                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0b3a86] text-white text-xs font-semibold hover:bg-[#082d69] whitespace-nowrap shrink-0"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Link2 className="w-3.5 h-3.5" />}
                  {copiedLink ? 'Copied' : 'Copy link'}
                </button>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `Order verified 20 L drinking water jars on JalSetu! Use my invite link (${shareUrl}) and code ${userProfile.referralCode} for ₹${REFERRAL_WELCOME_OFF} off.`,
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#15803d] text-white text-xs font-semibold hover:bg-[#166534] whitespace-nowrap shrink-0"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  WhatsApp
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Active Plans & Invoices */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-[#cfe0f2] rounded-2xl p-6">
            <h2 className="font-display text-xl font-bold text-[#0b3a86] mb-4">
              Your Subscriptions
            </h2>
            {subscriptions.length === 0 ? (
              <p className="text-sm text-[#6d89ad]">
                No active subscriptions yet. Choose "Subscribe &amp; save" on the home order section to lock in lower jar prices.
              </p>
            ) : (
              <div className="space-y-4">
                {subscriptions.map((sub) => (
                  <div
                    key={sub.id}
                    className="p-4 rounded-xl border border-[#dce9f6] bg-[#f8fbff]"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="font-display font-bold text-[#0b3a86]">
                          {sub.planName} · {sub.supplierName}
                        </h3>
                        <p className="text-xs font-mono text-[#4a6f9c] mt-1 tabular-nums">
                          {sub.jarsPerWeek} jars/wk · {sub.days.map((d) => DAY_SHORT_NAMES[d]).join(', ')} at {sub.timeSlot}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono font-bold text-[#0b3a86] tabular-nums">
                          {formatINR(sub.totalAmount)}/{sub.period}
                        </p>
                        <p className="text-xs font-semibold text-[#15803d] tabular-nums">
                          Saved {formatINR(sub.savedAmount)}
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#e5eef8]">
                      <span className="text-xs font-semibold uppercase tracking-wide text-[#0b3a86]">
                        Status: {sub.status.replace('_', ' ')}
                      </span>
                      <div className="flex gap-2">
                        {sub.status === 'active' && (
                          <button
                            type="button"
                            onClick={() => onUpdateSubStatus(sub.id, 'paused')}
                            className="px-3 py-1.5 rounded-lg bg-white border border-[#cfe0f2] text-xs font-semibold text-[#0b3a86] hover:bg-[#e8f1fa]"
                          >
                            Pause
                          </button>
                        )}
                        {sub.status === 'paused' && (
                          <button
                            type="button"
                            onClick={() => onUpdateSubStatus(sub.id, 'active')}
                            className="px-3 py-1.5 rounded-lg bg-[#0b3a86] text-white text-xs font-semibold"
                          >
                            Resume
                          </button>
                        )}
                        {sub.status !== 'cancelled' && sub.status !== 'completed' && (
                          <button
                            type="button"
                            onClick={() => onUpdateSubStatus(sub.id, 'cancelled')}
                            className="px-3 py-1.5 rounded-lg border border-[#fecaca] text-xs font-semibold text-[#b91c1c] hover:bg-[#fef2f2]"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-[#cfe0f2] rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-xl font-bold text-[#0b3a86]">
                Recent Invoices
              </h2>
              {orders.length > 0 && (
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563eb] hover:text-[#0b3a86]"
                >
                  <Printer className="w-4 h-4" />
                  Print summary
                </button>
              )}
            </div>
            {orders.length === 0 ? (
              <p className="text-sm text-[#6d89ad]">Invoices appear here once you place an order.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#e5eef8] text-xs text-[#6d89ad]">
                      <th className="py-2 pr-3 font-medium">Date</th>
                      <th className="py-2 pr-3 font-medium">Supplier</th>
                      <th className="py-2 pr-3 font-medium">Jars</th>
                      <th className="py-2 pr-3 font-medium">Total</th>
                      <th className="py-2 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f0f5fb]">
                    {orders.slice(0, 10).map((ord) => (
                      <tr key={ord.id}>
                        <td className="py-2.5 pr-3 font-mono text-xs text-[#4a6f9c] tabular-nums">
                          {ord.createdAt.slice(0, 10)}
                        </td>
                        <td className="py-2.5 pr-3 font-medium text-[#0b3a86]">
                          {ord.supplierName}
                        </td>
                        <td className="py-2.5 pr-3 font-mono tabular-nums">{ord.qty}</td>
                        <td className="py-2.5 pr-3 font-mono font-semibold text-[#0b3a86] tabular-nums">
                          {formatINR(ord.totalAmount)}
                        </td>
                        <td className="py-2.5 text-xs capitalize text-[#355a8a]">
                          {ord.status.replace('_', ' ')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      <GoogleContactsBookPanel
        referralCode={userProfile.referralCode}
        onUseForDelivery={handleUseContactForDelivery}
        onToast={onToast}
      />
    </section>
  );
}
