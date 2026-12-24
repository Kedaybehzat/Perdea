'use server'

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { siteAdresi } from "@/lib/site";
import { emailDogrula, sifreDogrula, sifreEslesmeDogrula } from "@/lib/validation";

export async function sifirlamaIste(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const hata = emailDogrula(email);
  if (hata) redirect("/sifremi-unuttum?hata=" + encodeURIComponent(hata));

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${await siteAdresi()}/auth/callback?next=/sifre-yenile`,
  });
  if (error && /rate limit|too many/i.test(error.message)) {
    redirect("/sifremi-unuttum?hata=" + encodeURIComponent("Çok fazla deneme yaptın. Birkaç dakika sonra yeniden dene."));
  }
  // Hesap var mı yok mu belli etmemek için her durumda aynı mesaj.
  redirect("/sifremi-unuttum?gonderildi=1");
}

export async function sifreyiYenile(formData: FormData) {
  const sifre = String(formData.get("password") ?? "");
  const tekrar = String(formData.get("passwordConfirm") ?? "");
  const hata = sifreDogrula(sifre) ?? sifreEslesmeDogrula(sifre, tekrar);
  if (hata) redirect("/sifre-yenile?hata=" + encodeURIComponent(hata));

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    redirect("/sifremi-unuttum?hata=" + encodeURIComponent("Oturum bulunamadı. E-postadaki bağlantıya yeniden tıkla ya da yeni bağlantı iste."));
  }
  const { error } = await supabase.auth.updateUser({ password: sifre });
  if (error) {
    const mesaj = /different from the old|same as/i.test(error.message)
      ? "Yeni şifre eskisiyle aynı olamaz."
      : "Şifre değiştirilemedi. Biraz sonra yeniden dene.";
    redirect("/sifre-yenile?hata=" + encodeURIComponent(mesaj));
  }
  redirect("/?sifre=yenilendi");
}
