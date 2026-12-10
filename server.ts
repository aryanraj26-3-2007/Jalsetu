import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

// Ephemeral HMAC key if OTP_HMAC_SECRET is not set in env
const OTP_SECRET = process.env.OTP_HMAC_SECRET || crypto.randomBytes(32).toString('hex');
const OTP_TTL_MS = 5 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_ATTEMPTS = 5;

interface OtpChallenge {
  hash: string;
  expiresAt: number;
  lastSentAt: number;
  attempts: number;
}

const otpChallenges = new Map<string, OtpChallenge>();

function getSmsProvider(): 'twilio' | 'msg91' | null {
  if (
    process.env.TWILIO_ACCOUNT_SID &&
    process.env.TWILIO_AUTH_TOKEN &&
    process.env.TWILIO_FROM_NUMBER
  ) {
    return 'twilio';
  }
  if (process.env.MSG91_AUTH_KEY && process.env.MSG91_TEMPLATE_ID) {
    return 'msg91';
  }
  return null;
}

function normalizePhone(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.replace(/[\s()-]/g, '');
  const e164 = cleaned.startsWith('+')
    ? cleaned
    : /^\d{10}$/.test(cleaned)
      ? `+91${cleaned}`
      : `+${cleaned.replace(/[^\d]/g, '')}`;
  if (!/^\+[1-9]\d{8,14}$/.test(e164)) return null;
  return e164;
}

function hashOtp(phone: string, code: string): string {
  return crypto.createHmac('sha256', OTP_SECRET).update(`${phone}:${code}`).digest('hex');
}

async function dispatchSms(phone: string, code: string): Promise<void> {
  const provider = getSmsProvider();

  if (provider === 'twilio') {
    const sid = process.env.TWILIO_ACCOUNT_SID!;
    const token = process.env.TWILIO_AUTH_TOKEN!;
    const from = process.env.TWILIO_FROM_NUMBER!;
    const authHeader = Buffer.from(`${sid}:${token}`).toString('base64');
    const body = new URLSearchParams({
      To: phone,
      From: from,
      Body: `Your JalSetu verification code is ${code}. Valid for 5 minutes.`,
    });

    const resp = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authHeader}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    });
    if (!resp.ok) {
      const text = await resp.text();
      throw new Error(`Twilio SMS dispatch failed (${resp.status}): ${text.slice(0, 200)}`);
    }
    return;
  }

  if (provider === 'msg91') {
    const authKey = process.env.MSG91_AUTH_KEY!;
    const templateId = process.env.MSG91_TEMPLATE_ID!;
    const mobile = phone.replace(/^\+/, '');
    const resp = await fetch(
      `https://control.msg91.com/api/v5/otp?template_id=${encodeURIComponent(templateId)}&mobile=${encodeURIComponent(mobile)}&otp=${encodeURIComponent(code)}`,
      {
        method: 'POST',
        headers: {
          authkey: authKey,
          'Content-Type': 'application/json',
        },
      },
    );
    if (!resp.ok) {
      const text = await resp.text();
      throw new Error(`MSG91 SMS dispatch failed (${resp.status}): ${text.slice(0, 200)}`);
    }
    return;
  }

  throw new Error('SMS provider not configured');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/otp/config', (_req, res) => {
    const provider = getSmsProvider();
    res.json({
      configured: provider !== null,
      provider,
    });
  });

  app.post('/api/otp/send', async (req, res) => {
    const phone = normalizePhone(req.body?.phone);
    if (!phone) {
      res.status(400).json({ error: 'Enter a valid mobile number (e.g. +91 98300 00000).' });
      return;
    }

    const provider = getSmsProvider();
    if (!provider) {
      res.status(503).json({
        error:
          'SMS gateway (Twilio or MSG91) is not configured yet in server secrets. You can still save your phone number for delivery updates.',
      });
      return;
    }

    const now = Date.now();
    const existing = otpChallenges.get(phone);
    if (existing && now - existing.lastSentAt < RESEND_COOLDOWN_MS) {
      const waitSec = Math.ceil((RESEND_COOLDOWN_MS - (now - existing.lastSentAt)) / 1000);
      res.status(429).json({
        error: `Please wait ${waitSec}s before requesting another code.`,
      });
      return;
    }

    const code = String(crypto.randomInt(100000, 1000000));
    try {
      await dispatchSms(phone, code);
      otpChallenges.set(phone, {
        hash: hashOtp(phone, code),
        expiresAt: now + OTP_TTL_MS,
        lastSentAt: now,
        attempts: 0,
      });
      res.json({ sent: true, phone, cooldownSeconds: 60 });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to send SMS code.';
      res.status(502).json({ error: msg });
    }
  });

  app.post('/api/otp/verify', (req, res) => {
    const phone = normalizePhone(req.body?.phone);
    const code = typeof req.body?.code === 'string' ? req.body.code.trim() : '';
    if (!phone || !/^\d{6}$/.test(code)) {
      res.status(400).json({ error: 'Enter a valid phone number and 6-digit OTP code.' });
      return;
    }

    const challenge = otpChallenges.get(phone);
    if (!challenge) {
      res.status(400).json({ error: 'No active verification code found. Please request a new code.' });
      return;
    }

    if (Date.now() > challenge.expiresAt) {
      otpChallenges.delete(phone);
      res.status(400).json({ error: 'Verification code expired. Please request a new one.' });
      return;
    }

    if (challenge.attempts >= MAX_ATTEMPTS) {
      otpChallenges.delete(phone);
      res.status(429).json({ error: 'Too many incorrect attempts. Please request a new code.' });
      return;
    }

    challenge.attempts += 1;
    const expected = Buffer.from(challenge.hash, 'hex');
    const actual = Buffer.from(hashOtp(phone, code), 'hex');
    const matched = expected.length === actual.length && crypto.timingSafeEqual(expected, actual);

    if (!matched) {
      res.status(400).json({ error: 'Incorrect verification code. Please check and try again.' });
      return;
    }

    otpChallenges.delete(phone);
    res.json({ verified: true, phone });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`JalSetu server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
