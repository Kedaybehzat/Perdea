// Bir yapımın Perdea tarafı: topluluk puanı, sevenler, benim durumum, izleme listesi, vitrin, listeler.
import { createClient } from "@/lib/supabase/server";
import { hataMesaji, kurulumEksikMi } from "@/lib/hata";
import type { Kisi } from "@/lib/sohbet-tipleri";

export const YAPIM_MIGRATION = "docs/migrations/2026-12-24_yapim_liste_eslesme.sql";
export const VITRIN_SINIRI = 4;

export type YapimOzeti = {
  ortalama: number | null;
  puan_sayisi: number;
  favori_sayisi: number;
  dagilim: number[]; // 1'den 10'a kaçar kişi
  sevenler: Kisi[];
};

export async function yapimOzeti(movieId: number): Promise<YapimOzeti | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("yapim_ozeti", { p_movie: movieId });
  if (error || !data) return null;
  return data as YapimOzeti;
}

export type BenimDurumum = { favori: boolean; puan: number | null; listede: boolean; listeHazir: boolean };

export async function yapimdakiDurumum(movieId: number): Promise<BenimDurumum> {
  const bos = { favori: false, puan: null, listede: false, listeHazir: true };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return bos;
  const [f, p, l] = await Promise.all([
    supabase.from("favorites").select("id").eq("user_id", user.id).eq("movie_id", movieId).maybeSingle(),
    supabase.from("ratings").select("score").eq("user_id", user.id).eq("movie_id", movieId).maybeSingle(),
    supabase.from("izleme_listesi").select("movie_id").eq("user_id", user.id).eq("movie_id", movieId).maybeSingle(),
  ]);
  return {
    favori: Boolean(f.data),
    puan: p.data?.score ?? null,
    listede: Boolean(l.data),
    listeHazir: !kurulumEksikMi(l.error),
  };
}

export async function izlemeListesiDegistir(movieId: number, ekle: boolean): Promise<{ hata?: string }> {
  if (!Number.isInteger(movieId) || movieId === 0) return { hata: "Geçersiz yapım." };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { hata: "Giriş gerekli." };
  const { error } = ekle
    ? await supabase
        .from("izleme_listesi")
        .upsert({ user_id: user.id, movie_id: movieId }, { onConflict: "user_id,movie_id", ignoreDuplicates: true })
    : await supabase.from("izleme_listesi").delete().eq("user_id", user.id).eq("movie_id", movieId);
  if (error) return { hata: hataMesaji(error) };
  return {};
}

/* ---- Profildeki listeler (favori / puan / izlenecek), sayfa sayfa ---- */

export type ListeTuru = "favori" | "puan" | "izlenecek";
export type ListeSatiri = { movie_id: number; score?: number };
export const LISTE_BOYU = 30;

export async function listeSayfasi(
  userId: string,
  tur: ListeTuru,
  sayfa: number,
  sirala: "yeni" | "puan" = "yeni"
): Promise<{ satirlar: ListeSatiri[]; toplam: number; kurulumEksik: boolean }> {
  const supabase = await createClient();
  const bas = (sayfa - 1) * LISTE_BOYU;
  const son = bas + LISTE_BOYU - 1;

  if (tur === "puan") {
    let sorgu = supabase.from("ratings").select("movie_id, score", { count: "exact" }).eq("user_id", userId);
    if (sirala === "puan") sorgu = sorgu.order("score", { ascending: false });
    const { data, count } = await sorgu.order("updated_at", { ascending: false }).order("movie_id").range(bas, son);
    return { satirlar: (data ?? []) as ListeSatiri[], toplam: count ?? 0, kurulumEksik: false };
  }

  const { data, count, error } = await supabase
    .from(tur === "favori" ? "favorites" : "izleme_listesi")
    .select("movie_id", { count: "exact" })
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .order("movie_id")
    .range(bas, son);
  return { satirlar: (data ?? []) as ListeSatiri[], toplam: count ?? 0, kurulumEksik: kurulumEksikMi(error) };
}

export async function izlemeListesiSayisi(userId: string): Promise<number | null> {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("izleme_listesi")
    .select("movie_id", { count: "exact", head: true })
    .eq("user_id", userId);
  return error ? null : count ?? 0;
}

// Profil özeti: sayılar + TÜM puanların ortalaması (son 12'nin değil).
export async function profilSayilari(userId: string): Promise<{ favori: number; puan: number; ortalama: string }> {
  const supabase = await createClient();
  const [{ count: favori }, { data: puanlar, count: puan }] = await Promise.all([
    supabase.from("favorites").select("id", { count: "exact", head: true }).eq("user_id", userId),
    supabase.from("ratings").select("score", { count: "exact" }).eq("user_id", userId).limit(1000),
  ]);
  const p = puanlar ?? [];
  return {
    favori: favori ?? 0,
    puan: puan ?? 0,
    ortalama: p.length ? (p.reduce((t, x) => t + x.score, 0) / p.length).toFixed(1).replace(".", ",") : "—",
  };
}

/* ---- Vitrin: kişinin seçtiği en çok 4 favori; seçmediyse son 4 favori ---- */

export async function vitrinGetir(
  userId: string,
  secili: number[] | null | undefined
): Promise<{ idler: number[]; elleSecilmis: boolean }> {
  const supabase = await createClient();
  if (secili?.length) {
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

export async function vitrinDegistir(movieId: number, koy: boolean): Promise<{ hata?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { hata: "Giriş gerekli." };
  const { data: profil, error: okuma } = await supabase.from("users").select("vitrin").eq("id", user.id).single();
  if (okuma) return { hata: hataMesaji(okuma) };

  // Favoriden çıkarılmış olanlar yer kaplamasın.
  const { idler, elleSecilmis } = await vitrinGetir(user.id, profil.vitrin as number[]);
  const simdiki = elleSecilmis ? idler : [];
  let yeni = simdiki.filter((id) => id !== movieId);
  if (koy) {
    if (yeni.length >= VITRIN_SINIRI) return { hata: `Vitrinde ${VITRIN_SINIRI} yer var. Önce birini çıkar.` };
    yeni = [...yeni, movieId];
  }
  const { error } = await supabase.from("users").update({ vitrin: yeni }).eq("id", user.id);
  if (error) return { hata: hataMesaji(error) };
  return {};
}
