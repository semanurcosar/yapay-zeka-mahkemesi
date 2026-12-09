import { useEffect, useReducer, useState } from 'react';

import { parseScript, parseVerdict, visibleText } from './script';
import { TrialError, type CourtProvider, type Side, type Speaker, type TrialItem } from './types';

/** Sabit duruşma sırası: 2 tur karşılıklı konuşma, sonra karar. */
export const TOTAL_ROUNDS = 2;
type Step = { speaker: Speaker; round: number; noticeAfter?: string };
const STEPS: Step[] = [
  { speaker: 'iddia', round: 1 },
  { speaker: 'savunma', round: 1, noticeAfter: '1. tur sona erdi' },
  { speaker: 'iddia', round: 2 },
  { speaker: 'savunma', round: 2, noticeAfter: 'Mahkeme karar için çekildi' },
  { speaker: 'hakim', round: TOTAL_ROUNDS + 1 },
];

/** Okuma hızı: her TICK_MS'de bir karakter (~33 karakter/sn). */
const TICK_MS = 30;
const PAUSE_BETWEEN_SPEECHES_MS = 700;
const PAUSE_AFTER_NOTICE_MS = 1100;

export type TrialState = {
  status: 'running' | 'finished' | 'rejected' | 'error';
  round: number;
  items: TrialItem[];
  winner: Side | null;
  /** Red gerekçesi ya da hata mesajı. */
  message: string | null;
};

type Action =
  | { type: 'reset' }
  | { type: 'speechStart'; speaker: Speaker; round: number }
  | { type: 'speechText'; text: string }
  | { type: 'speechEnd' }
  | { type: 'notice'; text: string }
  | { type: 'finish'; winner: Side }
  | { type: 'stop'; status: 'rejected' | 'error'; message: string };

const initialState: TrialState = {
  status: 'running',
  round: 1,
  items: [],
  winner: null,
  message: null,
};

let nextId = 1;

function reducer(state: TrialState, action: Action): TrialState {
  switch (action.type) {
    case 'reset':
      return initialState;
    case 'speechStart':
      return {
        ...state,
        round: action.round,
        items: [
          ...state.items,
          { kind: 'speech', id: nextId++, speaker: action.speaker, text: '', finished: false },
        ],
      };
    case 'speechText':
    case 'speechEnd': {
      const items = [...state.items];
      const last = items[items.length - 1];
      if (last?.kind !== 'speech') return state;
      items[items.length - 1] =
        action.type === 'speechText' ? { ...last, text: action.text } : { ...last, finished: true };
      return { ...state, items };
    }
    case 'notice':
      return { ...state, items: [...state.items, { kind: 'notice', id: nextId++, text: action.text }] };
    case 'finish':
      return { ...state, status: 'finished', winner: action.winner };
    case 'stop': {
      // Yarım kalmış "yazıyor…" balonunu kaldır.
      const items = state.items.filter((item) => item.kind !== 'speech' || item.text.length > 0);
      return { ...state, items, status: action.status, message: action.message };
    }
  }
}

function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(new Error('aborted'));
    const timer = setTimeout(resolve, ms);
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(new Error('aborted'));
    });
  });
}

class Rejected extends Error {}

/**
 * Duruşmayı yöneten durum makinesi.
 * Model tüm duruşmayı tek akışta yazar (raw). Ekran ise konuşmaları sırayla,
 * okuma hızında (daktilo) gösterir: model hızlıysa metin tamponda bekler.
 */
export function useTrial(claim: string, provider: CourtProvider) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    dispatch({ type: 'reset' });

    let raw = '';
    let streamDone = false;
    let streamError: unknown = null;

    provider
      .streamTrial(claim, (delta) => {
        raw += delta;
      }, signal)
      .catch((error) => {
        streamError = error;
      })
      .finally(() => {
        streamDone = true;
      });

    /** i. konuşmayı akıştan okuyup daktilo hızında ekrana yazar; ham metnini döndürür. */
    async function reveal(index: number): Promise<string> {
      let shown = 0;
      while (true) {
        if (streamError) throw streamError;
        const parsed = parseScript(raw);
        if (parsed.kind === 'rejected') {
          if (streamDone) throw new Rejected(parsed.reason);
        } else {
          const speech = parsed.speeches[index];
          const complete = parsed.speeches.length > index + 1 || streamDone;
          const target = speech ? visibleText(speech.raw) : '';
          if (shown < target.length) {
            shown += 1;
            dispatch({ type: 'speechText', text: target.slice(0, shown) });
          } else if (complete) {
            if (!speech || target.length === 0) {
              throw new TrialError('Model duruşmayı eksik yazdı. Tekrar dene.');
            }
            return speech.raw;
          }
        }
        await sleep(TICK_MS, signal);
      }
    }

    async function run() {
      for (const [index, step] of STEPS.entries()) {
        dispatch({ type: 'speechStart', speaker: step.speaker, round: step.round });
        const speechRaw = await reveal(index);
        dispatch({ type: 'speechEnd' });

        if (step.speaker === 'hakim') {
          const winner = parseVerdict(speechRaw);
          if (!winner) throw new TrialError('Hakimin kararı okunamadı. Tekrar dene.');
          dispatch({ type: 'finish', winner });
          return;
        }
        await sleep(PAUSE_BETWEEN_SPEECHES_MS, signal);
        if (step.noticeAfter) {
          dispatch({ type: 'notice', text: step.noticeAfter });
          await sleep(PAUSE_AFTER_NOTICE_MS, signal);
        }
      }
    }

    run().catch((error) => {
      if (signal.aborted) return;
      if (error instanceof Rejected) {
        dispatch({
          type: 'stop',
          status: 'rejected',
          message: error.message || 'Mahkeme bu davayı görmeyi reddetti.',
        });
        return;
      }
      console.warn('Duruşma hatası:', error);
      dispatch({
        type: 'stop',
        status: 'error',
        message: error instanceof TrialError ? error.message : 'Beklenmeyen bir hata oluştu.',
      });
    });

    return () => controller.abort();
  }, [claim, provider, attempt]);

  return { state, retry: () => setAttempt((n) => n + 1) };
}
