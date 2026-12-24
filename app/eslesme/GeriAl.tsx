'use client'

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Undo2 } from "lucide-react";
import { geriAlAction } from "./actions";

// "X geçildi. Geri al" — adayId verilmezse geçtiklerimin hepsini geri getirir.
export default function GeriAl({ adayId, metin, dugme }: { adayId?: string; metin: string; dugme: string }) {
  const router = useRouter();
  const [hata, setHata] = useState<string>();
  const [bekliyor, baslat] = useTransition();
  return (
    <p className="text-sm text-stone-600">
      {metin}{" "}
      <button
        type="button"
        disabled={bekliyor}
        onClick={() =>
          baslat(async () => {
            const r = await geriAlAction(adayId);
            if (r.hata) setHata(r.hata);
            else router.refresh();
          })
        }
        className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:text-emerald-800 disabled:opacity-60"
      >
        <Undo2 className="w-4 h-4" />
        {bekliyor ? "Geri alınıyor…" : dugme}
      </button>
      {hata && <span role="alert" className="block mt-1 text-rose-700">{hata}</span>}
    </p>
  );
}
