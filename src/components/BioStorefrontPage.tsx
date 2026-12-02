import React, { useEffect, useState } from 'react';
import { ExternalLink, ShieldCheck, Sparkles, ArrowLeft } from 'lucide-react';

interface BioProduct {
  product_id: string;
  title: string;
  category: string;
  cloaked_slug: string;
}

export const BioStorefrontPage: React.FC<{ onBackToStudio: () => void }> = ({ onBackToStudio }) => {
  const [profile, setProfile] = useState<{
    display_name: string;
    bio_tagline: string;
    products: BioProduct[];
  }>({
    display_name: 'CreatorForge Official Picks',
    bio_tagline: 'Rekomendasi Produk Teruji & Diskon Eksklusif Hari Ini',
    products: []
  });

  useEffect(() => {
    fetch('/api/public/bio')
      .then((r) => r.json())
      .then((data) => setProfile(data))
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100 flex flex-col items-center px-4 py-8">
      <div className="w-full max-w-md space-y-6">
        <button
          onClick={onBackToStudio}
          className="inline-flex items-center gap-2 text-xs text-zinc-400 hover:text-[#10B981] transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Kembali ke Studio Mode
        </button>

        <div className="bg-[#121215] border border-zinc-800 rounded-2xl p-6 text-center space-y-3">
          <div className="w-16 h-16 mx-auto rounded-full bg-[#10B981]/15 border border-[#10B981]/40 flex items-center justify-center text-[#10B981] font-bold text-xl">
            CF
          </div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#10B981]/10 text-[#10B981] text-xs font-medium">
            <ShieldCheck className="w-3.5 h-3.5" /> Verified Creator Storefront
          </div>
          <h1 className="text-xl font-bold tracking-tight">{profile.display_name}</h1>
          <p className="text-sm text-zinc-400">{profile.bio_tagline}</p>
        </div>

        <div className="space-y-3">
          {profile.products.length === 0 ? (
            <div className="text-center text-sm text-zinc-500 py-8 border border-dashed border-zinc-800 rounded-xl">
              Belum ada produk yang di-pin di Affiliate Vault.
            </div>
          ) : (
            profile.products.map((item, index) => (
              <a
                key={item.product_id}
                href={`/go/${item.cloaked_slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="block bg-[#121215] hover:bg-zinc-900 border border-zinc-800 hover:border-[#10B981] rounded-xl p-4 transition group"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-zinc-800 text-zinc-300">
                        #{index + 1} • {item.category}
                      </span>
                      {index === 0 && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-[#10B981] font-medium">
                          <Sparkles className="w-3 h-3" /> Viral Pick
                        </span>
                      )}
                    </div>
                    <h2 className="font-semibold text-sm text-zinc-100 group-hover:text-[#10B981] transition">
                      {item.title}
                    </h2>
                  </div>
                  <div className="p-2 rounded-lg bg-[#10B981] text-black shrink-0">
                    <ExternalLink className="w-4 h-4" />
                  </div>
                </div>
              </a>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
