import Avatar from "@/components/ui/Avatar";
import EngelDugmesi from "@/components/profil/EngelDugmesi";
import { engellediklerimListesi } from "@/lib/engel";
import { kisiAdi } from "@/lib/sohbet-tipleri";

export default async function Engellenenler() {
  const kisiler = await engellediklerimListesi();
  if (!kisiler.length) return null;
  return (
    <section id="engellenenler" className="mt-10 bg-white border border-stone-200 rounded-3xl p-6 scroll-mt-24">
      <h2 className="text-2xl font-bold text-stone-900 mb-4">Engellediklerin</h2>
      <ul className="divide-y divide-stone-100">
        {kisiler.map((k) => (
          <li key={k.id} className="flex items-center gap-3 py-3">
            <Avatar ad={kisiAdi(k)} url={k.avatar_url} boyut="md" />
            <span className="flex-1 min-w-0 truncate font-semibold text-stone-900">{kisiAdi(k)}</span>
            <EngelDugmesi kisiId={k.id} ad={kisiAdi(k)} engelli />
          </li>
        ))}
      </ul>
    </section>
  );
}
