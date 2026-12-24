import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

// Önceki / Sonraki. Toplam bilinmiyorsa (akış) yalnızca devamı var mı bilgisi yeter.
export default function Sayfalama({
  sayfa,
  toplam,
  devamiVar = toplam !== undefined && sayfa < toplam,
  adres,
  onceki = "Önceki",
  sonraki = "Sonraki",
}: {
  sayfa: number;
  toplam?: number;
  devamiVar?: boolean;
  adres: (sayfa: number) => string;
  onceki?: string;
  sonraki?: string;
}) {
  if (sayfa <= 1 && !devamiVar) return null;
  return (
    <nav className="mt-10 flex items-center justify-center gap-3" aria-label="Sayfalar">
      {sayfa > 1 && (
        <Link href={adres(sayfa - 1)} rel="prev" className="dugme-cizgi py-2!">
          <ChevronLeft className="w-4 h-4" />
          {onceki}
        </Link>
      )}
      <span className="text-sm text-stone-500 tabular-nums px-1">
        {sayfa}
        {toplam !== undefined && ` / ${toplam}`}
      </span>
      {devamiVar && (
        <Link href={adres(sayfa + 1)} rel="next" className="dugme-cizgi py-2!">
          {sonraki}
          <ChevronRight className="w-4 h-4" />
        </Link>
      )}
    </nav>
  );
}
