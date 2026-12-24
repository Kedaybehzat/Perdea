'use client'

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { janrlarFor, kesfetAdresi, suzgecVarMi, yilSecenekleri, type KesfetSecimi, type KesfetSirasi } from "@/lib/kesfet-secimi";

// Tür · yıl · sıralama. Seçince liste hemen yenilenir.
export default function Suzgecler({ secim, buYil }: { secim: KesfetSecimi; buYil: number }) {
  const router = useRouter();
  const [bekliyor, baslat] = useTransition();
  const git = (degisen: Partial<KesfetSecimi>) =>
    baslat(() => router.push(kesfetAdresi(secim, degisen), { scroll: false }));

  const sinif = (dolu: boolean) =>
    `text-sm font-semibold rounded-xl border bg-white pl-3 pr-8 py-2.5 cursor-pointer transition-colors focus:outline-none focus:border-emerald-600 ${
      dolu ? "border-emerald-600 text-emerald-800" : "border-stone-300 text-stone-700 hover:border-emerald-600"
    }`;

  return (
    <div className={`flex items-center gap-2 flex-wrap transition-opacity ${bekliyor ? "opacity-60" : ""}`} aria-busy={bekliyor}>
      <select aria-label="Janr" value={secim.janr} onChange={(e) => git({ janr: e.target.value })} className={sinif(Boolean(secim.janr))}>
        <option value="">Tüm türler</option>
        {janrlarFor(secim.tur).map((j) => (
          <option key={j.kod} value={j.kod}>{j.ad}</option>
        ))}
      </select>
      <select aria-label="Yıl" value={secim.yil} onChange={(e) => git({ yil: e.target.value })} className={sinif(Boolean(secim.yil))}>
        <option value="">Tüm yıllar</option>
        {yilSecenekleri(buYil).map(([deger, ad]) => (
          <option key={deger} value={deger}>{ad}</option>
        ))}
      </select>
      <select
        aria-label="Sıralama"
        value={secim.sirala}
        onChange={(e) => git({ sirala: e.target.value as KesfetSirasi })}
        className={sinif(secim.sirala !== "gundem")}
      >
        <option value="gundem">Gündemdekiler</option>
        <option value="puan">En yüksek puanlı</option>
        <option value="yeni">En yeni</option>
      </select>
      {suzgecVarMi(secim) && (
        <button
          type="button"
          onClick={() => git({ janr: "", yil: "", sirala: "gundem" })}
          className="text-sm text-stone-600 underline underline-offset-4 hover:text-stone-900 px-2 py-2"
        >
          Temizle
        </button>
      )}
    </div>
  );
}
