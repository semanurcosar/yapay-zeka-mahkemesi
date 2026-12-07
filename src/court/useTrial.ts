import { useEffect, useReducer, useState } from 'react';

import { parseVerdict, visibleText } from './verdict';
import type { CourtProvider, HistoryEntry, Side, Speaker, TrialItem } from './types';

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
  status: 'running' | 'finished' | 'error';
  round: number;
  /** Şu an konuşan taraf; "yazıyor…" göstergesi için. */
  speaking: Speaker | null;
  items: TrialItem[];
  winner: Side | null;
};

type Action =
  | { type: 'reset' }
  | { type: 'speechStart'; speaker: Speaker; round: number }
  | { type: 'speechText'; text: string }
  | { type: 'speechEnd' }
  | { type: 'notice'; text: string }
  | { type: 'finish'; winner: Side }
  | { type: 'error' };

const initialState: TrialState = {
  status: 'running',
  round: 1,
  speaking: null,
  items: [],
  winner: null,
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
        speaking: action.speaker,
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
        action.type === 'speechText'
          ? { ...last, text: action.text }
          : { ...last, finished: true };
      return { ...state, items, speaking: action.type === 'speechEnd' ? null : state.speaking };
    }
    case 'notice':
      return { ...state, items: [...state.items, { kind: 'notice', id: nextId++, text: action.text }] };
    case 'finish':
      return { ...state, status: 'finished', speaking: null, winner: action.winner };
    case 'error':
      return { ...state, status: 'error', speaking: null };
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

/**
 * Duruşmayı yöneten durum makinesi.
 * Model akışı (buffer) ile ekrandaki daktilo (shown) ayrı ilerler:
 * model hızlıysa metin tamponda bekler, ekran okuma hızında akar.
 */
export function useTrial(claim: string, provider: CourtProvider) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    dispatch({ type: 'reset' });

    async function speak(step: Step, history: HistoryEntry[]): Promise<string> {
      let buffer = '';
      let streamDone = false;
      let shown = 0;

      const streaming = provider
        .streamSpeech({ speaker: step.speaker, claim, round: step.round, history }, (delta) => {
          buffer += delta;
        }, signal)
        .finally(() => {
          streamDone = true;
        });
      streaming.catch(() => {}); // Hata aşağıda "await streaming" ile ele alınır.

      while (!(streamDone && shown >= visibleText(buffer).length)) {
        const target = visibleText(buffer);
        if (shown < target.length) {
          shown += 1;
          dispatch({ type: 'speechText', text: target.slice(0, shown) });
        }
        await sleep(TICK_MS, signal);
      }
      await streaming;
      return buffer;
    }

    async function run() {
      const history: HistoryEntry[] = [];
      for (const step of STEPS) {
        dispatch({ type: 'speechStart', speaker: step.speaker, round: step.round });
        const raw = await speak(step, history);
        dispatch({ type: 'speechEnd' });
        history.push({ speaker: step.speaker, text: visibleText(raw) });

        if (step.speaker === 'hakim') {
          const winner = parseVerdict(raw);
          if (!winner) throw new Error('Hakimin kararı okunamadı');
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
      if (!signal.aborted) {
        console.warn('Duruşma hatası:', error);
        dispatch({ type: 'error' });
      }
    });

    return () => controller.abort();
  }, [claim, provider, attempt]);

  return { state, retry: () => setAttempt((n) => n + 1) };
}
