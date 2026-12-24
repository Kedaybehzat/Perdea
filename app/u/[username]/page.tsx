import Link from "next/link";
import { notFound } from "next/navigation";
import { Ban, Film, Flame, Heart, Sparkles, Star } from "lucide-react";
import AfisKart from "@/components/ui/AfisKart";
import BildirFormu from "@/components/ui/BildirFormu";
import UyumHalkasi from "@/components/ui/UyumHalkasi";
import EngelDugmesi from "@/components/profil/EngelDugmesi";
import { OzetSatiri, ProfilBolumu } from "@/components/profil/ProfilBolumleri";
import ProfilUst from "@/components/profil/ProfilUst";
import TanisDugmesi from "@/components/profil/TanisDugmesi";
import { createClient } from "@/lib/supabase/server";
import { uyumIle } from "@/lib/eslesme";
import { eslesmeDurumu } from "@/lib/matches";
import { benEngelledimMi } from "@/lib/sohbet";
import { yapimlariIdyeGoreCek } from "@/lib/tmdb";
import { listeSayfasi, profilSayilari, vitrinGetir } from "@/lib/yapim";
import { girisAdresi } from "@/lib/yonlendir";
import { kisiSikayetAction } from "../actions";

type Props = {
  params: Promise<{ username: string }>;
};

export async function generateMetadata({ params }: Props) {
  const { username } = await params;
  return {
    title: `@${username} — Perdea`,
    description: `${username} adlı kullanıcının Perdea profili — favori vitrini ve puanları.`,
  };
}

export default async function KamuProfilSayfasi({ params }: Props) {
  const { username } = await params;
  const supabase = await createClient();

  const { data: profil } = await supabase
    .from("users")
    .select("*")
    .eq("username", username)
    .maybeSingle();

  if (!profil) notFound();

  const { data: { user: benim } } = await supabase.auth.getUser();
  const benimProfilMi = benim?.id === profil.id;
  const baskasi = Boolean(benim) && !benimProfilMi;
  const ad = profil.display_name || profil.username;

  const [vitrin, puanlar, sayilar, ortaklar, uyum, engelli, durum] = await Promise.all([
    vitrinGetir(profil.id, profil.vitrin),
    listeSayfasi(profil.id, "puan", 1),
    profilSayilari(profil.id),
    baskasi ? ortakFavoriler(benim!.id, profil.id) : Promise.resolve([]),
    baskasi ? uyumIle(profil.id) : Promise.resolve(null),
    baskasi ? benEngelledimMi(profil.id) : Promise.resolve(false),
    baskasi ? eslesmeDurumu(profil.id) : Promise.resolve("yok" as const),
  ]);

  if (engelli) {
    return (
      <main className="max-w-xl mx-auto px-6 py-20 text-center">
        <Ban className="w-10 h-10 mx-auto text-stone-400 mb-4" />
        <h1 className="text-3xl font-bold text-stone-900 mb-2">@{profil.username} engelli</h1>
        <p className="text-stone-600 mb-6">Bu kişiyi engelledin. Profilini yeniden görmek için engeli kaldır.</p>
        <div className="flex justify-center">
          <EngelDugmesi kisiId={profil.id} ad={ad} engelli />
        </div>
      </main>
    );
  }

  const sonPuanlar = puanlar.satirlar.slice(0, 12);
  const gosterilenOrtaklar = ortaklar.slice(0, 6);
  const yapimlar = await yapimlariIdyeGoreCek([
    ...new Set([...vitrin.idler, ...sonPuanlar.map((p) => p.movie_id), ...gosterilenOrtaklar]),
  ]);
  const listeKoku = `/u/${profil.username}/liste`;

  return (
    <main className="bg-stone-50 min-h-screen">
      <ProfilUst
        profil={profil}
        bosBio="Henüz bir bio yok."
        rozetler={
          ortaklar.length > 0 && (
            <span className="inline-flex items-center gap-1.5 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-full">
              <Sparkles className="w-3.5 h-3.5" />
              {ortaklar.length} ortak favori
            </span>
          )
        }
      >
        {benimProfilMi ? (
          <Link href="/profil" className="dugme-cizgi">Kendi profilim</Link>
        ) : benim ? (
          <TanisDugmesi kisiId={profil.id} ad={ad} durum={durum} />
        ) : (
          <Link href={girisAdresi(`/u/${profil.username}`)} className="dugme">Tanışmak için giriş yap</Link>
        )}
      </ProfilUst>

      <div className="max-w-6xl mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 space-y-6 min-w-0">
          <ProfilBolumu
            icon={Star}
            baslik="Favori vitrini"
            href={sayilar.favori > vitrin.idler.length ? `${listeKoku}?tur=favori` : undefined}
            linkMetni={`Tümü (${sayilar.favori})`}
          >
            {vitrin.idler.length > 0 ? (
              <div className="sirali grid grid-cols-2 sm:grid-cols-4 gap-4">
                {vitrin.idler.map((id) => (
                  <AfisKart key={id} movieId={id} yapim={yapimlar.get(id)} isimli />
                ))}
              </div>
            ) : (
              <p className="text-stone-500">Favori vitrini boş.</p>
            )}
          </ProfilBolumu>

          <ProfilBolumu
            icon={Film}
            baslik="Puanladıkları"
            href={sayilar.puan > sonPuanlar.length ? `${listeKoku}?tur=puan` : undefined}
            linkMetni={`Tümü (${sayilar.puan})`}
          >
            {sonPuanlar.length > 0 ? (
              <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-3">
                {sonPuanlar.map((p) => (
                  <AfisKart key={p.movie_id} movieId={p.movie_id} yapim={yapimlar.get(p.movie_id)} puan={p.score} boyut="w185" />
                ))}
              </div>
            ) : (
              <p className="text-stone-500">Henüz puan verilmemiş.</p>
            )}
          </ProfilBolumu>
        </div>

        <aside className="space-y-6">
          {(uyum || gosterilenOrtaklar.length > 0) && (
            <section className="perde-zemin text-white rounded-3xl p-6 text-center">
              {uyum && <UyumHalkasi yuzde={uyum.uyum} boyut={128} koyu />}
              <h2 className="mt-4 text-2xl font-bold text-white">Sizin ortak noktanız</h2>
              {gosterilenOrtaklar.length > 0 ? (
                <div className="mt-4 grid grid-cols-3 gap-2">
                  {gosterilenOrtaklar.map((id) => (
                    <AfisKart key={id} movieId={id} yapim={yapimlar.get(id)} boyut="w185" />
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-emerald-50/85">Henüz ortak favoriniz yok.</p>
              )}
              {uyum?.puan_yakinligi != null && (
                <p className="mt-4 text-sm text-emerald-50/85">
                  İkinizin de puanladığı {uyum.ortak_puan} yapımda puanlarınız %{uyum.puan_yakinligi} yakın.
                </p>
              )}
            </section>
          )}

          <section className="bg-white border border-stone-200 rounded-3xl p-6">
            <h2 className="text-2xl font-bold text-stone-900 mb-4">Özet</h2>
            <div className="space-y-3">
              <OzetSatiri icon={Heart} etiket="Favori" deger={sayilar.favori} href={`${listeKoku}?tur=favori`} />
              <OzetSatiri icon={Star} etiket="Puan" deger={sayilar.puan} href={`${listeKoku}?tur=puan`} />
              <OzetSatiri icon={Flame} etiket="Ortalama puan" deger={sayilar.ortalama} />
            </div>
          </section>

          {baskasi && (
            <section className="px-2 space-y-3">
              <EngelDugmesi kisiId={profil.id} ad={ad} engelli={false} />
              <BildirFormu hedefId={profil.id} action={kisiSikayetAction} ozet="Bu profili bildir" />
            </section>
          )}
        </aside>
      </div>
    </main>
  );
}

async function ortakFavoriler(benId: string, digerId: string): Promise<number[]> {
  const supabase = await createClient();
  const { data: benimkiler } = await supabase.from("favorites").select("movie_id").eq("user_id", benId);
  const idler = (benimkiler ?? []).map((f) => f.movie_id as number);
  if (!idler.length) return [];
  const { data } = await supabase
    .from("favorites")
    .select("movie_id")
    .eq("user_id", digerId)
    .in("movie_id", idler)
    .order("created_at", { ascending: false });
  return (data ?? []).map((f) => f.movie_id as number);
}
