import React, { useState } from 'react';
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Home,
  Hotel,
  ShieldCheck,
  Store,
  Warehouse,
  X,
} from 'lucide-react';
import type { SupplierWithDistance } from '../types';
import { DeliveryVanIllustration, SupplierInspectionCertificate } from './JalSetuGraphics';

const WALKTHROUGH_STEPS = [
  {
    step: 1,
    title: 'Open JalSetu and choose your area',
    caption: 'Set Beliaghata, Tangra, Salt Lake, or tap any street on the interactive map.',
    image: '/src/assets/images/step_map_search_1796826337573.jpg',
    alt: 'Homeowner checking local water delivery map on a smartphone',
  },
  {
    step: 2,
    title: 'Compare verified suppliers side by side',
    caption: 'Inspect jar price, delivery charge, stock availability, and TDS water readings.',
    image: '/src/assets/images/hero_water_delivery_1796826337045.jpg',
    alt: 'Sealed 20-litre mineral water jars beside a kitchen dispenser',
  },
  {
    step: 3,
    title: 'Every depot is checked by a JalSetu admin',
    caption: 'Field audits verify hygienic bottling, FSSAI records, and clean storage racks.',
    image: '/src/assets/images/step_supplier_check_1796826337982.jpg',
    alt: 'Local water distribution shop undergoing TDS and hygiene inspection',
  },
  {
    step: 4,
    title: 'Request delivery in one tap and track to your door',
    caption: 'Follow status updates from acceptance to dispatch until sealed jars arrive.',
    image: '/src/assets/images/step_doorstep_delivery_1796826338469.jpg',
    alt: 'Delivery partner carrying a sealed 20-litre water jar to an apartment door',
  },
];

const SECTORS = [
  { label: 'Homes', Icon: Home },
  { label: 'Apartments', Icon: Building2 },
  { label: 'Offices', Icon: Warehouse },
  { label: 'Hostels & PGs', Icon: Hotel },
  { label: 'Schools & colleges', Icon: GraduationCap },
  { label: 'Shops & cafés', Icon: Store },
];

export function WalkthroughAndTrust({
  suppliers,
  onOrderClick,
}: {
  suppliers: SupplierWithDistance[];
  onOrderClick: () => void;
}) {
  const [activeSlide, setActiveSlide] = useState(0);
  const [inspectedSupplier, setInspectedSupplier] = useState<SupplierWithDistance | null>(null);

  const verifiedSample = suppliers.filter((s) => s.verified).slice(0, 3);
  const current = WALKTHROUGH_STEPS[activeSlide];

  return (
    <>
      {/* From Map to Doorstep */}
      <section className="py-16 md:py-24 bg-white" aria-labelledby="how-heading">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2
              id="how-heading"
              className="font-display text-3xl md:text-5xl font-bold text-[#0b3a86] tracking-tight [text-wrap:balance]"
            >
              From map to doorstep
            </h2>
            <p className="mt-3 text-[#4a6f9c] text-base md:text-lg">
              Four transparent steps from finding an open local depot to sealed 20 L jars at your door.
            </p>
          </div>

          <div className="relative rounded-2xl overflow-hidden border border-[#cfe0f2] bg-[#f8fbff] shadow-sm">
            <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
              <div className="md:col-span-7 aspect-4/3 md:aspect-auto md:h-[360px] bg-[#dce9f6] overflow-hidden">
                <img
                  src={current.image}
                  alt={current.alt}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="md:col-span-5 p-6 md:p-8 flex flex-col justify-between">
                <div>
                  <span className="font-mono text-xs font-semibold text-[#ea580c] uppercase tracking-wider">
                    Step 0{current.step} of 0{WALKTHROUGH_STEPS.length}
                  </span>
                  <h3 className="font-display text-2xl font-bold text-[#0b3a86] mt-2 leading-snug">
                    {current.title}
                  </h3>
                  <p className="text-[#355a8a] text-base mt-3 leading-relaxed">
                    {current.caption}
                  </p>
                </div>

                <div className="mt-6 pt-5 border-t border-[#e2edf8] flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    {WALKTHROUGH_STEPS.map((s, idx) => (
                      <button
                        key={s.step}
                        type="button"
                        aria-label={`Go to step ${s.step}`}
                        onClick={() => setActiveSlide(idx)}
                        className={`h-2.5 rounded-full transition-all ${
                          idx === activeSlide ? 'w-7 bg-[#0b3a86]' : 'w-2.5 bg-[#bdd3ea]'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="Previous step"
                      onClick={() =>
                        setActiveSlide((prev) => (prev - 1 + WALKTHROUGH_STEPS.length) % WALKTHROUGH_STEPS.length)
                      }
                      className="w-10 h-10 rounded-lg border border-[#cfe0f2] bg-white flex items-center justify-center text-[#0b3a86] hover:bg-[#e8f1fa] transition-colors"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Next step"
                      onClick={() => setActiveSlide((prev) => (prev + 1) % WALKTHROUGH_STEPS.length)}
                      className="w-10 h-10 rounded-lg border border-[#cfe0f2] bg-white flex items-center justify-center text-[#0b3a86] hover:bg-[#e8f1fa] transition-colors"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* We Deliver Sectors */}
      <section className="py-16 md:py-20 bg-[#f8fbff] border-y border-[#e2edf8]" aria-labelledby="deliver-heading">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2
            id="deliver-heading"
            className="font-display text-3xl md:text-5xl font-bold text-[#0b3a86] tracking-tight"
          >
            We deliver everywhere
          </h2>
          <div className="mt-8 mb-10">
            <DeliveryVanIllustration className="w-full max-w-lg mx-auto" />
          </div>
          <ul className="grid grid-cols-2 sm:grid-cols-3 gap-4 md:gap-6 max-w-3xl mx-auto">
            {SECTORS.map(({ label, Icon }) => (
              <li
                key={label}
                className="flex items-center gap-3.5 bg-white border border-[#dce9f6] rounded-xl px-4 py-4 text-left"
              >
                <span className="w-11 h-11 rounded-full bg-[#e8f1fa] text-[#0b3a86] flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </span>
                <span className="font-display font-semibold text-[#0b3a86] text-base">
                  {label}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Verified Suppliers & Inspection Certificates */}
      <section className="py-16 md:py-24 bg-white" aria-labelledby="trust-heading">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <h2
                id="trust-heading"
                className="font-display text-3xl md:text-5xl font-bold text-[#0b3a86] tracking-tight [text-wrap:balance]"
              >
                Verified suppliers &amp; field audits
              </h2>
              <p className="mt-2 text-[#4a6f9c] text-base md:text-lg max-w-2xl">
                Every listed depot undergoes physical inspection, TDS water testing, and FSSAI verification before earning the JalSetu seal.
              </p>
            </div>
            <button
              type="button"
              onClick={onOrderClick}
              className="px-6 py-3 rounded-xl bg-[#ea580c] text-white font-display font-bold text-sm hover:bg-[#c2410c] transition-colors whitespace-nowrap shrink-0 self-start md:self-auto"
            >
              Order from verified shops
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {verifiedSample.map((sup) => (
              <SupplierInspectionCertificate
                key={sup.id}
                supplier={sup}
                onInspect={() => setInspectedSupplier(sup)}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Certificate Zoom Modal */}
      {inspectedSupplier && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#072457]/60 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setInspectedSupplier(null)}
        >
          <div
            className="bg-white rounded-2xl border-4 border-double border-[#9dbbe0] max-w-md w-full p-6 shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Close certificate"
              onClick={() => setInspectedSupplier(null)}
              className="absolute top-3 right-3 w-9 h-9 rounded-lg flex items-center justify-center text-[#4a6f9c] hover:bg-[#e8f1fa]"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-3 border-b border-[#dbe7f3] pb-4 mb-4">
              <div className="w-11 h-11 rounded-full bg-[#0b3a86] text-white flex items-center justify-center shrink-0">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-mono uppercase tracking-wider text-[#4a6f9c]">
                  JalSetu Field Verification Certificate
                </p>
                <h3 className="font-display text-xl font-bold text-[#0b3a86]">
                  {inspectedSupplier.businessName}
                </h3>
              </div>
            </div>

            <dl className="space-y-3 text-sm">
              <div className="flex justify-between">
                <dt className="text-[#6d89ad]">Locality</dt>
                <dd className="font-medium text-[#0f294d]">{inspectedSupplier.area}, {inspectedSupplier.city}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#6d89ad]">Address</dt>
                <dd className="font-medium text-[#0f294d] text-right max-w-[230px]">{inspectedSupplier.address}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#6d89ad]">Measured TDS</dt>
                <dd className="font-mono font-semibold text-[#0b3a86] tabular-nums">{inspectedSupplier.tdsReading} ppm</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#6d89ad]">FSSAI Registration</dt>
                <dd className="font-mono text-[#0f294d] tabular-nums">{inspectedSupplier.fssaiNo || 'Verified'}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#6d89ad]">Last Inspection</dt>
                <dd className="font-mono text-[#0f294d] tabular-nums">{inspectedSupplier.inspectedOn || '2026-12-01'}</dd>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-[#e8f1fa]">
                <dt className="text-[#6d89ad]">Audit Status</dt>
                <dd className="font-mono font-bold text-[#15803d] uppercase tracking-wide">
                  Approved &amp; Active
                </dd>
              </div>
            </dl>
          </div>
        </div>
      )}
    </>
  );
}
