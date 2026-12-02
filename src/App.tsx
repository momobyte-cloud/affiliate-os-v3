import React, { useEffect, useRef, useState } from 'react';
import {
  Radar,
  FileText,
  Film,
  Wallet,
  MessageSquare,
  Volume2,
  VolumeX,
  Copy,
  Download,
  Sparkles,
  Upload,
  Play,
  Square,
  Plus,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  Store
} from 'lucide-react';
import type {
  AffiliateProduct,
  AspectRatio,
  CampaignDraft,
  ChatbotReplyResponse,
  CompetitorAdDissectionResult,
  ContentPlatform,
  SystemConfigStatus,
  TrendRadarItem
} from './types/contracts';
import { studioAudio } from './utils/audioSynth';
import { exportCampaignZipBundle } from './utils/zipBundler';
import { BioStorefrontPage } from './components/BioStorefrontPage';
import { TelegramBotPanel } from './components/TelegramBotPanel';

type TabKey = 'RADAR' | 'SCRIPT' | 'CREATIVE' | 'VAULT' | 'CHATBOT';

const INITIAL_PRODUCTS: AffiliateProduct[] = [
  {
    product_id: 'prod_demo_01',
    tenant_id: 'personal_admin',
    title: '5X Ceramide Barrier Repair Moisture Gel',
    category: 'Skincare',
    raw_affiliate_url: 'https://shopee.co.id',
    cloaked_slug: 'serum-ceramide-pro',
    commission_rate_pct: 12,
    payout_per_conversion: 18500,
    valid_clicks: 142,
    filtered_bot_clicks: 19,
    conversions: 11,
    is_pinned_on_bio: true,
    cs_persona_knowledge:
      'Melembapkan skin barrier dalam 3 hari, tekstur gel ringan tidak lengket, aman untuk kulit sensitif & berjerawat, BPOM resmi.'
  }
];

export default function App() {
  const [viewMode, setViewMode] = useState<'STUDIO' | 'BIO'>(() =>
    window.location.pathname.startsWith('/bio') ? 'BIO' : 'STUDIO'
  );
  const [activeTab, setActiveTab] = useState<TabKey>('RADAR');
  const [audioOn, setAudioOn] = useState(true);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [sysStatus, setSysStatus] = useState<SystemConfigStatus | null>(null);

  const [products, setProducts] = useState<AffiliateProduct[]>(() => {
    const saved = localStorage.getItem('cfs_vault_products');
    return saved ? JSON.parse(saved) : INITIAL_PRODUCTS;
  });
  const [selectedProductId, setSelectedProductId] = useState<string>(products[0]?.product_id || '');
  const selectedProduct = products.find((p) => p.product_id === selectedProductId) || products[0];

  const [nicheQuery, setNicheQuery] = useState('Skincare Barrier Repair');
  const [radarPlatform, setRadarPlatform] = useState<ContentPlatform>('TIKTOK');
  const [trends, setTrends] = useState<TrendRadarItem[]>([]);
  const [loadingRadar, setLoadingRadar] = useState(false);
  const [dissection, setDissection] = useState<CompetitorAdDissectionResult | null>(null);
  const [loadingVision, setLoadingVision] = useState(false);

  const [toneOfVoice, setToneOfVoice] = useState<'ENERGETIC' | 'EDUCATIONAL' | 'STORYTELLING' | 'HARD_SELL'>('ENERGETIC');
  const [durationSec] = useState<15 | 30 | 45 | 60>(30);
  const [counterSeed, setCounterSeed] = useState('');
  const [campaign, setCampaign] = useState<CampaignDraft | null>(null);
  const [loadingScript, setLoadingScript] = useState(false);
  const [teleprompterRunning, setTeleprompterRunning] = useState(false);

  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('9:16');
  const [headlineOverlay, setHeadlineOverlay] = useState('STOP SKIP! INI RAHASIA KULIT GLOWING 3 HARI');
  const [uploadedProductImg, setUploadedProductImg] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [newTitle, setNewTitle] = useState('');
  const [newCategory] = useState('Skincare');
  const [newUrl, setNewUrl] = useState('');
  const [newSlug, setNewSlug] = useState('');
  const [newPayout, setNewPayout] = useState('15000');

  const [csPersona, setCsPersona] = useState<'FRIENDLY_BESTIE' | 'EXPERT_CONSULTANT' | 'URGENCY_CLOSER'>('FRIENDLY_BESTIE');
  const [incomingComment, setIncomingComment] = useState('Kak ini aman buat kulit berminyak gak? Harganya berapa?');
  const [csReply, setCsReply] = useState<ChatbotReplyResponse | null>(null);
  const [loadingCs, setLoadingCs] = useState(false);

  const notify = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3200);
  };

  useEffect(() => {
    fetch('/api/system/status')
      .then((r) => r.json())
      .then(setSysStatus)
      .catch(() => {});
  }, []);

  useEffect(() => {
    localStorage.setItem('cfs_vault_products', JSON.stringify(products));
    fetch('/api/vault/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ products })
    }).catch(() => {});
  }, [products]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dims: Record<AspectRatio, [number, number]> = {
      '9:16': [540, 960],
      '1:1': [720, 720],
      '16:9': [960, 540]
    };
    const [w, h] = dims[aspectRatio];
    canvas.width = w;
    canvas.height = h;

    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#09090B');
    grad.addColorStop(0.55, '#0f1f1a');
    grad.addColorStop(1, '#064e3b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#10B981';
    ctx.lineWidth = 6;
    ctx.strokeRect(20, 20, w - 40, h - 40);

    const drawOverlayText = () => {
      ctx.fillStyle = '#10B981';
      ctx.fillRect(44, 48, 220, 36);
      ctx.fillStyle = '#09090B';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('CREATORFORGE PICK', 58, 72);

      ctx.fillStyle = 'rgba(9, 9, 11, 0.86)';
      ctx.fillRect(40, h - 220, w - 80, 175);
      ctx.strokeStyle = '#10B981';
      ctx.lineWidth = 2;
      ctx.strokeRect(40, h - 220, w - 80, 175);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 26px sans-serif';
      const words = headlineOverlay.split(' ');
      let line = '';
      let y = h - 175;
      for (const word of words) {
        const test = line + word + ' ';
        if (ctx.measureText(test).width > w - 120) {
          ctx.fillText(line, 60, y);
          line = word + ' ';
          y += 34;
        } else {
          line = test;
        }
      }
      ctx.fillText(line, 60, y);

      ctx.fillStyle = '#10B981';
      ctx.font = 'bold 18px monospace';
      ctx.fillText(`Cek Keranjang / Bio: /go/${selectedProduct?.cloaked_slug || 'promo'}`, 60, h - 65);
    };

    if (uploadedProductImg) {
      const img = new Image();
      img.onload = () => {
        const boxSize = Math.min(w, h) * 0.52;
        const x = (w - boxSize) / 2;
        const y = (h - boxSize) / 2 - 40;
        ctx.drawImage(img, x, y, boxSize, boxSize);
        drawOverlayText();
      };
      img.src = uploadedProductImg;
    } else {
      ctx.fillStyle = '#18181B';
      ctx.fillRect(w * 0.25, h * 0.24, w * 0.5, h * 0.36);
      ctx.fillStyle = '#71717A';
      ctx.font = '18px sans-serif';
      ctx.fillText('Unggah Foto Produk Asli', w * 0.31, h * 0.42);
      drawOverlayText();
    }
  }, [aspectRatio, headlineOverlay, uploadedProductImg, selectedProduct, activeTab]);

  if (viewMode === 'BIO') {
    return <BioStorefrontPage onBackToStudio={() => setViewMode('STUDIO')} />;
  }

  const handleScanTrends = async () => {
    setLoadingRadar(true);
    try {
      const res = await fetch('/api/ai/radar/trends', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ niche_keyword: nicheQuery, platform_focus: radarPlatform })
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setTrends(json.data || []);
      studioAudio.playSuccessChime();
      notify('Live Trend Radar selesai dianalisis.');
    } catch (e: unknown) {
      notify(e instanceof Error ? e.message : 'Gagal memindai tren');
    } finally {
      setLoadingRadar(false);
    }
  };

  const handleDissectImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoadingVision(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const dataUrl = reader.result as string;
        const base64 = dataUrl.split(',')[1];
        const res = await fetch('/api/ai/radar/dissect-ad', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image_base64: base64, mime_type: file.type || 'image/png' })
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error);
        setDissection(json.data);
        studioAudio.playSuccessChime();
        notify('Screenshot iklan berhasil dibedah!');
      } catch (err: unknown) {
        notify(err instanceof Error ? err.message : 'Gagal membedah gambar');
      } finally {
        setLoadingVision(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleGenerateScript = async () => {
    if (!selectedProduct) return;
    setLoadingScript(true);
    try {
      const res = await fetch('/api/ai/studio/generate-script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product_title: selectedProduct.title,
          product_knowledge: selectedProduct.cs_persona_knowledge,
          cloaked_slug: selectedProduct.cloaked_slug,
          platform: radarPlatform,
          tone_of_voice: toneOfVoice,
          target_duration_sec: durationSec,
          counter_angle_seed: counterSeed
        })
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      const draft: CampaignDraft = {
        ...json.data,
        product_id: selectedProduct.product_id,
        selected_hook_id: json.data.hook_variations?.[0]?.hook_id || 'h1',
        approved: false
      };
      setCampaign(draft);
      if (draft.hook_variations?.[0]?.on_screen_text) {
        setHeadlineOverlay(draft.hook_variations[0].on_screen_text);
      }
      studioAudio.playSuccessChime();
      notify('Skrip & 5 Hook A/B selesai dibuat.');
    } catch (err: unknown) {
      notify(err instanceof Error ? err.message : 'Gagal membuat skrip');
    } finally {
      setLoadingScript(false);
    }
  };

  const handleSpeakVoiceover = () => {
    if (!('speechSynthesis' in window)) {
      notify('Browser tidak mendukung Web Speech TTS');
      return;
    }
    window.speechSynthesis.cancel();
    if (isSpeaking) {
      setIsSpeaking(false);
      return;
    }
    const text =
      campaign?.script_blocks.map((b) => b.voiceover_line).join('. ') ||
      `${headlineOverlay}. Cek tautan di bio sekarang sebelum kehabisan.`;
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'id-ID';
    utter.rate = 1.05;
    utter.onend = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  const handleExportZip = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    const lines = campaign?.script_blocks.map((b) => b.voiceover_line) || [headlineOverlay];
    const caption =
      campaign?.caption_with_injected_link ||
      `${headlineOverlay} — Cek detail produk di /go/${selectedProduct?.cloaked_slug}`;

    await exportCampaignZipBundle({
      campaignName: selectedProduct?.title || 'creatorforge-campaign',
      aspectRatio,
      captionText: caption,
      scriptLines: lines,
      canvasDataUrl: dataUrl
    });
    studioAudio.playSuccessChime();
    notify('Paket kampanye .ZIP berhasil diunduh!');
  };

  const handleCopyCaption = () => {
    const text =
      campaign?.caption_with_injected_link ||
      `${headlineOverlay} | Cek selengkapnya: ${window.location.origin}/go/${selectedProduct?.cloaked_slug}`;
    navigator.clipboard.writeText(text);
    notify('Caption & tautan afiliasi disalin (1-Tap Copy)!');
  };

  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle || !newUrl || !newSlug) return;
    const cleanSlug = newSlug.toLowerCase().replace(/[^a-z0-9-]/g, '-');
    const created: AffiliateProduct = {
      product_id: `prod_${Date.now()}`,
      tenant_id: 'personal_admin',
      title: newTitle,
      category: newCategory,
      raw_affiliate_url: newUrl,
      cloaked_slug: cleanSlug,
      commission_rate_pct: 10,
      payout_per_conversion: Number(newPayout) || 10000,
      valid_clicks: 0,
      filtered_bot_clicks: 0,
      conversions: 0,
      is_pinned_on_bio: true,
      cs_persona_knowledge: `${newTitle} kategori ${newCategory}.`
    };
    setProducts([created, ...products]);
    setSelectedProductId(created.product_id);
    setNewTitle('');
    setNewUrl('');
    setNewSlug('');
    studioAudio.playSuccessChime();
    notify('Produk ditambahkan ke Affiliate Vault, /bio & Bot Telegram!');
  };

  const handleGenerateCsReply = async () => {
    if (!selectedProduct) return;
    setLoadingCs(true);
    try {
      const res = await fetch('/api/ai/chatbot/draft-reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product_title: selectedProduct.title,
          product_knowledge: selectedProduct.cs_persona_knowledge,
          cloaked_slug: selectedProduct.cloaked_slug,
          persona_style: csPersona,
          incoming_comment_or_dm: incomingComment
        })
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setCsReply(json.data);
      studioAudio.playSuccessChime();
    } catch (err: unknown) {
      notify(err instanceof Error ? err.message : 'Gagal membuat balasan CS');
    } finally {
      setLoadingCs(false);
    }
  };

  const navItems: Array<{ key: TabKey; label: string; icon: React.ReactNode }> = [
    { key: 'RADAR', label: 'Trend & Vision', icon: <Radar className="w-4 h-4" /> },
    { key: 'SCRIPT', label: 'Script & Hooks', icon: <FileText className="w-4 h-4" /> },
    { key: 'CREATIVE', label: 'Creative & ZIP', icon: <Film className="w-4 h-4" /> },
    { key: 'VAULT', label: 'Vault & /bio', icon: <Wallet className="w-4 h-4" /> },
    { key: 'CHATBOT', label: 'Telegram & DM', icon: <MessageSquare className="w-4 h-4" /> }
  ];

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100 flex flex-col pb-28 md:pb-0">
      <header className="sticky top-0 z-30 bg-[#09090B]/95 backdrop-blur border-b border-zinc-800 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#10B981] text-black font-black flex items-center justify-center text-sm">
            CF
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold tracking-tight text-sm md:text-base">CREATORFORGE STUDIO</span>
              <span className="hidden sm:inline-block text-[10px] font-mono px-2 py-0.5 rounded bg-[#10B981]/15 text-[#10B981] border border-[#10B981]/30">
                {sysStatus?.app_mode || 'PERSONAL_FREE'}
              </span>
            </div>
            <p className="text-[11px] text-zinc-400">
              Model: {sysStatus?.active_text_model || 'gemini-3.8-flash'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setViewMode('BIO')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-medium text-[#10B981]"
          >
            <Store className="w-3.5 h-3.5" /> Preview /bio
          </button>
          <button
            onClick={() => {
              const next = !audioOn;
              setAudioOn(next);
              studioAudio.setEnabled(next);
              if (next) studioAudio.playSuccessChime();
            }}
            title="Toggle Audio Feedback"
            className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-[#10B981]"
          >
            {audioOn ? <Volume2 className="w-4 h-4 text-[#10B981]" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {sysStatus && !sysStatus.gemini_configured && (
        <div className="bg-amber-500/10 border-b border-amber-500/30 px-4 py-2 text-xs text-amber-300 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>
            <strong>GEMINI_API_KEY</strong> belum terdeteksi di server environment. Tambahkan pada Secrets AI Studio atau file <code>.env</code>.
          </span>
        </div>
      )}

      {toastMsg && (
        <div className="fixed top-16 right-4 z-50 bg-[#10B981] text-black font-semibold text-xs px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {toastMsg}
        </div>
      )}

      <div className="flex-1 grid grid-cols-1 md:grid-cols-12 max-w-[1600px] w-full mx-auto">
        <aside className="hidden md:flex md:col-span-2 border-r border-zinc-800 p-4 flex-col justify-between">
          <nav className="space-y-1.5">
            {navItems.map((item) => (
              <button
                key={item.key}
                onClick={() => setActiveTab(item.key)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
                  activeTab === item.key
                    ? 'bg-[#10B981] text-black'
                    : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100'
                }`}
              >
                {item.icon} {item.label}
              </button>
            ))}
          </nav>

          <div className="bg-[#121215] border border-zinc-800 rounded-xl p-3 space-y-2">
            <p className="text-[11px] font-semibold text-zinc-400 uppercase">Produk Aktif</p>
            <select
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs text-zinc-100"
            >
              {products.map((p) => (
                <option key={p.product_id} value={p.product_id}>
                  {p.title}
                </option>
              ))}
            </select>
            <p className="text-[11px] font-mono text-[#10B981] truncate">
              /go/{selectedProduct?.cloaked_slug}
            </p>
          </div>
        </aside>

        <main className="md:col-span-7 p-4 md:p-6 space-y-6 overflow-y-auto">
          {activeTab === 'RADAR' && (
            <div className="space-y-6">
              <div className="bg-[#121215] border border-zinc-800 rounded-2xl p-5 space-y-4">
                <h2 className="text-base font-bold flex items-center gap-2 text-[#10B981]">
                  <Radar className="w-5 h-5" /> Live Viral Trend Radar
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    value={nicheQuery}
                    onChange={(e) => setNicheQuery(e.target.value)}
                    placeholder="Kata kunci niche..."
                    className="sm:col-span-2 bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                  <button
                    onClick={handleScanTrends}
                    disabled={loadingRadar}
                    className="bg-[#10B981] hover:bg-emerald-400 disabled:opacity-50 text-black font-bold text-sm rounded-xl px-4 py-2.5 transition"
                  >
                    {loadingRadar ? 'Memindai...' : 'Scan Tren Live'}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  {trends.map((t) => (
                    <div key={t.trend_id} className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-mono">
                        <span className="text-[#10B981]">Velocity: {t.viral_velocity_score}/100</span>
                        <span className="text-amber-400">Fatigue: {t.ad_fatigue_index}%</span>
                      </div>
                      <h3 className="font-semibold text-sm">{t.topic_title}</h3>
                      <p className="text-xs text-zinc-400">{t.recommended_angle}</p>
                      <button
                        onClick={() => {
                          setCounterSeed(t.recommended_angle);
                          setActiveTab('SCRIPT');
                          notify('Sudut pandang tren dikirim ke Script Studio!');
                        }}
                        className="text-xs font-semibold text-[#10B981] hover:underline"
                      >
                        Jadikan Skrip Konten →
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-[#121215] border border-zinc-800 rounded-2xl p-5 space-y-4">
                <h2 className="text-base font-bold flex items-center gap-2 text-[#10B981]">
                  <Sparkles className="w-5 h-5" /> Competitor Ad Vision Dissector
                </h2>
                <label className="flex flex-col items-center justify-center border-2 border-dashed border-zinc-700 hover:border-[#10B981] rounded-xl p-6 cursor-pointer transition">
                  <Upload className="w-6 h-6 text-[#10B981] mb-2" />
                  <span className="text-xs font-medium">
                    {loadingVision ? 'Membedah struktur psikologis iklan...' : 'Unggah Screenshot Iklan Kompetitor (JPG/PNG/WebP)'}
                  </span>
                  <input type="file" accept="image/*" onChange={handleDissectImage} className="hidden" />
                </label>

                {dissection && (
                  <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 space-y-3 text-xs">
                    <div>
                      <span className="text-[#10B981] font-bold">Hook Formula:</span>{' '}
                      <span>{dissection.hook_formula.pattern_name} — "{dissection.hook_formula.extracted_copy}"</span>
                    </div>
                    <div>
                      <span className="text-[#10B981] font-bold">Pain Points:</span>{' '}
                      <span>{dissection.pain_points_targeted.join(' • ')}</span>
                    </div>
                    <div className="space-y-1.5 pt-1">
                      <p className="font-bold text-zinc-300">Counter-Angles untuk Mengalahkan Kompetitor:</p>
                      {dissection.counter_angles.map((c, idx) => (
                        <div key={idx} className="p-2.5 rounded-lg bg-zinc-900 flex items-center justify-between gap-2">
                          <div>
                            <p className="font-semibold text-[#10B981]">{c.angle_title} ({c.estimated_ctr_lift})</p>
                            <p className="text-zinc-400">{c.differentiation_strategy}</p>
                          </div>
                          <button
                            onClick={() => {
                              setCounterSeed(c.differentiation_strategy);
                              setActiveTab('SCRIPT');
                            }}
                            className="px-2.5 py-1.5 rounded bg-[#10B981] text-black font-bold shrink-0"
                          >
                            Pakai
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'SCRIPT' && (
            <div className="bg-[#121215] border border-zinc-800 rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-[#10B981]">Content & 5 A/B Hook Studio</h2>
                <button
                  onClick={() => setTeleprompterRunning(!teleprompterRunning)}
                  className="text-xs px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-zinc-200"
                >
                  {teleprompterRunning ? 'Tutup Teleprompter' : 'Mode Teleprompter'}
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <select
                  value={radarPlatform}
                  onChange={(e) => setRadarPlatform(e.target.value as ContentPlatform)}
                  className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs"
                >
                  <option value="TIKTOK">TikTok Video</option>
                  <option value="INSTAGRAM_REELS">Instagram Reels</option>
                  <option value="YOUTUBE_SHORTS">YouTube Shorts</option>
                  <option value="CAROUSEL">Carousel Post</option>
                </select>
                <select
                  value={toneOfVoice}
                  onChange={(e) => setToneOfVoice(e.target.value as typeof toneOfVoice)}
                  className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs"
                >
                  <option value="ENERGETIC">Energetic Viral</option>
                  <option value="EDUCATIONAL">Educational / Review</option>
                  <option value="STORYTELLING">Storytelling</option>
                  <option value="HARD_SELL">Hard-Sell Flash Promo</option>
                </select>
                <button
                  onClick={handleGenerateScript}
                  disabled={loadingScript}
                  className="col-span-2 sm:col-span-1 bg-[#10B981] hover:bg-emerald-400 text-black font-bold text-xs rounded-xl px-4 py-2.5"
                >
                  {loadingScript ? 'Merakit Skrip...' : 'Generate Skrip + 5 Hook'}
                </button>
              </div>

              {campaign && (
                <div className="space-y-4 pt-2">
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-zinc-400 uppercase">Pilih Variasi Hook A/B:</p>
                    {campaign.hook_variations.map((h) => (
                      <div
                        key={h.hook_id}
                        onClick={() => {
                          setCampaign({ ...campaign, selected_hook_id: h.hook_id });
                          setHeadlineOverlay(h.on_screen_text);
                        }}
                        className={`p-3 rounded-xl border cursor-pointer transition ${
                          campaign.selected_hook_id === h.hook_id
                            ? 'bg-[#10B981]/10 border-[#10B981]'
                            : 'bg-zinc-950 border-zinc-800'
                        }`}
                      >
                        <div className="flex justify-between text-[11px] font-mono mb-1">
                          <span className="text-[#10B981]">{h.hook_type}</span>
                          <span>Retensi: {h.predicted_retention_score}%</span>
                        </div>
                        <p className="text-xs font-semibold">"{h.spoken_text}"</p>
                      </div>
                    ))}
                  </div>

                  <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 space-y-3">
                    <p className="text-xs font-bold text-[#10B981]">Kartu Persetujuan Skrip & Auto-Injected Affiliate Link</p>
                    {campaign.script_blocks.map((b) => (
                      <div key={b.block_index} className="text-xs border-l-2 border-[#10B981] pl-3 py-1">
                        <span className="font-mono text-zinc-400">
                          [{b.time_range_sec[0]}s - {b.time_range_sec[1]}s] Visual: {b.visual_cue}
                        </span>
                        <p className="text-zinc-100 mt-0.5">{b.voiceover_line}</p>
                      </div>
                    ))}
                    <textarea
                      rows={3}
                      value={campaign.caption_with_injected_link}
                      onChange={(e) =>
                        setCampaign({ ...campaign, caption_with_injected_link: e.target.value })
                      }
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2.5 text-xs text-zinc-100"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'CREATIVE' && (
            <div className="bg-[#121215] border border-zinc-800 rounded-2xl p-5 space-y-4">
              <h2 className="text-base font-bold text-[#10B981]">Creative Studio, Voiceover & .ZIP Bundler</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Rasio Kanvas</label>
                  <div className="flex gap-2">
                    {(['9:16', '1:1', '16:9'] as AspectRatio[]).map((r) => (
                      <button
                        key={r}
                        onClick={() => setAspectRatio(r)}
                        className={`flex-1 py-2 rounded-lg text-xs font-bold border ${
                          aspectRatio === r
                            ? 'bg-[#10B981] text-black border-[#10B981]'
                            : 'bg-zinc-950 border-zinc-800 text-zinc-300'
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Foto Produk Asli (Zero-Cost Studio)</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const reader = new FileReader();
                      reader.onload = () => setUploadedProductImg(reader.result as string);
                      reader.readAsDataURL(f);
                    }}
                    className="w-full text-xs text-zinc-300 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-[#10B981] file:text-black file:font-bold"
                  />
                </div>
              </div>

              <input
                value={headlineOverlay}
                onChange={(e) => setHeadlineOverlay(e.target.value)}
                placeholder="Teks Headline pada Storyboard"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2 text-xs"
              />

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={handleSpeakVoiceover}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs font-semibold"
                >
                  {isSpeaking ? <Square className="w-3.5 h-3.5 text-red-400" /> : <Play className="w-3.5 h-3.5 text-[#10B981]" />}
                  {isSpeaking ? 'Hentikan Voiceover' : 'Putar AI Voiceover'}
                </button>
                <button
                  onClick={handleExportZip}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#10B981] text-black text-xs font-bold"
                >
                  <Download className="w-3.5 h-3.5" /> 1-Click Export .ZIP Bundle (PNG + SRT + Caption)
                </button>
              </div>
            </div>
          )}

          {activeTab === 'VAULT' && (
            <div className="space-y-5">
              <form onSubmit={handleAddProduct} className="bg-[#121215] border border-zinc-800 rounded-2xl p-5 space-y-3">
                <h2 className="text-base font-bold text-[#10B981]">Tambah Produk ke Affiliate Vault</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Nama Produk Afiliasi"
                    className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs"
                  />
                  <input
                    required
                    value={newSlug}
                    onChange={(e) => setNewSlug(e.target.value)}
                    placeholder="Custom Slug (misal: kopi-gula-aren)"
                    className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs"
                  />
                  <input
                    required
                    type="url"
                    value={newUrl}
                    onChange={(e) => setNewUrl(e.target.value)}
                    placeholder="https://shopee.co.id/produk-anda..."
                    className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs"
                  />
                  <input
                    type="number"
                    value={newPayout}
                    onChange={(e) => setNewPayout(e.target.value)}
                    placeholder="Komisi per Konversi (Rp)"
                    className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 bg-[#10B981] text-black font-bold text-xs px-4 py-2.5 rounded-xl"
                >
                  <Plus className="w-4 h-4" /> Simpan & Sinkron ke /bio + Telegram Bot
                </button>
              </form>

              <div className="space-y-3">
                {products.map((p) => {
                  const estRevenue = p.conversions * p.payout_per_conversion;
                  const epc = p.valid_clicks > 0 ? Math.round(estRevenue / p.valid_clicks) : 0;
                  return (
                    <div key={p.product_id} className="bg-[#121215] border border-zinc-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h3 className="font-bold text-sm">{p.title}</h3>
                        <a
                          href={`/go/${p.cloaked_slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-mono text-[#10B981] hover:underline"
                        >
                          /go/{p.cloaked_slug} <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                      <div className="flex gap-4 text-xs font-mono">
                        <div>
                          <span className="text-zinc-500 block">Valid Klik</span>
                          <span className="font-bold">{p.valid_clicks}</span>
                        </div>
                        <div>
                          <span className="text-zinc-500 block">Bot Difilter</span>
                          <span className="text-amber-400">{p.filtered_bot_clicks}</span>
                        </div>
                        <div>
                          <span className="text-zinc-500 block">EPC</span>
                          <span className="text-[#10B981] font-bold">Rp {epc.toLocaleString('id-ID')}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'CHATBOT' && (
            <div className="space-y-6">
              <TelegramBotPanel />

              <div className="bg-[#121215] border border-zinc-800 rounded-2xl p-5 space-y-4">
                <h2 className="text-base font-bold text-[#10B981]">Comment-to-DM Spintax Generator (TikTok / IG)</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <select
                    value={csPersona}
                    onChange={(e) => setCsPersona(e.target.value as typeof csPersona)}
                    className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs"
                  >
                    <option value="FRIENDLY_BESTIE">Persona: Friendly Bestie (Santai & Akrab)</option>
                    <option value="EXPERT_CONSULTANT">Persona: Expert Consultant (Edukasi & Teknis)</option>
                    <option value="URGENCY_CLOSER">Persona: Urgency Closer (Promo & Scarcity)</option>
                  </select>
                  <button
                    onClick={handleGenerateCsReply}
                    disabled={loadingCs}
                    className="bg-[#10B981] text-black font-bold text-xs rounded-xl px-4 py-2"
                  >
                    {loadingCs ? 'Menyusun Balasan...' : 'Buat 3 Variasi Balasan Closing'}
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={incomingComment}
                  onChange={(e) => setIncomingComment(e.target.value)}
                  placeholder="Tempel komentar TikTok/IG..."
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-xs"
                />
                {csReply && (
                  <div className="space-y-2.5">
                    {csReply.spintax_variations.map((v, i) => (
                      <div key={i} className="bg-zinc-950 border border-zinc-800 rounded-xl p-3 flex items-start justify-between gap-2">
                        <p className="text-xs text-zinc-200">{v}</p>
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(v);
                            notify(`Variasi #${i + 1} disalin!`);
                          }}
                          className="p-1.5 rounded bg-zinc-800 hover:bg-[#10B981] hover:text-black shrink-0"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </main>

        <aside className="md:col-span-3 border-t md:border-t-0 md:border-l border-zinc-800 p-4 flex flex-col items-center justify-between bg-zinc-950/60">
          <div className="w-full space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                Live Storyboard ({aspectRatio})
              </span>
              <span className="text-[11px] font-mono text-[#10B981]">HTML5 Canvas</span>
            </div>
            <div className="w-full flex justify-center bg-[#09090B] border border-zinc-800 rounded-2xl p-2">
              <canvas ref={canvasRef} className="max-h-[420px] w-auto rounded-xl shadow-lg" />
            </div>
          </div>

          <div className="w-full grid grid-cols-2 gap-2 pt-4">
            <button
              onClick={handleCopyCaption}
              className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-bold"
            >
              <Copy className="w-3.5 h-3.5 text-[#10B981]" /> 1-Tap Copy Caption
            </button>
            <button
              onClick={handleExportZip}
              className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#10B981] hover:bg-emerald-400 text-black text-xs font-bold"
            >
              <Download className="w-3.5 h-3.5" /> 1-Tap Save Media
            </button>
          </div>
        </aside>
      </div>

      <div className="md:hidden fixed bottom-14 inset-x-0 z-30 px-3 py-2 bg-[#09090B]/95 border-t border-zinc-800 grid grid-cols-2 gap-2">
        <button
          onClick={handleCopyCaption}
          className="flex items-center justify-center gap-1.5 py-2 rounded-lg bg-zinc-900 border border-zinc-700 text-xs font-bold"
        >
          <Copy className="w-3.5 h-3.5 text-[#10B981]" /> 1-Tap Copy Caption
        </button>
        <button
          onClick={handleExportZip}
          className="flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[#10B981] text-black text-xs font-bold"
        >
          <Download className="w-3.5 h-3.5" /> 1-Tap Save Media
        </button>
      </div>

      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#121215] border-t border-zinc-800 grid grid-cols-5 h-14">
        {navItems.map((item) => (
          <button
            key={item.key}
            onClick={() => setActiveTab(item.key)}
            className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold ${
              activeTab === item.key ? 'text-[#10B981]' : 'text-zinc-400'
            }`}
          >
            {item.icon}
            <span>{item.label.split(' ')[0]}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
