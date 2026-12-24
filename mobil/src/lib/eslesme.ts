// Eşleşme. Hesap veritabanında: eslesme_adaylari() — web ile aynı sonuç.
// 2026-12-24 SQL dosyası çalıştırılmadıysa eskiHesap() devreye girer (web lib/eslesme.ts ile aynı).
import { engellediklerim } from "./engel";
import { hataMesaji, kurulumEksikMi } from "./hata";
import { supabase } from "./supabase";

export type Aday = {
  userId: string;
  username: string | null;
  displayName: string | null;
  bio: string | null;
  avatarUrl: string | null;
  ortakSayisi: number;
  uyumYuzdesi: number;
  puanYakinligi: number | null;
  ortakPuanSayisi: number;
  favoriIlk4: number[];
};

// sevdigim: eşleşmeye giren yapımlarımın sayısı; 0 ise önce favori seçmeli.
export type EslesmeSonucu = { sevdigim: number; gectigim: number; adaylar: Aday[] };

type RpcSonucu = {
  sevdigim: number;
  gectigim: number;
  adaylar: {
    id: string;
    username: string | null;
    display_name: string | null;
    bio: string | null;
    avatar_url: string | null;
    uyum: number;
    ortak: number;
    puan_yakinligi: number | null;
    ortak_puan: number;
    vitrin: number[];
  }[];
};

export async function adaylariGetir(benId: string, limit = 11): Promise<EslesmeSonucu> {
  const { data, error } = await supabase.rpc("eslesme_adaylari", { p_limit: limit });
  if (kurulumEksikMi(error)) return eskiHesap(benId, limit);
  if (error) throw error;
  const s = data as RpcSonucu;
  return {
    sevdigim: s.sevdigim,
    gectigim: s.gectigim,
    adaylar: s.adaylar.map((a) => ({
      userId: a.id,
      username: a.username,
      displayName: a.display_name,
      bio: a.bio,
      avatarUrl: a.avatar_url,
      ortakSayisi: a.ortak,
      uyumYuzdesi: a.uyum,
      puanYakinligi: a.puan_yakinligi,
      ortakPuanSayisi: a.ortak_puan,
      favoriIlk4: a.vitrin,
    })),
  };
}

export type Uyum = { uyum: number; ortak: number; puan_yakinligi: number | null; ortak_puan: number };

export async function uyumIle(digerId: string): Promise<Uyum | null> {
  const { data, error } = await supabase.rpc("uyum_ile", { p_diger: digerId });
  return error ? null : (data as Uyum | null);
}

export type EslesmeDurumu = "yok" | "bekliyor" | "eslesti";

// Profilde "Beğen" mi, "bekleniyor" mu, "Mesaj yaz" mı gösterileceğini belirler.
export async function eslesmeDurumu(benId: string, kisiId: string): Promise<EslesmeDurumu> {
  const { data } = await supabase.from("matches").select("karar").eq("user_id", benId).eq("aday_id", kisiId).maybeSingle();
  if (data?.karar !== "begen") return "yok";
  // Ben beğenmeden sorma: eski veritabanında bu fonksiyon tek taraflı beğeniyi sızdırıyor.
  const { data: oDaBegendi } = await supabase.rpc("karsilikli_eslesme", { aday: kisiId });
  return oDaBegendi ? "eslesti" : "bekliyor";
}

// Son bir saat içinde en son geçtiğim kişi — "Geri al" için.
export async function sonGectigim(benId: string): Promise<{ id: string; ad: string } | null> {
  const { data } = await supabase
    .from("matches")
    .select("aday_id")
    .eq("user_id", benId)
    .eq("karar", "gec")
    .gt("created_at", new Date(Date.now() - 60 * 60 * 1000).toISOString())
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!data) return null;
  const { data: kisi } = await supabase.from("users").select("display_name, username").eq("id", data.aday_id).maybeSingle();
  return { id: data.aday_id as string, ad: kisi?.display_name || kisi?.username || "Bu kişi" };
}

// Tek kişiyi ya da (adayId verilmezse) geçtiğim herkesi yeniden aday yapar.
export async function gecmeyiGeriAl(benId: string, adayId?: string): Promise<{ hata?: string }> {
  let sorgu = supabase.from("matches").delete().eq("user_id", benId).eq("karar", "gec");
  if (adayId) sorgu = sorgu.eq("aday_id", adayId);
  const { error } = await sorgu;
  return error ? { hata: hataMesaji(error) } : {};
}

async function eskiHesap(benId: string, limit: number): Promise<EslesmeSonucu> {
  const [{ data: favorilerim }, { data: puanlarim }, { data: kararlar }, engelliler] = await Promise.all([
    supabase.from("favorites").select("movie_id").eq("user_id", benId),
    supabase.from("ratings").select("movie_id, score").eq("user_id", benId),
    supabase.from("matches").select("aday_id").eq("user_id", benId),
    engellediklerim(),
  ]);
  const favoriIdleri = (favorilerim ?? []).map((f) => f.movie_id as number);
  if (!favoriIdleri.length) return { sevdigim: 0, gectigim: 0, adaylar: [] };
  const puanHaritam = new Map<number, number>((puanlarim ?? []).map((r) => [r.movie_id, r.score]));
  const kararVerdiklerim = new Set((kararlar ?? []).map((r) => r.aday_id as string));

  const { data: digerFavoriler } = await supabase
    .from("favorites")
    .select("user_id, movie_id")
    .in("movie_id", favoriIdleri)
    .neq("user_id", benId);

  const ortak = new Map<string, Set<number>>();
  (digerFavoriler ?? []).forEach((f) => {
    if (kararVerdiklerim.has(f.user_id) || engelliler.has(f.user_id)) return;
    if (!ortak.has(f.user_id)) ortak.set(f.user_id, new Set());
    ortak.get(f.user_id)!.add(f.movie_id);
  });
  if (!ortak.size) return { sevdigim: favoriIdleri.length, gectigim: 0, adaylar: [] };

  const adayIdleri = [...ortak.keys()];
  const [{ data: profiller }, { data: adayPuanlar }, { data: adayFavoriler }] = await Promise.all([
    supabase.from("users").select("id, username, display_name, bio, avatar_url").in("id", adayIdleri),
    supabase.from("ratings").select("user_id, movie_id, score").in("user_id", adayIdleri).in("movie_id", favoriIdleri),
    supabase
      .from("favorites")
      .select("user_id, movie_id, created_at")
      .in("user_id", adayIdleri)
      .order("created_at", { ascending: false }),
  ]);
  const profilHaritasi = new Map((profiller ?? []).map((p) => [p.id as string, p]));
  const adayPuanHaritasi = new Map<string, Map<number, number>>();
  (adayPuanlar ?? []).forEach((r) => {
    if (!adayPuanHaritasi.has(r.user_id)) adayPuanHaritasi.set(r.user_id, new Map());
    adayPuanHaritasi.get(r.user_id)!.set(r.movie_id, r.score);
  });
  const vitrin = new Map<string, number[]>();
  (adayFavoriler ?? []).forEach((f) => {
    if (!vitrin.has(f.user_id)) vitrin.set(f.user_id, []);
    const liste = vitrin.get(f.user_id)!;
    if (liste.length < 4) liste.push(f.movie_id);
  });

  const adaylar: (Aday & { nihaiSkor: number })[] = [];
  for (const [adayId, kume] of ortak.entries()) {
    const ortakFilmler = [...kume];
    const uyumYuzdesi = Math.round((ortakFilmler.length / favoriIdleri.length) * 100);
    let puanYakinligi: number | null = null;
    let ortakPuanSayisi = 0;
    const onun = adayPuanHaritasi.get(adayId);
    if (onun && puanHaritam.size) {
      const farklar: number[] = [];
      for (const id of ortakFilmler) {
        const b = puanHaritam.get(id);
        const o = onun.get(id);
        if (b != null && o != null) farklar.push(Math.abs(b - o));
      }
      ortakPuanSayisi = farklar.length;
      if (farklar.length) {
        const ort = farklar.reduce((t, v) => t + v, 0) / farklar.length;
        puanYakinligi = Math.max(0, Math.round(100 - (ort / 9) * 100));
      }
    }
    const p = profilHaritasi.get(adayId);
    adaylar.push({
      userId: adayId,
      username: p?.username ?? null,
      displayName: p?.display_name ?? null,
      bio: p?.bio ?? null,
      avatarUrl: p?.avatar_url ?? null,
      ortakSayisi: ortakFilmler.length,
      uyumYuzdesi,
      puanYakinligi,
      ortakPuanSayisi,
      nihaiSkor: uyumYuzdesi + (puanYakinligi != null ? Math.round(puanYakinligi * 0.3) : 0),
      favoriIlk4: vitrin.get(adayId) ?? [],
    });
  }
  adaylar.sort((a, b) => b.nihaiSkor - a.nihaiSkor);
  return { sevdigim: favoriIdleri.length, gectigim: 0, adaylar: adaylar.slice(0, limit) };
}

export async function kararVer(benId: string, adayId: string, karar: "begen" | "gec"): Promise<{ hata?: boolean; eslesti: boolean }> {
  const { error } = await supabase
    .from("matches")
    .upsert({ user_id: benId, aday_id: adayId, karar }, { onConflict: "user_id,aday_id" });
  if (error) return { hata: true, eslesti: false };
  if (karar !== "begen") return { eslesti: false };
  const { data } = await supabase.rpc("karsilikli_eslesme", { aday: adayId });
  return { eslesti: Boolean(data) };
}
