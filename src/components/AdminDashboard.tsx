import React, { useEffect, useState } from 'react';
import { Database, Phone, ShieldCheck } from 'lucide-react';
import { formatINR } from '../data/jalsetuData';
import { getOtpConfigStatus, type OtpConfigStatus } from '../services/otpService';
import type { DeliveryOrder, OrderStatus, Supplier } from '../types';

interface AdminDashboardProps {
  isAdmin: boolean;
  isSignedIn: boolean;
  suppliers: Supplier[];
  allOrders: DeliveryOrder[];
  fromFirestore: boolean;
  onSignIn: () => void;
  onSeedCatalog: () => Promise<void>;
  onVerifySupplier: (supplierId: string, verified: boolean, tdsReading: number) => Promise<void>;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
}

export function AdminDashboard({
  isAdmin,
  isSignedIn,
  suppliers,
  allOrders,
  fromFirestore,
  onSignIn,
  onSeedCatalog,
  onVerifySupplier,
  onUpdateOrderStatus,
}: AdminDashboardProps) {
  const [seeding, setSeeding] = useState(false);
  const [otpConfig, setOtpConfig] = useState<OtpConfigStatus>({ configured: false, provider: null });

  useEffect(() => {
    getOtpConfigStatus().then(setOtpConfig);
  }, []);

  if (!isSignedIn) {
    return (
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
        <h1 className="font-display text-3xl md:text-4xl font-bold text-[#0b3a86]">
          Admin Dashboard
        </h1>
        <p className="mt-3 text-[#4a6f9c] max-w-md mx-auto">
          Sign in with an administrator account to audit suppliers, verify TDS inspections, and monitor orders across JalSetu.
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

  if (!isAdmin) {
    return (
      <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
        <h1 className="font-display text-3xl font-bold text-[#0b3a86]">
          Admin Access Required
        </h1>
        <p className="mt-3 text-[#4a6f9c]">
          This workspace is restricted to verified JalSetu administrators.
        </p>
      </section>
    );
  }

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-bold text-[#0b3a86] tracking-tight">
            Admin Dashboard
          </h1>
          <p className="text-[#4a6f9c] mt-1">
            Audit water-jar suppliers, field inspection records, and platform-wide orders.
          </p>
        </div>
        {!fromFirestore && (
          <button
            type="button"
            disabled={seeding}
            onClick={async () => {
              setSeeding(true);
              try {
                await onSeedCatalog();
              } finally {
                setSeeding(false);
              }
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#ea580c] text-white font-semibold text-sm hover:bg-[#c2410c] disabled:opacity-50 whitespace-nowrap"
          >
            <Database className="w-4 h-4" />
            {seeding ? 'Syncing…' : 'Sync Verified Kolkata Catalog to Firestore'}
          </button>
        )}
      </div>

      {/* SMS Gateway Status for Admin */}
      <div className="bg-white border border-[#cfe0f2] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="w-10 h-10 rounded-xl bg-[#f1f7fd] text-[#0b3a86] flex items-center justify-center shrink-0">
            <Phone className="w-5 h-5" />
          </span>
          <div>
            <h2 className="font-display font-bold text-[#0b3a86] text-base">
              Customer Phone &amp; SMS OTP Gateway
            </h2>
            <p className="text-xs text-[#4a6f9c] mt-0.5">
              {otpConfig.configured
                ? `Active via ${otpConfig.provider?.toUpperCase()} server route (/api/otp/*). Customers can verify mobile numbers with a 6-digit SMS code.`
                : 'SMS provider env vars (Twilio or MSG91) are not set yet. Customers can still save delivery phone numbers via Google Sign-In and checkout.'}
            </p>
          </div>
        </div>
        <span
          className={`text-xs font-mono font-semibold whitespace-nowrap shrink-0 ${
            otpConfig.configured ? 'text-[#15803d]' : 'text-[#b45309]'
          }`}
        >
          {otpConfig.configured ? `${otpConfig.provider?.toUpperCase()} Ready` : 'Callback Mode'}
        </span>
      </div>

      {/* Suppliers Verification Table */}
      <div className="bg-white border border-[#cfe0f2] rounded-2xl p-6">
        <h2 className="font-display text-xl font-bold text-[#0b3a86] mb-4">
          Suppliers &amp; Field Inspections ({suppliers.length})
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#e5eef8] text-xs text-[#6d89ad]">
                <th className="py-2 pr-4 font-medium">Supplier</th>
                <th className="py-2 pr-4 font-medium">Area</th>
                <th className="py-2 pr-4 font-medium">20 L Price</th>
                <th className="py-2 pr-4 font-medium">TDS</th>
                <th className="py-2 pr-4 font-medium">Stock</th>
                <th className="py-2 pr-4 font-medium">Verification</th>
                <th className="py-2 font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f0f5fb]">
              {suppliers.map((sup) => (
                <tr key={sup.id}>
                  <td className="py-3 pr-4 font-semibold text-[#0b3a86]">{sup.businessName}</td>
                  <td className="py-3 pr-4 text-[#355a8a]">{sup.area}</td>
                  <td className="py-3 pr-4 font-mono tabular-nums">{formatINR(sup.price)}</td>
                  <td className="py-3 pr-4 font-mono tabular-nums">{sup.tdsReading} ppm</td>
                  <td className="py-3 pr-4 font-mono tabular-nums">{sup.stockCount}</td>
                  <td className="py-3 pr-4">
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-semibold ${
                        sup.verified ? 'text-[#15803d]' : 'text-[#b45309]'
                      }`}
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      {sup.verified ? 'Verified' : 'Pending'}
                    </span>
                  </td>
                  <td className="py-3">
                    {fromFirestore ? (
                      <button
                        type="button"
                        onClick={() => onVerifySupplier(sup.id, !sup.verified, sup.tdsReading)}
                        className="px-3 py-1.5 rounded-lg bg-[#e8f1fa] text-[#0b3a86] text-xs font-semibold hover:bg-[#d5e6f7] whitespace-nowrap"
                      >
                        {sup.verified ? 'Revoke seal' : 'Approve & verify'}
                      </button>
                    ) : (
                      <span className="text-xs text-[#6d89ad]">Seed first</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Platform Orders */}
      <div className="bg-white border border-[#cfe0f2] rounded-2xl p-6">
        <h2 className="font-display text-xl font-bold text-[#0b3a86] mb-4">
          Recent Platform Orders ({allOrders.length})
        </h2>
        {allOrders.length === 0 ? (
          <p className="text-sm text-[#6d89ad]">No orders recorded in Firestore yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#e5eef8] text-xs text-[#6d89ad]">
                  <th className="py-2 pr-4 font-medium">Customer</th>
                  <th className="py-2 pr-4 font-medium">Phone</th>
                  <th className="py-2 pr-4 font-medium">Supplier</th>
                  <th className="py-2 pr-4 font-medium">Jars</th>
                  <th className="py-2 pr-4 font-medium">Total</th>
                  <th className="py-2 pr-4 font-medium">Status</th>
                  <th className="py-2 font-medium">Update</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0f5fb]">
                {allOrders.map((ord) => (
                  <tr key={ord.id}>
                    <td className="py-3 pr-4 font-medium text-[#0b3a86]">{ord.customerName}</td>
                    <td className="py-3 pr-4 font-mono text-xs text-[#355a8a] tabular-nums">{ord.phone}</td>
                    <td className="py-3 pr-4 text-[#355a8a]">{ord.supplierName}</td>
                    <td className="py-3 pr-4 font-mono tabular-nums">{ord.qty}</td>
                    <td className="py-3 pr-4 font-mono font-semibold tabular-nums">
                      {formatINR(ord.totalAmount)}
                    </td>
                    <td className="py-3 pr-4 text-xs capitalize text-[#355a8a]">
                      {ord.status.replace('_', ' ')}
                    </td>
                    <td className="py-3">
                      <select
                        aria-label={`Change status for ${ord.id}`}
                        value={ord.status}
                        onChange={(e) => onUpdateOrderStatus(ord.id, e.target.value as OrderStatus)}
                        className="px-2.5 py-1.5 rounded-lg border border-[#cfe0f2] bg-[#f8fbff] text-xs"
                      >
                        <option value="requested">Requested</option>
                        <option value="accepted">Accepted</option>
                        <option value="out_for_delivery">Out for delivery</option>
                        <option value="delivered">Delivered</option>
                        <option value="cancelled">Cancelled</option>
                        <option value="rejected">Rejected</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
