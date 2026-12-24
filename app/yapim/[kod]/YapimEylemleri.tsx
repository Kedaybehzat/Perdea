'use client'

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Bookmark, BookmarkCheck, Heart } from "lucide-react";
import { favoriDegistir, puanKaydet, puanTemizle } from "@/app/kesfet/actions";
import { girisAdresi } from "@/lib/yonlendir";
import type { BenimDurumum } from "@/lib/yapim";
import { izlemeListesiAction } from "../actions";

// Favori · İzleyeceğim · Puan. Hepsi iyimser günceller, hata olursa geri alır ve nedenini yazar.
export default function YapimEylemleri({
  movieId,
  yol,
  girisli,
  durum: baslangic,
}: {
  movieId: number;
  yol: string;
  girisli: boolean;
  durum: BenimDurumum;
}) {
  const router = useRouter();
  const [durum, setDurum] = useState(baslangic);
  const [uzerinde, setUzerinde] = useState<number | null>(null);
  const [hata, setHata] = useState<string>();
  const [bekliyor, baslat] = useTransition();

  function uygula(degisim: Partial<BenimDurumum>, islem: () => Promise<{ hata?: string }>) {
    if (!girisli) {
      router.push(girisAdresi(yol));
      return;
    }
    const onceki = durum;
    setHata(undefined);
    setDurum({ ...onceki, ...degisim });
    baslat(async () => {
      const r = await islem();
      if (r.hata) {
        setDurum(onceki);
        setHata(r.hata);
        return;
      }
      router.refresh(); // topluluk ortalaması ve sayılar güncellensin
    });
  }

  const gosterilen = uzerinde ?? durum.puan ?? 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={bekliyor}
          aria-pressed={durum.favori}
          onClick={() => uygula({ favori: !durum.favori }, () => favoriDegistir(movieId))}
          className={`dugme shadow-none! ${durum.favori ? "bg-rose-600! hover:bg-rose-700!" : ""}`}
        >
          <Heart key={String(durum.favori)} className={`w-4 h-4 ${durum.favori ? "fill-current animate-zipla" : ""}`} />
          {durum.favori ? "Favorilerinde" : "Favoriye ekle"}
        </button>
        {durum.listeHazir && (
          <button
            type="button"
            disabled={bekliyor}
            aria-pressed={durum.listede}
            onClick={() =>
              uygula({ listede: !durum.listede }, () => izlemeListesiAction(movieId, !durum.listede))
            }
            className="dugme bg-white/10! hover:bg-white/20! border border-white/25 shadow-none!"
          >
            {durum.listede ? <BookmarkCheck className="w-4 h-4 text-altin" /> : <Bookmark className="w-4 h-4" />}
            {durum.listede ? "İzleme listende" : "İzleyeceğim"}
          </button>
        )}
      </div>

      <div>
        <p className="text-sm font-semibold text-emerald-50 mb-2">
          {durum.puan !== null ? `Senin puanın: ${durum.puan}/10` : "Puan ver"}
          {durum.puan !== null && (
            <button
              type="button"
              disabled={bekliyor}
              onClick={() => uygula({ puan: null }, () => puanTemizle(movieId))}
              className="ml-3 font-normal text-emerald-100/70 underline underline-offset-4 hover:text-white"
            >
              Kaldır
            </button>
          )}
        </p>
        <div className="flex gap-1 max-w-md" onMouseLeave={() => setUzerinde(null)}>
          {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              type="button"
              disabled={bekliyor}
              aria-label={`10 üzerinden ${n}`}
              aria-pressed={durum.puan === n}
              onMouseEnter={() => setUzerinde(n)}
              onClick={() => uygula({ puan: n }, () => puanKaydet(movieId, n))}
              className={`flex-1 min-w-0 h-10 rounded-lg text-sm font-bold tabular-nums transition-colors ${
                n <= gosterilen ? "bg-altin text-perde-950" : "bg-white/10 text-emerald-50 hover:bg-white/20"
              }`}
            >
              {n}
            </button>
          ))}
        </div>
      </div>

      {hata && (
        <p role="alert" className="text-sm text-rose-200">
          {hata}
        </p>
      )}
    </div>
  );
}
