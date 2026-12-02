export type AppMode = 'PERSONAL_FREE' | 'SAAS_COMMERCIAL';
export type AspectRatio = '9:16' | '1:1' | '16:9';
export type ContentPlatform = 'TIKTOK' | 'INSTAGRAM_REELS' | 'YOUTUBE_SHORTS' | 'CAROUSEL';

export interface SystemConfigStatus {
  app_mode: AppMode;
  paid_ai_enabled: boolean;
  gemini_configured: boolean;
  telegram_configured: boolean;
  active_text_model: string;
  credits_balance: number;
}

export interface TrendRadarItem {
  trend_id: string;
  topic_title: string;
  viral_velocity_score: number;
  ad_fatigue_index: number;
  source_url: string;
  recommended_angle: string;
}

export interface CompetitorAdDissectionResult {
  dissection_id: string;
  hook_formula: {
    pattern_name: string;
    extracted_copy: string;
    psychological_trigger: string;
  };
  pain_points_targeted: string[];
  visual_pacing_breakdown: {
    sec_0_to_3: string;
    sec_3_to_10: string;
    cta_mechanism: string;
  };
  counter_angles: Array<{
    angle_title: string;
    differentiation_strategy: string;
    estimated_ctr_lift: string;
  }>;
}

export interface HookVariation {
  hook_id: string;
  hook_type: 'CURIOSITY_GAP' | 'NEGATIVE_FRAMING' | 'SOCIAL_PROOF' | 'DIRECT_BENEFIT' | 'CONTRARIAN';
  spoken_text: string;
  on_screen_text: string;
  predicted_retention_score: number;
}

export interface ScriptBlock {
  block_index: number;
  time_range_sec: [number, number];
  visual_cue: string;
  voiceover_line: string;
  teleprompter_wpm: number;
}

export interface CampaignDraft {
  campaign_id: string;
  product_id: string;
  cloaked_affiliate_slug: string;
  hook_variations: HookVariation[];
  selected_hook_id: string;
  script_blocks: ScriptBlock[];
  caption_with_injected_link: string;
  hashtags: string[];
  approved: boolean;
}

export interface AffiliateProduct {
  product_id: string;
  tenant_id: string;
  title: string;
  category: string;
  raw_affiliate_url: string;
  cloaked_slug: string;
  commission_rate_pct: number;
  payout_per_conversion: number;
  valid_clicks: number;
  filtered_bot_clicks: number;
  conversions: number;
  is_pinned_on_bio: boolean;
  cs_persona_knowledge: string;
}

export interface ChatbotReplyResponse {
  detected_intent: 'PRICE_OBJECTION' | 'TRUST_DOUBT' | 'PRODUCT_SPEC' | 'READY_TO_BUY';
  spintax_variations: string[];
  injected_cta_link: string;
  recommended_dm_trigger_keyword: string;
}
