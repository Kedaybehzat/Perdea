// Engellediğim kişiler: akışta, başlıklarda ve eşleşme adaylarında gösterilmez.
import { supabase } from "./supabase";

export async function engellediklerim(): Promise<Set<string>> {
  const { data } = await supabase.from("engeller").select("engellenen_id");
  return new Set((data ?? []).map((r) => r.engellenen_id as string));
}
