# CREATORFORGE STUDIO v3.0 (`cfs-affiliate-os`)
**All-in-One AI Content Production, Competitor Ad Dissector, Creative Studio, Affiliate Vault & Live Telegram Closing Bot**
*(Dual-Mode Architecture: Zero-Cost Personal Mode & Upgrade-Ready Commercial SaaS)*

---

## 1. Pembaruan Utama v3.0 (Fullstack + Telegram CS Bridge)
1. **Live Two-Way Telegram Sales & CS Chatbot (`server/routes/telegramRoutes.ts`):**
   - Terhubung langsung ke bot Telegram Anda (`@BotFather`) melalui webhook resmi `POST /api/webhooks/telegram`.
   - Mendukung perintah `/start` dan `/katalog` dengan **Inline Keyboard Buttons** yang langsung mengarah ke tautan terproteksi `/go/:slug`.
   - Percakapan natural berbasis `gemini-3.5-flash-lite` (Free Tier) yang tersinkronisasi otomatis dengan katalog **Affiliate Vault**, lengkap dengan memori percakapan singkat, *typing indicator*, *rate-limiter* per pengguna, dan pemantau **Live Chat Log** di dalam dashboard.
2. **Keamanan Produksi Berlapis (`server/middleware/security.ts`):**
   - Kunci `GEMINI_API_KEY` dan `TELEGRAM_BOT_TOKEN` dieksekusi murni di sisi server.
   - Validasi skema **Zod**, sanitasi *anti-prompt injection*, proteksi **SSRF & Open-Redirect** (hanya HTTPS eksternal), verifikasi secret header Telegram (`X-Telegram-Bot-Api-Secret-Token`), verifikasi **HMAC-SHA256** untuk webhook pembayaran SaaS, dan **Atomic Credit Ledger Guard**.
3. **Dual-Mode Switch (`APP_MODE`):**
   - `PERSONAL_FREE` (Default): Mengunci model ke Free Tier dan menggunakan **HTML5 Canvas Studio Mockup** berbasis foto produk asli + **JSZip Bundler**.
   - `SAAS_COMMERCIAL`: Mengaktifkan pemotongan kredit atomik, model penalaran Pro, dan gerbang pembayaran komersial.

---

## 2. Langkah Instalasi & Publikasi Cepat

### A. Pengujian Lokal / IDE (Cursor / VS Code)
```bash
npm install
cp .env.example .env
# Isi GEMINI_API_KEY dan TELEGRAM_BOT_TOKEN di file .env
npm run dev
```

### B. Publikasi ke Google Cloud Run (Wajib agar Webhook Telegram Aktif 24/7)
```bash
gcloud run deploy cfs-affiliate-os \
  --source . \
  --region asia-southeast2 \
  --allow-unauthenticated \
  --set-env-vars="APP_MODE=PERSONAL_FREE,ENABLE_PAID_AI_ENGINES=false,TELEGRAM_WEBHOOK_SECRET=cfs_tg_secret_2026" \
  --set-secrets="GEMINI_API_KEY=GEMINI_API_KEY:latest,TELEGRAM_BOT_TOKEN=TELEGRAM_BOT_TOKEN:latest"
```
Setelah URL Cloud Run terbit (misal `https://cfs-affiliate-os-xxxx.run.app`), buka aplikasi Anda -> masuk ke tab **Telegram CS** -> masukkan URL tersebut dan klik **Aktifkan Webhook Telegram**.
