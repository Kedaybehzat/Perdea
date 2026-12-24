import { redirect } from "next/navigation";
import YapimListesi, { type ListeParametreleri } from "@/components/profil/YapimListesi";
import { createClient } from "@/lib/supabase/server";
import { sayfaOku } from "@/lib/sayfa";
import { vitrinGetir } from "@/lib/yapim";

export const metadata = { title: "Listelerim — Perdea" };

export default async function ListelerimSayfasi({ searchParams }: { searchParams: Promise<ListeParametreleri> }) {
  const p = await searchParams;
  const tur = p.tur === "puan" || p.tur === "izlenecek" ? p.tur : "favori";

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/giris?sonra=" + encodeURIComponent(`/profil/liste?tur=${tur}`));

  const { data: profil } = await supabase.from("users").select("*").eq("id", user.id).single();
  const { idler, elleSecilmis } = await vitrinGetir(user.id, profil?.vitrin);

  return (
    <YapimListesi
      userId={user.id}
      baslik="Listelerim"
      geri={{ href: "/profil", ad: "Profilim" }}
      kok="/profil/liste"
      tur={tur}
      sayfa={sayfaOku(p.sayfa)}
      sirala={p.sirala === "puan" ? "puan" : "yeni"}
      vitrin={elleSecilmis ? idler : []}
    />
  );
}
