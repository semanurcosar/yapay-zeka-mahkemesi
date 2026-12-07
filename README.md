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
| 2 | Supabase Edge Function, rol promptları, streaming, hakimin kararı (`KARAR:` satırı) | ⏳ |
| 3 | Karar ekranı, bahis sonucu, puan | |
| 4 | Giriş ekranı, yerel arşiv, günün davası | |
| 5 | Cilalama: tokmak animasyonu, titreşim, hata/red durumları | |

## Çalıştırma

```bash
npm install
npx expo start
```

Telefonda Expo Go ile terminaldeki QR kodu okut.
