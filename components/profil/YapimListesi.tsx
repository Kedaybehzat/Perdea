import Link from "next/link";
import { ArrowLeft, Film } from "lucide-react";
import AfisKart from "@/components/ui/AfisKart";
import BosDurum from "@/components/ui/BosDurum";
import KurulumNotu from "@/components/ui/KurulumNotu";
import Sayfalama from "@/components/ui/Sayfalama";
import { yapimlariIdyeGoreCek } from "@/lib/tmdb";
import { LISTE_BOYU, listeSayfasi, YAPIM_MIGRATION, type ListeTuru } from "@/lib/yapim";
import ListeDugmesi from "./ListeDugmesi";

const SEKME_ADI: Record<ListeTuru, string> = {
  favori: "Favoriler",
  puan: "Puanlananlar",
  izlenecek: "İzleme listesi",
};

const BOS: Record<ListeTuru, string> = {
  favori: "Burada henüz favori yok.",
  puan: "Burada henüz puan yok.",
  izlenecek: "Bir yapımın sayfasında “İzleyeceğim”e bas, burada biriksin. Bu listeyi yalnızca sen görürsün.",
};

export type ListeParametreleri = { tur?: string; sayfa?: string; sirala?: string };

// Favori / puan / izleme listesinin tamamı. Kendi profilimde ve başkasının profilinde ortak.
export default async function YapimListesi({
  userId,
  baslik,
  geri,
  kok,
  tur,
  sayfa,
  sirala,
  vitrin,
}: {
  userId: string;
  baslik: string;
  geri: { href: string; ad: string };
  kok: string; // sekme adreslerinin kökü, ör. /profil/liste
  tur: ListeTuru;
  sayfa: number;
  sirala: "yeni" | "puan";
  vitrin?: number[]; // yalnızca kendi listemde: vitrindekiler (düğmeler görünür)
}) {
  const kendim = vitrin !== undefined;
  const sekmeler: ListeTuru[] = kendim ? ["favori", "puan", "izlenecek"] : ["favori", "puan"];
  const { satirlar, toplam, kurulumEksik } = await listeSayfasi(userId, tur, sayfa, sirala);
  const yapimlar = await yapimlariIdyeGoreCek(satirlar.map((s) => s.movie_id));

  const adres = (t: ListeTuru, s = 1, sira: "yeni" | "puan" = "yeni") => {
    const p = new URLSearchParams({ tur: t });
    if (sira === "puan") p.set("sirala", "puan");
    if (s > 1) p.set("sayfa", String(s));
    return `${kok}?${p}`;
  };

  return (
    <main className="bg-stone-50 min-h-screen">
      <div className="max-w-6xl mx-auto px-6 py-8">
        <Link href={geri.href} className="inline-flex items-center gap-1.5 text-sm text-stone-600 hover:text-stone-900 mb-5">
          <ArrowLeft className="w-4 h-4" />
          {geri.ad}
        </Link>
        <h1 className="text-4xl md:text-5xl font-bold text-stone-900 mb-6">{baslik}</h1>

        <div className="flex items-center justify-between gap-4 flex-wrap mb-6">
          <nav className="inline-flex max-w-full overflow-x-auto kaydirma-gizli p-1 bg-stone-200/70 rounded-xl" aria-label="Listeler">
            {sekmeler.map((t) => (
              <Link
                key={t}
                href={adres(t)}
                aria-current={t === tur ? "page" : undefined}
                className={`px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-all ${
                  t === tur ? "bg-white text-emerald-800 shadow-sm" : "text-stone-600 hover:text-stone-900"
                }`}
              >
                {SEKME_ADI[t]}
              </Link>
            ))}
          </nav>
          <p className="text-sm text-stone-500">
            {toplam} yapım
            {tur === "puan" && toplam > 1 && (
              <>
                {" · "}
                <Link href={adres("puan", 1, sirala === "puan" ? "yeni" : "puan")} className="underline underline-offset-4 hover:text-stone-900">
                  {sirala === "puan" ? "Son puanlanana göre diz" : "Yüksek puana göre diz"}
                </Link>
              </>
            )}
          </p>
        </div>

        {kendim && tur === "favori" && toplam > 0 && (
          <p className="mb-6 text-stone-600">
            Yıldıza basarak profil vitrinine en çok 4 favori koy. Seçmezsen son eklediklerin görünür.
          </p>
        )}
        {kurulumEksik && <KurulumNotu dosya={YAPIM_MIGRATION} />}

        {satirlar.length === 0 ? (
          <BosDurum icon={Film} baslik="Liste boş" aciklama={BOS[tur]}>
            {kendim && <Link href="/kesfet" className="dugme">Keşfet’e git</Link>}
          </BosDurum>
        ) : (
          <ul className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-x-4 gap-y-6">
            {satirlar.map((s) => (
              <li key={s.movie_id} className="relative">
                <AfisKart movieId={s.movie_id} yapim={yapimlar.get(s.movie_id)} puan={s.score} isimli />
                {kendim && tur !== "puan" && (
                  <ListeDugmesi
                    key={String(vitrin.includes(s.movie_id))}
                    movieId={s.movie_id}
                    ad={yapimlar.get(s.movie_id)?.baslik ?? "Yapım"}
                    is={tur === "favori" ? "vitrin" : "izlenecek"}
                    vitrinde={vitrin.includes(s.movie_id)}
                  />
                )}
              </li>
            ))}
          </ul>
        )}

        <Sayfalama
          sayfa={sayfa}
          toplam={Math.max(1, Math.ceil(toplam / LISTE_BOYU))}
          adres={(n) => adres(tur, n, sirala)}
        />
      </div>
    </main>
  );
}
