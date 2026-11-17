import type { SupabaseClient } from "@supabase/supabase-js";

// Hesap silinmeden önce kişinin yüklediği dosyaları sil (sohbet fotoğraf/sesleri, profil fotoğrafları).
// Supabase dosyaların SQL ile silinmesine izin vermediği için bu adım Storage API ile yapılır.
// En iyi çaba: bir dosya silinemese bile hesap silme işlemi sürer.
export async function dosyalarimiSil(supabase: SupabaseClient, benId: string): Promise<void> {
  try {
    const { data: medya } = await supabase.rpc("medya_dosyalarim");
    const yollar = ((medya as string[] | null) ?? []).filter(Boolean);
    for (let i = 0; i < yollar.length; i += 100) {
      await supabase.storage.from("sohbet-medya").remove(yollar.slice(i, i + 100));
    }
  } catch {
    // migration çalıştırılmamış olabilir
  }
  try {
    const { data: avatarlar } = await supabase.storage.from("avatarlar").list(benId, { limit: 1000 });
    const yollar = (avatarlar ?? []).map((d) => `${benId}/${d.name}`);
    if (yollar.length) await supabase.storage.from("avatarlar").remove(yollar);
  } catch {
    // önemli değil
  }
}
