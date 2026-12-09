/** Bahis yapılabilen iki taraf. */
export type Side = 'iddia' | 'savunma';

/** Duruşmada konuşabilen roller. */
export type Speaker = Side | 'hakim';

export const SPEAKER_NAMES: Record<Speaker, string> = {
  iddia: 'İddia Makamı',
  savunma: 'Savunma',
  hakim: 'Hakim',
};

/**
 * Model sağlayıcı arayüzü: sahte (mock) ya da gerçek model (Supabase + Gemini).
 * Ekran kodu hangisinin kullanıldığını bilmez.
 */
export interface CourtProvider {
  /**
   * Tüm duruşmayı TEK istekte, parça parça (streaming) üretir; her parçayı onDelta'ya verir.
   * Metnin biçimi için bkz. script.ts.
   */
  streamTrial(claim: string, onDelta: (text: string) => void, signal: AbortSignal): Promise<void>;
}

/** Kullanıcıya olduğu gibi gösterilebilecek hata mesajı taşır. */
export class TrialError extends Error {}

/** Ekranda listelenen öğeler: konuşma balonu veya tokmak duyurusu. */
export type TrialItem =
  | { kind: 'speech'; id: number; speaker: Speaker; text: string; finished: boolean }
  | { kind: 'notice'; id: number; text: string };
