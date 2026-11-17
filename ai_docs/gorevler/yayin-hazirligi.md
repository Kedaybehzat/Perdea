# Yayına hazırlık (16 Kas 2026)

## Şifre
- `app/sifremi-unuttum/` — `resetPasswordForEmail`, dönüş adresi `/auth/callback?next=/sifre-yenile`. Hesap var/yok aynı mesaj.
- `app/auth/callback/route.ts` — PKCE kodunu oturuma çevirir; `next` yalnızca izin listesindeki yollar (`/`, `/sifre-yenile`).
- `app/sifre-yenile/` — girişli kullanıcı yeni şifre belirler. `lib/site.ts` → e-postadaki bağlantıların kök adresi (`NEXT_PUBLIC_SITE_URL`).
- Profil düzenle: `SifreDegistir.tsx` (web), mobil `profil-duzenle.tsx` kartı. Mobil "Şifremi unuttum" web sayfasını açar.

## Kayıt + e-posta onayı
- `_yeni_kullanici` tetikleyicisi `auth.users` insert'inde `public.users` satırını `raw_user_meta_data.username` ile açar.
- Web `app/kayit/actions.ts` ve mobil `(giris)/kayit.tsx`: önce kullanıcı adı boşta mı bakılır, sonra `signUp(..., { data })`.
  Oturum yoksa "E-postanı kontrol et"; varsa (onay kapalı) profil yoksa uygulama ekler (eski DB uyumu).

## Moderasyon
- Tablolar/fonksiyonlar: `yoneticiler` (API erişimi yok), `yonetici_mi()`, `sikayet_listesi(p_durum)`, `sikayet_karar(tur, hedef, 'kaldir'|'reddet')`,
  `hesap_kapat(uuid)`, `bekleyen_sikayet_sayisi()` (yönetici değilse null). `sikayetler.durum` acik/kaldirildi/reddedildi.
- Aynı kişinin aynı hedefi bir gün içinde tekrar bildirmesi tetikleyiciyle düşer.
- Web: `app/yonetim/` (yönetici değilse 404), `lib/yonetim.ts`, Header'da kalkan + rozet. Mobilde yönetim ekranı yok (bilerek).
- Kaldırılabilen türler: entry, gonderi, bulusma (iptal edilir), salon, oda. Sohbet/kullanıcı için yol hesabı kapatmak.

## Hesap silme dosya temizliği
- `lib/hesap-dosyalari.ts` (web) ve `mobil/src/lib/hesap-dosyalari.ts`: `medya_dosyalarim()` + `avatarlar/<uid>/` listesi → Storage API ile silinir,
  sonra `hesabimi_sil`. Politikalar: "sohbet medyasını yükleyen siler", "avatar sahibi görür".

## Sohbet sayfalama
- Web: `?eski=N` → son `100*(N+1)` mesaj; "Daha eski mesajlar" bağlantısı, okunan yer `useLayoutEffect` ile korunur.
- Mobil: ters listede `onEndReached` → limit +100.

## Test (yerel)
- Moderasyon RPC'leri: yönetici olmayan reddedildi, yönetici kendini kapatamıyor, kaldır/reddet/listeler doğru.
- Kayıt: onay kapalı ve açık (sahte GoTrue `SAHTE_ONAY=1`) iki modda da geçti. Hesap silmede yalnızca kişinin kendi dosyaları silindi.
- e2e, e2e2, e2e3, mobil, mobil2 geçti; `next build` temiz.
