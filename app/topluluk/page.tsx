import Link from "next/link";
import { ArrowRight, Flame, Rss } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { begendigimGonderiler, gonderileriGetir } from "@/lib/akis";
import { basliklariListele } from "@/lib/baslik";
import { bulusmalariListele } from "@/lib/bulusma";
import { sayfaOku } from "@/lib/sayfa";
import { yapimlariIdyeGoreCek } from "@/lib/tmdb";
import { tarihParcalari } from "@/lib/zaman";
import PerdeBandi from "@/components/ui/PerdeBandi";
import BosDurum from "@/components/ui/BosDurum";
import KurulumNotu from "@/components/ui/KurulumNotu";
import Sayfalama from "@/components/ui/Sayfalama";
import GonderiKarti from "@/components/GonderiKarti";
import GonderiFormu from "./GonderiFormu";

export const metadata = {
  title: "Akış — Perdea",
  description: "Topluluktan son paylaşımlar, gündemdeki başlıklar, yaklaşan buluşmalar.",
};

export default async function AkisSayfasi({
  searchParams,
}: {
  searchParams: Promise<{ sayfa?: string }>;
}) {
  const sayfa = sayfaOku((await searchParams).sayfa);
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const [{ gonderiler, devamiVar, kurulumEksik }, { basliklar }, bulusmaSonuc] = await Promise.all([
    gonderileriGetir({ sayfa }),
    basliklariListele({ sirala: "gundem", limit: 6 }),
    user ? bulusmalariListele({ limit: 3 }) : Promise.resolve({ bulusmalar: [], kurulumEksik: false }),
  ]);
  const [begendiklerim, yapimlar] = await Promise.all([
    begendigimGonderiler(gonderiler.map((g) => g.id)),
    yapimlariIdyeGoreCek([...new Set(gonderiler.flatMap((g) => (g.movie_id ? [g.movie_id] : [])))]),
  ]);

  return (
    <main className="bg-stone-50 min-h-screen">
      <PerdeBandi
        ustEtiket="Akış"
        baslik="Salondan"
        vurgu="çıkınca konuşulanlar"
        aciklama="Kısa notlar, sıcak tepkiler. Uzun uzun yazacaksan başlık aç."
      />

      <div className="max-w-6xl mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-[1fr_21rem] gap-8 items-start">
        <div className="min-w-0 max-w-2xl w-full">
          {kurulumEksik && <KurulumNotu dosya="docs/migrations/2026-11-11b_sohbet_baslik_akis.sql" />}

          <section className="bg-white border border-stone-200 rounded-3xl p-5 mb-6">
            {user ? (
              <GonderiFormu />
            ) : (
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <p className="text-stone-700">Paylaşmak ve beğenmek için giriş yap.</p>
                <span className="flex gap-2">
                  <Link href="/giris?sonra=/topluluk" className="dugme-cizgi py-2!">Giriş yap</Link>
                  <Link href="/kayit" className="dugme py-2!">Kayıt ol</Link>
                </span>
              </div>
            )}
          </section>

          {gonderiler.length === 0 ? (
            <BosDurum
              icon={Rss}
              baslik={sayfa > 1 ? "Akışın sonuna geldin" : "Akış henüz sessiz"}
              aciklama={sayfa > 1 ? "Daha eski gönderi yok." : "İlk notu sen düş: bu hafta ne izledin?"}
            />
          ) : (
            <ol className="sirali space-y-4">
              {gonderiler.map((g) => (
                <GonderiKarti
                  key={g.id}
                  gonderi={g}
                  benId={user?.id}
                  begenildi={begendiklerim.has(g.id)}
                  yapimAdi={g.movie_id ? yapimlar.get(g.movie_id)?.baslik : undefined}
                />
              ))}
            </ol>
          )}
          <Sayfalama
            sayfa={sayfa}
            devamiVar={devamiVar}
            adres={(n) => (n > 1 ? `/topluluk?sayfa=${n}` : "/topluluk")}
            onceki="Daha yeni"
            sonraki="Daha eski"
          />
        </div>

        <aside className="space-y-6 lg:sticky lg:top-24">
          <section className="bg-white border border-stone-200 rounded-3xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold text-stone-900 flex items-center gap-2">
                <Flame className="w-5 h-5 text-altin-koyu" />
                Gündem
              </h2>
              <Link href="/baslik" className="text-sm font-semibold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1">
                Tümü <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            {basliklar.length === 0 ? (
              <p className="text-stone-500">
                Henüz başlık yok.{" "}
                <Link href="/baslik#baslik-ac" className="underline text-stone-900">İlkini aç</Link>.
              </p>
            ) : (
              <ol className="space-y-3">
                {basliklar.map((b, i) => (
                  <li key={b.id}>
                    <Link href={`/baslik/${b.slug}`} className="group flex items-baseline gap-3">
                      <span className="font-display font-bold text-stone-300 w-4 text-right group-hover:text-emerald-600">
                        {i + 1}
                      </span>
                      <span className="flex-1 min-w-0 font-medium text-stone-900 group-hover:text-emerald-700 [overflow-wrap:anywhere]">
                        {b.baslik}
                      </span>
                      <span className="text-sm text-stone-500 tabular-nums">{b.entry_sayisi}</span>
                    </Link>
                  </li>
                ))}
              </ol>
            )}
          </section>

          {bulusmaSonuc.bulusmalar.length > 0 && (
            <section className="bg-white border border-stone-200 rounded-3xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-2xl font-bold text-stone-900">Yaklaşan buluşmalar</h2>
                <Link href="/cosplay" className="text-sm font-semibold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1">
                  Tümü <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
              <ul className="space-y-3">
                {bulusmaSonuc.bulusmalar.map((b) => {
                  const t = tarihParcalari(b.zaman);
                  return (
                    <li key={b.id}>
                      <Link href={`/cosplay/${b.id}`} className="group flex items-center gap-3">
                        <span className="text-center leading-none w-11 shrink-0">
                          <span className="block font-display text-2xl font-bold text-emerald-700">{t.gun}</span>
                          <span className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 mt-0.5">{t.ay}</span>
                        </span>
                        <span className="min-w-0">
                          <span className="block font-medium text-stone-900 group-hover:text-emerald-700 line-clamp-1">{b.baslik}</span>
                          <span className="block text-sm text-stone-500 line-clamp-1">{b.sehir}</span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </main>
  );
}
