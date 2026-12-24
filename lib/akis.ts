// Akış: kısa gönderiler.
import { createClient } from "@/lib/supabase/server";
import { engellediklerim } from "@/lib/engel";
import { hataMesaji, kurulumEksikMi } from "@/lib/hata";

export type Gonderi = {
  id: string;
  user_id: string;
  icerik: string;
  created_at: string;
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
  begeni_sayisi: number;
  movie_id?: number | null; // hakkında olduğu yapım (varsa)
};

export const AKIS_BOYU = 30;

// Engellediklerim listede yer almaz. movieId verilirse yalnızca o yapım hakkındakiler.
export async function gonderileriGetir({
  sayfa = 1,
  limit = AKIS_BOYU,
  movieId,
}: { sayfa?: number; limit?: number; movieId?: number } = {}): Promise<{
  gonderiler: Gonderi[];
  devamiVar: boolean;
  kurulumEksik: boolean;
}> {
  const supabase = await createClient();
  const engelli = [...(await engellediklerim())];
  const bas = (sayfa - 1) * limit;
  let sorgu = supabase.from("gonderi_ozet").select("*");
  if (movieId !== undefined) sorgu = sorgu.eq("movie_id", movieId);
  if (engelli.length) sorgu = sorgu.not("user_id", "in", `(${engelli.join(",")})`);
  const { data, error } = await sorgu
    .order("created_at", { ascending: false })
    .order("id")
    .range(bas, bas + limit); // bir fazlası: devamı var mı?
  if (error) return { gonderiler: [], devamiVar: false, kurulumEksik: kurulumEksikMi(error) };
  const satirlar = (data ?? []) as Gonderi[];
  return { gonderiler: satirlar.slice(0, limit), devamiVar: satirlar.length > limit, kurulumEksik: false };
}

export async function begendigimGonderiler(idler: string[]): Promise<Set<string>> {
  if (!idler.length) return new Set();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return new Set();
  const { data } = await supabase
    .from("gonderi_begeni")
    .select("gonderi_id")
    .eq("user_id", user.id)
    .in("gonderi_id", idler);
  return new Set((data ?? []).map((r) => r.gonderi_id as string));
}

export async function gonderiYaz(icerik: string, movieId?: number): Promise<{ hata?: string }> {
  const metin = icerik.trim();
  if (!metin) return { hata: "Bir şeyler yaz." };
  if (metin.length > 500) return { hata: "Gönderi en çok 500 karakter olabilir." };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { hata: "Giriş gerekli." };
  const { error } = await supabase.from("gonderiler").insert({
    user_id: user.id,
    icerik: metin,
    ...(movieId ? { movie_id: movieId } : {}),
  });
  if (error) return { hata: hataMesaji(error) };
  return {};
}

export async function gonderiSil(id: string): Promise<{ hata?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.from("gonderiler").delete().eq("id", id);
  if (error) return { hata: hataMesaji(error) };
  return {};
}

export async function gonderiBegeniDegistir(id: string, begen: boolean): Promise<{ hata?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { hata: "Giriş gerekli." };
  const { error } = begen
    ? await supabase
        .from("gonderi_begeni")
        .upsert({ gonderi_id: id, user_id: user.id }, { onConflict: "gonderi_id,user_id", ignoreDuplicates: true })
    : await supabase.from("gonderi_begeni").delete().eq("gonderi_id", id).eq("user_id", user.id);
  if (error) return { hata: hataMesaji(error) };
  return {};
}
