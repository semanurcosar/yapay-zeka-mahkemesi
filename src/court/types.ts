/** Bahis yapılabilen iki taraf. */
export type Side = 'iddia' | 'savunma';

/** Duruşmada konuşabilen roller. */
export type Speaker = Side | 'hakim';

export const SPEAKER_NAMES: Record<Speaker, string> = {
  iddia: 'İddia Makamı',
  savunma: 'Savunma',
  hakim: 'Hakim',
};

/** Önceki konuşmalar; model bir sonraki konuşmayı bunlara bakarak yazar. */
export type HistoryEntry = { speaker: Speaker; text: string };

export type SpeechRequest = {
  speaker: Speaker;
  claim: string;
  round: number;
  history: HistoryEntry[];
};

/**
 * Model sağlayıcı arayüzü. Faz 1'de sahte (mock), Faz 2'de gerçek model.
 * Ekran kodu hangisinin kullanıldığını bilmez.
 */
export interface CourtProvider {
  /** Konuşmayı parça parça (streaming) üretir; her parçayı onDelta'ya verir. */
  streamSpeech(
    request: SpeechRequest,
    onDelta: (text: string) => void,
    signal: AbortSignal,
  ): Promise<void>;
}

/** Ekranda listelenen öğeler: konuşma balonu veya tokmak duyurusu. */
export type TrialItem =
  | { kind: 'speech'; id: number; speaker: Speaker; text: string; finished: boolean }
  | { kind: 'notice'; id: number; text: string };
