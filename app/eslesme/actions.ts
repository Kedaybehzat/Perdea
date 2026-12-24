'use server'

import { revalidatePath } from "next/cache";
import { gecmeyiGeriAl, kararVer, type Karar } from "@/lib/matches";

export async function kararKaydet(adayId: string, karar: Karar) {
  const sonuc = await kararVer(adayId, karar);
  revalidatePath("/eslesme");
  revalidatePath("/u/[username]", "page");
  return sonuc;
}

// adayId yoksa geçtiklerimin hepsi yeniden aday olur.
export async function geriAlAction(adayId?: string) {
  const sonuc = await gecmeyiGeriAl(adayId);
  revalidatePath("/eslesme");
  return sonuc;
}
