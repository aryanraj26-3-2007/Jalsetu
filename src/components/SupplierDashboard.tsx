import React, { useState } from 'react';
import { Plus, Save, Store } from 'lucide-react';
import { formatINR } from '../data/jalsetuData';
import type {
  DeliveryOrder,
  OrderStatus,
  SubscriptionPlanRecord,
  SubscriptionStatus,
  Supplier,
} from '../types';

interface SupplierDashboardProps {
  isSignedIn: boolean;
  userUid: string | null;
  mySuppliers: Supplier[];
  incomingOrders: DeliveryOrder[];
  incomingSubs: SubscriptionPlanRecord[];
  onSignIn: () => void;
  onRegisterShop: (payload: {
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
  }) => Promise<void>;
  onUpdateShop: (supplierId: string, updates: Partial<Supplier>) => Promise<void>;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  onUpdateSubStatus: (subId: string, status: SubscriptionStatus) => Promise<void>;
}

export function SupplierDashboard({
  isSignedIn,
  mySuppliers,
  incomingOrders,
  incomingSubs,
  onSignIn,
  onRegisterShop,
  onUpdateShop,
  onUpdateOrderStatus,
  onUpdateSubStatus,
}: SupplierDashboardProps) {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [businessName, setBusinessName] = useState('');
  const [area, setArea] = useState('Beliaghata');
  const [serviceArea, setServiceArea] = useState('Beliaghata, Tangra, Phoolbagan');
  const [address, setAddress] = useState('');
  const [contact, setContact] = useState('');
  const [price, setPrice] = useState(40);
  const [deliveryCharge, setDeliveryCharge] = useState(0);
  const [stockCount, setStockCount] = useState(60);
  const [tdsReading, setTdsReading] = useState(68);
  const [wholesaler, setWholesaler] = useState(false);
  const [offersDeals, setOffersDeals] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  const [stockDrafts, setStockDrafts] = useState<Record<string, number>>({});
  const [priceDrafts, setPriceDrafts] = useState<Record<string, number>>({});

  if (!isSignedIn) {
    return (
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
        <h1 className="font-display text-3xl md:text-4xl font-bold text-[#0b3a86]">
          Supplier Dashboard
        </h1>
        <p className="mt-3 text-[#4a6f9c] max-w-md mx-auto">
          Sign in with Google to manage your water-jar depot stock, live pricing, open status, and incoming delivery requests.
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

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (businessName.trim().length < 3 || address.trim().length < 5 || contact.trim().length < 8) {
      setError('Please enter shop name, full address, and contact phone.');
      return;
    }
    setCreating(true);
    try {
      await onRegisterShop({
        businessName,
        area,
        serviceArea,
        address,
        contact,
        lat: 22.5645 + (Math.random() - 0.5) * 0.015,
        lng: 88.3965 + (Math.random() - 0.5) * 0.015,
        price,
        deliveryCharge,
        stockCount,
        wholesaler,
        offersDeals,
        tdsReading,
      });
      setShowCreateForm(false);
      setBusinessName('');
      setAddress('');
      setContact('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register shop.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-bold text-[#0b3a86] tracking-tight">
            Supplier Dashboard
          </h1>
          <p className="text-[#4a6f9c] mt-1">
            Keep your 20 L jar stock fresh and respond to neighborhood delivery requests.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreateForm((v) => !v)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0b3a86] text-white font-semibold text-sm hover:bg-[#082d69] whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          {showCreateForm ? 'Close form' : 'Register new water depot'}
        </button>
      </div>

      {showCreateForm && (
        <form
          onSubmit={handleRegister}
          className="bg-white border border-[#cfe0f2] rounded-2xl p-6 space-y-4 shadow-sm"
        >
          <h2 className="font-display text-xl font-bold text-[#0b3a86]">
            Register Your Local 20 L Water Depot
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#4a6f9c] mb-1">Shop / Depot name</label>
              <input
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="e.g. Shakti Pure Aqua"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#cfe0f2] bg-[#f8fbff] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#4a6f9c] mb-1">Locality</label>
              <input
                type="text"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#cfe0f2] bg-[#f8fbff] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#4a6f9c] mb-1">Contact phone</label>
              <input
                type="tel"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="+91 98300 12345"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#cfe0f2] bg-[#f8fbff] text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#4a6f9c] mb-1">Full shop address</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Building, street, landmark, PIN"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#cfe0f2] bg-[#f8fbff] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#4a6f9c] mb-1">Service area</label>
              <input
                type="text"
                value={serviceArea}
                onChange={(e) => setServiceArea(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#cfe0f2] bg-[#f8fbff] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#4a6f9c] mb-1">Price per 20 L jar (₹)</label>
              <input
                type="number"
                min={10}
                max={300}
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#cfe0f2] bg-[#f8fbff] font-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#4a6f9c] mb-1">Delivery charge (₹)</label>
              <input
                type="number"
                min={0}
                max={150}
                value={deliveryCharge}
                onChange={(e) => setDeliveryCharge(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#cfe0f2] bg-[#f8fbff] font-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#4a6f9c] mb-1">Daily stock (jars)</label>
              <input
                type="number"
                min={0}
                max={2000}
                value={stockCount}
                onChange={(e) => setStockCount(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#cfe0f2] bg-[#f8fbff] font-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#4a6f9c] mb-1">TDS reading (ppm)</label>
              <input
                type="number"
                min={10}
                max={300}
                value={tdsReading}
                onChange={(e) => setTdsReading(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#cfe0f2] bg-[#f8fbff] font-mono text-sm"
              />
            </div>
            <div className="flex items-center gap-6 pt-5">
              <label className="flex items-center gap-2 text-sm text-[#0b3a86]">
                <input
                  type="checkbox"
                  checked={offersDeals}
                  onChange={(e) => setOffersDeals(e.target.checked)}
                  className="w-4 h-4 accent-[#0b3a86]"
                />
                JalSetu Deals
              </label>
              <label className="flex items-center gap-2 text-sm text-[#0b3a86]">
                <input
                  type="checkbox"
                  checked={wholesaler}
                  onChange={(e) => setWholesaler(e.target.checked)}
                  className="w-4 h-4 accent-[#0b3a86]"
                />
                Wholesaler
              </label>
            </div>
          </div>
          {error && <p className="text-sm text-[#b91c1c]">{error}</p>}
          <button
            type="submit"
            disabled={creating}
            className="px-6 py-2.5 rounded-xl bg-[#ea580c] text-white font-semibold text-sm hover:bg-[#c2410c] disabled:opacity-50"
          >
            {creating ? 'Registering…' : 'Publish Depot Listing'}
          </button>
        </form>
      )}

      {/* Managed Shops */}
      <div className="space-y-4">
        <h2 className="font-display text-2xl font-bold text-[#0b3a86]">
          Your Listed Shops ({mySuppliers.length})
        </h2>
        {mySuppliers.length === 0 ? (
          <div className="bg-white border border-[#cfe0f2] rounded-2xl p-8 text-center">
            <Store className="w-9 h-9 text-[#4a6f9c] mx-auto mb-2" />
            <p className="text-sm text-[#4a6f9c]">
              You have not registered a water depot under this account yet. Click "Register new water depot" above to list your shop.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {mySuppliers.map((sup) => {
              const draftStock = stockDrafts[sup.id] ?? sup.stockCount;
              const draftPrice = priceDrafts[sup.id] ?? sup.price;
              return (
                <div
                  key={sup.id}
                  className="bg-white border border-[#cfe0f2] rounded-2xl p-5 space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-display text-lg font-bold text-[#0b3a86]">
                        {sup.businessName}
                      </h3>
                      <p className="text-xs text-[#4a6f9c] mt-0.5">
                        {sup.area} · {sup.verified ? 'Verified by JalSetu' : 'Awaiting admin verification'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onUpdateShop(sup.id, { isOpen: !sup.isOpen })}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                        sup.isOpen
                          ? 'bg-[#dcfce7] text-[#15803d]'
                          : 'bg-[#fee2e2] text-[#b91c1c]'
                      }`}
                    >
                      {sup.isOpen ? 'Shop Open' : 'Shop Closed'}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-[#6d89ad] mb-1">20 L Price (₹)</label>
                      <input
                        type="number"
                        min={10}
                        max={500}
                        value={draftPrice}
                        onChange={(e) =>
                          setPriceDrafts((p) => ({ ...p, [sup.id]: Number(e.target.value) }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[#cfe0f2] bg-[#f8fbff] font-mono text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#6d89ad] mb-1">Jars in stock</label>
                      <input
                        type="number"
                        min={0}
                        max={5000}
                        value={draftStock}
                        onChange={(e) =>
                          setStockDrafts((s) => ({ ...s, [sup.id]: Number(e.target.value) }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[#cfe0f2] bg-[#f8fbff] font-mono text-sm"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <label className="flex items-center gap-2 text-xs font-medium text-[#1d4f9a]">
                      <input
                        type="checkbox"
                        checked={sup.offersDeals}
                        onChange={(e) =>
                          onUpdateShop(sup.id, { offersDeals: e.target.checked })
                        }
                        className="accent-[#0b3a86]"
                      />
                      Participate in JalSetu Deals
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateShop(sup.id, {
                          price: draftPrice,
                          stockCount: draftStock,
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0b3a86] text-white text-xs font-semibold hover:bg-[#082d69]"
                    >
                      <Save className="w-3.5 h-3.5" />
                      Save changes
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Incoming Orders */}
      <div className="space-y-4">
        <h2 className="font-display text-2xl font-bold text-[#0b3a86]">
          Incoming Delivery Requests ({incomingOrders.length})
        </h2>
        {incomingOrders.length === 0 ? (
          <p className="text-sm text-[#6d89ad]">
            No delivery requests assigned to your shops yet.
          </p>
        ) : (
          <div className="space-y-3">
            {incomingOrders.map((ord) => (
              <div
                key={ord.id}
                className="bg-white border border-[#cfe0f2] rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div>
                  <p className="font-display font-bold text-[#0b3a86]">
                    {ord.customerName} · <span className="font-mono">{ord.qty} × 20 L jars</span>
                  </p>
                  <p className="text-sm text-[#355a8a] mt-0.5">
                    {ord.address} · {ord.phone}
                  </p>
                  <p className="text-xs font-mono text-[#6d89ad] mt-1 tabular-nums">
                    {ord.supplierName} · Bill {formatINR(ord.totalAmount)} · Status: {ord.status.replace('_', ' ')}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {ord.status === 'requested' && (
                    <>
                      <button
                        type="button"
                        onClick={() => onUpdateOrderStatus(ord.id, 'accepted')}
                        className="px-4 py-2 rounded-lg bg-[#0b3a86] text-white text-xs font-semibold"
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateOrderStatus(ord.id, 'rejected')}
                        className="px-4 py-2 rounded-lg border border-[#fecaca] text-[#b91c1c] text-xs font-semibold"
                      >
                        Decline
                      </button>
                    </>
                  )}
                  {ord.status === 'accepted' && (
                    <button
                      type="button"
                      onClick={() => onUpdateOrderStatus(ord.id, 'out_for_delivery')}
                      className="px-4 py-2 rounded-lg bg-[#ea580c] text-white text-xs font-semibold"
                    >
                      Mark Out for Delivery
                    </button>
                  )}
                  {ord.status === 'out_for_delivery' && (
                    <button
                      type="button"
                      onClick={() => onUpdateOrderStatus(ord.id, 'delivered')}
                      className="px-4 py-2 rounded-lg bg-[#15803d] text-white text-xs font-semibold"
                    >
                      Mark Delivered
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Incoming Subscriptions */}
      {incomingSubs.length > 0 && (
        <div className="space-y-4">
          <h2 className="font-display text-2xl font-bold text-[#0b3a86]">
            Subscription Requests ({incomingSubs.length})
          </h2>
          <div className="space-y-3">
            {incomingSubs.map((sub) => (
              <div
                key={sub.id}
                className="bg-white border border-[#cfe0f2] rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div>
                  <p className="font-display font-bold text-[#0b3a86]">
                    {sub.customerName} · {sub.planName}
                  </p>
                  <p className="text-xs font-mono text-[#4a6f9c] mt-0.5 tabular-nums">
                    {sub.jarsPerWeek} jars/wk · {formatINR(sub.totalAmount)}/{sub.period} · {sub.status.replace('_', ' ')}
                  </p>
                </div>
                <div className="flex gap-2">
                  {sub.status === 'requested' && (
                    <button
                      type="button"
                      onClick={() => onUpdateSubStatus(sub.id, 'active')}
                      className="px-4 py-2 rounded-lg bg-[#15803d] text-white text-xs font-semibold"
                    >
                      Approve &amp; Activate
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
