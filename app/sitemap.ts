import type { MetadataRoute } from "next";
import { basliklariListele } from "@/lib/baslik";
import { trendYapimlar } from "@/lib/tmdb";
import { yapimYolu } from "@/lib/yapim-yolu";

const kok = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

const sabit = ["/", "/kesfet", "/vizyon", "/salonlar", "/oyun", "/cosplay", "/baslik", "/topluluk", "/hakkimizda", "/iletisim", "/kvkk", "/kosullar"];

// Sabit sayfalar + haftanın yapımları + en kalabalık başlıklar.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [yapimlar, { basliklar }] = await Promise.all([
    trendYapimlar("hepsi"),
    basliklariListele({ sirala: "kalabalik", limit: 500 }),
  ]);
  return [
    ...sabit.map((yol) => ({ url: `${kok}${yol}` })),
    ...yapimlar.map((y) => ({ url: `${kok}${yapimYolu(y.id)}` })),
    ...basliklar.map((b) => ({ url: `${kok}/baslik/${encodeURIComponent(b.slug)}`, lastModified: b.son_entry_at })),
  ];
}
