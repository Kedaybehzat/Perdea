// Bir yapımın Perdea tarafı: topluluk puanı, benim durumum, izleme listesi, vitrin, tam listeler.
// Web karşılığı: lib/yapim.ts. Yeni bölümler docs/migrations/2026-12-24_yapim_liste_eslesme.sql ister.
import { router } from "expo-router";
import { hataMesaji, kurulumEksikMi } from "./hata";
import { supabase } from "./supabase";
import type { Yapim } from "./tmdb";

export const VITRIN_SINIRI = 4;
export const LISTE_BOYU = 30;

// Adres web ile aynı: dizi -1399 → /yapim/dizi-1399
export function yapimaGit(id: number, y?: Pick<Yapim, "tur">) {
  // Eski kayıtlarda dizi artı sayıyla durabiliyor.
  const dizi = id < 0 || y?.tur === "dizi";
  router.push({ pathname: "/yapim/[kod]", params: { kod: `${dizi ? "dizi" : "film"}-${Math.abs(id)}` } });
}

export function yapimIdCoz(kod: string): number | null {
  const m = kod.match(/^(film|dizi)-([1-9]\d{0,8})$/);
  if (!m) return null;
  return m[1] === "dizi" ? -Number(m[2]) : Number(m[2]);
}

export type Seven = { id: string; username: string | null; display_name: string | null; avatar_url: string | null };
export type YapimOzeti = {
  ortalama: number | null;
  puan_sayisi: number;
  favori_sayisi: number;
  dagilim: number[]; // 1'den 10'a kaçar kişi
  sevenler: Seven[];
};

export async function yapimOzeti(id: number): Promise<YapimOzeti | null> {
  const { data, error } = await supabase.rpc("yapim_ozeti", { p_movie: id });
  return error ? null : (data as YapimOzeti | null);
}

export type BenimDurumum = { favori: boolean; puan: number | null; listede: boolean; listeHazir: boolean };

export async function yapimdakiDurumum(benId: string, id: number): Promise<BenimDurumum> {
  const [f, p, l] = await Promise.all([
    supabase.from("favorites").select("movie_id").eq("user_id", benId).eq("movie_id", id).maybeSingle(),
    supabase.from("ratings").select("score").eq("user_id", benId).eq("movie_id", id).maybeSingle(),
    supabase.from("izleme_listesi").select("movie_id").eq("user_id", benId).eq("movie_id", id).maybeSingle(),
  ]);
  return {
    favori: Boolean(f.data),
    puan: (p.data?.score as number | undefined) ?? null,
    listede: Boolean(l.data),
    listeHazir: !kurulumEksikMi(l.error),
  };
}

type Sonuc = { hata?: string };
const sonuc = (error: { message?: string; code?: string } | null): Sonuc => (error ? { hata: hataMesaji(error) } : {});

async function listeyeYaz(tablo: "favorites" | "izleme_listesi", benId: string, id: number, ekle: boolean): Promise<Sonuc> {
  const { error } = ekle
    ? await supabase.from(tablo).upsert({ user_id: benId, movie_id: id }, { onConflict: "user_id,movie_id", ignoreDuplicates: true })
    : await supabase.from(tablo).delete().eq("user_id", benId).eq("movie_id", id);
  return sonuc(error);
}

export const favoriYaz = (benId: string, id: number, ekle: boolean) => listeyeYaz("favorites", benId, id, ekle);
export const izlenecekYaz = (benId: string, id: number, ekle: boolean) => listeyeYaz("izleme_listesi", benId, id, ekle);

export async function puanYaz(benId: string, id: number, puan: number | null): Promise<Sonuc> {
  const { error } =
    puan === null
      ? await supabase.from("ratings").delete().eq("user_id", benId).eq("movie_id", id)
      : await supabase.from("ratings").upsert({ user_id: benId, movie_id: id, score: puan }, { onConflict: "user_id,movie_id" });
  return sonuc(error);
}

/* ---- Tam listeler, sayfa sayfa ---- */

export type ListeTuru = "favori" | "puan" | "izlenecek";
export type ListeSatiri = { id: number; puan?: number };

export async function listeSayfasi(
  userId: string,
  tur: ListeTuru,
  sayfa: number,
  sirala: "yeni" | "puan" = "yeni"
): Promise<{ satirlar: ListeSatiri[]; toplam: number; hata?: string }> {
  const bas = (sayfa - 1) * LISTE_BOYU;
  const son = bas + LISTE_BOYU - 1;
  if (tur === "puan") {
    let sorgu = supabase.from("ratings").select("movie_id, score", { count: "exact" }).eq("user_id", userId);
    if (sirala === "puan") sorgu = sorgu.order("score", { ascending: false });
    const { data, count, error } = await sorgu.order("updated_at", { ascending: false }).order("movie_id").range(bas, son);
    return {
      satirlar: (data ?? []).map((r) => ({ id: r.movie_id as number, puan: r.score as number })),
      toplam: count ?? 0,
      ...sonuc(error),
    };
  }
  const { data, count, error } = await supabase
    .from(tur === "favori" ? "favorites" : "izleme_listesi")
    .select("movie_id", { count: "exact" })
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .order("movie_id")
    .range(bas, son);
  return { satirlar: (data ?? []).map((r) => ({ id: r.movie_id as number })), toplam: count ?? 0, ...sonuc(error) };
}

/* ---- Vitrin: seçilen en çok 4 favori; seçilmediyse son 4 favori ---- */

export async function vitrinGetir(userId: string): Promise<{ idler: number[]; elleSecilmis: boolean }> {
  // Sütun yoksa (SQL çalışmadıysa) hata verir; o zaman son favoriler gösterilir.
  const { data: kisi } = await supabase.from("users").select("vitrin").eq("id", userId).maybeSingle();
  const secili = (kisi?.vitrin as number[] | undefined) ?? [];
  if (secili.length) {
    const { data } = await supabase.from("favorites").select("movie_id").eq("user_id", userId).in("movie_id", secili);
    const duran = new Set((data ?? []).map((f) => f.movie_id as number));
    const idler = secili.filter((id) => duran.has(id));
    if (idler.length) return { idler, elleSecilmis: true };
  }
  const { data } = await supabase
    .from("favorites")
    .select("movie_id")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(VITRIN_SINIRI);
  return { idler: (data ?? []).map((f) => f.movie_id as number), elleSecilmis: false };
}

// Yeni vitrini döndürür.
export async function vitrinDegistir(benId: string, id: number, koy: boolean): Promise<Sonuc & { vitrin?: number[] }> {
  const { idler, elleSecilmis } = await vitrinGetir(benId);
  let yeni = (elleSecilmis ? idler : []).filter((x) => x !== id);
  if (koy) {
    if (yeni.length >= VITRIN_SINIRI) return { hata: `Vitrinde ${VITRIN_SINIRI} yer var. Önce birini çıkar.` };
    yeni = [...yeni, id];
  }
  const { error } = await supabase.from("users").update({ vitrin: yeni }).eq("id", benId);
  return error ? sonuc(error) : { vitrin: yeni };
}
