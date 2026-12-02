import React, { useEffect, useState } from 'react';
import { Send, RefreshCw, CheckCircle2, AlertCircle, Link2 } from 'lucide-react';
import { studioAudio } from '../utils/audioSynth';

interface ChatLogItem {
  log_id: string;
  timestamp: string;
  sender_name: string;
  incoming_text: string;
  bot_reply: string;
  matched_slug?: string;
}

export const TelegramBotPanel: React.FC = () => {
  const [status, setStatus] = useState<{
    configured: boolean;
    bot_username: string | null;
    active_products_count: number;
    recent_logs: ChatLogItem[];
  } | null>(null);
  const [publicUrl, setPublicUrl] = useState(() => window.location.origin);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadStatus = () => {
    fetch('/api/telegram/status')
      .then((r) => r.json())
      .then(setStatus)
      .catch(() => {});
  };

  useEffect(() => {
    loadStatus();
  }, []);

  const handleRegisterWebhook = async () => {
    setLoading(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/telegram/register-webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ public_url: publicUrl })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setFeedback(`Webhook aktif di ${data.webhook_url}`);
      studioAudio.playSuccessChime();
      loadStatus();
    } catch (err: unknown) {
      setFeedback(err instanceof Error ? err.message : 'Gagal menghubungkan webhook');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-[#121215] border border-zinc-800 rounded-2xl p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-[#10B981] flex items-center gap-2">
          <Send className="w-4 h-4" /> Telegram Auto-Closing Bot (Live Bridge)
        </h2>
        <button
          onClick={loadStatus}
          className="p-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-[#10B981]"
          title="Refresh Log"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          {status?.configured ? (
            <CheckCircle2 className="w-4 h-4 text-[#10B981]" />
          ) : (
            <AlertCircle className="w-4 h-4 text-amber-400" />
          )}
          <span>
            {status?.bot_username
              ? `Terhubung ke @${status.bot_username}`
              : 'TELEGRAM_BOT_TOKEN belum diset di Secrets/Env'}
          </span>
        </div>
        <span className="font-mono text-zinc-400">
          Katalog Sinkron: {status?.active_products_count ?? 0} Produk
        </span>
      </div>

      <div className="space-y-2">
        <label className="block text-xs text-zinc-400">
          Public HTTPS URL Server Anda (Cloud Run / Tunnel)
        </label>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            value={publicUrl}
            onChange={(e) => setPublicUrl(e.target.value)}
            placeholder="https://cfs-affiliate-os-xxxx.run.app"
            className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs font-mono"
          />
          <button
            onClick={handleRegisterWebhook}
            disabled={loading}
            className="inline-flex items-center justify-center gap-1.5 bg-[#10B981] text-black font-bold text-xs px-4 py-2 rounded-xl"
          >
            <Link2 className="w-3.5 h-3.5" />
            {loading ? 'Menghubungkan...' : 'Aktifkan Webhook Telegram'}
          </button>
        </div>
        {feedback && <p className="text-xs text-[#10B981]">{feedback}</p>}
      </div>

      <div className="space-y-2 pt-2">
        <p className="text-xs font-bold text-zinc-400 uppercase">Riwayat Chat Telegram Masuk</p>
        {!status?.recent_logs?.length ? (
          <div className="text-xs text-zinc-500 border border-dashed border-zinc-800 rounded-xl p-4 text-center">
            Belum ada pesan masuk. Kirim <code>/start</code> ke bot Telegram Anda setelah webhook aktif.
          </div>
        ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {status.recent_logs.map((log) => (
              <div key={log.log_id} className="bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-xs space-y-1.5">
                <div className="flex justify-between text-[11px] text-zinc-500 font-mono">
                  <span>{log.sender_name}</span>
                  <span>{new Date(log.timestamp).toLocaleTimeString('id-ID')}</span>
                </div>
                <p className="text-zinc-300">
                  <span className="text-zinc-500">Pembeli:</span> {log.incoming_text}
                </p>
                <p className="text-[#10B981]">
                  <span className="text-zinc-500">Bot:</span> {log.bot_reply}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
