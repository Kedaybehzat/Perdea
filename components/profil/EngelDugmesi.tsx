'use client'

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Ban } from "lucide-react";
import { kisininEngeliniKaldir, kisiyiEngelle } from "@/app/u/actions";

// Engellemeden önce ne olacağını söyler ve bir kez onay ister.
export default function EngelDugmesi({ kisiId, ad, engelli }: { kisiId: string; ad: string; engelli: boolean }) {
  const router = useRouter();
  const [soruyor, setSoruyor] = useState(false);
  const [hata, setHata] = useState<string>();
  const [bekliyor, baslat] = useTransition();

  function calistir(is: (id: string) => Promise<{ hata?: string }>) {
    setHata(undefined);
    baslat(async () => {
      const r = await is(kisiId);
      if (r.hata) return setHata(r.hata);
      setSoruyor(false);
      router.refresh();
    });
  }

  return (
    <div className="text-sm">
      {engelli ? (
        <button type="button" disabled={bekliyor} onClick={() => calistir(kisininEngeliniKaldir)} className="dugme-cizgi py-2!">
          {bekliyor ? "Kaldırılıyor…" : "Engeli kaldır"}
        </button>
      ) : soruyor ? (
        <div className="space-y-3">
          <p className="text-stone-700">
            {ad} sana yazamaz, eşleşmelerinde çıkmaz ve yazdıklarını görmezsin. Ona haber verilmez.
          </p>
          <div className="flex gap-2 flex-wrap">
            <button type="button" disabled={bekliyor} onClick={() => calistir(kisiyiEngelle)} className="dugme bg-rose-600! hover:bg-rose-700! shadow-none! py-2!">
              {bekliyor ? "Engelleniyor…" : "Engelle"}
            </button>
            <button type="button" onClick={() => setSoruyor(false)} className="dugme-cizgi py-2!">Vazgeç</button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setSoruyor(true)}
          className="inline-flex items-center gap-1.5 text-stone-500 hover:text-rose-700 underline underline-offset-4"
        >
          <Ban className="w-4 h-4" />
          Bu kişiyi engelle
        </button>
      )}
      {hata && <p role="alert" className="mt-2 text-rose-700">{hata}</p>}
    </div>
  );
}
