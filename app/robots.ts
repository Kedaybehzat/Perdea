import type { MetadataRoute } from "next";

const kok = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Girişli ya da kişiye özel sayfalar; üye profilleri de arama motorlarında çıkmasın.
      disallow: ["/api/", "/auth/", "/profil", "/sohbet", "/bildirimler", "/eslesme", "/yonetim", "/sifre-yenile", "/u/", "/oyun/", "/cosplay/"],
    },
    sitemap: `${kok}/sitemap.xml`,
  };
}
