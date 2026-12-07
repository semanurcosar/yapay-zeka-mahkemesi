# Yapay Zeka Mahkemesi

Mobil oyun. Fikir Avı'nda katılımcılar tarafından seçildi.

> Üç farklı model aynı iddia hakkında savunma, iddia ve hakim rolü üstlenir.
> Kullanıcı konuyu girer, tartışmayı izler ve kararı okur.

Oylamada açık ara birinci çıktı: sahte tohum oyları temizlendikten sonra 21 gerçek
oyun 6'sını tek başına aldı, ikinci sıradakinin üç katı.

## Oyun döngüsü

1. Kullanıcı bir **iddia** girer. "Kediler köpeklerden daha iyi evcil hayvandır",
   "Uzaktan çalışma ofisten verimlidir", "Pizzaya ananas konur".
2. **İddia makamı** suçlamayı açar.
3. **Savunma** karşı argümanı verir.
4. İki taraf birkaç tur karşılıklı yanıtlar.
5. **Hakim** kararı ve gerekçesini okur.
6. Kullanıcı karara katılıp katılmadığını işaretler, dava kaydedilir ve
   paylaşılabilir.

Oyunlaştırma buradan başlıyor: kullanıcı sadece izleyici değil. Duruşma başlamadan
önce hangi tarafın kazanacağına **bahis** yapar. Tutturursa puan alır. Böylece
tartışmayı sonuna kadar izlemek için sebebi olur ve oyun tek seferlik bir
gösteriden çıkıp tekrar oynanabilir hale gelir.

## Asıl tasarım problemi

Bu fikrin kolay kısmı üç modele üç farklı sistem promptu vermek. Zor kısmı,
ortaya çıkan şeyin **duvar gibi bir metin yığını olmaması**.

Üç ayrı model çağrısını sırayla beklemek 20-30 saniye sürer ve mobilde kimse o
kadar boş ekrana bakmaz. Çözülmesi gereken şey bu:

- Yanıtları **akış halinde** (streaming) göster, tamamlanmasını bekleme.
- Her konuşmayı mahkeme salonu gibi sahnele: konuşan tarafın balonu, diğerinin
  "yazıyor" göstergesi, araya hakimin tokmağı.
- Konuşma uzunluğunu sistem promptunda sıkı tut. İki cümle. Model serbest
  bırakılırsa paragraf yazar ve oyun ölür.
- Tur sayısını sabitle (öneri: 2 tur karşılıklı, sonra karar). Sonu belli olsun.

## Ekranlar

| Ekran | İçerik |
|---|---|
| Giriş | Dava aç, günün davası, geçmiş davalar |
| Dava kurulumu | İddia metni, taraf seçimi, bahis |
| Duruşma | Akan tartışma, roller, tur göstergesi |
| Karar | Hakimin kararı ve gerekçesi, bahis sonucu, paylaş |
| Arşiv | Kendi davaları, en çok oynanan davalar |

## Teknik öneri

Expo (React Native) + Supabase. Modeller doğrudan uygulamadan değil,
sunucu üzerinden çağrılır.
