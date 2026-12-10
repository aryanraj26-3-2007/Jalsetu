import React from 'react';
import { ShieldCheck } from 'lucide-react';
import type { Supplier } from '../types';

export function JalSetuLogo({ light = false }: { light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg viewBox="0 0 40 40" width="34" height="34" aria-hidden="true">
        <defs>
          <linearGradient id="jalsetu-drop" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#5aa8f0" />
            <stop offset="1" stopColor="#0b3f8c" />
          </linearGradient>
        </defs>
        <path
          d="M20 3S8 16.5 8 24.5a12 12 0 0 0 24 0C32 16.5 20 3 20 3Z"
          fill="url(#jalsetu-drop)"
        />
        <path
          d="M11 27c4-4 7 4 11 0s7 3 7 3"
          fill="none"
          stroke="#ffffff"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M14.5 21a6 6 0 0 1 4-6"
          fill="none"
          stroke="#ffffff"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.85"
        />
      </svg>
      <span
        className={`font-display text-2xl tracking-tight font-medium ${
          light ? 'text-white' : 'text-[#0b3a86]'
        }`}
      >
        Jal<strong className={light ? 'text-[#9cc6ea]' : 'text-[#2563eb]'}>Setu</strong>
      </span>
    </span>
  );
}

export function JarGraphic({ className = 'w-24 h-32' }: { className?: string }) {
  return (
    <svg viewBox="0 0 180 250" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="jarBodyGrad" x1="0" x2="1">
          <stop offset="0" stopColor="#2f78c4" />
          <stop offset="0.22" stopColor="#89c1ee" />
          <stop offset="0.45" stopColor="#e2f2fd" />
          <stop offset="0.72" stopColor="#7eb6e6" />
          <stop offset="1" stopColor="#1e5ca6" />
        </linearGradient>
        <linearGradient id="jarCapGrad" x1="0" x2="1">
          <stop offset="0" stopColor="#0b3a86" />
          <stop offset="0.5" stopColor="#2a74d0" />
          <stop offset="1" stopColor="#082a63" />
        </linearGradient>
      </defs>
      <ellipse cx="90" cy="236" rx="64" ry="8" fill="#0a2f6e" opacity="0.16" />
      <rect x="74" y="12" width="32" height="18" rx="4" fill="url(#jarCapGrad)" />
      <path
        d="M76 30 L74 44 C70 58 26 62 20 84 L20 212 C20 225 32 232 54 232 L126 232 C148 232 160 225 160 212 L160 84 C154 62 110 58 106 44 L104 30 Z"
        fill="url(#jarBodyGrad)"
      />
      <rect x="26" y="114" width="128" height="46" rx="4" fill="#ffffff" opacity="0.92" />
      <text
        x="90"
        y="134"
        textAnchor="middle"
        fill="#0b3a86"
        fontSize="13"
        fontWeight="700"
        fontFamily="Outfit, sans-serif"
      >
        20 LITRE
      </text>
      <text
        x="90"
        y="150"
        textAnchor="middle"
        fill="#3b6ea8"
        fontSize="9.5"
        fontWeight="600"
        fontFamily="DM Sans, sans-serif"
      >
        SEALED DRINKING WATER
      </text>
      <path d="M20 100 H160 M20 176 H160 M20 198 H160" stroke="#1d5aa4" strokeWidth="1.5" opacity="0.3" />
    </svg>
  );
}

export function DeliveryVanIllustration({ className = 'w-full max-w-md mx-auto' }: { className?: string }) {
  return (
    <svg viewBox="0 0 660 280" className={className} aria-label="Delivery van loaded with 20 litre water jars">
      <defs>
        <linearGradient id="vanBody" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffd84a" />
          <stop offset="0.55" stopColor="#ffc107" />
          <stop offset="1" stopColor="#ea9a00" />
        </linearGradient>
        <linearGradient id="vanWindow" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5d7c99" />
          <stop offset="1" stopColor="#22374d" />
        </linearGradient>
      </defs>
      <ellipse cx="335" cy="252" rx="295" ry="12" fill="#0b2a55" opacity="0.16" />
      <path
        d="M36 56 Q36 32 62 32 L436 32 Q466 32 484 50 L536 112 Q546 122 560 126 L608 136 Q628 140 630 160 L632 214 Q632 226 618 226 L556 226 A50 50 0 0 0 456 226 L204 226 A50 50 0 0 0 104 226 L50 226 Q36 226 36 214 Z"
        fill="url(#vanBody)"
      />
      <rect x="220" y="54" width="184" height="146" rx="8" fill="#0b3a86" opacity="0.09" />
      <g transform="translate(238, 92)">
        <rect x="0" y="24" width="38" height="72" rx="6" fill="#4f97de" />
        <rect x="11" y="14" width="16" height="10" rx="2" fill="#0b3a86" />
        <rect x="48" y="24" width="38" height="72" rx="6" fill="#76b4ea" />
        <rect x="59" y="14" width="16" height="10" rx="2" fill="#0b3a86" />
        <rect x="96" y="24" width="38" height="72" rx="6" fill="#4f97de" />
        <rect x="107" y="14" width="16" height="10" rx="2" fill="#0b3a86" />
      </g>
      <path d="M448 54 L478 54 L524 112 L448 112 Z" fill="url(#vanWindow)" />
      <rect x="78" y="64" width="110" height="58" rx="6" fill="url(#vanWindow)" />
      <text x="92" y="170" fill="#0b3a86" fontSize="22" fontWeight="700" fontFamily="Outfit, sans-serif">
        JalSetu
      </text>
      <text x="92" y="190" fill="#0b3a86" fontSize="11" fontWeight="600" opacity="0.8" fontFamily="DM Sans, sans-serif">
        20 L VERIFIED DELIVERY
      </text>
      <circle cx="154" cy="226" r="42" fill="#1e293b" />
      <circle cx="154" cy="226" r="22" fill="#cbd5e1" />
      <circle cx="506" cy="226" r="42" fill="#1e293b" />
      <circle cx="506" cy="226" r="22" fill="#cbd5e1" />
    </svg>
  );
}

export function SupplierInspectionCertificate({
  supplier,
  onInspect,
}: {
  supplier: Supplier;
  onInspect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onInspect}
      className="group text-left bg-white border border-[#cfe0f2] rounded-xl p-4 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-150 focus-visible:outline-2 focus-visible:outline-[#ea580c]"
    >
      <div className="border-2 border-double border-[#9dbbe0] rounded-lg p-4 bg-gradient-to-b from-[#fbfdff] to-[#f2f7fd]">
        <div className="flex items-center justify-between border-b border-[#dbe7f3] pb-2.5 mb-3">
          <span className="text-[11px] font-mono tracking-wider text-[#4a6f9c] uppercase">
            JalSetu Field Audit
          </span>
          <span
            className={`text-xs font-semibold ${
              supplier.verified ? 'text-[#15803d]' : 'text-[#b45309]'
            }`}
          >
            {supplier.verified ? 'Verified' : 'Pending'}
          </span>
        </div>

        <div className="flex items-start gap-3 mb-3">
          <div className="w-9 h-9 rounded-full bg-[#0b3a86] text-white flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h4 className="font-display font-semibold text-[#0b3a86] text-base leading-tight truncate">
              {supplier.businessName}
            </h4>
            <p className="text-xs text-[#4a6f9c] mt-0.5 truncate">
              {supplier.area}, {supplier.city}
            </p>
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs border-t border-[#e5eef8] pt-3">
          <div>
            <dt className="text-[#6d89ad]">TDS Reading</dt>
            <dd className="font-mono font-semibold text-[#0b3a86] tabular-nums">
              {supplier.tdsReading} ppm
            </dd>
          </div>
          <div>
            <dt className="text-[#6d89ad]">Inspected On</dt>
            <dd className="font-mono font-semibold text-[#0b3a86] tabular-nums">
              {supplier.inspectedOn || 'Scheduled'}
            </dd>
          </div>
          <div className="col-span-2 pt-1">
            <dt className="text-[#6d89ad]">FSSAI Reg. No.</dt>
            <dd className="font-mono text-[#0f294d] tabular-nums">
              {supplier.fssaiNo || 'Verification in progress'}
            </dd>
          </div>
        </dl>
      </div>
      <p className="mt-2.5 text-xs font-medium text-[#2563eb] group-hover:text-[#ea580c] transition-colors">
        Inspect verification certificate →
      </p>
    </button>
  );
}

export function GoogleLogoIcon({ className = 'w-4 h-4 shrink-0' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.22 1.18-3.24 0-5.99-2.19-6.97-5.13H1.03v3.14C3.04 21.17 7.19 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.03 14.04A7.2 7.2 0 0 1 4.65 12c0-.71.13-1.4.38-2.04V6.82H1.03A11.99 11.99 0 0 0 0 12c0 1.94.46 3.77 1.03 5.18l4-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.8 0 3.41.62 4.68 1.84l3.51-3.51C18.07 1.19 15.3 0 12 0 7.19 0 3.04 2.83 1.03 6.82l4 3.14c.98-2.94 3.73-5.21 6.97-5.21Z"
      />
    </svg>
  );
}

