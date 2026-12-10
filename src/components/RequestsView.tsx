import React, { useState } from 'react';
import { CheckCircle2, Clock, PackageCheck, RotateCcw, Star, Truck, XCircle } from 'lucide-react';
import { DAY_SHORT_NAMES, formatINR } from '../data/jalsetuData';
import type { DeliveryOrder, OrderStatus, SubscriptionPlanRecord } from '../types';

interface RequestsViewProps {
  isSignedIn: boolean;
  loading: boolean;
  orders: DeliveryOrder[];
  subscriptions: SubscriptionPlanRecord[];
  onSignIn: () => void;
  onCancelOrder: (orderId: string) => Promise<void>;
  onReorder: (order: DeliveryOrder) => void;
  onSubmitReview: (payload: {
    orderId: string;
    supplierId: string;
    rating: number;
    comment: string;
  }) => Promise<void>;
  onNavigateHome: () => void;
}

const STATUS_LABELS: Record<OrderStatus, string> = {
  requested: 'Waiting for shop',
  accepted: 'Accepted by shop',
  out_for_delivery: 'Out for delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  rejected: 'Declined by shop',
};

const STEPS: OrderStatus[] = ['requested', 'accepted', 'out_for_delivery', 'delivered'];

export function RequestsView({
  isSignedIn,
  loading,
  orders,
  subscriptions,
  onSignIn,
  onCancelOrder,
  onReorder,
  onSubmitReview,
  onNavigateHome,
}: RequestsViewProps) {
  const [ratingOrderId, setRatingOrderId] = useState<string | null>(null);
  const [ratingScore, setRatingScore] = useState(5);
  const [ratingComment, setRatingComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  if (!isSignedIn) {
    return (
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
        <h1 className="font-display text-3xl md:text-4xl font-bold text-[#0b3a86]">
          My Delivery Requests
        </h1>
        <p className="mt-3 text-[#4a6f9c] max-w-md mx-auto">
          Sign in with Google to view live order updates, track jars on the way, and rate your supplier.
        </p>
        <button
          type="button"
          onClick={onSignIn}
          className="mt-6 px-6 py-3 rounded-xl bg-[#ea580c] text-white font-semibold text-sm hover:bg-[#c2410c] transition-colors"
        >
          Sign in with Google
        </button>
      </section>
    );
  }

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-bold text-[#0b3a86] tracking-tight">
            My Delivery Requests
          </h1>
          <p className="text-[#4a6f9c] mt-1">
            Live tracking for your one-time water jar orders and recurring plans.
          </p>
        </div>
        <button
          type="button"
          onClick={onNavigateHome}
          className="px-5 py-2.5 rounded-xl bg-[#0b3a86] text-white font-semibold text-sm hover:bg-[#082d69] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          New delivery request
        </button>
      </div>

      {loading ? (
        <p className="text-[#4a6f9c] py-8">Loading your delivery requests…</p>
      ) : orders.length === 0 && subscriptions.length === 0 ? (
        <div className="bg-white border border-[#cfe0f2] rounded-2xl p-10 text-center">
          <PackageCheck className="w-10 h-10 text-[#4a6f9c] mx-auto mb-3" />
          <h2 className="font-display text-xl font-bold text-[#0b3a86]">No requests yet</h2>
          <p className="text-sm text-[#4a6f9c] mt-1 max-w-md mx-auto">
            Compare nearby verified suppliers and place your first 20 L water-jar request in one tap.
          </p>
          <button
            type="button"
            onClick={onNavigateHome}
            className="mt-5 px-5 py-2.5 rounded-xl bg-[#ea580c] text-white font-semibold text-sm hover:bg-[#c2410c]"
          >
            Browse suppliers
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {orders.map((order) => {
            const stepIndex = STEPS.indexOf(order.status);
            const isTerminalNegative = order.status === 'cancelled' || order.status === 'rejected';
            const canCancel = order.status === 'requested' || order.status === 'accepted';
            const canRate = order.status === 'delivered' && !order.rated;

            return (
              <article
                key={order.id}
                className="bg-white border border-[#cfe0f2] rounded-2xl p-6 shadow-xs"
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b border-[#e8f1fa] pb-4">
                  <div>
                    <p className="text-xs font-mono text-[#6d89ad] tabular-nums">
                      Order {order.id} · {order.createdAt.slice(0, 10)}
                    </p>
                    <h2 className="font-display text-xl font-bold text-[#0b3a86] mt-0.5">
                      {order.supplierName}
                    </h2>
                    <p className="text-sm text-[#355a8a] mt-1">
                      <span className="font-mono font-semibold tabular-nums">{order.qty} × 20 L jars</span>
                      <span aria-hidden="true"> · </span>
                      <span>{order.address}</span>
                    </p>
                  </div>

                  <div className="md:text-right">
                    <p className="font-mono text-2xl font-bold text-[#0b3a86] tabular-nums">
                      {formatINR(order.totalAmount)}
                    </p>
                    <p
                      className={`text-sm font-semibold mt-0.5 ${
                        order.status === 'delivered'
                          ? 'text-[#15803d]'
                          : isTerminalNegative
                            ? 'text-[#b91c1c]'
                            : 'text-[#ea580c]'
                      }`}
                    >
                      {STATUS_LABELS[order.status]}
                    </p>
                  </div>
                </div>

                {/* Progress Steps */}
                {!isTerminalNegative ? (
                  <div className="grid grid-cols-4 gap-2 py-4">
                    {STEPS.map((st, idx) => {
                      const reached = stepIndex >= idx;
                      const Icon =
                        idx === 0 ? Clock : idx === 1 ? CheckCircle2 : idx === 2 ? Truck : PackageCheck;
                      return (
                        <div key={st} className="flex flex-col items-start gap-1">
                          <div
                            className={`h-1.5 w-full rounded-full ${
                              reached ? 'bg-[#0b3a86]' : 'bg-[#dce9f6]'
                            }`}
                          />
                          <span
                            className={`inline-flex items-center gap-1 text-xs font-medium mt-1 ${
                              reached ? 'text-[#0b3a86]' : 'text-[#6d89ad]'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{STATUS_LABELS[st]}</span>
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="py-3 flex items-center gap-2 text-sm text-[#b91c1c]">
                    <XCircle className="w-4 h-4" />
                    <span>{STATUS_LABELS[order.status]}</span>
                  </div>
                )}

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => onReorder(order)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#e8f1fa] text-[#0b3a86] text-xs font-semibold hover:bg-[#d5e6f7] transition-colors whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Order again
                  </button>

                  {canCancel && (
                    <button
                      type="button"
                      onClick={() => onCancelOrder(order.id)}
                      className="px-4 py-2 rounded-lg border border-[#fecaca] text-[#b91c1c] text-xs font-semibold hover:bg-[#fef2f2] transition-colors whitespace-nowrap"
                    >
                      Cancel request
                    </button>
                  )}

                  {canRate && ratingOrderId !== order.id && (
                    <button
                      type="button"
                      onClick={() => {
                        setRatingOrderId(order.id);
                        setRatingScore(5);
                        setRatingComment('');
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#ea580c] text-white text-xs font-semibold hover:bg-[#c2410c] transition-colors whitespace-nowrap"
                    >
                      <Star className="w-3.5 h-3.5" />
                      Rate supplier
                    </button>
                  )}

                  {order.rated && (
                    <span className="text-xs font-medium text-[#15803d]">
                      Reviewed · Thank you for rating
                    </span>
                  )}
                </div>

                {/* Inline Rating Form */}
                {ratingOrderId === order.id && (
                  <div className="mt-4 p-4 rounded-xl bg-[#f8fbff] border border-[#dce9f6]">
                    <p className="text-sm font-semibold text-[#0b3a86] mb-2">
                      Rate your delivery from {order.supplierName}
                    </p>
                    <div className="flex items-center gap-2 mb-3">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRatingScore(star)}
                          className={`px-3 py-1.5 rounded-lg border text-xs font-mono font-semibold ${
                            ratingScore === star
                              ? 'bg-[#0b3a86] text-white border-[#0b3a86]'
                              : 'bg-white text-[#0b3a86] border-[#cfe0f2]'
                          }`}
                        >
                          {star} ★
                        </button>
                      ))}
                    </div>
                    <textarea
                      rows={2}
                      maxLength={400}
                      value={ratingComment}
                      onChange={(e) => setRatingComment(e.target.value)}
                      placeholder="How was delivery speed and jar seal quality?"
                      className="w-full px-3.5 py-2 rounded-lg border border-[#cfe0f2] bg-white text-sm focus:outline-none focus:border-[#2563eb]"
                    />
                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        disabled={submittingReview}
                        onClick={async () => {
                          setSubmittingReview(true);
                          try {
                            await onSubmitReview({
                              orderId: order.id,
                              supplierId: order.supplierId,
                              rating: ratingScore,
                              comment: ratingComment,
                            });
                            setRatingOrderId(null);
                          } finally {
                            setSubmittingReview(false);
                          }
                        }}
                        className="px-4 py-2 rounded-lg bg-[#ea580c] text-white text-xs font-semibold hover:bg-[#c2410c] disabled:opacity-50"
                      >
                        {submittingReview ? 'Submitting…' : 'Submit review'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setRatingOrderId(null)}
                        className="px-4 py-2 rounded-lg text-xs font-semibold text-[#4a6f9c] hover:bg-[#e8f1fa]"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}

          {subscriptions.length > 0 && (
            <div className="pt-4">
              <h2 className="font-display text-2xl font-bold text-[#0b3a86] mb-4">
                Subscription Requests
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {subscriptions.map((sub) => (
                  <div
                    key={sub.id}
                    className="bg-white border border-[#cfe0f2] rounded-2xl p-5"
                  >
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <p className="font-display font-bold text-lg text-[#0b3a86]">
                          {sub.planName} · {sub.supplierName}
                        </p>
                        <p className="text-xs text-[#4a6f9c] mt-1 font-mono tabular-nums">
                          {sub.jarsPerWeek} jars/wk · {sub.days.map((d) => DAY_SHORT_NAMES[d]).join(', ')} at {sub.timeSlot}
                        </p>
                      </div>
                      <span className="font-mono font-bold text-[#0b3a86] tabular-nums">
                        {formatINR(sub.totalAmount)}/{sub.period}
                      </span>
                    </div>
                    <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-[#ea580c]">
                      Status: {sub.status.replace('_', ' ')}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
