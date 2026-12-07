import type { Speaker } from '@/court/types';

export const colors = {
  background: '#14110F',
  surface: '#1F1A17',
  border: '#3A322C',
  text: '#F3EDE6',
  muted: '#A89C90',
  gold: '#D4A64A',
  danger: '#E5675A',
};

export const speakerColors: Record<Speaker, string> = {
  iddia: '#C44536',
  savunma: '#2F6FB3',
  hakim: colors.gold,
};
