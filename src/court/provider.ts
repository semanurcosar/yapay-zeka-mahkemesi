import { SUPABASE_URL } from '@/config';

import { mockProvider } from './mockProvider';
import { remoteProvider } from './remoteProvider';
import type { CourtProvider } from './types';

/**
 * Uygulamanın kullandığı sağlayıcı: Supabase adresi girildiyse gerçek model,
 * girilmediyse sahte (mock) duruşma.
 */
export const courtProvider: CourtProvider = SUPABASE_URL ? remoteProvider : mockProvider;
