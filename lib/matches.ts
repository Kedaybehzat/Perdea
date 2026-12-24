// matches tablosu + Beğen/Geç kararları.
// RLS: insert/select sadece auth.uid() = user_id ile sınırlı.
// Karşılıklı eşleşme için security-definer SQL fonksiyonu kullanılıyor.

import { createClient } from "@/lib/supabase/server";
import { hataMesaji } from "@/lib/hata";

export type Karar = "begen" | "gec";

export async function kararVer(
  adayId: string,
  karar: Karar
): Promise<{ hata?: string; karsilikliEslesme?: boolean }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { hata: "Giriş gerekli." };
  if (user.id === adayId) return { hata: "Kendine karar veremezsin." };

  const { error } = await supabase
    .from("matches")
    .upsert(
      { user_id: user.id, aday_id: adayId, karar },
      { onConflict: "user_id,aday_id" }
    );
  if (error) return { hata: hataMesaji(error) };

  if (karar === "begen") {
    const { data } = await supabase.rpc("karsilikli_eslesme", { aday: adayId });
    return { karsilikliEslesme: Boolean(data) };
  }
  return { karsilikliEslesme: false };
}

// Profilde "Beğen" mi, "bekleniyor" mu, "Mesaj yaz" mı göstereceğimizi belirler.
export async function eslesmeDurumu(kisiId: string): Promise<"yok" | "bekliyor" | "eslesti"> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return "yok";
  const { data: benim } = await supabase
    .from("matches").select("karar").eq("user_id", user.id).eq("aday_id", kisiId).maybeSingle();
  if (benim?.karar !== "begen") return "yok";
  // Ben beğenmeden sormayız: 2026-12-24 SQL dosyası çalışmadıysa RPC tek taraflı beğeniyi sızdırır.
  const { data: oDaBegendi } = await supabase.rpc("karsilikli_eslesme", { aday: kisiId });
  return oDaBegendi ? "eslesti" : "bekliyor";
}

// En son geçtiğim kişi (son bir saat içinde) — "geri al" için.
export async function sonGectigim(): Promise<{ id: string; ad: string } | null> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const birSaatOnce = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { data } = await supabase
    .from("matches")
    .select("aday_id")
    .eq("user_id", user.id)
    .eq("karar", "gec")
    .gt("created_at", birSaatOnce)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!data) return null;
  const { data: kisi } = await supabase
    .from("users")
    .select("display_name, username")
    .eq("id", data.aday_id)
    .maybeSingle();
  return { id: data.aday_id, ad: kisi?.display_name || kisi?.username || "Bu kişi" };
}

// Geçtiklerimi yeniden aday yap: tek kişi ya da hepsi. Beğeni geri alınmaz (RLS de izin vermez).
export async function gecmeyiGeriAl(adayId?: string): Promise<{ hata?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { hata: "Giriş gerekli." };
  let sorgu = supabase.from("matches").delete().eq("user_id", user.id).eq("karar", "gec");
  if (adayId) sorgu = sorgu.eq("aday_id", adayId);
  const { error } = await sorgu;
  if (error) return { hata: hataMesaji(error) };
  return {};
}
