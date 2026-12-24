import Link from "next/link";
import { Clapperboard, Trash2 } from "lucide-react";
import { gonderiBegenAction, gonderiSikayetAction, gonderiSilAction } from "@/app/topluluk/actions";
import type { Gonderi } from "@/lib/akis";
import { yapimYolu } from "@/lib/yapim-yolu";
import { goreceli } from "@/lib/zaman";
import Avatar from "./ui/Avatar";
import BegenDugmesi from "./ui/BegenDugmesi";
import BildirFormu from "./ui/BildirFormu";

// Akıştaki tek gönderi. yapimAdi verilirse hangi yapım hakkında olduğunu da gösterir.
export default function GonderiKarti({
  gonderi: g,
  benId,
  begenildi,
  yapimAdi,
}: {
  gonderi: Gonderi;
  benId?: string;
  begenildi: boolean;
  yapimAdi?: string;
}) {
  const ad = g.display_name || g.username || "Perdea üyesi";
  return (
    <li className="bg-white border border-stone-200 rounded-3xl p-5">
      <div className="flex items-start gap-3">
        <Avatar ad={ad} url={g.avatar_url} boyut="md" />
        <div className="flex-1 min-w-0">
          <p className="text-sm text-stone-500">
            {g.username ? (
              <Link href={`/u/${g.username}`} className="font-semibold text-stone-900 hover:text-emerald-700">
                {ad}
              </Link>
            ) : (
              <span className="font-semibold text-stone-900">{ad}</span>
            )}{" "}
            · {goreceli(g.created_at)}
          </p>
          {g.movie_id && yapimAdi && (
            <Link
              href={yapimYolu(g.movie_id)}
              className="mt-1.5 inline-flex items-center gap-1.5 max-w-full text-sm font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 rounded-full transition-colors"
            >
              <Clapperboard className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{yapimAdi}</span>
            </Link>
          )}
          <p className="mt-1.5 text-stone-900 text-lg leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]">
            {g.icerik}
          </p>
          <div className="mt-3 flex items-center gap-1 -ml-2.5">
            <BegenDugmesi
              begenildi={begenildi}
              sayi={g.begeni_sayisi}
              girisli={Boolean(benId)}
              degistir={gonderiBegenAction.bind(null, g.id)}
            />
            {benId === g.user_id && (
              <form action={gonderiSilAction.bind(null, g.id)}>
                <button
                  type="submit"
                  aria-label="Gönderiyi sil"
                  title="Sil"
                  className="p-2 rounded-full text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </form>
            )}
          </div>
          {benId && benId !== g.user_id && (
            <div className="mt-2">
              <BildirFormu hedefId={g.id} action={gonderiSikayetAction} ozet="Bildir" />
            </div>
          )}
        </div>
      </div>
    </li>
  );
}
