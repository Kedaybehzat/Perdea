import Link from "next/link";
import { MailCheck } from "lucide-react";
import AuthKabuk from "@/components/AuthKabuk";
import { sifirlamaIste } from "./actions";

export const metadata = { title: "Şifremi unuttum — Perdea" };

export default async function SifremiUnuttum({
  searchParams,
}: {
  searchParams: Promise<{ hata?: string; gonderildi?: string }>;
}) {
  const { hata, gonderildi } = await searchParams;

  return (
    <AuthKabuk
      slogan={
        <>
          Herkes bir kere <em className="text-emerald-300">unutur.</em>
        </>
      }
    >
      <div className="w-full max-w-md">
        <h2 className="text-3xl font-bold text-stone-900 text-center mb-2">Şifremi unuttum</h2>
        {gonderildi ? (
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-700 my-6">
              <MailCheck className="w-6 h-6" />
            </div>
            <p className="text-stone-700 leading-relaxed">
              Bu e-postayla bir hesap varsa şifre yenileme bağlantısı gönderdik. Gelen kutunu (ve gereksiz klasörünü)
              kontrol et; bağlantı bir saat geçerli.
            </p>
            <Link href="/giris" className="dugme mt-8">
              Girişe dön
            </Link>
          </div>
        ) : (
          <>
            <p className="text-stone-600 text-center mb-8">
              E-postanı yaz, şifreni yenilemen için bir bağlantı gönderelim.
            </p>
            {hata && (
              <div role="alert" className="mb-6 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
                {hata}
              </div>
            )}
            <form action={sifirlamaIste} className="flex flex-col gap-5">
              <div className="flex flex-col gap-2">
                <label htmlFor="email" className="text-sm font-semibold text-stone-800">
                  E-posta
                </label>
                <input id="email" type="email" name="email" placeholder="ornek@mail.com" required autoComplete="email" className="alan" />
              </div>
              <button type="submit" className="dugme py-3!">
                Bağlantı gönder
              </button>
            </form>
            <p className="text-center text-stone-600 mt-6">
              Hatırladın mı?{" "}
              <Link href="/giris" className="text-emerald-700 font-semibold hover:underline">
                Giriş yap
              </Link>
            </p>
          </>
        )}
      </div>
    </AuthKabuk>
  );
}
