import { createClient } from "@/lib/supabase/server";
import { kurulumEksikMi } from "@/lib/hata";

export type SikayetDurumu = "acik" | "kaldirildi" | "reddedildi";

export type HedefTuru = "entry" | "gonderi" | "bulusma" | "salon" | "salon_yorumu" | "oda" | "kullanici" | "sohbet";

export type SikayetGrubu = {
  hedef_tur: HedefTuru;
  hedef_id: string;
  adet: number;
  son: string;
  sebepler: { id: string; sebep: string; bildiren: string | null; bildiren_id: string | null; zaman: string }[];
  // İçerik silinmişse null.
  hedef: {
    metin?: string;
    baslik?: string;
    sahip_id?: string;
    sahip?: string;
    baglanti?: string;
    iptal?: boolean;
    // sohbet
    a_id?: string;
    a?: string;
    b_id?: string;
    b?: string;
    mesajlar?: { kim: string; tur: string; metin: string; zaman: string }[];
  } | null;
};

export const TUR_ADI: Record<HedefTuru, string> = {
  entry: "Entry",
  gonderi: "Akış gönderisi",
  bulusma: "Cosplay buluşması",
  salon: "Salon",
  salon_yorumu: "Salon yorumu",
  oda: "Oyun odası",
  kullanici: "Kullanıcı",
  sohbet: "Sohbet",
};

// Menüdeki rozet: yönetici değilse null (bağlantı hiç görünmez).
export async function bekleyenSikayet(): Promise<number | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("bekleyen_sikayet_sayisi");
  if (error || typeof data !== "number") return null;
  return data;
}

export async function sikayetler(durum: SikayetDurumu): Promise<{
  liste: SikayetGrubu[];
  yetkisiz: boolean;
  kurulumEksik: boolean;
}> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("sikayet_listesi", { p_durum: durum });
  if (error) {
    return { liste: [], yetkisiz: !kurulumEksikMi(error), kurulumEksik: kurulumEksikMi(error) };
  }
  return { liste: (data as SikayetGrubu[] | null) ?? [], yetkisiz: false, kurulumEksik: false };
}
