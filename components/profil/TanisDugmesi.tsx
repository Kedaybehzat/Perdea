'use client'

import { useState, useTransition } from "react";
import { Clock, Heart, MessageCircle } from "lucide-react";
import { kararKaydet } from "@/app/eslesme/actions";
import { sohbetBaslatAction } from "@/app/sohbet/actions";

// Sohbet yalnızca karşılıklı beğenide açılır; o yüzden eşleşmeden önce "Mesaj yaz" göstermeyiz.
export default function TanisDugmesi({
  kisiId,
  ad,
  durum,
}: {
  kisiId: string;
  ad: string;
  durum: "yok" | "bekliyor" | "eslesti";
}) {
  const [bekle, basla] = useTransition();
  const [hata, setHata] = useState<string>();

  if (durum === "eslesti") {
    return (
      <form action={sohbetBaslatAction}>
        <input type="hidden" name="kisiId" value={kisiId} />
        <button type="submit" className="dugme">
          <MessageCircle className="w-4 h-4" />
          Mesaj yaz
        </button>
      </form>
    );
  }

  if (durum === "bekliyor") {
    return (
      <p className="inline-flex items-center gap-2 text-sm text-stone-600">
        <Clock className="w-4 h-4" />
        Beğendin. {ad} de seni beğenirse sohbet açılır.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      <button
        type="button"
        className="dugme"
        disabled={bekle}
        title="O da seni beğenirse sohbet açılır"
        onClick={() => {
          setHata(undefined);
          basla(async () => {
            const r = await kararKaydet(kisiId, "begen");
            if (r.hata) setHata(r.hata);
          });
        }}
      >
        <Heart className="w-4 h-4" />
        Beğen
      </button>
      {hata && <p role="alert" className="text-sm text-rose-700">{hata}</p>}
    </div>
  );
}
