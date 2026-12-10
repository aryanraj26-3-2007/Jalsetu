import React, { useEffect, useState } from 'react';
import { Check, Phone, ShieldCheck, X } from 'lucide-react';
import { getWorkspaceAccessToken, signInWithGoogle } from '../firebase';
import { fetchMyGoogleProfile } from '../services/contactsService';
import {
  getOtpConfigStatus,
  requestServerOtp,
  verifyServerOtp,
  type OtpConfigStatus,
} from '../services/otpService';
import { GoogleLogoIcon } from './JalSetuGraphics';

interface SignInModalProps {
  open: boolean;
  isSignedIn: boolean;
  currentPhone: string;
  onClose: () => void;
  onSignedIn: () => void;
  onSavePhone: (phone: string, verified: boolean) => Promise<void>;
}

export function SignInModal({
  open,
  isSignedIn,
  currentPhone,
  onClose,
  onSignedIn,
  onSavePhone,
}: SignInModalProps) {
  const [step, setStep] = useState<'google' | 'phone'>('google');
  const [phoneInput, setPhoneInput] = useState(currentPhone || '');
  const [otpInput, setOtpInput] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [otpConfig, setOtpConfig] = useState<OtpConfigStatus>({
    configured: false,
    provider: null,
  });
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!open) {
      setOtpSent(false);
      setOtpInput('');
      setErrorMsg('');
      setCountdown(0);
      return;
    }
    setStep(isSignedIn ? 'phone' : 'google');
    setPhoneInput(currentPhone || '');
    getOtpConfigStatus().then(setOtpConfig);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, isSignedIn, currentPhone, onClose]);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = window.setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [countdown]);

  if (!open) return null;

  const normalizeE164 = (raw: string): string => {
    const cleaned = raw.replace(/[\s()-]/g, '');
    if (cleaned.startsWith('+')) return cleaned;
    const digits = cleaned.replace(/[^\d]/g, '');
    if (digits.length === 10) return `+91${digits}`;
    return `+${digits}`;
  };

  const handleGoogle = async () => {
    setErrorMsg('');
    setBusy(true);
    try {
      await signInWithGoogle();
      onSignedIn();
      const tok = getWorkspaceAccessToken();
      if (tok && !currentPhone) {
        try {
          const profile = await fetchMyGoogleProfile(tok);
          if (profile.phone) {
            setPhoneInput(profile.phone);
          }
        } catch {
          // Optional autofill; ignore if profile phone is absent
        }
      }
      setStep('phone');
    } catch {
      setErrorMsg('Google sign-in was cancelled or blocked by the browser.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveWithoutOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const e164 = normalizeE164(phoneInput);
    if (!/^\+[1-9]\d{8,14}$/.test(e164)) {
      setErrorMsg('Enter a valid 10-digit mobile number (e.g. +91 98300 00000).');
      return;
    }
    setBusy(true);
    try {
      await onSavePhone(e164, false);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save phone number.');
    } finally {
      setBusy(false);
    }
  };

  const handleSendOtp = async () => {
    setErrorMsg('');
    const e164 = normalizeE164(phoneInput);
    if (!/^\+[1-9]\d{8,14}$/.test(e164)) {
      setErrorMsg('Enter a valid 10-digit mobile number (e.g. +91 98300 00000).');
      return;
    }
    setBusy(true);
    try {
      await requestServerOtp(e164);
      setOtpSent(true);
      setCountdown(60);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to send SMS verification code.');
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const e164 = normalizeE164(phoneInput);
    if (!/^\d{6}$/.test(otpInput.trim())) {
      setErrorMsg('Enter the 6-digit SMS code.');
      return;
    }
    setBusy(true);
    try {
      const res = await verifyServerOtp(e164, otpInput.trim());
      await onSavePhone(res.phone, true);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#072457]/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="signin-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md bg-white rounded-2xl border border-[#cfe0f2] shadow-2xl p-6 md:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign in dialog"
          className="absolute top-4 right-4 w-10 h-10 rounded-lg flex items-center justify-center text-[#4a6f9c] hover:bg-[#e8f1fa]"
        >
          <X className="w-5 h-5" />
        </button>

        {step === 'google' ? (
          <>
            <h2 id="signin-modal-title" className="font-display text-2xl font-bold text-[#0b3a86]">
              Sign in to JalSetu
            </h2>
            <p className="text-sm text-[#4a6f9c] mt-1">
              Sign in with Google to track water-jar deliveries, loyalty rewards, and add your delivery mobile number.
            </p>

            <button
              type="button"
              disabled={busy}
              onClick={handleGoogle}
              className="mt-6 w-full py-3.5 px-5 rounded-xl bg-white border border-[#dadce0] text-[#1f1f1f] font-medium text-sm shadow-xs hover:bg-[#f8f9fa] disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-3"
            >
              <GoogleLogoIcon className="w-5 h-5" />
              <span>{busy ? 'Signing in…' : 'Continue with Google'}</span>
            </button>
          </>
        ) : (
          <>
            <h2 id="signin-modal-title" className="font-display text-2xl font-bold text-[#0b3a86]">
              Add your delivery phone
            </h2>
            <p className="text-sm text-[#4a6f9c] mt-1">
              Suppliers use this number for doorstep delivery updates and callbacks.
            </p>

            {!otpSent ? (
              <form onSubmit={handleSaveWithoutOtp} className="mt-5 space-y-4">
                <div>
                  <label htmlFor="modal-phone" className="block text-xs font-semibold text-[#0b3a86] mb-1.5">
                    Mobile number
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-[#6d89ad] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="modal-phone"
                      type="tel"
                      autoComplete="tel"
                      placeholder="+91 98300 00000"
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-[#cfe0f2] bg-[#f8fbff] font-mono text-sm focus:outline-none focus:border-[#2563eb]"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-2.5">
                  {otpConfig.configured && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleSendOtp}
                      className="w-full py-3 rounded-xl bg-[#ea580c] text-white font-semibold text-sm hover:bg-[#c2410c] disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      {busy ? 'Sending SMS code…' : 'Verify via SMS OTP'}
                    </button>
                  )}

                  <button
                    type="submit"
                    disabled={busy}
                    className={`w-full py-3 rounded-xl font-semibold text-sm transition-colors inline-flex items-center justify-center gap-2 ${
                      otpConfig.configured
                        ? 'bg-[#e8f1fa] text-[#0b3a86] hover:bg-[#d5e6f7]'
                        : 'bg-[#ea580c] text-white hover:bg-[#c2410c]'
                    }`}
                  >
                    <Check className="w-4 h-4" />
                    {busy ? 'Saving…' : 'Save phone number'}
                  </button>

                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full py-2 text-xs font-semibold text-[#6d89ad] hover:text-[#0b3a86]"
                  >
                    Skip for now
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="mt-5 space-y-4">
                <div className="p-3 rounded-xl bg-[#f1f7fd] border border-[#dce9f6] text-xs text-[#1d4f9a] flex items-center justify-between">
                  <span>6-digit code sent to {normalizeE164(phoneInput)}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setOtpSent(false);
                      setOtpInput('');
                    }}
                    className="font-semibold text-[#2563eb] hover:underline"
                  >
                    Edit
                  </button>
                </div>

                <div>
                  <label htmlFor="modal-otp" className="block text-xs font-semibold text-[#0b3a86] mb-1.5">
                    Verification code
                  </label>
                  <input
                    id="modal-otp"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="123456"
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value.replace(/[^\d]/g, ''))}
                    className="w-full px-4 py-3 rounded-xl border border-[#cfe0f2] bg-[#f8fbff] font-mono text-lg tracking-widest text-center focus:outline-none focus:border-[#2563eb]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-3 rounded-xl bg-[#ea580c] text-white font-semibold text-sm hover:bg-[#c2410c] disabled:opacity-50"
                >
                  {busy ? 'Verifying…' : 'Verify & Save Number'}
                </button>

                <div className="text-center">
                  {countdown > 0 ? (
                    <p className="text-xs font-mono text-[#6d89ad] tabular-nums">
                      Resend code in {countdown}s
                    </p>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleSendOtp}
                      className="text-xs font-semibold text-[#2563eb] hover:underline"
                    >
                      Resend code
                    </button>
                  )}
                </div>
              </form>
            )}
          </>
        )}

        {errorMsg && (
          <p
            role="alert"
            className="mt-4 text-xs font-medium text-[#b91c1c] bg-[#fef2f2] border border-[#fecaca] rounded-lg px-3 py-2"
          >
            {errorMsg}
          </p>
        )}
      </div>
    </div>
  );
}
