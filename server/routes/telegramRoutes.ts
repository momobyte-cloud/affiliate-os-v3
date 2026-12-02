import { Router } from 'express';
import { sanitizePromptText } from '../middleware/security.js';
import { getGeminiClient, resolveTextModel } from '../services/geminiEngine.js';

export interface TelegramChatLog {
  log_id: string;
  timestamp: string;
  chat_id: string;
  sender_name: string;
  incoming_text: string;
  bot_reply: string;
  matched_slug?: string;
}

export interface VaultItemRef {
  product_id: string;
  title: string;
  category: string;
  cloaked_slug: string;
  payout_per_conversion: number;
  is_pinned_on_bio: boolean;
  cs_persona_knowledge?: string;
}

export const telegramRouter = Router();

const chatLogs: TelegramChatLog[] = [];
const sessionHistory = new Map<string, Array<{ role: 'user' | 'bot'; text: string }>>();
const rateLimitPerChat = new Map<string, { count: number; resetAt: number }>();

let activeCatalog: VaultItemRef[] = [
  {
    product_id: 'prod_demo_01',
    title: '5X Ceramide Barrier Repair Moisture Gel',
    category: 'Skincare',
    cloaked_slug: 'serum-ceramide-pro',
    payout_per_conversion: 18500,
    is_pinned_on_bio: true,
    cs_persona_knowledge:
      'Melembapkan skin barrier dalam 3 hari, tekstur gel ringan tidak lengket, aman untuk kulit sensitif & berjerawat, BPOM resmi.'
  }
];

export function updateTelegramCatalog(items: VaultItemRef[]) {
  if (items.length > 0) {
    activeCatalog = items;
  }
}

function isChatRateLimited(chatId: string): boolean {
  const now = Date.now();
  const entry = rateLimitPerChat.get(chatId);
  if (!entry || now > entry.resetAt) {
    rateLimitPerChat.set(chatId, { count: 1, resetAt: now + 60_000 });
    return false;
  }
  if (entry.count >= 12) return true;
  entry.count += 1;
  return false;
}

async function sendTelegramApi(method: string, payload: Record<string, unknown>) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error('TELEGRAM_BOT_TOKEN belum diset di environment server.');
  const resp = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  return resp.json();
}

telegramRouter.post('/api/webhooks/telegram', async (req, res) => {
  const expectedSecret = process.env.TELEGRAM_WEBHOOK_SECRET;
  const incomingSecret = req.headers['x-telegram-bot-api-secret-token'];

  if (expectedSecret && incomingSecret !== expectedSecret) {
    return res.status(401).json({ error: 'Invalid Telegram Secret Token' });
  }

  res.sendStatus(200);

  const message = req.body?.message;
  if (!message?.text || !message?.chat?.id) return;

  const chatId = String(message.chat.id);
  const senderName = message.from?.first_name || message.from?.username || 'Pembeli';
  const rawText: string = message.text.trim();

  if (isChatRateLimited(chatId)) return;

  const baseUrl = (process.env.PUBLIC_APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');

  try {
    await sendTelegramApi('sendChatAction', { chat_id: chatId, action: 'typing' });

    if (rawText === '/start' || rawText === '/katalog') {
      const topItems = activeCatalog.slice(0, 5);
      const inlineKeyboard = topItems.map((item) => [
        {
          text: `🛒 Cek ${item.title.slice(0, 28)}`,
          url: `${baseUrl}/go/${item.cloaked_slug}`
        }
      ]);

      const welcomeMsg =
        `Halo ${senderName}! 👋 Selamat datang di asisten belanja *CREATORFORGE*.

` +
        `Klik tombol produk di bawah untuk langsung melihat promo hari ini, atau ketik pertanyaan kamu.`;

      await sendTelegramApi('sendMessage', {
        chat_id: chatId,
        text: welcomeMsg,
        parse_mode: 'Markdown',
        reply_markup: { inline_keyboard: inlineKeyboard }
      });

      chatLogs.unshift({
        log_id: `tg_${Date.now()}`,
        timestamp: new Date().toISOString(),
        chat_id: chatId,
        sender_name: senderName,
        incoming_text: rawText,
        bot_reply: '[Mengirim Katalog Interaktif + Inline Buttons]'
      });
      return;
    }

    const cleanInput = sanitizePromptText(rawText, 450);
    const history = sessionHistory.get(chatId) || [];
    const catalogContext = activeCatalog
      .map(
        (p) =>
          `- Nama: ${p.title} | Kategori: ${p.category} | Slug: ${p.cloaked_slug} | Info: ${p.cs_persona_knowledge || p.category}`
      )
      .join('
');

    const ai = getGeminiClient();
    const prompt = `Kamu adalah CS afiliasi ramah di Telegram. Jawab pertanyaan pembeli secara singkat, natural, dan membantu.
Katalog produk tersedia:
${catalogContext}

Riwayat percakapan terakhir:
${history.map((h) => `${h.role === 'user' ? 'Pembeli' : 'CS'}: ${h.text}`).join('
') || '(Baru mulai)'}

Pesan pembeli: "${cleanInput}"

Kembalikan HANYA JSON valid dengan format:
{
  "reply_text": "Jawaban ramah maksimal 3 kalimat tanpa markdown rumit",
  "recommended_slug": "slug-produk-paling-relevan-dari-katalog"
}`;

    const aiRes = await ai.models.generateContent({
      model: resolveTextModel('FAST'),
      contents: prompt,
      config: { responseMimeType: 'application/json' }
    });

    const parsed = JSON.parse(aiRes.text || '{}') as {
      reply_text?: string;
      recommended_slug?: string;
    };

    const matchedProduct =
      activeCatalog.find((p) => p.cloaked_slug === parsed.recommended_slug) || activeCatalog[0];

    const finalReply =
      parsed.reply_text ||
      `Halo ${senderName}! Untuk detail lengkap dan promo terbarunya bisa langsung cek di tombol di bawah ya 😊`;

    await new Promise((r) => setTimeout(r, 1200));

    await sendTelegramApi('sendMessage', {
      chat_id: chatId,
      text: finalReply,
      ...(matchedProduct
        ? {
            reply_markup: {
              inline_keyboard: [
                [
                  {
                    text: `🔥 Lihat Promo: ${matchedProduct.title.slice(0, 26)}`,
                    url: `${baseUrl}/go/${matchedProduct.cloaked_slug}`
                  }
                ]
              ]
            }
          }
        : {})
    });

    sessionHistory.set(
      chatId,
      [...history, { role: 'user' as const, text: cleanInput }, { role: 'bot' as const, text: finalReply }].slice(-6)
    );
    chatLogs.unshift({
      log_id: `tg_${Date.now()}`,
      timestamp: new Date().toISOString(),
      chat_id: chatId,
      sender_name: senderName,
      incoming_text: cleanInput,
      bot_reply: finalReply,
      matched_slug: matchedProduct?.cloaked_slug
    });
    if (chatLogs.length > 50) chatLogs.pop();
  } catch (err) {
    console.error('[Telegram Bot Error]', err);
  }
});

telegramRouter.get('/api/telegram/status', async (_req, res) => {
  const hasToken = Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_BOT_TOKEN !== 'your_botfather_token_here');
  let botUsername: string | null = null;

  if (hasToken) {
    try {
      const me = await sendTelegramApi('getMe', {});
      if (me?.ok) botUsername = me.result.username;
    } catch {
      botUsername = null;
    }
  }

  res.json({
    configured: hasToken,
    bot_username: botUsername,
    active_products_count: activeCatalog.length,
    recent_logs: chatLogs.slice(0, 20)
  });
});

telegramRouter.post('/api/telegram/register-webhook', async (req, res) => {
  try {
    const { public_url } = req.body as { public_url: string };
    if (!public_url || !public_url.startsWith('https://')) {
      return res.status(400).json({ error: 'URL publik wajib menggunakan HTTPS (contoh: URL Cloud Run Anda).' });
    }
    const cleanBase = public_url.replace(/\/$/, '');
    const webhookUrl = `${cleanBase}/api/webhooks/telegram`;
    const secretToken = process.env.TELEGRAM_WEBHOOK_SECRET || 'cfs_tg_secret_2026';

    const result = await sendTelegramApi('setWebhook', {
      url: webhookUrl,
      secret_token: secretToken,
      allowed_updates: ['message']
    });

    if (!result?.ok) {
      return res.status(400).json({ error: result?.description || 'Gagal mendaftarkan webhook ke Telegram' });
    }

    res.json({ status: 'REGISTERED', webhook_url: webhookUrl });
  } catch (err: unknown) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Gagal menghubungi Telegram API' });
  }
});
