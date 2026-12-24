// Bir kişinin profil sayfasında gösterilen sinema bilgisi (kendi profilim + başkalarının profili).
import { supabase } from "./supabase";
import { puanMetni } from "./tmdb";
import { listeSayfasi, vitrinGetir, type ListeSatiri } from "./yapim";

export type ProfilOzeti = {
  vitrin: number[];
  vitrinSecilmis: boolean;
  favoriSayisi: number;
  puanlar: ListeSatiri[]; // son 12
  puanSayisi: number;
  ortalama: string;
};

export const BOS_OZET: ProfilOzeti = {
  vitrin: [],
  vitrinSecilmis: false,
  favoriSayisi: 0,
  puanlar: [],
  puanSayisi: 0,
  ortalama: "—",
};

export async function profilOzeti(userId: string): Promise<ProfilOzeti> {
  const [vitrin, favori, sonPuanlar, tumPuanlar] = await Promise.all([
    vitrinGetir(userId),
    supabase.from("favorites").select("movie_id", { count: "exact", head: true }).eq("user_id", userId),
    listeSayfasi(userId, "puan", 1),
    supabase.from("ratings").select("score").eq("user_id", userId).limit(1000),
  ]);
  const p = (tumPuanlar.data ?? []).map((r) => r.score as number);
  return {
    vitrin: vitrin.idler,
    vitrinSecilmis: vitrin.elleSecilmis,
    favoriSayisi: favori.count ?? 0,
    puanlar: sonPuanlar.satirlar.slice(0, 12),
    puanSayisi: sonPuanlar.toplam,
    ortalama: p.length ? puanMetni(p.reduce((t, x) => t + x, 0) / p.length) : "—",
  };
}

export async function ortakFavoriler(benId: string, digerId: string): Promise<number[]> {
  const { data: benimkiler } = await supabase.from("favorites").select("movie_id").eq("user_id", benId);
  const idler = (benimkiler ?? []).map((r) => r.movie_id as number);
  if (!idler.length) return [];
  const { data } = await supabase
    .from("favorites")
    .select("movie_id")
    .eq("user_id", digerId)
    .in("movie_id", idler)
    .order("created_at", { ascending: false });
  return (data ?? []).map((r) => r.movie_id as number);
}
