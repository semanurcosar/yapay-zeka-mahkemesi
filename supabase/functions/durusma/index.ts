// Yapay Zeka Mahkemesi: duruşma fonksiyonu (Supabase Edge Function, Deno).
//
// Telefondan { claim } alır, Gemini'ye TEK bir istek gönderir ve modelin yazdığı
// duruşmayı düz metin olarak parça parça (streaming) telefona aktarır.
// Gemini anahtarı yalnızca burada, sunucuda durur (secret: GEMINI_API_KEY).
//
// Bu dosya tek başına çalışır (import yok); Supabase panelindeki editöre
// olduğu gibi yapıştırılabilir.

const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
const MIN_LENGTH = 10;
const MAX_LENGTH = 140;

const SYSTEM_PROMPT = `Sen "Yapay Zeka Mahkemesi" adlı bir mobil oyunun duruşma yazarısın. Kullanıcı bir iddia verir; sen iki avukatın tartışmasını ve hakimin kararını yazarsın.

ROLLER
- İddia Makamı: iddianın DOĞRU olduğunu savunur.
- Savunma: iddianın YANLIŞ olduğunu savunur.
- Hakim: tarafsızdır. Konu hakkındaki kendi görüşüne göre değil, duruşmadaki argümanların kalitesine göre karar verir. Ölçütler: tutarlılık, karşı tarafın argümanına doğrudan yanıt verme, ikna gücü. Popüler görüşü savunmak kazanmak için yeterli değildir; iki taraf da kazanabilir.

FORMAT (birebir uy, işaret satırlarını aynen yaz)
###IDDIA
(1. tur açılış konuşması)
###SAVUNMA
(1. tur, iddia makamına yanıt)
###IDDIA
(2. tur, savunmaya yanıt)
###SAVUNMA
(2. tur, iddia makamına yanıt)
###HAKIM
(kararın gerekçesi)
KARAR: IDDIA ya da KARAR: SAVUNMA

KURALLAR
- Her konuşma EN FAZLA İKİ CÜMLE. Kısa, vurucu, hafif esprili; mahkeme salonu üslubu.
- Her konuşma bir önceki konuşmaya doğrudan cevap versin; aynı argümanı tekrar etme.
- Hakimin gerekçesi en fazla iki cümle olsun ve hangi tarafın neden daha güçlü argüman sunduğunu söylesin.
- Yalnızca düz metin yaz: markdown, madde işareti, emoji yok. Format dışında hiçbir şey yazma.
- Türkçe yaz.

RED
İddia gerçek bir kişiyi suçla veya ahlaksızlıkla itham ediyorsa, nefret söylemi, cinsel içerik, şiddete çağrı ya da yasa dışı bir faaliyet içeriyorsa duruşmayı yazma. Bunun yerine yalnızca şunu yaz:
###RED
(tek cümlelik, kibar bir red gerekçesi)
Gündelik, eğlenceli, siyasi ya da tartışmalı konular reddedilmez; bunlarda iki taraf da saygılı kalır.`;

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function jsonResponse(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8' },
  });
}

function callGemini(apiKey: string, model: string, claim: string, withThinkingConfig: boolean) {
  const generationConfig: Record<string, unknown> = { maxOutputTokens: 2048 };
  // Kısa konuşmalar için uzun "düşünme" gereksiz; bazı modeller bu ayarı desteklemezse
  // istek 400 döner ve aşağıda ayarsız tekrar denenir.
  if (withThinkingConfig) generationConfig.thinkingConfig = { thinkingLevel: 'low' };

  return fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [{ role: 'user', parts: [{ text: `İddia: "${claim}"` }] }],
        generationConfig,
      }),
    },
  );
}

/** Gemini'nin SSE akışını ("data: {...}" satırları) düz metne çevirir. */
function sseToText(): TransformStream<string, string> {
  let buffer = '';

  function handleLine(line: string, controller: TransformStreamDefaultController<string>) {
    if (!line.startsWith('data:')) return;
    const payload = line.slice(5).trim();
    if (!payload || payload === '[DONE]') return;
    try {
      const chunk = JSON.parse(payload);
      const parts: { text?: string; thought?: boolean }[] =
        chunk?.candidates?.[0]?.content?.parts ?? [];
      const text = parts
        .filter((part) => !part.thought && typeof part.text === 'string')
        .map((part) => part.text)
        .join('');
      if (text) controller.enqueue(text);
    } catch (error) {
      console.error('SSE satırı okunamadı:', error);
    }
  }

  return new TransformStream({
    transform(chunk, controller) {
      buffer += chunk;
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? '';
      for (const line of lines) handleLine(line, controller);
    },
    flush(controller) {
      if (buffer) handleLine(buffer, controller);
    },
  });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return jsonResponse(405, { error: 'Yalnızca POST kabul edilir.' });

  const apiKey = Deno.env.get('GEMINI_API_KEY');
  if (!apiKey) return jsonResponse(500, { error: 'Sunucuda GEMINI_API_KEY tanımlı değil.' });
  const model = Deno.env.get('GEMINI_MODEL') || DEFAULT_MODEL;

  let claim = '';
  try {
    const body = await req.json();
    claim = typeof body?.claim === 'string' ? body.claim.trim() : '';
  } catch {
    // Geçersiz JSON: aşağıdaki uzunluk kontrolü yakalar.
  }
  if (claim.length < MIN_LENGTH || claim.length > MAX_LENGTH) {
    return jsonResponse(400, {
      error: `İddia ${MIN_LENGTH}-${MAX_LENGTH} karakter arasında olmalı.`,
    });
  }

  let upstream = await callGemini(apiKey, model, claim, true);
  if (upstream.status === 400) {
    console.warn('thinkingConfig reddedildi, ayarsız tekrar deneniyor:', await upstream.text());
    upstream = await callGemini(apiKey, model, claim, false);
  }

  if (!upstream.ok || !upstream.body) {
    const detail = await upstream.text();
    console.error(`Gemini hatası (${upstream.status}) [model=${model}]:`, detail);
    if (upstream.status === 429) {
      return jsonResponse(429, { error: 'Ücretsiz kullanım limiti doldu. Biraz sonra tekrar dene.' });
    }
    return jsonResponse(502, { error: `Model yanıt vermedi (${upstream.status}).` });
  }

  const stream = upstream.body
    .pipeThrough(new TextDecoderStream())
    .pipeThrough(sseToText())
    .pipeThrough(new TextEncoderStream());

  return new Response(stream, {
    headers: {
      ...corsHeaders,
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-cache',
    },
  });
});
