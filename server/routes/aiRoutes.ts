import { Router } from 'express';
import { z } from 'zod';
import { creditGuard, sanitizePromptText } from '../middleware/security.js';
import { getGeminiClient, resolveTextModel } from '../services/geminiEngine.js';

export const aiRouter = Router();

const TrendRequestSchema = z.object({
  niche_keyword: z.string().min(2).max(80),
  platform_focus: z.enum(['TIKTOK', 'INSTAGRAM_REELS', 'YOUTUBE_SHORTS', 'CAROUSEL'])
});

aiRouter.post('/radar/trends', creditGuard(2), async (req, res) => {
  try {
    const parsed = TrendRequestSchema.parse(req.body);
    const cleanNiche = sanitizePromptText(parsed.niche_keyword, 80);

    const rssUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(cleanNiche + ' viral tren indonesia')}&hl=id&gl=ID&ceid=ID:id`;
    let rssHeadlines = '';
    try {
      const rssResp = await fetch(rssUrl, { signal: AbortSignal.timeout(5000) });
      const xml = await rssResp.text();
      const titles = [...xml.matchAll(/<title>(.*?)<\/title>/g)].slice(1, 8).map((m) => m[1]);
      rssHeadlines = titles.join(' | ');
    } catch {
      rssHeadlines = `Pencarian organik niche: ${cleanNiche}`;
    }

    const ai = getGeminiClient();
    const useGoogleGrounding = process.env.ENABLE_PAID_AI_ENGINES === 'true';

    const prompt = `Analisis tren konten viral terkini untuk niche "${cleanNiche}" pada platform ${parsed.platform_focus}.
Konteks berita & sinyal pencarian langsung: "${rssHeadlines}".
Keluarkan hasil murni dalam format JSON array berisi 4 objek dengan struktur persis:
[
  {
    "trend_id": "trd_1",
    "topic_title": "Judul sudut pandang tren spesifik",
    "viral_velocity_score": 85,
    "ad_fatigue_index": 28,
    "source_url": "https://trends.google.com/trends/explore?q=${encodeURIComponent(cleanNiche)}",
    "recommended_angle": "Strategi eksekusi konten 3 detik pertama"
  }
]`;

    const response = await ai.models.generateContent({
      model: resolveTextModel('DEEP'),
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        ...(useGoogleGrounding ? { tools: [{ googleSearch: {} }] } : {})
      }
    });

    const data = JSON.parse(response.text || '[]');
    res.json({ status: 'SUCCESS', data });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Gagal memproses Trend Radar';
    res.status(400).json({ status: 'ERROR', error: msg });
  }
});

const VisionDissectSchema = z.object({
  image_base64: z.string().min(100).max(8_000_000),
  mime_type: z.enum(['image/jpeg', 'image/png', 'image/webp'])
});

aiRouter.post('/radar/dissect-ad', creditGuard(3), async (req, res) => {
  try {
    const parsed = VisionDissectSchema.parse(req.body);
    const ai = getGeminiClient();

    const prompt = `Anda adalah pakar direct-response ad strategist. Bedah screenshot iklan kompetitor ini secara forensik.
Kembalikan HANYA objek JSON valid dengan skema berikut:
{
  "dissection_id": "dis_${Date.now()}",
  "hook_formula": {
    "pattern_name": "Nama pola hook",
    "extracted_copy": "Teks utama yang terlihat pada iklan",
    "psychological_trigger": "Pemicu emosi utama audiens"
  },
  "pain_points_targeted": ["Masalah 1", "Masalah 2", "Masalah 3"],
  "visual_pacing_breakdown": {
    "sec_0_to_3": "Analisis visual pembuka 0-3 detik",
    "sec_3_to_10": "Analisis demonstrasi produk/argumen utama",
    "cta_mechanism": "Mekanisme ajakan bertindak (CTA)"
  },
  "counter_angles": [
    {
      "angle_title": "Sudut pandang serangan balik 1",
      "differentiation_strategy": "Cara mengalahkan iklan kompetitor ini",
      "estimated_ctr_lift": "+24%"
    },
    {
      "angle_title": "Sudut pandang serangan balik 2",
      "differentiation_strategy": "Eksploitasi kelemahan penawaran kompetitor",
      "estimated_ctr_lift": "+19%"
    }
  ]
}`;

    const response = await ai.models.generateContent({
      model: resolveTextModel('DEEP'),
      contents: [
        {
          inlineData: {
            mimeType: parsed.mime_type,
            data: parsed.image_base64
          }
        },
        prompt
      ],
      config: { responseMimeType: 'application/json' }
    });

    const data = JSON.parse(response.text || '{}');
    res.json({ status: 'SUCCESS', data });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Gagal membedah gambar iklan';
    res.status(400).json({ status: 'ERROR', error: msg });
  }
});

const ScriptRequestSchema = z.object({
  product_title: z.string().min(2).max(120),
  product_knowledge: z.string().max(1500),
  cloaked_slug: z.string().min(2).max(60),
  platform: z.enum(['TIKTOK', 'INSTAGRAM_REELS', 'YOUTUBE_SHORTS', 'CAROUSEL']),
  tone_of_voice: z.enum(['ENERGETIC', 'EDUCATIONAL', 'STORYTELLING', 'HARD_SELL']),
  target_duration_sec: z.union([z.literal(15), z.literal(30), z.literal(45), z.literal(60)]),
  counter_angle_seed: z.string().max(300).optional()
});

aiRouter.post('/studio/generate-script', creditGuard(3), async (req, res) => {
  try {
    const parsed = ScriptRequestSchema.parse(req.body);
    const ai = getGeminiClient();
    const safeTitle = sanitizePromptText(parsed.product_title, 120);
    const safeKnowledge = sanitizePromptText(parsed.product_knowledge, 1500);
    const safeSeed = parsed.counter_angle_seed ? sanitizePromptText(parsed.counter_angle_seed, 300) : 'Tidak ada';

    const prompt = `Buat paket naskah afiliasi konversi tinggi untuk produk: "${safeTitle}".
Detail produk: "${safeKnowledge}".
Platform: ${parsed.platform} | Gaya bahasa: ${parsed.tone_of_voice} | Durasi target: ${parsed.target_duration_sec} detik.
Sudut pandang tambahan: "${safeSeed}".
Tautan afiliasi yang WAJIB disisipkan alami di caption: "/go/${parsed.cloaked_slug}".

Kembalikan HANYA JSON valid dengan struktur:
{
  "campaign_id": "cmp_${Date.now()}",
  "cloaked_affiliate_slug": "/go/${parsed.cloaked_slug}",
  "hook_variations": [
    { "hook_id": "h1", "hook_type": "CURIOSITY_GAP", "spoken_text": "...", "on_screen_text": "...", "predicted_retention_score": 91 },
    { "hook_id": "h2", "hook_type": "NEGATIVE_FRAMING", "spoken_text": "...", "on_screen_text": "...", "predicted_retention_score": 88 },
    { "hook_id": "h3", "hook_type": "SOCIAL_PROOF", "spoken_text": "...", "on_screen_text": "...", "predicted_retention_score": 86 },
    { "hook_id": "h4", "hook_type": "DIRECT_BENEFIT", "spoken_text": "...", "on_screen_text": "...", "predicted_retention_score": 84 },
    { "hook_id": "h5", "hook_type": "CONTRARIAN", "spoken_text": "...", "on_screen_text": "...", "predicted_retention_score": 89 }
  ],
  "script_blocks": [
    { "block_index": 1, "time_range_sec": [0, 3], "visual_cue": "...", "voiceover_line": "...", "teleprompter_wpm": 140 },
    { "block_index": 2, "time_range_sec": [3, 15], "visual_cue": "...", "voiceover_line": "...", "teleprompter_wpm": 135 },
    { "block_index": 3, "time_range_sec": [15, ${parsed.target_duration_sec}], "visual_cue": "...", "voiceover_line": "...", "teleprompter_wpm": 130 }
  ],
  "caption_with_injected_link": "Caption persuasif lengkap dengan ajakan klik /go/${parsed.cloaked_slug}",
  "hashtags": ["#racuntiktok", "#rekomendasi", "#reviewjujur"]
}`;

    const response = await ai.models.generateContent({
      model: resolveTextModel('DEEP'),
      contents: prompt,
      config: { responseMimeType: 'application/json' }
    });

    const data = JSON.parse(response.text || '{}');
    res.json({ status: 'SUCCESS', data });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Gagal membuat skrip kampanye';
    res.status(400).json({ status: 'ERROR', error: msg });
  }
});

const ChatbotSchema = z.object({
  product_title: z.string().min(2).max(120),
  product_knowledge: z.string().max(1500),
  cloaked_slug: z.string().min(2).max(60),
  persona_style: z.enum(['FRIENDLY_BESTIE', 'EXPERT_CONSULTANT', 'URGENCY_CLOSER']),
  incoming_comment_or_dm: z.string().min(1).max(500)
});

aiRouter.post('/chatbot/draft-reply', creditGuard(1), async (req, res) => {
  try {
    const parsed = ChatbotSchema.parse(req.body);
    const ai = getGeminiClient();

    const prompt = `Kamu adalah CS afiliasi dengan persona "${parsed.persona_style}".
Produk: "${sanitizePromptText(parsed.product_title, 120)}".
Info produk: "${sanitizePromptText(parsed.product_knowledge, 1500)}".
Pesan/komentar calon pembeli: "${sanitizePromptText(parsed.incoming_comment_or_dm, 500)}".
Tautan tujuan: "/go/${parsed.cloaked_slug}".

Buat 3 variasi balasan berbeda (anti-spam) yang menjawab keraguan dan mengarahkan ke tautan.
Kembalikan HANYA JSON valid:
{
  "detected_intent": "PRICE_OBJECTION",
  "spintax_variations": ["Variasi 1...", "Variasi 2...", "Variasi 3..."],
  "injected_cta_link": "/go/${parsed.cloaked_slug}",
  "recommended_dm_trigger_keyword": "MAU"
}`;

    const response = await ai.models.generateContent({
      model: resolveTextModel('FAST'),
      contents: prompt,
      config: { responseMimeType: 'application/json' }
    });

    const data = JSON.parse(response.text || '{}');
    res.json({ status: 'SUCCESS', data });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Gagal menyusun balasan CS';
    res.status(400).json({ status: 'ERROR', error: msg });
  }
});
