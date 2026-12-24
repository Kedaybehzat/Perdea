// Engellediklerim. Akış, başlık ve profil gibi herkese açık yerlerde yazıları süzmek için.
// (Karşı tarafın beni engellediği bilgisi bilerek görünmez.)
import { createClient } from "@/lib/supabase/server";
import type { Kisi } from "@/lib/sohbet-tipleri";

export async function engellediklerim(): Promise<Set<string>> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return new Set();
  const { data } = await supabase.from("engeller").select("engellenen_id").eq("engelleyen_id", user.id);
  return new Set((data ?? []).map((r) => r.engellenen_id as string));
}

export async function engellediklerimListesi(): Promise<Kisi[]> {
  const idler = [...(await engellediklerim())];
  if (!idler.length) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("users")
    .select("id, username, display_name, avatar_url")
    .in("id", idler)
    .order("username");
  return (data ?? []) as Kisi[];
}
