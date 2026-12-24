import { notFound } from "next/navigation";
import YapimListesi, { type ListeParametreleri } from "@/components/profil/YapimListesi";
import { createClient } from "@/lib/supabase/server";
import { sayfaOku } from "@/lib/sayfa";

type Props = { params: Promise<{ username: string }>; searchParams: Promise<ListeParametreleri> };

export async function generateMetadata({ params }: Props) {
  return { title: `@${(await params).username} listeleri — Perdea` };
}

export default async function KisiListesiSayfasi({ params, searchParams }: Props) {
  const { username } = await params;
  const p = await searchParams;
  const supabase = await createClient();
  const { data: profil } = await supabase
    .from("users")
    .select("id, username, display_name")
    .eq("username", username)
    .maybeSingle();
  if (!profil) notFound();
  const ad = profil.display_name || profil.username;

  return (
    <YapimListesi
      userId={profil.id}
      baslik={`${ad} ne izliyor?`}
      geri={{ href: `/u/${profil.username}`, ad }}
      kok={`/u/${profil.username}/liste`}
      tur={p.tur === "puan" ? "puan" : "favori"}
      sayfa={sayfaOku(p.sayfa)}
      sirala={p.sirala === "puan" ? "puan" : "yeni"}
    />
  );
}
