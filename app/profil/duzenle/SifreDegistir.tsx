'use client'

import { useActionState } from "react";
import FormMesaji from "@/components/ui/FormMesaji";
import { sifreDegistir } from "../actions";

export default function SifreDegistir() {
  const [durum, action, bekliyor] = useActionState(sifreDegistir, {});

  return (
    <section className="mt-10 bg-white border border-stone-200 rounded-3xl p-6">
      <h2 className="text-2xl font-bold text-stone-900 mb-4">Şifreni değiştir</h2>
      <form action={action} className="flex flex-col gap-4 max-w-sm" key={durum.tamam ? "tamam" : "form"}>
        <div className="flex flex-col gap-2">
          <label htmlFor="yeni-sifre" className="text-sm font-semibold text-stone-800">
            Yeni şifre
          </label>
          <input id="yeni-sifre" type="password" name="password" required minLength={8} autoComplete="new-password" className="alan" />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="yeni-sifre-tekrar" className="text-sm font-semibold text-stone-800">
            Yeni şifre (tekrar)
          </label>
          <input id="yeni-sifre-tekrar" type="password" name="passwordConfirm" required minLength={8} autoComplete="new-password" className="alan" />
        </div>
        <FormMesaji hata={durum.hata} tamam={durum.tamam} />
        <button type="submit" disabled={bekliyor} className="dugme-cizgi">
          {bekliyor ? "Kaydediliyor…" : "Şifreyi değiştir"}
        </button>
      </form>
    </section>
  );
}
