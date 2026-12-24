// Engellediğim kişiler: akışta, başlıklarda ve eşleşme adaylarında gösterilmez.
import { hataMesaji } from "./hata";
import { supabase } from "./supabase";

export async function engellediklerim(): Promise<Set<string>> {
  const { data } = await supabase.from("engeller").select("engellenen_id");
  return new Set((data ?? []).map((r) => r.engellenen_id as string));
}

export type EngelliKisi = { id: string; username: string | null; display_name: string | null; avatar_url: string | null };

export async function engellediklerimListesi(): Promise<EngelliKisi[]> {
  const idler = [...(await engellediklerim())];
  if (!idler.length) return [];
  const { data } = await supabase.from("users").select("id, username, display_name, avatar_url").in("id", idler).order("username");
  return (data ?? []) as EngelliKisi[];
}

export async function engeliKaldir(benId: string, kisiId: string): Promise<{ hata?: string }> {
  const { error } = await supabase.from("engeller").delete().eq("engelleyen_id", benId).eq("engellenen_id", kisiId);
  return error ? { hata: hataMesaji(error) } : {};
}
