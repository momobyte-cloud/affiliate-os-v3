import { Router } from 'express';
import { z } from 'zod';
import {
  addTenantCredits,
  getTenantCredits,
  isSafeExternalHttpsUrl,
  verifyHmacSignature
} from '../middleware/security.js';
import { updateTelegramCatalog } from './telegramRoutes.js';

export const vaultRouter = Router();

interface StoredLink {
  product_id: string;
  title: string;
  category: string;
  raw_affiliate_url: string;
  cloaked_slug: string;
  valid_clicks: number;
  filtered_bot_clicks: number;
  conversions: number;
  payout_per_conversion: number;
  is_pinned_on_bio: boolean;
  cs_persona_knowledge?: string;
}

const slugRegistry = new Map<string, StoredLink>([
  [
    'serum-ceramide-pro',
    {
      product_id: 'prod_demo_01',
      title: '5X Ceramide Barrier Repair Moisture Gel',
      category: 'Skincare',
      raw_affiliate_url: 'https://shopee.co.id',
      cloaked_slug: 'serum-ceramide-pro',
      valid_clicks: 142,
      filtered_bot_clicks: 19,
      conversions: 11,
      payout_per_conversion: 18500,
      is_pinned_on_bio: true,
      cs_persona_knowledge:
        'Melembapkan skin barrier dalam 3 hari, tekstur gel ringan tidak lengket, aman untuk kulit sensitif & berjerawat, BPOM resmi.'
    }
  ]
]);

const BOT_UA_SIGNATURES = [
  'facebookexternalhit',
  'twitterbot',
  'whatsapp',
  'telegrambot',
  'bytespider',
  'googlebot',
  'bingbot',
  'slackbot'
];

const SyncVaultSchema = z.object({
  products: z.array(
    z.object({
      product_id: z.string(),
      title: z.string(),
      category: z.string(),
      raw_affiliate_url: z.string().url(),
      cloaked_slug: z.string().regex(/^[a-z0-9-]+$/),
      valid_clicks: z.number().int().nonnegative(),
      filtered_bot_clicks: z.number().int().nonnegative(),
      conversions: z.number().int().nonnegative(),
      payout_per_conversion: z.number().nonnegative(),
      is_pinned_on_bio: z.boolean(),
      cs_persona_knowledge: z.string().optional()
    })
  )
});

vaultRouter.post('/api/vault/sync', (req, res) => {
  try {
    const parsed = SyncVaultSchema.parse(req.body);
    for (const item of parsed.products) {
      if (!isSafeExternalHttpsUrl(item.raw_affiliate_url)) {
        return res.status(400).json({
          error: `URL tidak valid atau tidak aman (wajib HTTPS eksternal): ${item.raw_affiliate_url}`
        });
      }
      const existing = slugRegistry.get(item.cloaked_slug);
      slugRegistry.set(item.cloaked_slug, {
        ...item,
        valid_clicks: Math.max(item.valid_clicks, existing?.valid_clicks ?? 0),
        filtered_bot_clicks: Math.max(item.filtered_bot_clicks, existing?.filtered_bot_clicks ?? 0)
      });
    }
    const allItems = Array.from(slugRegistry.values());
    updateTelegramCatalog(allItems);
    res.json({ status: 'SYNCED', items: allItems });
  } catch (err: unknown) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Gagal sinkronisasi Vault' });
  }
});

vaultRouter.get('/api/public/bio', (_req, res) => {
  const pinned = Array.from(slugRegistry.values()).filter((p) => p.is_pinned_on_bio);
  res.json({
    handle: 'creatorforge',
    display_name: 'CreatorForge Official Picks',
    bio_tagline: 'Rekomendasi Produk Teruji & Diskon Eksklusif Hari Ini',
    products: pinned.map((p) => ({
      product_id: p.product_id,
      title: p.title,
      category: p.category,
      cloaked_slug: p.cloaked_slug
    }))
  });
});

vaultRouter.get('/go/:slug', (req, res) => {
  const slug = req.params.slug.toLowerCase().replace(/[^a-z0-9-]/g, '');
  const record = slugRegistry.get(slug);

  if (!record || !isSafeExternalHttpsUrl(record.raw_affiliate_url)) {
    return res.status(404).send('Tautan afiliasi tidak ditemukan atau telah dinonaktifkan.');
  }

  const ua = (req.headers['user-agent'] || '').toLowerCase();
  const isBot = !ua || BOT_UA_SIGNATURES.some((bot) => ua.includes(bot));

  if (isBot) {
    record.filtered_bot_clicks += 1;
  } else {
    record.valid_clicks += 1;
  }

  return res.redirect(302, record.raw_affiliate_url);
});

vaultRouter.get('/api/system/status', (_req, res) => {
  const appMode = (process.env.APP_MODE || 'PERSONAL_FREE') as 'PERSONAL_FREE' | 'SAAS_COMMERCIAL';
  const paidEnabled = process.env.ENABLE_PAID_AI_ENGINES === 'true';
  const hasKey = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'your_gemini_api_key_here');
  const hasTg = Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_BOT_TOKEN !== 'your_botfather_token_here');

  res.json({
    app_mode: appMode,
    paid_ai_enabled: paidEnabled,
    gemini_configured: hasKey,
    telegram_configured: hasTg,
    active_text_model: paidEnabled ? 'gemini-3.8-pro' : 'gemini-3.8-flash (Free Tier)',
    credits_balance: getTenantCredits('personal_admin')
  });
});

vaultRouter.post('/api/webhooks/payment', (req, res) => {
  const secret = process.env.PAYMENT_WEBHOOK_SECRET || '';
  const signature = req.headers['x-webhook-signature'] as string | undefined;
  const rawBody = JSON.stringify(req.body);

  if (!verifyHmacSignature(rawBody, signature, secret)) {
    return res.status(401).json({ error: 'Invalid HMAC signature' });
  }

  const { tenant_id, credits_purchased } = req.body as { tenant_id: string; credits_purchased: number };
  if (!tenant_id || typeof credits_purchased !== 'number' || credits_purchased <= 0) {
    return res.status(400).json({ error: 'Invalid payment payload' });
  }

  const newBalance = addTenantCredits(tenant_id, credits_purchased);
  res.json({ status: 'CREDITED', tenant_id, new_balance: newBalance });
});
