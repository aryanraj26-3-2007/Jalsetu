import React, { useEffect, useState } from 'react';
import { BookmarkPlus, Check, MessageCircle, Phone, ShieldCheck, Star, X } from 'lucide-react';
import { buildWhatsAppLink, formatINR } from '../data/jalsetuData';
import { connectGoogleContacts, getWorkspaceAccessToken } from '../firebase';
import { ContactsAuthError, createGoogleContact } from '../services/contactsService';
import { loadSupplierReviews } from '../services/firestoreService';
import type { SupplierReview, SupplierWithDistance } from '../types';
import { ContactConfirmationModal, type PendingContactMutation } from './ContactsComponents';
import { JarGraphic } from './JalSetuGraphics';

interface SupplierDetailsModalProps {
  supplier: SupplierWithDistance | null;
  isSignedIn: boolean;
  onClose: () => void;
  onOrder: (supplierId: string) => void;
  onRequireSignIn: () => void;
  onToast: (message: string) => void;
}

export function SupplierDetailsModal({
  supplier,
  isSignedIn,
  onClose,
  onOrder,
  onRequireSignIn,
  onToast,
}: SupplierDetailsModalProps) {
  const [reviews, setReviews] = useState<SupplierReview[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [pendingSave, setPendingSave] = useState<PendingContactMutation | null>(null);
  const [savingContact, setSavingContact] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);
  const [contactErr, setContactErr] = useState('');

  useEffect(() => {
    if (!supplier) return;
    setSavedFlag(false);
    setContactErr('');
    setPendingSave(null);
    setLoadingReviews(true);
    loadSupplierReviews(supplier.id)
      .then((res) => setReviews(res))
      .catch(() => setReviews([]))
      .finally(() => setLoadingReviews(false));
  }, [supplier]);

  useEffect(() => {
    if (!supplier) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !pendingSave) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [supplier, pendingSave, onClose]);

  if (!supplier) return null;

  const isOrderable = supplier.isOpen && supplier.stockCount > 0;
  const waHref = buildWhatsAppLink(
    supplier.contact,
    `Hi ${supplier.businessName}, I found you on JalSetu. I need 20 L water jars.`,
  );

  const handleStageSaveContact = async () => {
    setContactErr('');
    if (!isSignedIn) {
      onRequireSignIn();
      return;
    }
    try {
      if (!getWorkspaceAccessToken()) {
        await connectGoogleContacts();
      }
      setPendingSave({
        type: 'create',
        input: {
          givenName: supplier.businessName,
          familyName: '(JalSetu Water)',
          phone: supplier.contact,
          address: `${supplier.address}, ${supplier.city}`,
          organization: 'JalSetu 20L Water Supplier',
          notes: `Verified JalSetu 20L depot · ${formatINR(supplier.price)}/jar · TDS ${supplier.tdsReading} ppm`,
        },
      });
    } catch (err) {
      setContactErr(err instanceof Error ? err.message : 'Unable to connect Google Contacts.');
    }
  };

  const handleConfirmSaveContact = async () => {
    if (!pendingSave?.input) return;
    const tok = getWorkspaceAccessToken();
    if (!tok) {
      setPendingSave(null);
      setContactErr('Google Contacts session expired. Click Save to Contacts again.');
      return;
    }
    setSavingContact(true);
    setContactErr('');
    try {
      await createGoogleContact(tok, pendingSave.input);
      setSavedFlag(true);
      setPendingSave(null);
      onToast(`Saved ${supplier.businessName} to Google Contacts`);
    } catch (err) {
      if (err instanceof ContactsAuthError) {
        setContactErr('Session expired. Please click Save to Contacts again to reconnect.');
      } else {
        setContactErr(err instanceof Error ? err.message : 'Unable to save contact.');
      }
      setPendingSave(null);
    } finally {
      setSavingContact(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#072457]/55 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="supplier-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl border border-[#cfe0f2] shadow-xl p-6 md:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close supplier details"
          className="absolute top-4 right-4 w-10 h-10 rounded-lg flex items-center justify-center text-[#4a6f9c] hover:bg-[#e8f1fa] hover:text-[#0b3a86] transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex flex-col sm:flex-row gap-6 items-start">
          <div className="w-28 h-36 rounded-xl bg-[#f1f7fd] border border-[#dce9f6] flex items-center justify-center shrink-0">
            <JarGraphic className="w-20 h-28" />
          </div>

          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-[#4a6f9c]">
              {supplier.verified ? 'Verified by JalSetu' : 'Pending verification'}
              {supplier.offersDeals && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span className="text-[#ea580c] font-semibold">JalSetu Deals</span>
                </>
              )}
              {supplier.wholesaler && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span>Wholesaler</span>
                </>
              )}
            </p>

            <h2
              id="supplier-modal-title"
              className="font-display text-2xl font-bold text-[#0b3a86] mt-1 leading-tight"
            >
              {supplier.businessName}
            </h2>

            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono text-3xl font-bold text-[#0b3a86] tabular-nums">
                {formatINR(supplier.price)}
              </span>
              <span className="text-sm text-[#4a6f9c]">
                / {supplier.jarSize} jar
                <span aria-hidden="true"> · </span>
                {supplier.deliveryCharge === 0
                  ? 'Free delivery'
                  : `${formatINR(supplier.deliveryCharge)} delivery`}
              </span>
            </div>

            <dl className="mt-4 space-y-2 text-sm text-[#1d4f9a] border-t border-[#e8f1fa] pt-4">
              <div className="flex gap-2">
                <dt className="text-[#6d89ad] w-28 shrink-0">Distance</dt>
                <dd className="font-mono font-medium tabular-nums">
                  {supplier.distanceKm} km from search point
                </dd>
              </div>
              <div className="flex gap-2">
                <dt className="text-[#6d89ad] w-28 shrink-0">Service area</dt>
                <dd>{supplier.serviceArea}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="text-[#6d89ad] w-28 shrink-0">Shop address</dt>
                <dd>{supplier.address}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="text-[#6d89ad] w-28 shrink-0">Water quality</dt>
                <dd className="font-mono tabular-nums">
                  TDS {supplier.tdsReading} ppm
                  {supplier.fssaiNo ? ` · FSSAI ${supplier.fssaiNo}` : ''}
                </dd>
              </div>
              <div className="flex gap-2">
                <dt className="text-[#6d89ad] w-28 shrink-0">Availability</dt>
                <dd>
                  <span className={isOrderable ? 'text-[#15803d] font-semibold' : 'text-[#b91c1c] font-semibold'}>
                    {isOrderable ? `Open (${supplier.stockCount} jars in stock)` : 'Currently closed / out of stock'}
                  </span>
                  {supplier.openSince && supplier.closesAt && (
                    <span className="text-[#6d89ad]">
                      {' '}· {supplier.openSince} – {supplier.closesAt}
                    </span>
                  )}
                </dd>
              </div>
              {supplier.inspectedOn && (
                <div className="flex gap-2">
                  <dt className="text-[#6d89ad] w-28 shrink-0">Field check</dt>
                  <dd className="inline-flex items-center gap-1.5 text-[#15803d]">
                    <ShieldCheck className="w-4 h-4" />
                    Shop inspected on {supplier.inspectedOn}
                  </dd>
                </div>
              )}
            </dl>

            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={!isOrderable}
                onClick={() => onOrder(supplier.id)}
                className="px-5 py-2.5 rounded-lg bg-[#ea580c] text-white font-semibold text-sm hover:bg-[#c2410c] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
              >
                Order from this shop
              </button>
              <a
                href={`tel:${supplier.contact.replace(/\s+/g, '')}`}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#e8f1fa] text-[#0b3a86] font-medium text-sm hover:bg-[#d5e6f7] transition-colors whitespace-nowrap shrink-0"
              >
                <Phone className="w-4 h-4" />
                {supplier.contact}
              </a>
              <a
                href={waHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#15803d] text-white font-medium text-sm hover:bg-[#166534] transition-colors whitespace-nowrap shrink-0"
              >
                <MessageCircle className="w-4 h-4" />
                WhatsApp
              </a>
              <button
                type="button"
                disabled={savedFlag}
                onClick={handleStageSaveContact}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  savedFlag
                    ? 'border-[#bbf7d0] bg-[#f0fdf4] text-[#15803d]'
                    : 'border-[#cfe0f2] bg-white text-[#0b3a86] hover:bg-[#f1f7fd]'
                }`}
              >
                {savedFlag ? <Check className="w-4 h-4" /> : <BookmarkPlus className="w-4 h-4" />}
                {savedFlag ? 'Saved in Contacts' : 'Save to Contacts'}
              </button>
            </div>

            {contactErr && (
              <p role="alert" className="mt-3 text-xs font-medium text-[#b91c1c]">
                {contactErr}
              </p>
            )}
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-[#e8f1fa]">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-lg font-bold text-[#0b3a86]">
              Customer Reviews
            </h3>
            <span className="inline-flex items-center gap-1.5 text-sm font-mono font-semibold text-[#0b3a86] tabular-nums">
              <Star className="w-4 h-4 fill-[#ea580c] text-[#ea580c]" />
              {supplier.rating > 0 ? supplier.rating.toFixed(1) : 'New'}
              <span className="text-[#6d89ad] font-normal">
                ({reviews.length || supplier.reviewCount})
              </span>
            </span>
          </div>

          {loadingReviews ? (
            <p className="text-sm text-[#6d89ad]">Loading customer reviews…</p>
          ) : reviews.length === 0 ? (
            <p className="text-sm text-[#6d89ad]">
              No reviews yet. Customers can rate this supplier after a delivered order.
            </p>
          ) : (
            <ul className="space-y-4">
              {reviews.map((rev) => (
                <li key={rev.id} className="pb-4 border-b border-[#f0f5fb] last:border-b-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="font-semibold text-[#0b3a86]">{rev.authorName}</span>
                    <span className="font-mono text-xs text-[#6d89ad] tabular-nums">
                      {rev.rating}/5 · {rev.createdAt.slice(0, 10)}
                    </span>
                  </div>
                  {rev.comment && (
                    <p className="text-sm text-[#355a8a] mt-1 leading-relaxed">{rev.comment}</p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <ContactConfirmationModal
        pending={pendingSave}
        busy={savingContact}
        onCancel={() => !savingContact && setPendingSave(null)}
        onConfirm={handleConfirmSaveContact}
      />
    </div>
  );
}
