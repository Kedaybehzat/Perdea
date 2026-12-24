'use client'

import { useRef, useState } from "react";
import { Camera } from "lucide-react";
import Avatar from "@/components/ui/Avatar";
import { createClient } from "@/lib/supabase/client";

const KENAR = 512;
const EN_BUYUK = 15 * 1024 * 1024;

// Ortadan kare kırpar, 512 px JPEG yapar. Fotoğrafın içindeki konum (EXIF) bilgisi de silinir.
async function kareYap(dosya: File): Promise<Blob> {
  const resim = await createImageBitmap(dosya);
  const kisa = Math.min(resim.width, resim.height);
  const kenar = Math.min(KENAR, kisa);
  const tuval = document.createElement("canvas");
  tuval.width = tuval.height = kenar;
  const cizim = tuval.getContext("2d");
  if (!cizim) throw new Error("tuval yok");
  cizim.fillStyle = "#fff";
  cizim.fillRect(0, 0, kenar, kenar);
  cizim.drawImage(resim, (resim.width - kisa) / 2, (resim.height - kisa) / 2, kisa, kisa, 0, 0, kenar, kenar);
  resim.close();
  return new Promise((coz, reddet) =>
    tuval.toBlob((b) => (b ? coz(b) : reddet(new Error("dönüştürülemedi"))), "image/jpeg", 0.88)
  );
}

// Fotoğraf seçilince hemen yüklenir; profil ancak "Kaydet"e basınca değişir (avatar_url gizli alanı).
export default function FotografAlani({ benId, ad, baslangic }: { benId: string; ad: string; baslangic: string }) {
  const [adres, setAdres] = useState(baslangic);
  const [bekliyor, setBekliyor] = useState(false);
  const [hata, setHata] = useState<string>();
  const secici = useRef<HTMLInputElement>(null);

  async function sec(e: React.ChangeEvent<HTMLInputElement>) {
    const dosya = e.target.files?.[0];
    e.target.value = "";
    if (!dosya) return;
    setHata(undefined);
    if (dosya.size > EN_BUYUK) return setHata("Fotoğraf 15 MB'tan büyük olamaz.");
    setBekliyor(true);
    try {
      const veri = await kareYap(dosya);
      const yol = `${benId}/${crypto.randomUUID().replace(/-/g, "")}.jpg`;
      const kova = createClient().storage.from("avatarlar");
      const { error } = await kova.upload(yol, await veri.arrayBuffer(), { contentType: "image/jpeg", upsert: false });
      if (error) {
        setHata(
          /bucket|not found/i.test(error.message)
            ? "Fotoğraf yükleme henüz kurulmamış (2026-11-11d veritabanı dosyası çalıştırılmalı)."
            : "Fotoğraf yüklenemedi. Bağlantını kontrol edip yeniden dene."
        );
        return;
      }
      setAdres(kova.getPublicUrl(yol).data.publicUrl);
    } catch {
      setHata("Bu dosya açılamadı. JPG, PNG ya da WebP dene.");
    } finally {
      setBekliyor(false);
    }
  }

  return (
    <div>
      <input type="hidden" name="avatar_url" value={adres} />
      <input ref={secici} type="file" accept="image/*" onChange={sec} className="sr-only" tabIndex={-1} aria-hidden />
      <div className="flex items-center gap-5">
        <Avatar ad={ad} url={adres || null} boyut="xl" className={bekliyor ? "opacity-50" : ""} />
        <div>
          <div className="flex gap-2 flex-wrap">
            <button type="button" disabled={bekliyor} onClick={() => secici.current?.click()} className="dugme-cizgi py-2!">
              <Camera className="w-4 h-4" />
              {bekliyor ? "Yükleniyor…" : adres ? "Fotoğrafı değiştir" : "Fotoğraf yükle"}
            </button>
            {adres && !bekliyor && (
              <button type="button" onClick={() => setAdres("")} className="text-sm text-stone-600 hover:text-rose-700 px-2">
                Kaldır
              </button>
            )}
          </div>
          {adres !== baslangic && !hata && (
            <p role="status" className="mt-2 text-sm text-emerald-700">Kaydet’e basınca profiline yansır.</p>
          )}
          {hata && <p role="alert" className="mt-2 text-sm text-rose-700">{hata}</p>}
        </div>
      </div>
    </div>
  );
}
