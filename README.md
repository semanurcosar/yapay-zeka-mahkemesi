# Yapay Zeka Mahkemesi

Kullanıcının girdiği bir iddiayı yapay zekâ avukatlarının tartıştığı, hakimin karara bağladığı
ve kullanıcının sonuca bahis yaptığı mobil oyun prototipi. Fikir dokümanı: [docs/fikir.md](docs/fikir.md).

## Kararlar

- Sadece Türkçe, hızlı prototip, maliyet sıfıra yakın.
- Kapsam dar: giriş (auth) yok, arşiv ve puan telefonda yerel saklanır.
- Tek model sağlayıcı: Google Gemini (ücretsiz katman). Sağlayıcı `src/court/provider.ts` üzerinden değiştirilebilir.
- Expo (React Native, expo-router) + Supabase (yalnızca Edge Function ve "günün davası" tablosu).

## Plan

| Faz | İçerik | Durum |
|---|---|---|
| 0 | Proje iskeleti | ✅ |
| 1 | Duruşma motoru (durum makinesi), mock akış, sohbet balonları, daktilo efekti | ✅ |
| 2 | Supabase Edge Function, rol promptları, streaming, hakimin kararı (`KARAR:` satırı) | ⏳ kod hazır, yayına alınacak |
| 3 | Karar ekranı, bahis sonucu, puan | |
| 4 | Giriş ekranı, yerel arşiv, günün davası | |
| 5 | Cilalama: tokmak animasyonu, titreşim, hata/red durumları | |

## Faz 2 notları

- Duruşmanın tamamı **tek bir model çağrısında** yazılır; bölümler `###IDDIA`, `###SAVUNMA`,
  `###HAKIM` satırlarıyla ayrılır, hakim en sonda `KARAR: IDDIA|SAVUNMA` yazar. Böylece ücretsiz
  katmanın günlük istek limiti dava başına yalnızca 1 istek harcar. Uygunsuz iddialarda model `###RED` yazar.
- Sunucu kodu: `supabase/functions/durusma/index.ts` (import yok, panele yapıştırılabilir).
- Supabase secret'ları: `GEMINI_API_KEY` (zorunlu), `GEMINI_MODEL` (isteğe bağlı, varsayılan
  `gemini-3.5-flash-lite`).
- `src/config.ts` içindeki Supabase adresi boşsa uygulama mock modunda çalışır.

## Çalıştırma

```bash
npm install
npx expo start
```

Telefonda Expo Go ile terminaldeki QR kodu okut.
