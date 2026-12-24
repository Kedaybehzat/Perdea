// Film verisi: TMDB anahtarı uygulamada YOK. Web sitesindeki /api/mobil/tmdb vekili çağrılır.
import type { KesfetSecimi } from "./kesfet-secimi";

const API = (process.env.EXPO_PUBLIC_API_URL ?? "").replace(/\/$/, "");
const GORSEL = "https://image.tmdb.org/t/p";

export type Yapim = {
  id: number; // eksi = dizi (web lib/tmdb.ts ile aynı kural)
  baslik: string;
  orjinalBaslik?: string;
  posterYolu: string | null;
  arkaplanYolu: string | null;
  ozet: string;
  yil: number | null;
  tarih?: string | null; // YYYY-AA-GG
  tmdbPuani: number;
  tur: "film" | "dizi";
  anime?: boolean;
};

export type YapimAyrintisi = Yapim & {
  janrlar: string[];
  sure: string | null;
  yaratici: { etiket: string; adlar: string[] } | null;
  oyuncular: { id: number; ad: string; rol: string; foto: string | null }[];
  fragman: string | null;
  platformlar: { ad: string; logo: string | null }[];
  platformBaglantisi: string | null;
  benzerler: Yapim[];
};

export function posterUrl(yol: string | null, boyut: "w185" | "w342" | "w500" | "w1280" = "w342"): string | null {
  return yol ? `${GORSEL}/${boyut}${yol}` : null;
}

async function istek(parametreler: Record<string, string>): Promise<Response> {
  if (!API) throw new Error("EXPO_PUBLIC_API_URL tanımlı değil.");
  return fetch(`${API}/api/mobil/tmdb?${new URLSearchParams(parametreler).toString()}`);
}

async function oku<T>(parametreler: Record<string, string>): Promise<T> {
  const yanit = await istek(parametreler);
  if (!yanit.ok) throw new Error(`Film verisi alınamadı (${yanit.status}).`);
  return (await yanit.json()) as T;
}

const cagir = async (parametreler: Record<string, string>) =>
  (await oku<{ yapimlar?: Yapim[] }>(parametreler)).yapimlar ?? [];

export async function kesfet(s: KesfetSecimi, sayfa: number): Promise<{ yapimlar: Yapim[]; toplamSayfa: number }> {
  // Aramada TMDB süzgeç desteklemiyor; yalnızca tür geçerli.
  const suzgec: Record<string, string> = s.sorgu ? { q: s.sorgu } : { janr: s.janr, yil: s.yil, sirala: s.sirala };
  return oku({ tip: "kesfet", tur: s.tur, sayfa: String(sayfa), ...suzgec });
}

// Yapım yoksa null; bağlantı ya da sunucu hatasında fırlatır.
export async function yapimAyrintisi(id: number): Promise<YapimAyrintisi | null> {
  const yanit = await istek({ tip: "detay", id: String(id) });
  if (yanit.status === 404) return null;
  if (!yanit.ok) throw new Error(`Film verisi alınamadı (${yanit.status}).`);
  return ((await yanit.json()) as { yapim: YapimAyrintisi }).yapim;
}

export const vizyondakiler = () => cagir({ tip: "vizyon" });
export const yakindakiler = () => cagir({ tip: "yakinda" });

const onbellek = new Map<number, Yapim>();

// Verilen id'lerin yapım bilgisi (afiş vitrinleri için). Bellekte saklar.
export async function yapimlar(idler: number[]): Promise<Map<number, Yapim>> {
  const eksik = [...new Set(idler)].filter((id) => !onbellek.has(id)).slice(0, 60);
  if (eksik.length) {
    try {
      (await cagir({ tip: "idler", idler: eksik.join(",") })).forEach((y) => onbellek.set(y.id, y));
    } catch {
      // Afiş gelmezse yedek kutu gösterilir.
    }
  }
  const sonuc = new Map<number, Yapim>();
  idler.forEach((id) => {
    const y = onbellek.get(id);
    if (y) sonuc.set(id, y);
  });
  return sonuc;
}

export function yapimiHatirla(y: Yapim) {
  onbellek.set(y.id, y);
}

export const turAdi = (y: Pick<Yapim, "tur" | "anime">) => (y.anime ? "Anime" : y.tur === "dizi" ? "Dizi" : "Film");

// "7,8" — puan yoksa çizgi.
export const puanMetni = (puan: number | null | undefined) => (puan ? puan.toFixed(1).replace(".", ",") : "—");
