import Link from "next/link";
import { posterUrl } from "@/lib/tmdb";
import { yapimYolu } from "@/lib/yapim-yolu";
import AfisYok from "./AfisYok";

type YapimOzet = { baslik: string; posterYolu: string | null };

// Yapım sayfasına giden afiş. Profil, vitrin, liste ve "benzerleri" gibi her yerde aynı kart.
export default function AfisKart({
  movieId,
  yapim,
  puan,
  isimli = false,
  boyut = "w342",
}: {
  movieId: number;
  yapim?: YapimOzet | null;
  puan?: number | null;
  isimli?: boolean; // adı afişin altına yaz
  boyut?: "w185" | "w342";
}) {
  const ad = yapim?.baslik ?? "Yapım";
  const url = yapim ? posterUrl(yapim.posterYolu, boyut) : null;
  return (
    <Link href={yapimYolu(movieId)} prefetch={false} className="group block" title={ad}>
      <span className="afis relative isolate overflow-hidden rounded-2xl bg-perde-900 aspect-[2/3] block">
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt={isimli ? "" : ad} className="w-full h-full object-cover" loading="lazy" />
        ) : (
          <AfisYok baslik={ad} />
        )}
        {puan != null && (
          <span
            className="absolute top-1.5 right-1.5 bg-altin text-perde-950 text-xs font-bold min-w-6 h-6 px-1.5 rounded-full flex items-center justify-center shadow"
            aria-label={`Puan: ${puan}`}
          >
            {puan}
          </span>
        )}
      </span>
      {isimli && (
        <span className="mt-2 block text-sm font-semibold text-stone-900 leading-snug line-clamp-2 group-hover:text-emerald-700 transition-colors">
          {ad}
        </span>
      )}
    </Link>
  );
}
