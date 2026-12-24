// TMDB helpers — sunucu tarafında kullanılır (TMDB_API_KEY NEXT_PUBLIC değildir).
// Dil: tr-TR. Posterler image.tmdb.org'dan servis edilir.
// Key tanımlı değilse fonksiyonlar null/[] döndürür — çağıran yer "yakında" hali gösterebilir.

import { JANRLAR, suzgecVarMi, yilAraligi, type KesfetSecimi } from "@/lib/kesfet-secimi";

const TMDB_BASE = "https://api.themoviedb.org/3";
const IMAGE_BASE = "https://image.tmdb.org/t/p";

// Kimlik kuralı: TMDB film ve dizi numaraları ayrı sayılır, aynı sayı iki farklı yapım olabilir.
// favorites/ratings tek bir movie_id tuttuğu için DİZİLER EKSİ sayıyla taşınır (dizi 1399 → -1399).
export type TmdbYapim = {
  id: number;
  baslik: string;
  orjinalBaslik?: string;
  posterYolu: string | null;
  arkaplanYolu: string | null;
  ozet: string;
  yil: number | null;
  tarih: string | null; // YYYY-AA-GG
  tmdbPuani: number;
  tur: "film" | "dizi";
  anime: boolean;
};

export type YapimSayfasi = { yapimlar: TmdbYapim[]; toplamSayfa: number };

export function tmdbHazirMi(): boolean {
  return Boolean(process.env.TMDB_API_KEY);
}

export function posterUrl(yol: string | null, boyut: "w92" | "w185" | "w342" | "w500" | "w1280" | "original" = "w342"): string | null {
  if (!yol) return null;
  return `${IMAGE_BASE}/${boyut}${yol}`;
}

function anahtar(): string | null {
  return process.env.TMDB_API_KEY ?? null;
}

async function tmdbFetch<T>(yol: string, params: Record<string, string> = {}): Promise<T | null> {
  const key = anahtar();
  if (!key) return null;
  const url = new URL(`${TMDB_BASE}${yol}`);
  url.searchParams.set("api_key", key);
  url.searchParams.set("language", "tr-TR");
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  try {
    const r = await fetch(url.toString(), { next: { revalidate: 60 * 60 } });
    if (!r.ok) return null;
    return (await r.json()) as T;
  } catch {
    return null;
  }
}

type TmdbTrendingSonuc = {
  total_pages?: number;
  results: Array<{
    id: number;
    media_type?: "movie" | "tv";
    title?: string;
    name?: string;
    original_title?: string;
    original_name?: string;
    poster_path: string | null;
    backdrop_path: string | null;
    overview: string;
    release_date?: string;
    first_air_date?: string;
    vote_average: number;
    original_language?: string;
    genre_ids?: number[];
    genres?: { id: number; name: string }[]; // yalnızca detay yanıtında
  }>;
};

const ANIMASYON = 16;

function yapimdenCevir(r: TmdbTrendingSonuc["results"][number], varsayilanTur: "film" | "dizi"): TmdbYapim {
  const medya = r.media_type ?? (r.name ? "tv" : "movie");
  const tur: "film" | "dizi" = medya === "tv" ? "dizi" : "film";
  const tarih = r.release_date ?? r.first_air_date ?? "";
  const turIdleri = r.genre_ids ?? r.genres?.map((g) => g.id) ?? [];
  return {
    id: tur === "dizi" ? -r.id : r.id,
    baslik: r.title ?? r.name ?? "(başlıksız)",
    orjinalBaslik: r.original_title ?? r.original_name,
    posterYolu: r.poster_path,
    arkaplanYolu: r.backdrop_path,
    ozet: r.overview ?? "",
    yil: tarih ? Number(tarih.slice(0, 4)) : null,
    tarih: tarih || null,
    tmdbPuani: r.vote_average ?? 0,
    tur: tur || varsayilanTur,
    anime: r.original_language === "ja" && turIdleri.includes(ANIMASYON),
  };
}

// TMDB 500. sayfadan sonrasını vermiyor.
function sayfaSonucu(data: TmdbTrendingSonuc | null, varsayilanTur: "film" | "dizi"): YapimSayfasi {
  if (!data) return { yapimlar: [], toplamSayfa: 0 };
  return {
    yapimlar: data.results
      .map((r) => yapimdenCevir(r, varsayilanTur)),
    toplamSayfa: Math.min(data.total_pages ?? 1, 500),
  };
}

export async function trendYapimlar(kategori: "film" | "dizi" | "hepsi" = "hepsi"): Promise<TmdbYapim[]> {
  const yolTur = kategori === "film" ? "movie" : kategori === "dizi" ? "tv" : "all";
  const data = await tmdbFetch<TmdbTrendingSonuc>(`/trending/${yolTur}/week`);
  if (!data) return [];
  return data.results.map((r) => yapimdenCevir(r, kategori === "dizi" ? "dizi" : "film"));
}

export async function vizyondakiFilmler(): Promise<TmdbYapim[]> {
  const data = await tmdbFetch<TmdbTrendingSonuc>("/movie/now_playing", {
    region: "TR",
  });
  if (!data) return [];
  return data.results.map((r) => yapimdenCevir({ ...r, media_type: "movie" }, "film"));
}

// TMDB "upcoming" listesine çoktan vizyona girmişleri de karıştırıyor: yalnızca bugünden sonrası, tarih sırasıyla.
export async function yakindaFilmler(): Promise<TmdbYapim[]> {
  const data = await tmdbFetch<TmdbTrendingSonuc>("/movie/upcoming", {
    region: "TR",
  });
  if (!data) return [];
  const bugun = new Date().toISOString().slice(0, 10);
  return data.results
    .map((r) => yapimdenCevir({ ...r, media_type: "movie" }, "film"))
    .filter((y) => y.tarih && y.tarih > bugun)
    .sort((a, b) => a.tarih!.localeCompare(b.tarih!));
}

export async function yapimAra(sorgu: string): Promise<TmdbYapim[]> {
  if (!sorgu.trim()) return [];
  const data = await tmdbFetch<TmdbTrendingSonuc>("/search/multi", { query: sorgu });
  if (!data) return [];
  return data.results
    .filter((r) => r.media_type === "movie" || r.media_type === "tv")
    .map((r) => yapimdenCevir(r, "film"));
}

/* ---------------------------------------------------------------------------
   Keşfet: arama, haftanın gündemi ya da süzgeçli liste — sayfa sayfa.
--------------------------------------------------------------------------- */

export async function kesfetSayfasi(s: KesfetSecimi): Promise<YapimSayfasi> {
  const sayfa = String(s.sayfa);

  if (s.sorgu) {
    const data = await tmdbFetch<TmdbTrendingSonuc>("/search/multi", { query: s.sorgu, page: sayfa });
    if (!data) return { yapimlar: [], toplamSayfa: 0 };
    const yalnizYapim = data.results.filter((r) => r.media_type === "movie" || r.media_type === "tv");
    const { yapimlar, toplamSayfa } = sayfaSonucu({ ...data, results: yalnizYapim }, "film");
    return {
      yapimlar: yapimlar.filter((y) => s.tur === "hepsi" || (s.tur === "anime" ? y.anime : y.tur === s.tur)),
      toplamSayfa,
    };
  }

  // Süzgeç yoksa haftanın gündemi (animenin ayrı bir gündemi yok, süzgeçle gelir).
  if (!suzgecVarMi(s) && s.tur !== "anime") {
    const yolTur = s.tur === "film" ? "movie" : s.tur === "dizi" ? "tv" : "all";
    return sayfaSonucu(
      await tmdbFetch<TmdbTrendingSonuc>(`/trending/${yolTur}/week`, { page: sayfa }),
      s.tur === "dizi" ? "dizi" : "film"
    );
  }

  const janr = JANRLAR.find((j) => j.kod === s.janr);
  const istenen: ("film" | "dizi")[] = s.tur === "hepsi" ? ["film", "dizi"] : [s.tur === "film" ? "film" : "dizi"];
  // Seçilen janrın o türde karşılığı yoksa (ör. korku dizisi) o türü hiç sorma.
  const turler = istenen.filter((t) => !janr || janr[t]);
  const listeler = await Promise.all(
    turler.map(async (t) =>
      sayfaSonucu(
        await tmdbFetch<TmdbTrendingSonuc>(t === "film" ? "/discover/movie" : "/discover/tv", {
          ...suzgecParametreleri(s, t, janr?.[t]),
          page: sayfa,
        }),
        t
      )
    )
  );
  if (listeler.length === 1) return listeler[0];

  // Film ve dizi birlikte: puan sıralamasında gerçekten sırala, diğerlerinde birer birer diz.
  const hepsi: TmdbYapim[] = [];
  const enUzun = Math.max(0, ...listeler.map((l) => l.yapimlar.length));
  for (let i = 0; i < enUzun; i++) {
    for (const l of listeler) if (l.yapimlar[i]) hepsi.push(l.yapimlar[i]);
  }
  if (s.sirala === "puan") hepsi.sort((a, b) => b.tmdbPuani - a.tmdbPuani);
  return { yapimlar: hepsi, toplamSayfa: Math.max(0, ...listeler.map((l) => l.toplamSayfa)) };
}

function suzgecParametreleri(s: KesfetSecimi, tur: "film" | "dizi", janrId?: number): Record<string, string> {
  const tarih = tur === "film" ? "primary_release_date" : "first_air_date";
  const p: Record<string, string> = { include_adult: "false" };

  const janrlar = [s.tur === "anime" ? ANIMASYON : null, janrId ?? null].filter((x) => x !== null);
  if (janrlar.length) p.with_genres = janrlar.join(",");
  if (s.tur === "anime") p.with_original_language = "ja";

  const aralik = yilAraligi(s.yil);
  if (aralik) {
    p[`${tarih}.gte`] = `${aralik[0]}-01-01`;
    p[`${tarih}.lte`] = `${aralik[1]}-12-31`;
  }

  if (s.sirala === "puan") {
    p.sort_by = "vote_average.desc";
    p["vote_count.gte"] = "300"; // üç kişinin 10 verdiği yapım zirveye oturmasın
  } else if (s.sirala === "yeni") {
    const bugun = new Date().toISOString().slice(0, 10);
    p.sort_by = `${tarih}.desc`;
    p["vote_count.gte"] = "10";
    if (!p[`${tarih}.lte`] || p[`${tarih}.lte`] > bugun) p[`${tarih}.lte`] = bugun;
  } else {
    p.sort_by = "popularity.desc";
  }
  return p;
}

/* ---------------------------------------------------------------------------
   Yapım sayfası
--------------------------------------------------------------------------- */

export type YapimAyrintisi = TmdbYapim & {
  janrlar: string[];
  sure: string | null; // "2 sa 16 dk" ya da "8 sezon · 73 bölüm"
  yaratici: { etiket: string; adlar: string[] } | null;
  oyuncular: { id: number; ad: string; rol: string; foto: string | null }[];
  fragman: string | null; // YouTube adresi
  platformlar: { ad: string; logo: string | null }[]; // Türkiye'de abonelikle izlenebilenler
  platformBaglantisi: string | null;
  benzerler: TmdbYapim[];
};

type TmdbDetay = TmdbTrendingSonuc["results"][number] & {
  runtime?: number | null;
  number_of_seasons?: number;
  number_of_episodes?: number;
  created_by?: { name: string }[];
  credits?: {
    cast?: { id: number; name: string; character?: string; profile_path: string | null }[];
    crew?: { name: string; job: string }[];
  };
  videos?: { results: { site: string; type: string; key: string; iso_639_1: string }[] };
  "watch/providers"?: {
    results?: Record<string, { link?: string; flatrate?: { provider_name: string; logo_path: string | null }[] }>;
  };
  recommendations?: TmdbTrendingSonuc;
};

function sureMetni(d: TmdbDetay): string | null {
  if (d.runtime) {
    const sa = Math.floor(d.runtime / 60);
    const dk = d.runtime % 60;
    return [sa ? `${sa} sa` : "", dk ? `${dk} dk` : ""].filter(Boolean).join(" ");
  }
  if (d.number_of_seasons) {
    return `${d.number_of_seasons} sezon${d.number_of_episodes ? ` · ${d.number_of_episodes} bölüm` : ""}`;
  }
  return null;
}

export async function yapimAyrintisi(id: number): Promise<YapimAyrintisi | null> {
  const tur = id < 0 ? "dizi" : "film";
  const d = await tmdbFetch<TmdbDetay>(tur === "dizi" ? `/tv/${-id}` : `/movie/${id}`, {
    append_to_response: "credits,videos,watch/providers,recommendations",
    include_video_language: "tr,en",
  });
  if (!d) return null;

  const yonetmenler = (d.credits?.crew ?? []).filter((k) => k.job === "Director").map((k) => k.name);
  const yaratanlar = (d.created_by ?? []).map((k) => k.name);
  const videolar = (d.videos?.results ?? []).filter((v) => v.site === "YouTube" && v.type === "Trailer");
  const fragman = videolar.find((v) => v.iso_639_1 === "tr") ?? videolar[0];
  const tr = d["watch/providers"]?.results?.TR;

  return {
    ...yapimdenCevir({ ...d, media_type: tur === "dizi" ? "tv" : "movie" }, tur),
    janrlar: (d.genres ?? []).map((g) => g.name),
    sure: sureMetni(d),
    yaratici: yonetmenler.length
      ? { etiket: "Yönetmen", adlar: [...new Set(yonetmenler)].slice(0, 3) }
      : yaratanlar.length
        ? { etiket: "Yaratan", adlar: yaratanlar.slice(0, 3) }
        : null,
    oyuncular: (d.credits?.cast ?? []).slice(0, 12).map((k) => ({
      id: k.id,
      ad: k.name,
      rol: k.character ?? "",
      foto: posterUrl(k.profile_path, "w185"),
    })),
    fragman: fragman ? `https://www.youtube.com/watch?v=${encodeURIComponent(fragman.key)}` : null,
    platformlar: (tr?.flatrate ?? []).map((p) => ({ ad: p.provider_name, logo: posterUrl(p.logo_path, "w92") })),
    platformBaglantisi: tr?.link?.startsWith("https://") ? tr.link : null,
    benzerler: sayfaSonucu(d.recommendations ?? null, tur).yapimlar.filter((y) => y.posterYolu).slice(0, 12),
  };
}

// id: yukarıdaki kurala göre (eksi = dizi).
export async function yapimDetay(id: number): Promise<TmdbYapim | null> {
  const tur = id < 0 ? "dizi" : "film";
  const yol = tur === "dizi" ? `/tv/${-id}` : `/movie/${id}`;
  const data = await tmdbFetch<TmdbTrendingSonuc["results"][number]>(yol);
  if (!data) return null;
  return yapimdenCevir(data, tur);
}

// Birden fazla movie_id için poster + başlık çek (profil/keşfet grid'leri için).
export async function yapimlariIdyeGoreCek(idler: number[]): Promise<Map<number, TmdbYapim>> {
  const sonuc = new Map<number, TmdbYapim>();
  if (!idler.length || !tmdbHazirMi()) return sonuc;
  // Eski kayıtlarda diziler de artı sayıyla duruyor: böyle bir film yoksa dizi olarak dene.
  const yapimlar = await Promise.all(
    idler.map(async (id) => (await yapimDetay(id)) ?? (id > 0 ? yapimDetay(-id) : null))
  );
  yapimlar.forEach((y, i) => {
    if (y) sonuc.set(idler[i], { ...y, id: idler[i] });
  });
  return sonuc;
}
