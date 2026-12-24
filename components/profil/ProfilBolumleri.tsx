import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { LucideIcon } from "lucide-react";

// Profil sayfalarındaki beyaz bölüm: başlık + "Tümü" bağlantısı.
export function ProfilBolumu({
  icon: Icon,
  baslik,
  href,
  linkMetni = "Tümü",
  children,
}: {
  icon: LucideIcon;
  baslik: string;
  href?: string;
  linkMetni?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="bg-white border border-stone-200 rounded-3xl p-6">
      <div className="flex items-center justify-between gap-3 mb-4">
        <h2 className="text-2xl font-bold text-stone-900 flex items-center gap-2">
          <Icon className="w-5 h-5 text-emerald-600" />
          {baslik}
        </h2>
        {href && (
          <Link href={href} className="text-sm font-semibold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1 shrink-0">
            {linkMetni}
            <ArrowRight className="w-4 h-4" />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

export function OzetSatiri({
  icon: Icon,
  etiket,
  deger,
  href,
}: {
  icon: LucideIcon;
  etiket: string;
  deger: string | number;
  href?: string;
}) {
  const icerik = (
    <>
      <span className="flex items-center gap-2 text-sm">
        <Icon className="w-4 h-4 text-emerald-600" />
        {etiket}
      </span>
      <span className="font-semibold text-stone-900 tabular-nums">{deger}</span>
    </>
  );
  const sinif = "flex items-center justify-between text-stone-700";
  return href ? (
    <Link href={href} className={`${sinif} hover:text-emerald-700`}>{icerik}</Link>
  ) : (
    <div className={sinif}>{icerik}</div>
  );
}
