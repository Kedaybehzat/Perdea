# Mobil uygulama (`mobil/`)

**Durum:** Özellik olarak web ile eşit (24 Ara 2026, 10. tur). Gerçek cihazda henüz denenmedi. Expo SDK 58 · React Native 0.88 · Expo Router (dosya tabanlı) · TypeScript.
**Önce oku:** `mobil/README.md` (kurulum, çalıştırma, mağaza).

## Kurallar
- **Expo/React Native API'leri hızlı değişiyor.** Kod yazmadan önce `mobil/node_modules/<paket>/build/*.d.ts` dosyasına bak; ezberden yazma. (Bu sürümde: sekmeler `expo-router/js-tabs`, korumalı rotalar `Stack.Protected guard={...}`, şablon `src/app/` altında.)
- Yeni yerel (native) paket eklerken sürümü `mobil/node_modules/expo/bundledNativeModules.json`'dan al.
- Aynı Supabase veritabanı; yalnızca **anon** anahtar (`EXPO_PUBLIC_*`). Uygulamaya gizli anahtar gömme. Yetkiyi RLS/RPC belirler; web'deki RPC'lerin aynısı çağrılır (`sohbet_ac`, `mesaj_gonder`, `sohbetlerim`, ...).
- TMDB anahtarı uygulamada YOK → `EXPO_PUBLIC_API_URL` + `/api/mobil/tmdb` (web tarafı: `app/api/mobil/tmdb/route.ts`).
- Görsel dil web ile aynı: değerler `mobil/src/tema.ts`. Büyük harfli etiketlerde `textTransform` KULLANMA ("i" → "I" yapıyor); `buyuk()` yardımcı fonksiyonunu kullan.
- Diziler `movie_id` içinde EKSİ sayıyla taşınır (dizi 1399 → -1399); kural `lib/tmdb.ts` başında.
- Kişi adı/avatarı her yerde `components/Kisi.tsx` ile profile bağlanır. Engellenenler `lib/engel.ts` ile akış, başlık ve eşleşmeden süzülür.
- `KeyboardAvoidingView` iki platformda da `behavior="padding"`: Android kenardan kenara çizdiği için pencere klavyeyle küçülmüyor.
- Afişler `components/YapimIzgarasi.tsx` → `AfisDugmesi` ile yapım sayfasına bağlanır; adres üretme `lib/yapim.ts` → `yapimaGit`.
- Son SQL dosyası (`2026-12-24_yapim_liste_eslesme.sql`) çalışmadıysa: eşleşme `eskiHesap`e düşer; izleyeceğim, Perdea puanı, konuşulanlar ve "Geri al" gizlenir; izleme listesi kurulum notu gösterir.
- "Mesaj yaz" yalnızca karşılıklı beğenide. Kendi beğenin yoksa `karsilikli_eslesme` çağırma (eski veritabanında tek taraflı beğeniyi sızdırır).
- Kopya mantık: `mobil/src/lib/eslesme.ts` (yalnızca `eskiHesap`) ↔ `lib/eslesme.ts`, `mobil/src/lib/kesfet-secimi.ts` ↔ `lib/kesfet-secimi.ts`, `mobil/src/lib/yapim.ts` ↔ `lib/yapim.ts`, `mobil/src/lib/hata.ts` ↔ `lib/hata.ts`. Birini değiştirince diğerini de güncelle.

## Dosya haritası
| Ekran | Dosya |
|---|---|
| Kök düzen, yazı tipleri, oturum koruması, push kaydı, bildirime dokununca yönlendirme | `src/app/_layout.tsx` |
| Karşılama / Giriş / Kayıt (KVKK onaylı) | `src/app/(giris)/` |
| Sekmeler (Keşfet, Eşleş, Sohbet, Topluluk, Profil) + rozetler | `src/app/(sekmeler)/` |
| Topluluk: Akış + Başlıklar listesi | `src/app/(sekmeler)/topluluk.tsx`, `src/components/topluluk/` |
| Başlık içi | `src/app/baslik/[slug].tsx` |
| Salon puanları | `src/app/salon/` |
| Cosplay buluşmaları | `src/app/cosplay/` |
| Ben Kimim? | `src/app/oyun/` (`[kod].tsx`: 3 sn yoklama, Realtime yok) |
| Tek sohbet (yazı, fotoğraf, ses, engelle, bildir) | `src/app/sohbet/[id].tsx` |
| Başka üyenin profili (uyum, beğen/mesaj, bildir, engelle) | `src/app/u/[username].tsx` |
| Yapım sayfası (`/yapim/film-603`, `/yapim/dizi-1399`) | `src/app/yapim/[kod].tsx` |
| Favori / puan / izleme listesinin tamamı, vitrin seçimi | `src/app/liste.tsx` (`?kim=&tur=favori\|puan\|izlenecek`) |
| Gönderiler (Akış + yapım sayfası ortak) | `src/lib/gonderi.ts`, `src/components/GonderiKarti.tsx` |
| Vizyon | `src/app/vizyon.tsx` (Keşfet'ten açılır) |
| Bildirimler | `src/app/bildirimler.tsx` |
| Profil düzenle (avatar yükleme, hesap silme) | `src/app/profil-duzenle.tsx` |
| Ortak | `src/components/` (temel, Perde, Afis, Kart, UstCubuk, BildirModal) |
| Yardımcılar | `src/lib/` (supabase, oturum, sayac, push, medya, tmdb, eslesme, sohbet, oyun, hata, zaman, sehirler) |

## Push
- Şema: `docs/migrations/2026-11-11d_mobil_push_avatar.sql` → `cihazlar` tablosu, `cihaz_kaydet/cihaz_sil` RPC, `bildirimler` ve `mesajlar` INSERT tetikleyicileri `pg_net` ile `https://exp.host/--/api/v2/push/send`'e istek atar. Push hatası asıl işlemi bozmaz.
- İstemci: `src/lib/push.ts`. Bildirim `data.yol` web yolu taşır; `yolaGit` uygulama ekranına çevirir (rotalar web yollarıyla aynı tutuldu: `/sohbet`, `/topluluk`, `/baslik/x`, `/cosplay/x`, `/yapim/x`, `/bildirimler`).
- `extra.eas.projectId` yoksa (eas init yapılmadıysa) push sessizce kapalı kalır. Android'de Expo Go push desteklemez → development build.

## Medya
- Fotoğraf: `expo-image-picker` → `expo-image-manipulator` (1600 px JPEG, EXIF silinir) → `sohbet-medya` kovası → `medya_mesaji_gonder`.
- Ses: `expo-audio` `RecordingPresets.HIGH_QUALITY` (m4a / `audio/mp4`), en çok 120 sn. Web tarafı da artık önce `audio/mp4` kaydetmeye çalışıyor (iPhone webm çalamıyor).
- Avatar: `avatarlar` (herkese açık) kovası, yol `<user_id>/<dosya>.jpg`.

## Doğrulama
- `cd mobil && npx tsc --noEmit`
- `npx expo export --platform ios` ve `--platform android` (paketleniyor mu)
- Görsel kontrol: `npx expo export --platform web` çıktısını statik sunup tarayıcıda 390 px genişlikte bakılabilir (1. tur böyle test edildi). **Gerçek cihazda henüz denenmedi.**

## Sıradaki tur
1. Gerçek cihaz testi (iOS Expo Go + Android development build) ve çıkan düzeltmeler.
2. `eas init`, ikon/açılış görseli son hâli, mağaza ekran görüntüleri.
