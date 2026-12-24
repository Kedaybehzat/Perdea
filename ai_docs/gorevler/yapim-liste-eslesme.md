# Yapım sayfası, listeler, Keşfet, eşleşme (24 Ara 2026)

**Durum:** web BİTTİ. Mobil karşılıkları `mobil/` tarafında yapılacak.
**DB:** `docs/migrations/2026-12-24_yapim_liste_eslesme.sql` (tekrar çalıştırılabilir, en son çalışır).

## Adresler
| Adres | Ne |
|---|---|
| `/yapim/film-603`, `/yapim/dizi-1399` | künye, oyuncular, nerede izlenir, Perdea puanı, favori/puan/izleyeceğim, konuşulanlar, başlıklar |
| `/profil/liste?tur=favori\|puan\|izlenecek&sirala=yeni\|puan&sayfa=` | kendi listelerim; vitrin yıldızla seçilir |
| `/u/[username]/liste?tur=favori\|puan` | başkasının listeleri (izleme listesi gizli) |
| `/kesfet?q&tur&janr&yil&sirala&sayfa` | süzgeçler: `lib/kesfet-secimi.ts` |
| `/giris?sonra=/yol` | giriş sonrası dönüş; yalnızca site içi yol (`lib/yonlendir.ts`) |

Yapım adresi üretme/çözme: `lib/yapim-yolu.ts`. Dizi id'si eksi: `dizi-1399` = `-1399`.

## RPC'ler
- `yapim_ozeti(p_movie int)` → `{ortalama, puan_sayisi, favori_sayisi, dagilim[10], sevenler[]}`; girişsiz de çalışır.
- `eslesme_adaylari(p_limit int = 10)` → `{favori_sayim, puan_sayim, sevdigim, gectigim, adaylar[]}`;
  aday: `{id, username, display_name, bio, avatar_url, uyum, ortak, puan_yakinligi, ortak_puan, vitrin[]}`.
  Karar verilenler ve iki yönlü engeller süzülmüş gelir.
- `uyum_ile(p_diger uuid)` → `{uyum, ortak, puan_yakinligi, ortak_puan}` ya da `null`.
- `karsilikli_eslesme(aday uuid)` → ancak iki taraf da beğendiyse `true`.

## SQL çalışmadıysa
Site bozulmaz: eşleşme eski JS hesabına düşer (`lib/eslesme.ts` → `eskiHesap`), Perdea puanı, uyum halkası, konuşulanlar ve
"Geri al" gizlenir, izleme listesi kurulum notu gösterir, vitrin son 4 favoriyi gösterir.

## Kurallar
- "Mesaj yaz" yalnızca karşılıklı beğenide görünür (`components/profil/TanisDugmesi.tsx`); öncesinde "Beğen".
- Engellenenler: `lib/engel.ts`; yeni liste eklersen süz.
- Afiş linklerinde `prefetch={false}`: her kart TMDB'ye istek attırmasın.
