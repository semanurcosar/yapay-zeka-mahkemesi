import type { CourtProvider, Side } from './types';

/**
 * Sahte sağlayıcı: hazır metinleri gerçek bir model akışı gibi parça parça gönderir.
 * API anahtarı gerektirmez, maliyeti sıfırdır.
 */

const LINES: Record<'iddia' | 'savunma', string[][]> = {
  iddia: [
    [
      'Sayın hakim, "{claim}" iddiası bir görüş değil, bir gerçektir. Günlük hayat bunu her gün yeniden kanıtlıyor.',
      'Mahkemeye sunduğumuz iddia basit: "{claim}". Bunu reddetmek için gözlerimizi kapatmamız gerekir.',
    ],
    [
      'Savunmanın örnekleri istisnadan ibaret. İstisnalar kuralı bozmaz, aksine doğrular.',
      'Karşı taraf duygulara sesleniyor, biz ise sonuçlara bakıyoruz. Sonuçlar bizim tarafımızda.',
    ],
  ],
  savunma: [
    [
      'İtiraz ediyorum, bu iddia tek bir bakış açısına dayanıyor. Karşı örnekler en az onun kadar güçlü.',
      'İddia makamı genelleme yapıyor. "{claim}" demek kolay, kanıtlamak ise başka bir şey.',
    ],
    [
      'İstisna dediğiniz şey milyonlarca insanın deneyimi. Şüphe varsa, karar sanık lehine verilmelidir.',
      'İddia makamı ikinci turda da kanıt sunmadı. Tekrar etmek bir şeyi doğru yapmaz.',
    ],
  ],
};

const VERDICTS: Record<Side, string> = {
  iddia:
    'İki taraf da görüşünü savundu, ancak iddia makamı karşı argümana daha doğrudan yanıt verdi. Mahkeme bu nedenle iddia makamı lehine karar vermiştir.\nKARAR: IDDIA',
  savunma:
    'İddia makamı genelleme yaptı, savunma ise bu genellemenin zayıf noktasını açıkça gösterdi. Mahkeme bu nedenle savunma lehine karar vermiştir.\nKARAR: SAVUNMA',
};

function pick<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

/** Gerçek modelin yazacağı biçimde (bkz. script.ts) tüm duruşmayı üretir. */
function buildScript(claim: string): string {
  const speech = (side: 'iddia' | 'savunma', round: number) =>
    pick(LINES[side][round - 1]).replaceAll('{claim}', claim);
  const winner: Side = Math.random() < 0.5 ? 'iddia' : 'savunma';
  return [
    '###IDDIA',
    speech('iddia', 1),
    '###SAVUNMA',
    speech('savunma', 1),
    '###IDDIA',
    speech('iddia', 2),
    '###SAVUNMA',
    speech('savunma', 2),
    '###HAKIM',
    VERDICTS[winner],
  ].join('\n');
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

export const mockProvider: CourtProvider = {
  async streamTrial(claim, onDelta, signal) {
    const text = buildScript(claim);
    // Gerçek modelde de ilk kelime gelene kadar kısa bir bekleme olur.
    await sleep(600 + Math.random() * 600, signal);
    let i = 0;
    while (i < text.length) {
      const size = 2 + Math.floor(Math.random() * 5);
      onDelta(text.slice(i, i + size));
      i += size;
      await sleep(10 + Math.random() * 20, signal);
    }
  },
};
