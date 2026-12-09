import type { Side, Speaker } from './types';

/**
 * Model tüm duruşmayı tek metin olarak yazar, bölümleri işaret satırlarıyla ayırır:
 *
 *   ###IDDIA / ###SAVUNMA / ###HAKIM  (+ en sonda "KARAR: IDDIA|SAVUNMA")
 *   ya da reddederse: ###RED
 *
 * Bu dosya akmakta olan (yarım) metni bölümlere ayırır.
 */

const MARKER = /^###(IDDIA|SAVUNMA|HAKIM)[^\S\n]*$/gm;
const SPEAKERS: Record<string, Speaker> = { IDDIA: 'iddia', SAVUNMA: 'savunma', HAKIM: 'hakim' };
const VERDICT = 'KARAR:';

export type ParsedScript =
  | { kind: 'rejected'; reason: string }
  | { kind: 'speeches'; speeches: { speaker: Speaker; raw: string }[] };

export function parseScript(raw: string): ParsedScript {
  const trimmed = raw.trimStart();
  if (trimmed.startsWith('###RED')) {
    return { kind: 'rejected', reason: trimmed.slice('###RED'.length).trim() };
  }

  const matches = [...raw.matchAll(MARKER)];
  const speeches = matches.map((match, i) => {
    const start = match.index + match[0].length;
    const end = i + 1 < matches.length ? matches[i + 1].index : raw.length;
    return { speaker: SPEAKERS[match[1]], raw: raw.slice(start, end) };
  });
  return { kind: 'speeches', speeches };
}

/** Bir konuşmanın ekranda gösterilecek hali: KARAR satırı ve yarım işaretler gizlenir. */
export function visibleText(raw: string): string {
  let text = raw;
  const verdictIndex = text.indexOf(VERDICT);
  if (verdictIndex !== -1) text = text.slice(0, verdictIndex);

  // Akış sırasında sona yarım gelmiş "###HAK" ya da "KAR" gibi satırları gösterme.
  const lastLineStart = text.lastIndexOf('\n') + 1;
  const lastLine = text.slice(lastLineStart);
  if (lastLine.startsWith('#') || (lastLine.length > 0 && VERDICT.startsWith(lastLine))) {
    text = text.slice(0, lastLineStart);
  }
  return text.trim();
}

/** Hakimin metninin sonundaki "KARAR: IDDIA|SAVUNMA" satırını okur. */
export function parseVerdict(raw: string): Side | null {
  const index = raw.indexOf(VERDICT);
  if (index === -1) return null;
  const word = raw.slice(index + VERDICT.length).trim().toLocaleUpperCase('tr');
  if (word.startsWith('SAVUNMA')) return 'savunma';
  if (word.startsWith('IDDIA') || word.startsWith('İDDİA')) return 'iddia';
  return null;
}
