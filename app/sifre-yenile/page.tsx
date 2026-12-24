import { redirect } from "next/navigation";
import AuthKabuk from "@/components/AuthKabuk";
import { createClient } from "@/lib/supabase/server";
import { sifreyiYenile } from "../sifremi-unuttum/actions";

export const metadata = { title: "Yeni şifre — Perdea" };

export default async function SifreYenile({ searchParams }: { searchParams: Promise<{ hata?: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    redirect("/sifremi-unuttum?hata=" + encodeURIComponent("Bağlantı geçersiz ya da süresi dolmuş. Yeni bağlantı iste."));
  }
  const { hata } = await searchParams;

  return (
    <AuthKabuk
      slogan={
        <>
          Yeni bir <em className="text-emerald-300">başlangıç.</em>
        </>
      }
    >
      <div className="w-full max-w-md">
        <h2 className="text-3xl font-bold text-stone-900 text-center mb-2">Yeni şifre belirle</h2>
        <p className="text-stone-600 text-center mb-8">{user.email} hesabı için.</p>
        {hata && (
          <div role="alert" className="mb-6 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
            {hata}
          </div>
        )}
        <form action={sifreyiYenile} className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <label htmlFor="password" className="text-sm font-semibold text-stone-800">
              Yeni şifre
            </label>
            <input id="password" type="password" name="password" required minLength={8} autoComplete="new-password" className="alan" />
            <p className="text-xs text-stone-500">En az 8 karakter.</p>
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="passwordConfirm" className="text-sm font-semibold text-stone-800">
              Yeni şifre (tekrar)
            </label>
            <input id="passwordConfirm" type="password" name="passwordConfirm" required minLength={8} autoComplete="new-password" className="alan" />
          </div>
          <button type="submit" className="dugme py-3!">
            Şifreyi kaydet
          </button>
        </form>
      </div>
    </AuthKabuk>
  );
}
