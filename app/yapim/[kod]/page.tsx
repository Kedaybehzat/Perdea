import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Clapperboard, Heart, MessagesSquare, Play, Star, User } from "lucide-react";
import AfisKart from "@/components/ui/AfisKart";
import AfisYok from "@/components/ui/AfisYok";
import Avatar from "@/components/ui/Avatar";
import BosDurum from "@/components/ui/BosDurum";
import GonderiKarti from "@/components/GonderiKarti";
import GonderiFormu from "@/app/topluluk/GonderiFormu";
import { createClient } from "@/lib/supabase/server";
import { begendigimGonderiler, gonderileriGetir } from "@/lib/akis";
import { basliklariListele } from "@/lib/baslik";
import { kisiAdi } from "@/lib/sohbet-tipleri";
import { posterUrl, tmdbHazirMi, yapimAyrintisi } from "@/lib/tmdb";
import { yapimdakiDurumum, yapimOzeti } from "@/lib/yapim";
import { yapimIdCoz, yapimYolu } from "@/lib/yapim-yolu";
import { girisAdresi } from "@/lib/yonlendir";
import { yapimGonderisiAction } from "../actions";
import PuanDagilimi from "./PuanDagilimi";
import YapimEylemleri from "./YapimEylemleri";

type Props = { params: Promise<{ kod: string }> };

// Metadata ve sayfa aynı isteği paylaşsın.
const ayrintiGetir = cache(yapimAyrintisi);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = yapimIdCoz((await params).kod);
  const y = id ? await ayrintiGetir(id) : null;
  if (!y) return { title: "Yapım — Perdea" };
  const baslik = `${y.baslik}${y.yil ? ` (${y.yil})` : ""} — Perdea`;
  const aciklama = y.ozet ? y.ozet.slice(0, 160) : `${y.baslik} hakkında puanlar ve konuşulanlar.`;
  const afis = posterUrl(y.posterYolu, "w500");
  return {
    title: baslik,
    description: aciklama,
    alternates: { canonical: yapimYolu(y.id) },
    openGraph: { title: baslik, description: aciklama, type: "website", images: afis ? [{ url: afis }] : undefined },
  };
}

export default async function YapimSayfasi({ params }: Props) {
  const id = yapimIdCoz((await params).kod);
  if (!id) notFound();

  const y = await ayrintiGetir(id);
  if (!y) {
    if (!tmdbHazirMi()) notFound();
    return <BilgiGelmedi />;
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const yol = yapimYolu(id);

  const [ozet, durum, { gonderiler, kurulumEksik }, { basliklar }] = await Promise.all([
    yapimOzeti(id),
    yapimdakiDurumum(id),
    gonderileriGetir({ limit: 10, movieId: id }),
    basliklariListele({ q: y.baslik, sirala: "kalabalik", limit: 5 }),
  ]);
  const begendiklerim = await begendigimGonderiler(gonderiler.map((g) => g.id));

  const afis = posterUrl(y.posterYolu, "w500");
  const arkaplan = posterUrl(y.arkaplanYolu, "w1280");
  const turAdi = y.anime ? "Anime" : y.tur === "dizi" ? "Dizi" : "Film";
  const kunye = [y.yil, turAdi, y.sure].filter(Boolean).join(" · ");

  return (
    <main className="bg-stone-50 min-h-screen">
      {/* Künye */}
      <section className="perde-zemin relative isolate text-white overflow-hidden">
        {arkaplan && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={arkaplan} alt="" className="absolute inset-0 -z-10 w-full h-full object-cover object-top opacity-30" />
            <div className="absolute inset-0 -z-10 bg-gradient-to-r from-perde-950 via-perde-950/85 to-perde-950/40" />
          </>
        )}
        <div className="max-w-6xl mx-auto px-6 py-10 md:py-14 grid grid-cols-1 md:grid-cols-[17rem_1fr] gap-8 md:gap-12 items-start">
          <div className="w-40 md:w-full aspect-[2/3] rounded-2xl overflow-hidden shadow-afis bg-perde-900 animate-belir">
            {afis ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={afis} alt={`${y.baslik} afişi`} className="w-full h-full object-cover" />
            ) : (
              <AfisYok baslik={y.baslik} />
            )}
          </div>

          <div className="min-w-0 animate-belir [animation-delay:0.1s]">
            <h1 className="text-4xl md:text-6xl font-bold leading-[1.02] text-white [overflow-wrap:anywhere]">{y.baslik}</h1>
            {y.orjinalBaslik && y.orjinalBaslik !== y.baslik && (
              <p className="mt-2 text-lg italic text-emerald-100/75">{y.orjinalBaslik}</p>
            )}
            <p className="mt-4 text-emerald-50/90">{kunye}</p>
            {y.yaratici && (
              <p className="mt-1 text-emerald-50/90">
                {y.yaratici.etiket}: <span className="font-semibold text-white">{y.yaratici.adlar.join(", ")}</span>
              </p>
            )}
            {y.janrlar.length > 0 && (
              <ul className="mt-4 flex flex-wrap gap-2">
                {y.janrlar.map((j) => (
                  <li key={j} className="text-sm bg-white/10 border border-white/15 px-3 py-1 rounded-full">
                    {j}
                  </li>
                ))}
              </ul>
            )}

            <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-3">
              {ozet && (
                <PuanKutusu
                  etiket="Perdea"
                  deger={ozet.ortalama}
                  alt={ozet.puan_sayisi ? `${ozet.puan_sayisi} puan` : "henüz puan yok"}
                />
              )}
              <PuanKutusu etiket="TMDB" deger={y.tmdbPuani || null} alt="dünya geneli" />
            </dl>

            <div className="mt-7">
              <YapimEylemleri key={user?.id ?? "misafir"} movieId={id} yol={yol} girisli={Boolean(user)} durum={durum} />
            </div>

            <p className="mt-7 text-lg text-emerald-50/90 leading-relaxed max-w-prose">
              {y.ozet || "Bu yapımın Türkçe özeti henüz yok."}
            </p>
            {y.fragman && (
              <a
                href={y.fragman}
                target="_blank"
                rel="noreferrer"
                className="mt-5 inline-flex items-center gap-2 font-semibold text-altin hover:text-white transition-colors"
              >
                <Play className="w-4 h-4 fill-current" />
                Fragmanı izle
              </a>
            )}
          </div>
        </div>
        <div className="film-seridi text-white absolute inset-x-0 bottom-0" aria-hidden />
      </section>

      <div className="max-w-6xl mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-[1fr_21rem] gap-10 items-start">
        <div className="min-w-0 space-y-12">
          {y.oyuncular.length > 0 && (
            <section>
              <h2 className="text-3xl font-bold text-stone-900 mb-5">Oyuncular</h2>
              <ul className="flex gap-4 overflow-x-auto pb-3 -mx-6 px-6 snap-x scroll-px-6">
                {y.oyuncular.map((o) => (
                  <li key={o.id} className="shrink-0 w-28 snap-start">
                    <div className="w-28 h-36 rounded-2xl overflow-hidden bg-stone-200 flex items-center justify-center text-stone-400">
                      {o.foto ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={o.foto} alt="" loading="lazy" className="w-full h-full object-cover" />
                      ) : (
                        <User className="w-8 h-8" />
                      )}
                    </div>
                    <p className="mt-2 text-sm font-semibold text-stone-900 leading-snug line-clamp-2">{o.ad}</p>
                    {o.rol && <p className="text-xs text-stone-500 line-clamp-2">{o.rol}</p>}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {!kurulumEksik && (
            <section id="konusulanlar" className="scroll-mt-24">
              <h2 className="text-3xl font-bold text-stone-900 mb-5">Konuşulanlar</h2>
              <div className="bg-white border border-stone-200 rounded-3xl p-5 mb-4">
                {user ? (
                  <GonderiFormu
                    gonder={yapimGonderisiAction.bind(null, id)}
                    ipucu={`${y.baslik} hakkında ne düşünüyorsun?`}
                  />
                ) : (
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <p className="text-stone-700">Fikrini yazmak için giriş yap.</p>
                    <Link href={girisAdresi(yol)} className="dugme-cizgi py-2!">Giriş yap</Link>
                  </div>
                )}
              </div>
              {gonderiler.length === 0 ? (
                <p className="text-stone-500 px-1">Henüz kimse yazmamış. İlk söz senin.</p>
              ) : (
                <ol className="space-y-4">
                  {gonderiler.map((g) => (
                    <GonderiKarti key={g.id} gonderi={g} benId={user?.id} begenildi={begendiklerim.has(g.id)} />
                  ))}
                </ol>
              )}
            </section>
          )}
        </div>

        <aside className="space-y-6">
          {ozet && (
            <section className="bg-white border border-stone-200 rounded-3xl p-6">
              <h2 className="text-2xl font-bold text-stone-900 mb-4 flex items-center gap-2">
                <Heart className="w-5 h-5 text-emerald-600" />
                Perdea’da
              </h2>
              {ozet.puan_sayisi > 0 && <PuanDagilimi dagilim={ozet.dagilim} />}
              <p className={`text-stone-700 ${ozet.puan_sayisi > 0 ? "mt-5" : ""}`}>
                {ozet.favori_sayisi > 0
                  ? `${ozet.favori_sayisi} kişinin favorisi.`
                  : "Henüz kimsenin favorisi değil. İlk kalbi sen bırak."}
              </p>
              {ozet.sevenler.length > 0 && (
                <ul className="mt-3 flex flex-wrap gap-2" aria-label="Favorisine ekleyenler">
                  {ozet.sevenler.map((k) => (
                    <li key={k.id}>
                      <Link href={`/u/${k.username}`} title={kisiAdi(k)} aria-label={kisiAdi(k)} className="block rounded-full hover:ring-2 ring-emerald-500 ring-offset-2">
                        <Avatar ad={kisiAdi(k)} url={k.avatar_url} boyut="md" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {y.platformlar.length > 0 && (
            <section className="bg-white border border-stone-200 rounded-3xl p-6">
              <h2 className="text-2xl font-bold text-stone-900 mb-4">Nerede izlenir?</h2>
              <ul className="space-y-3">
                {y.platformlar.map((p) => (
                  <li key={p.ad} className="flex items-center gap-3 text-stone-800">
                    {p.logo && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.logo} alt="" className="w-9 h-9 rounded-lg" />
                    )}
                    {p.ad}
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs text-stone-500">
                Türkiye’de abonelikle.{" "}
                {y.platformBaglantisi ? (
                  <a href={y.platformBaglantisi} target="_blank" rel="noreferrer" className="underline underline-offset-4 hover:text-stone-900">
                    Kaynak: JustWatch
                  </a>
                ) : (
                  "Kaynak: JustWatch"
                )}
              </p>
            </section>
          )}

          <section className="bg-white border border-stone-200 rounded-3xl p-6">
            <h2 className="text-2xl font-bold text-stone-900 mb-4 flex items-center gap-2">
              <MessagesSquare className="w-5 h-5 text-emerald-600" />
              Başlıklar
            </h2>
            {basliklar.length > 0 && (
              <ul className="space-y-2.5 mb-4">
                {basliklar.map((b) => (
                  <li key={b.id}>
                    <Link href={`/baslik/${b.slug}`} className="flex items-baseline justify-between gap-3 font-medium text-stone-900 hover:text-emerald-700">
                      <span className="[overflow-wrap:anywhere]">{b.baslik}</span>
                      <span className="text-sm text-stone-500 tabular-nums">{b.entry_sayisi}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <Link href={`/baslik?ac=${encodeURIComponent(y.baslik.slice(0, 80))}#baslik-ac`} className="dugme-cizgi w-full">
              Başlık aç
            </Link>
          </section>
        </aside>
      </div>

      {y.benzerler.length > 0 && (
        <section className="max-w-6xl mx-auto px-6 pb-14">
          <h2 className="text-3xl font-bold text-stone-900 mb-5">Bunu seven şunu da izledi</h2>
          <ul className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-x-4 gap-y-6">
            {y.benzerler.map((b) => (
              <li key={b.id}>
                <AfisKart movieId={b.id} yapim={b} isimli />
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="text-center text-xs text-stone-400 pb-10">Film verileri TMDB tarafından sağlanır.</p>
    </main>
  );
}

function PuanKutusu({ etiket, deger, alt }: { etiket: string; deger: number | null; alt: string }) {
  return (
    <div className="flex items-center gap-3">
      <Star className={`w-7 h-7 ${deger ? "text-altin fill-altin" : "text-white/30"}`} aria-hidden />
      <div>
        <dt className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-100/70">{etiket}</dt>
        <dd className="leading-tight">
          <span className="font-display text-2xl font-bold text-white tabular-nums">
            {deger ? deger.toFixed(1).replace(".", ",") : "—"}
          </span>{" "}
          <span className="text-sm text-emerald-100/70">{alt}</span>
        </dd>
      </div>
    </div>
  );
}

// TMDB yanıt vermedi ya da böyle bir yapım yok; ikisini ayırt edemiyoruz.
function BilgiGelmedi() {
  return (
    <main className="max-w-2xl mx-auto px-6 py-20">
      <BosDurum
        icon={Clapperboard}
        baslik="Bu yapımın bilgisi gelmedi"
        aciklama="Kaldırılmış olabilir ya da film servisi şu an yanıt vermiyor. Biraz sonra yeniden dene."
      >
        <Link href="/kesfet" className="dugme">Keşfet’e dön</Link>
      </BosDurum>
    </main>
  );
}
