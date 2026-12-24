import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, Flag, ShieldCheck, Trash2, UserX, X } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { sikayetler, TUR_ADI, type SikayetDurumu, type SikayetGrubu } from "@/lib/yonetim";
import { goreceli } from "@/lib/zaman";
import SayfaBasligi from "@/components/ui/SayfaBasligi";
import BosDurum from "@/components/ui/BosDurum";
import KurulumNotu from "@/components/ui/KurulumNotu";
import { hesapKapat, sikayetKarari } from "./actions";

export const metadata = {
  title: "Yönetim — Perdea",
  robots: { index: false },
};

const SEKMELER: { durum: SikayetDurumu; ad: string }[] = [
  { durum: "acik", ad: "Bekleyen" },
  { durum: "kaldirildi", ad: "Kaldırılan" },
  { durum: "reddedildi", ad: "Reddedilen" },
];

// İçeriği silinebilen türler (kullanıcı ve sohbet için yol: hesabı kapatmak).
const KALDIRILABILIR = new Set(["entry", "gonderi", "bulusma", "salon", "oda"]);

export default async function YonetimSayfasi({
  searchParams,
}: {
  searchParams: Promise<{ durum?: string; tamam?: string; hata?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) notFound();

  const durum: SikayetDurumu = SEKMELER.some((s) => s.durum === sp.durum) ? (sp.durum as SikayetDurumu) : "acik";
  const { liste, yetkisiz, kurulumEksik } = await sikayetler(durum);
  // Yönetici olmayan biri adresi tahmin etse bile sayfanın varlığını görmesin.
  if (yetkisiz) notFound();

  return (
    <main className="bg-stone-50 min-h-screen">
      <div className="max-w-4xl mx-auto px-6 py-10">
        <SayfaBasligi
          ustEtiket="Yönetim"
          baslik="Şikayetler"
          aciklama="Bildirilen içerikleri incele: kural dışıysa kaldır, değilse reddet. Ağır ihlalde hesabı kapatabilirsin."
        />
        {kurulumEksik && <KurulumNotu dosya="docs/migrations/2026-11-16_moderasyon_dosya.sql" />}

        {sp.tamam && (
          <p role="status" className="mb-5 bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm rounded-2xl px-4 py-3">
            {sp.tamam}
          </p>
        )}
        {sp.hata && (
          <p role="alert" className="mb-5 bg-rose-50 border border-rose-200 text-rose-800 text-sm rounded-2xl px-4 py-3">
            {sp.hata}
          </p>
        )}

        <nav aria-label="Şikayet durumu" className="mb-6 flex gap-2 flex-wrap">
          {SEKMELER.map((s) => (
            <Link
              key={s.durum}
              href={`/yonetim?durum=${s.durum}`}
              aria-current={s.durum === durum ? "page" : undefined}
              className={`px-4 py-2 rounded-full text-sm font-semibold border transition-colors ${
                s.durum === durum
                  ? "bg-perde-900 text-white border-perde-900"
                  : "bg-white text-stone-700 border-stone-200 hover:border-emerald-600"
              }`}
            >
              {s.ad}
            </Link>
          ))}
        </nav>

        {liste.length === 0 ? (
          <BosDurum
            icon={ShieldCheck}
            baslik={durum === "acik" ? "Bekleyen şikayet yok" : "Son 30 günde kayıt yok"}
            aciklama={durum === "acik" ? "Her şey yolunda görünüyor." : "Burada son 30 günün kararları listelenir."}
          />
        ) : (
          <ul className="flex flex-col gap-5">
            {liste.map((g) => (
              <SikayetKarti key={`${g.hedef_tur}:${g.hedef_id}`} g={g} acik={durum === "acik"} benId={user.id} />
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}

function SikayetKarti({ g, acik, benId }: { g: SikayetGrubu; acik: boolean; benId: string }) {
  const h = g.hedef;
  // Kapatılabilecek hesaplar: içeriğin sahibi; sohbette iki taraf.
  const hesaplar: { id: string; ad: string }[] = [];
  if (h?.sahip_id && h.sahip) hesaplar.push({ id: h.sahip_id, ad: h.sahip });
  if (h?.a_id && h.a) hesaplar.push({ id: h.a_id, ad: h.a });
  if (h?.b_id && h.b) hesaplar.push({ id: h.b_id, ad: h.b });
  const kapatilabilir = hesaplar.filter((k) => k.id !== benId);

  return (
    <li className="bg-white border border-stone-200 rounded-3xl p-5 sm:p-6">
      <div className="flex items-center gap-2 flex-wrap text-sm">
        <span className="bg-stone-100 text-stone-800 font-semibold px-2.5 py-1 rounded-lg">{TUR_ADI[g.hedef_tur] ?? g.hedef_tur}</span>
        <span className="inline-flex items-center gap-1 text-rose-700 font-semibold">
          <Flag className="w-3.5 h-3.5" /> {g.adet} bildirim
        </span>
        <span className="text-stone-500">· son {goreceli(g.son)}</span>
        {h?.baglanti && (
          <Link href={h.baglanti} className="ml-auto inline-flex items-center gap-1 text-emerald-700 font-semibold hover:underline">
            Yerinde gör <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        )}
      </div>

      {/* İçerik önizlemesi */}
      <div className="mt-4 bg-stone-50 border border-stone-200 rounded-2xl p-4 text-sm">
        {!h ? (
          <p className="text-stone-500 italic">İçerik artık yok (silinmiş).</p>
        ) : g.hedef_tur === "sohbet" ? (
          <>
            <p className="text-stone-600 mb-2">
              <strong className="text-stone-900">@{h.a}</strong> ile <strong className="text-stone-900">@{h.b}</strong> arasındaki son mesajlar
            </p>
            <ol className="flex flex-col gap-1.5 max-h-72 overflow-y-auto">
              {(h.mesajlar ?? []).map((m, i) => (
                <li key={i} className="leading-snug">
                  <span className="font-semibold text-stone-900">@{m.kim}:</span>{" "}
                  <span className="text-stone-700">
                    {m.tur === "gorsel" ? "[fotoğraf]" : m.tur === "ses" ? "[sesli mesaj]" : m.metin}
                  </span>
                </li>
              ))}
              {(h.mesajlar ?? []).length === 0 && <li className="text-stone-500 italic">Mesaj yok.</li>}
            </ol>
          </>
        ) : (
          <>
            {h.baslik && <p className="font-semibold text-stone-900 mb-1">{h.baslik}</p>}
            <p className="text-stone-800 whitespace-pre-line break-words line-clamp-6">{h.metin || <em className="text-stone-500">(boş)</em>}</p>
            {h.sahip && (
              <p className="mt-2 text-stone-500">
                Sahibi: <Link href={`/u/${h.sahip}`} className="font-semibold text-stone-800 hover:underline">@{h.sahip}</Link>
                {h.iptal && <span className="ml-2 text-rose-700 font-semibold">· iptal edildi</span>}
              </p>
            )}
          </>
        )}
      </div>

      {/* Bildirim gerekçeleri */}
      <ul className="mt-4 flex flex-col gap-2">
        {g.sebepler.map((s) => (
          <li key={s.id} className="text-sm text-stone-700">
            <span className="font-semibold text-stone-900">{s.bildiren ? `@${s.bildiren}` : "Silinmiş hesap"}</span>
            <span className="text-stone-400"> · {goreceli(s.zaman)}</span>
            <p className="mt-0.5 break-words">{s.sebep}</p>
          </li>
        ))}
      </ul>

      {acik && (
        <div className="mt-5 pt-4 border-t border-stone-100 flex flex-wrap items-start gap-2">
          {h && KALDIRILABILIR.has(g.hedef_tur) && (
            <form action={sikayetKarari}>
              <input type="hidden" name="tur" value={g.hedef_tur} />
              <input type="hidden" name="hedef" value={g.hedef_id} />
              <input type="hidden" name="karar" value="kaldir" />
              <button type="submit" className="dugme bg-rose-600! hover:bg-rose-700! shadow-none! py-2! px-4! text-sm">
                <Trash2 className="w-4 h-4" /> {g.hedef_tur === "bulusma" ? "Buluşmayı iptal et" : "İçeriği kaldır"}
              </button>
            </form>
          )}
          <form action={sikayetKarari}>
            <input type="hidden" name="tur" value={g.hedef_tur} />
            <input type="hidden" name="hedef" value={g.hedef_id} />
            <input type="hidden" name="karar" value="reddet" />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold border border-stone-300 text-stone-700 hover:bg-stone-100"
            >
              <X className="w-4 h-4" /> {h && !KALDIRILABILIR.has(g.hedef_tur) ? "İncelendi, kapat" : "Reddet"}
            </button>
          </form>

          {kapatilabilir.length > 0 && (
            <details className="w-full mt-1">
              <summary className="cursor-pointer text-sm font-semibold text-rose-700 hover:text-rose-800 w-fit inline-flex items-center gap-1">
                <UserX className="w-4 h-4" /> Hesabı kapat
              </summary>
              <div className="mt-3 flex flex-col gap-3">
                {kapatilabilir.map((k) => (
                  <form key={k.id} action={hesapKapat} className="flex flex-wrap items-center gap-2">
                    <input type="hidden" name="kullanici" value={k.id} />
                    <label htmlFor={`kapat-${g.hedef_id}-${k.id}`} className="text-sm text-stone-700">
                      <strong>@{k.ad}</strong> kalıcı olarak silinsin: <strong>KAPAT</strong> yaz
                    </label>
                    <input
                      id={`kapat-${g.hedef_id}-${k.id}`}
                      name="onay"
                      autoComplete="off"
                      required
                      className="alan w-32! py-1.5!"
                    />
                    <button type="submit" className="dugme bg-rose-700! hover:bg-rose-800! shadow-none! py-1.5! px-4! text-sm">
                      Kapat
                    </button>
                  </form>
                ))}
              </div>
            </details>
          )}
        </div>
      )}
    </li>
  );
}
