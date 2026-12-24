import Link from "next/link";
import { redirect } from "next/navigation";
import { Bookmark, ExternalLink, Film, Flame, Heart, Pencil, Star } from "lucide-react";
import AfisKart from "@/components/ui/AfisKart";
import { OzetSatiri, ProfilBolumu } from "@/components/profil/ProfilBolumleri";
import ProfilUst from "@/components/profil/ProfilUst";
import { createClient } from "@/lib/supabase/server";
import { yapimlariIdyeGoreCek } from "@/lib/tmdb";
import { izlemeListesiSayisi, listeSayfasi, profilSayilari, vitrinGetir } from "@/lib/yapim";

export const metadata = {
  title: "Profilim — Perdea",
  description: "Favori vitrini, puanladıkların ve profil özetin.",
};

export default async function ProfilSayfasi() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/giris?sonra=/profil");

  const { data: profil } = await supabase.from("users").select("*").eq("id", user.id).maybeSingle();

  const [vitrin, puanlar, izlenecek, sayilar, listeSayisi] = await Promise.all([
    vitrinGetir(user.id, profil?.vitrin),
    listeSayfasi(user.id, "puan", 1),
    listeSayfasi(user.id, "izlenecek", 1),
    profilSayilari(user.id),
    izlemeListesiSayisi(user.id),
  ]);
  const sonPuanlar = puanlar.satirlar.slice(0, 12);
  const siradakiler = izlenecek.satirlar.slice(0, 6);
  const yapimlar = await yapimlariIdyeGoreCek([
    ...new Set([...vitrin.idler, ...sonPuanlar.map((p) => p.movie_id), ...siradakiler.map((p) => p.movie_id)]),
  ]);

  return (
    <main className="bg-stone-50 min-h-screen">
      <ProfilUst
        profil={profil ?? { username: "", display_name: "Perdea üyesi", bio: null, avatar_url: null, created_at: null }}
        bosBio="Henüz kendini anlatmadın. Profili düzenle’den iki satır yaz; eşleşmelerin ilk onu okuyor."
      >
        {profil?.username && (
          <Link href={`/u/${profil.username}`} className="dugme-cizgi" title="Başkaları profilini böyle görüyor">
            <ExternalLink className="w-4 h-4" />
            Dışarıdan bak
          </Link>
        )}
        <Link href="/profil/duzenle" className="dugme">
          <Pencil className="w-4 h-4" />
          Profili düzenle
        </Link>
      </ProfilUst>

      <div className="max-w-6xl mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 space-y-6 min-w-0">
          <ProfilBolumu
            icon={Star}
            baslik="Favori vitrini"
            href={sayilar.favori > 0 ? "/profil/liste?tur=favori" : undefined}
            linkMetni={vitrin.elleSecilmis ? "Değiştir" : "Vitrinini seç"}
          >
            {vitrin.idler.length > 0 ? (
              <div className="sirali grid grid-cols-2 sm:grid-cols-4 gap-4">
                {vitrin.idler.map((id) => (
                  <AfisKart key={id} movieId={id} yapim={yapimlar.get(id)} isimli />
                ))}
              </div>
            ) : (
              <Bos icon={<Heart className="w-6 h-6" />} baslik="Henüz favorin yok" aciklama="Keşfet sayfasından sevdiklerini kalple işaretle." />
            )}
          </ProfilBolumu>

          <ProfilBolumu
            icon={Film}
            baslik="Puanladıklarım"
            href={sayilar.puan > 0 ? "/profil/liste?tur=puan" : undefined}
            linkMetni={`Tümü (${sayilar.puan})`}
          >
            {sonPuanlar.length > 0 ? (
              <div className="sirali grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-3">
                {sonPuanlar.map((p) => (
                  <AfisKart key={p.movie_id} movieId={p.movie_id} yapim={yapimlar.get(p.movie_id)} puan={p.score} boyut="w185" />
                ))}
              </div>
            ) : (
              <Bos icon={<Star className="w-6 h-6" />} baslik="Henüz puan vermedin" aciklama="Bir yapıma puan ver, profilinde burada görünecek." />
            )}
          </ProfilBolumu>

          {siradakiler.length > 0 && (
            <ProfilBolumu
              icon={Bookmark}
              baslik="İzleyeceklerim"
              href="/profil/liste?tur=izlenecek"
              linkMetni={`Tümü (${listeSayisi ?? siradakiler.length})`}
            >
              <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-3">
                {siradakiler.map((p) => (
                  <AfisKart key={p.movie_id} movieId={p.movie_id} yapim={yapimlar.get(p.movie_id)} boyut="w185" />
                ))}
              </div>
              <p className="mt-4 text-xs text-stone-500">Bu bölümü yalnızca sen görürsün.</p>
            </ProfilBolumu>
          )}
        </div>

        <aside className="bg-white border border-stone-200 rounded-3xl p-6">
          <h2 className="text-2xl font-bold text-stone-900 mb-4">Özet</h2>
          <div className="space-y-3">
            <OzetSatiri icon={Heart} etiket="Favori" deger={sayilar.favori} href="/profil/liste?tur=favori" />
            <OzetSatiri icon={Star} etiket="Puan" deger={sayilar.puan} href="/profil/liste?tur=puan" />
            {listeSayisi !== null && (
              <OzetSatiri icon={Bookmark} etiket="İzleyeceğim" deger={listeSayisi} href="/profil/liste?tur=izlenecek" />
            )}
            <OzetSatiri icon={Flame} etiket="Ortalama puanım" deger={sayilar.ortalama} />
          </div>
        </aside>
      </div>
    </main>
  );
}

function Bos({ icon, baslik, aciklama }: { icon: React.ReactNode; baslik: string; aciklama: string }) {
  return (
    <div className="text-center py-10 px-4 border-2 border-dashed border-stone-200 rounded-xl">
      <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 mb-3">{icon}</div>
      <h3 className="text-stone-900 font-semibold mb-1">{baslik}</h3>
      <p className="text-sm text-stone-500 mb-4 max-w-sm mx-auto">{aciklama}</p>
      <Link href="/kesfet" className="dugme text-sm py-2!">Keşfet’e git</Link>
    </div>
  );
}
