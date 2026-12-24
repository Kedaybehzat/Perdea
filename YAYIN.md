# Yayına alma listesi

Perdea'yı gerçek kullanıcılara açmadan önce yapılacaklar. Sırayla git; her adımın yanına ✓ koy.

## 1. Veritabanı (Supabase → SQL Editor)

Dosyaları **bu sırayla** çalıştır. Hepsi tekrar çalıştırılabilir; önceden çalıştırdıklarını yeniden çalıştırmak zarar vermez.

1. `docs/schema.sql` (yalnızca yeni/boş projede)
2. `docs/migrations/2026-11-11_salon_cosplay_oyun.sql`
3. `docs/migrations/2026-11-11b_sohbet_baslik_akis.sql`
4. `docs/migrations/2026-11-11c_medya_bildirim_kvkk.sql`
5. `docs/migrations/2026-11-11d_mobil_push_avatar.sql`
6. `docs/migrations/2026-11-16_moderasyon_dosya.sql`
7. `docs/migrations/2026-12-24_yapim_liste_eslesme.sql`

3. dosyayı sonradan yeniden çalıştırırsan ardından 7. dosyayı da çalıştır; 7. dosya onun iki tanımını yeniliyor.

Sonra **kendini yönetici yap** (e-postanı yaz):

```sql
insert into yoneticiler (user_id)
select id from auth.users where email = 'SENIN@EPOSTAN.com'
on conflict do nothing;
```

Giriş yapınca üst menüde kalkan simgesi çıkar → `/yonetim` (şikayetler). Yönetici tablosuna uygulamadan erişilemez; yalnızca SQL Editor'den eklenir/çıkarılır.

## 2. Supabase ayarları

**Authentication → URL Configuration**
- Site URL: `https://ALAN-ADIN` (Vercel adresi ya da kendi alan adın)
- Redirect URLs'e ekle:
  - `https://ALAN-ADIN/auth/callback`
  - `http://localhost:3000/auth/callback` (geliştirme için)

**Authentication → Sign In / Providers → Email**
- **Confirm email: AÇ.** Kayıt akışı buna hazır: kişi kayıt olunca "E-postanı kontrol et" ekranı çıkar, bağlantıya tıklayınca giriş yapmış olarak siteye döner. Profil satırını veritabanı tetikleyicisi açar (6. SQL dosyası).

**Authentication → Emails → SMTP Settings — ZORUNLU**
- Supabase'in kendi e-posta servisi yalnızca proje ekibindeki adreslere gönderir ve saatte birkaç e-postayla sınırlıdır. Gerçek kullanıcılara doğrulama ve şifre sıfırlama e-postası gitmesi için kendi SMTP'ni bağla (Resend, Brevo, Postmark, Amazon SES…).
- Gönderen: `merhaba@ALAN-ADIN` gibi kendi alan adından bir adres (alan adında SPF/DKIM kayıtlarını servisin dediği gibi ekle, yoksa spam'e düşer).

**Authentication → Emails → Templates** (isteğe bağlı ama iyi olur)
- "Confirm signup" ve "Reset password" şablonlarını Türkçeleştir. Bağlantı değişkeni olarak `{{ .ConfirmationURL }}` kalsın.

**Database → Extensions**
- `pg_net` açık olmalı (mobil push bildirimleri için; 5. SQL dosyası açmayı dener).

## 3. Web (Vercel)

**Environment Variables** (Production + Preview):

| Ad | Değer |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Aynı sayfadaki **anon / publishable** anahtar |
| `NEXT_PUBLIC_SITE_URL` | `https://ALAN-ADIN` (sonunda `/` olmadan) |
| `TMDB_API_KEY` | TMDB API anahtarın |

`service_role` / secret anahtarı **hiçbir yere koyma**: uygulama ona ihtiyaç duymuyor.

Node sürümü: Vercel → Settings → General → Node.js Version → **22.x**.

## 4. Yasal metinler

- `lib/yasal.ts` içinde `veriSorumlusu` (adın soyadın ya da şirket unvanı) ve `adres` (tebligat adresi) alanlarını doldur. Boşken `/kvkk` sayfası "henüz eklenmedi" yazar.
- `/kvkk` ve `/kosullar` metinleri hukukçu kontrolünden geçmedi; mümkünse bir avukata göster.
- `iletisim` sayfasındaki e-posta adresinin gerçekten çalıştığından emin ol.

## 5. Mobil (Expo / EAS)

```bash
cd mobil
npm i -g eas-cli
eas login
eas init                      # projeyi Expo hesabına bağlar, app.json'a projectId yazar
eas env:create --environment production --name EXPO_PUBLIC_SUPABASE_URL --value https://....supabase.co --visibility plaintext
eas env:create --environment production --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value ANON_ANAHTAR --visibility plaintext
eas env:create --environment production --name EXPO_PUBLIC_API_URL --value https://ALAN-ADIN --visibility plaintext
# aynılarını preview ortamına da ekle (test APK'sı için)
eas build -p android --profile preview   # telefona kurulabilir APK
```

- `EXPO_PUBLIC_API_URL` web sitenin adresi: uygulama film verisini ve "Şifremi unuttum" sayfasını oradan alır.
- Push bildirimleri için `eas init` sonrası projectId yeterli; Android'de ayrıca Firebase (FCM) anahtarını `eas credentials` ile yüklemen gerekir.
- Mağazalar: Google Play için 25 $ geliştirici hesabı, App Store için yıllık 99 $ Apple Developer hesabı. İkisi de gizlilik politikası adresi ister → `https://ALAN-ADIN/kvkk`.

## 6. Son kontrol (yayından hemen önce)

- [ ] Yeni bir e-postayla kayıt ol → doğrulama e-postası geldi mi, bağlantı siteye giriş yapmış olarak döndü mü?
- [ ] Çıkış yap → "Şifremi unuttum" → e-posta geldi mi, yeni şifreyle giriş oluyor mu?
- [ ] İki hesapla: eşleş → sohbet → fotoğraf + sesli mesaj gönder.
- [ ] Bir içeriği bildir → `/yonetim`'de göründü mü, "İçeriği kaldır" çalışıyor mu?
- [ ] Deneme hesabını sil → giriş yapılamıyor mu?
- [ ] Telefonda: APK'yı kur, giriş yap, bildirim izni ver, başka hesaptan mesaj at → bildirim geldi mi?

## Bilinen sınırlar

- Yönetici bir hesabı kapattığında kişinin sohbette yüklediği dosyalar depoda kalır (Supabase dosyaların SQL'den silinmesine izin vermez). Kişi kendi hesabını sildiğinde dosyaları da silinir.
- Kapatılan bir hesap aynı e-postayla yeniden kayıt olabilir. Sorun olursa Supabase → Authentication → Users'tan e-postayı engelle.
