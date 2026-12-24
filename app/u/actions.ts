'use server'

import { revalidatePath } from "next/cache";
import { sikayetEt } from "@/lib/bulusma";
import { engeliKaldir, engelle } from "@/lib/sohbet";

export type FormDurumu = { hata?: string; tamam?: string };

// Engel her yerde etkili (akış, başlıklar, eşleşme, sohbet): hepsini tazele.
export async function kisiyiEngelle(kisiId: string): Promise<{ hata?: string }> {
  const sonuc = await engelle(kisiId);
  if (!sonuc.hata) revalidatePath("/", "layout");
  return sonuc;
}

export async function kisininEngeliniKaldir(kisiId: string): Promise<{ hata?: string }> {
  const sonuc = await engeliKaldir(kisiId);
  if (!sonuc.hata) revalidatePath("/", "layout");
  return sonuc;
}

export async function kisiSikayetAction(_onceki: FormDurumu, formData: FormData): Promise<FormDurumu> {
  const sonuc = await sikayetEt("kullanici", String(formData.get("hedefId") ?? ""), String(formData.get("sebep") ?? ""));
  if (sonuc.hata) return { hata: sonuc.hata };
  return { tamam: "Bildirimin alındı, teşekkürler. İstersen bu kişiyi engelleyebilirsin." };
}
