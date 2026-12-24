// Bir kişinin profil sayfasında gösterilen sinema bilgisi (kendi profilim + başkalarının profili).
import { supabase } from "./supabase";

export type ProfilOzeti = {
  favoriler: number[];
  favoriSayisi: number;
  puanlar: { id: number; puan: number }[];
  puanSayisi: number;
  ortalama: string;
};

export const BOS_OZET: ProfilOzeti = { favoriler: [], favoriSayisi: 0, puanlar: [], puanSayisi: 0, ortalama: "—" };

export async function profilOzeti(userId: string, favoriSiniri: number): Promise<ProfilOzeti> {
  const [f, p] = await Promise.all([
    supabase
      .from("favorites")
      .select("movie_id", { count: "exact" })
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(favoriSiniri),
    supabase
      .from("ratings")
      .select("movie_id, score", { count: "exact" })
      .eq("user_id", userId)
      .order("updated_at", { ascending: false })
      .limit(12),
  ]);
  const favoriler = (f.data ?? []).map((r) => r.movie_id as number);
  const puanlar = (p.data ?? []).map((r) => ({ id: r.movie_id as number, puan: r.score as number }));
  return {
    favoriler,
    favoriSayisi: f.count ?? favoriler.length,
    puanlar,
    puanSayisi: p.count ?? puanlar.length,
    // Web'deki gibi son 12 puanın ortalaması.
    ortalama: puanlar.length ? (puanlar.reduce((t, x) => t + x.puan, 0) / puanlar.length).toFixed(1) : "—",
  };
}

export async function ortakFavoriSayisi(benId: string, digerId: string): Promise<number> {
  const { data } = await supabase.from("favorites").select("movie_id").eq("user_id", benId);
  const idler = (data ?? []).map((r) => r.movie_id as number);
  if (!idler.length) return 0;
  const { count } = await supabase
    .from("favorites")
    .select("movie_id", { count: "exact", head: true })
    .eq("user_id", digerId)
    .in("movie_id", idler);
  return count ?? 0;
}
