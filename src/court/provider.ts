import { mockProvider } from './mockProvider';
import type { CourtProvider } from './types';

/**
 * Uygulamanın kullandığı sağlayıcı. Faz 1'de sahte (mock) yanıtlar.
 * Faz 2'de buraya gerçek modeli çağıran sağlayıcı eklenecek.
 */
export const courtProvider: CourtProvider = mockProvider;
