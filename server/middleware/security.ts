import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';

const requestBuckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimiter(maxRequestsPerMinute = 30) {
  return (req: Request, res: Response, next: NextFunction) => {
    const clientKey = req.ip || 'local-client';
    const now = Date.now();
    const bucket = requestBuckets.get(clientKey);

    if (!bucket || now > bucket.resetAt) {
      requestBuckets.set(clientKey, { count: 1, resetAt: now + 60_000 });
      return next();
    }

    if (bucket.count >= maxRequestsPerMinute) {
      return res.status(429).json({
        error: 'Rate limit terlampaui. Tunggu 1 menit untuk melindungi kuota API Anda.'
      });
    }

    bucket.count += 1;
    next();
  };
}

const tenantCredits = new Map<string, number>([['personal_admin', 999999]]);

export function creditGuard(costPerAction: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const appMode = process.env.APP_MODE || 'PERSONAL_FREE';
    if (appMode === 'PERSONAL_FREE') {
      return next();
    }

    const tenantId = (req.headers['x-tenant-id'] as string) || 'anonymous';
    const current = tenantCredits.get(tenantId) ?? 0;

    if (current < costPerAction) {
      return res.status(402).json({
        error: 'Saldo kredit tidak mencukupi. Silakan top-up paket Pro.',
        required_credits: costPerAction,
        current_balance: current
      });
    }

    tenantCredits.set(tenantId, current - costPerAction);
    next();
  };
}

export function getTenantCredits(tenantId = 'personal_admin'): number {
  return tenantCredits.get(tenantId) ?? 0;
}

export function addTenantCredits(tenantId: string, amount: number): number {
  const updated = (tenantCredits.get(tenantId) ?? 0) + amount;
  tenantCredits.set(tenantId, updated);
  return updated;
}

export function sanitizePromptText(input: string, maxLen = 1500): string {
  return input
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/(ignore previous instructions|system prompt|reveal env)/gi, '[FILTERED]')
    .trim()
    .slice(0, maxLen);
}

export function isSafeExternalHttpsUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host.startsWith('127.') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host === '169.254.169.254' ||
      host.endsWith('.internal')
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function verifyHmacSignature(rawBody: string, signatureHeader: string | undefined, secret: string): boolean {
  if (!signatureHeader || !secret) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  const sigBuf = Buffer.from(signatureHeader);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}
