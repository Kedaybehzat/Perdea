'use server'

import { revalidatePath } from "next/cache";
import { gonderiYaz } from "@/lib/akis";
import { izlemeListesiDegistir, vitrinDegistir } from "@/lib/yapim";
import { yapimYolu } from "@/lib/yapim-yolu";

export type FormDurumu = { hata?: string; tamam?: string };

export async function izlemeListesiAction(movieId: number, ekle: boolean): Promise<{ hata?: string }> {
  const sonuc = await izlemeListesiDegistir(movieId, ekle);
  revalidatePath("/profil", "layout");
  return sonuc;
}

export async function vitrinAction(movieId: number, koy: boolean): Promise<{ hata?: string }> {
  const sonuc = await vitrinDegistir(movieId, koy);
  revalidatePath("/profil", "layout");
  return sonuc;
}

export async function yapimGonderisiAction(
  movieId: number,
  _onceki: FormDurumu,
  formData: FormData
): Promise<FormDurumu> {
  if (!Number.isInteger(movieId) || movieId === 0) return { hata: "Geçersiz yapım." };
  const sonuc = await gonderiYaz(String(formData.get("icerik") ?? ""), movieId);
  if (sonuc.hata) return { hata: sonuc.hata };
  revalidatePath(yapimYolu(movieId));
  revalidatePath("/topluluk");
  return { tamam: "Paylaşıldı. Akışta da görünür." };
}
