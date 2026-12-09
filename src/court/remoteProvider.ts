import { fetch } from 'expo/fetch';

import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from '@/config';

import { TrialError, type CourtProvider } from './types';

/**
 * Yeni "publishable" anahtarlar (sb_publishable_...) yalnızca apikey başlığında gider.
 * Eski "anon" anahtarlar (eyJ... ile başlayan JWT) Authorization başlığında da gönderilir,
 * böylece fonksiyonda JWT doğrulaması açık kalsa da çalışır.
 */
function authHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    apikey: SUPABASE_PUBLISHABLE_KEY,
  };
  if (SUPABASE_PUBLISHABLE_KEY.startsWith('eyJ')) {
    headers.Authorization = `Bearer ${SUPABASE_PUBLISHABLE_KEY}`;
  }
  return headers;
}

/**
 * Gerçek sağlayıcı: Supabase Edge Function'a (supabase/functions/durusma) istek atar,
 * gelen düz metin akışını parça parça okur. Gemini anahtarı telefona hiç gelmez.
 */
export const remoteProvider: CourtProvider = {
  async streamTrial(claim, onDelta, signal) {
    let response: Awaited<ReturnType<typeof fetch>>;
    try {
      response = await fetch(`${SUPABASE_URL}/functions/v1/durusma`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ claim }),
        signal,
      });
    } catch (error) {
      if (signal.aborted) throw error;
      throw new TrialError('Sunucuya ulaşılamadı. İnternet bağlantını kontrol et.');
    }

    if (!response.ok || !response.body) {
      let message = `Sunucu hatası (${response.status}).`;
      try {
        const body = await response.json();
        if (typeof body?.error === 'string') message = body.error;
      } catch {
        // Gövde JSON değilse varsayılan mesaj kalır.
      }
      throw new TrialError(message);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const text = decoder.decode(value, { stream: true });
      if (text) onDelta(text);
    }
    const rest = decoder.decode();
    if (rest) onDelta(rest);
  },
};
