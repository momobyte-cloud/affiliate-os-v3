import { GoogleGenAI } from '@google/genai';

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    throw new Error('GEMINI_API_KEY belum dikonfigurasi di environment server.');
  }
  return new GoogleGenAI({ apiKey });
}

export function resolveTextModel(taskComplexity: 'FAST' | 'DEEP' = 'DEEP'): string {
  const paidEnabled = process.env.ENABLE_PAID_AI_ENGINES === 'true';
  if (paidEnabled) {
    return taskComplexity === 'DEEP' ? 'gemini-3.8-pro' : 'gemini-3.8-flash';
  }
  return taskComplexity === 'DEEP' ? 'gemini-3.8-flash' : 'gemini-3.5-flash-lite';
}
