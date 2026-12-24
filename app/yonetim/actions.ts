'use server'

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { hataMesaji } from "@/lib/hata";

function geri(sekme: string, mesaj: { tamam?: string; hata?: string }): never {
  const q = new URLSearchParams({ durum: sekme });
  if (mesaj.tamam) q.set("tamam", mesaj.tamam);
  if (mesaj.hata) q.set("hata", mesaj.hata);
  redirect(`/yonetim?${q.toString()}`);
}

export async function sikayetKarari(formData: FormData) {
  const tur = String(formData.get("tur") ?? "");
  const hedef = String(formData.get("hedef") ?? "");
  const karar = String(formData.get("karar") ?? "");
  if (!tur || !hedef || (karar !== "kaldir" && karar !== "reddet")) geri("acik", { hata: "Geçersiz istek." });

  const supabase = await createClient();
  const { error } = await supabase.rpc("sikayet_karar", { p_tur: tur, p_hedef: hedef, p_karar: karar });
  if (error) geri("acik", { hata: hataMesaji(error) });

  revalidatePath("/", "layout");
  geri("acik", { tamam: karar === "kaldir" ? "İçerik kaldırıldı." : "Şikayet reddedildi." });
}

export async function hesapKapat(formData: FormData) {
  const kullanici = String(formData.get("kullanici") ?? "");
  const onay = String(formData.get("onay") ?? "").trim().toLocaleUpperCase("tr");
  if (onay !== "KAPAT") geri("acik", { hata: "Hesabı kapatmak için kutuya KAPAT yaz." });

  const supabase = await createClient();
  const { error } = await supabase.rpc("hesap_kapat", { p_user: kullanici });
  if (error) geri("acik", { hata: hataMesaji(error) });

  revalidatePath("/", "layout");
  geri("acik", { tamam: "Hesap kapatıldı." });
}
