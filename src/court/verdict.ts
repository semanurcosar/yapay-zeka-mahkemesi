import type { Side } from './types';

const MARKER = 'KARAR:';

/** Hakimin metninden kullanıcıya gösterilecek kısım (KARAR satırı gizlenir). */
export function visibleText(raw: string): string {
  const index = raw.indexOf(MARKER);
  if (index !== -1) return raw.slice(0, index).trimEnd();
  // Akış sırasında "KAR" gibi yarım gelmiş bir işaret de görünmesin.
  const lastLine = raw.slice(raw.lastIndexOf('\n') + 1);
  if (lastLine.length > 0 && MARKER.startsWith(lastLine)) {
    return raw.slice(0, raw.length - lastLine.length).trimEnd();
  }
  return raw.trimEnd();
}

/** Hakimin metninin sonundaki "KARAR: IDDIA|SAVUNMA" satırını okur. */
export function parseVerdict(raw: string): Side | null {
  const index = raw.indexOf(MARKER);
  if (index === -1) return null;
  const word = raw.slice(index + MARKER.length).trim().toUpperCase();
  if (word.startsWith('SAVUNMA')) return 'savunma';
  if (word.startsWith('IDDIA') || word.startsWith('İDDİA')) return 'iddia';
  return null;
}
