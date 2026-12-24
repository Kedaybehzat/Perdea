'use client'

import { useState, useTransition } from "react";
import { Star, X } from "lucide-react";
import { izlemeListesiAction, vitrinAction } from "@/app/yapim/actions";

// Afişin köşesindeki düğme: favoride vitrine koy/çıkar, izleme listesinde listeden çıkar.
export default function ListeDugmesi({
  movieId,
  ad,
  is,
  vitrinde,
}: {
  movieId: number;
  ad: string;
  is: "vitrin" | "izlenecek";
  vitrinde: boolean;
}) {
  const [hata, setHata] = useState<string>();
  const [bekliyor, basla] = useTransition();

  function tikla() {
    setHata(undefined);
    basla(async () => {
      const r = is === "vitrin" ? await vitrinAction(movieId, !vitrinde) : await izlemeListesiAction(movieId, false);
      if (r.hata) setHata(r.hata); // başarılıysa action'daki revalidatePath sayfayı tazeler
    });
  }

  const etiket =
    is === "izlenecek" ? `${ad}: listeden çıkar` : vitrinde ? `${ad}: vitrinden çıkar` : `${ad}: vitrine koy`;

  return (
    <>
      <button
        type="button"
        onClick={tikla}
        disabled={bekliyor}
        aria-label={etiket}
        title={etiket}
        aria-pressed={is === "vitrin" ? vitrinde : undefined}
        className={`absolute top-1.5 right-1.5 w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-sm transition-colors disabled:opacity-60 ${
          vitrinde ? "bg-altin text-perde-950" : "bg-black/45 text-white hover:bg-black/65"
        }`}
      >
        {is === "vitrin" ? <Star className={`w-4 h-4 ${vitrinde ? "fill-current" : ""}`} /> : <X className="w-4 h-4" />}
      </button>
      {hata && <p role="alert" className="mt-1 text-xs text-rose-700">{hata}</p>}
    </>
  );
}
