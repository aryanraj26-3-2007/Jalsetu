export interface OtpConfigStatus {
  configured: boolean;
  provider: 'twilio' | 'msg91' | null;
}

export async function getOtpConfigStatus(): Promise<OtpConfigStatus> {
  try {
    const res = await fetch('/api/otp/config');
    if (!res.ok) return { configured: false, provider: null };
    return (await res.json()) as OtpConfigStatus;
  } catch {
    return { configured: false, provider: null };
  }
}

export async function requestServerOtp(phone: string): Promise<{ sent: boolean; phone: string }> {
  const res = await fetch('/api/otp/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone }),
  });
  const data = (await res.json()) as { sent?: boolean; phone?: string; error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'Unable to send SMS code.');
  }
  return { sent: Boolean(data.sent), phone: data.phone || phone };
}

export async function verifyServerOtp(
  phone: string,
  code: string,
): Promise<{ verified: boolean; phone: string }> {
  const res = await fetch('/api/otp/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone, code }),
  });
  const data = (await res.json()) as { verified?: boolean; phone?: string; error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'Verification failed.');
  }
  return { verified: Boolean(data.verified), phone: data.phone || phone };
}
