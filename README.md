# Perdea

Film, dizi ve anime severler için sosyal eşleşme ve topluluk platformu.

**Slogan:** Zevkini paylaş, ruh eşini bul.

## Neler var

- **Keşfet, Vizyon ve yapım sayfaları:** arama, tür/yıl/sıralama süzgeçleri, favori, 1-10 puan, izleme listesi
- **Eşleşme:** ortak favori ve puanlardan uyum yüzdesi; karşılıklı beğenide birebir sohbet
- **Topluluk:** akış, başlıklar, salon puanları, cosplay buluşmaları, Ben Kimim? odaları
- **Güvenlik:** engelleme, bildirme, yönetim ekranı, hesap silme
- **Mobil uygulama:** `mobil/` klasöründe ([mobil/README.md](mobil/README.md))

## Teknoloji

Next.js 16 (App Router) · React 19 · Tailwind CSS 4 · Supabase (PostgreSQL, Auth, Storage, Realtime) · TMDB API · Expo (mobil)

## Çalıştırma

Node 22 önerilir.

```bash
npm install
npm run dev
```

Kökte `.env.local` gerekir:

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
TMDB_API_KEY=
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Veritabanı dosyalarının sırası ve yayına alma adımları: [YAYIN.md](YAYIN.md).
Kod notları: [ai_docs/README.md](ai_docs/README.md).
