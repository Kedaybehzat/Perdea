'use server'

import { sifreDogrula, sifreEslesmeDogrula } from "@/lib/validation";
import { createClient } from "@/lib/supabase/server";
import { dosyalarimiSil } from "@/lib/hesap-dosyalari";
import { hataMesaji } from "@/lib/hata";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function profilGuncelle(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/giris");

  const displayNameRaw = (formData.get("display_name") as string) ?? "";
  const bioRaw = (formData.get("bio") as string) ?? "";
  const avatarUrlRaw = (formData.get("avatar_url") as string) ?? "";

  const display_name = displayNameRaw.trim().slice(0, 50) || null;
  const bio = bioRaw.trim().slice(0, 240) || null;
  const avatar_url = avatarUrlRaw.trim() || null;

  if (avatar_url && !/^https?:\/\//i.test(avatar_url)) {
    redirect(
      "/profil/duzenle?hata=" +
        encodeURIComponent("Avatar bağlantısı http(s):// ile başlamalı.")
    );
  }

  const { data: onceki } = await supabase.from("users").select("avatar_url").eq("id", user.id).maybeSingle();

  const { error } = await supabase
    .from("users")
    .update({ display_name, bio, avatar_url })
    .eq("id", user.id);

  if (error) {
    redirect("/profil/duzenle?hata=" + encodeURIComponent(hataMesaji(error, "Kaydedilemedi. Biraz sonra yeniden dene.")));
  }

  // Değişen eski fotoğraf depoda kalmasın (yalnızca kendi klasörümdeki; RLS de bunu denetler).
  const eskiYol = onceki?.avatar_url?.split("/storage/v1/object/public/avatarlar/")[1];
  if (eskiYol?.startsWith(`${user.id}/`) && onceki?.avatar_url !== avatar_url) {
    await supabase.storage.from("avatarlar").remove([eskiYol]);
  }

  revalidatePath("/", "layout"); // üst menüdeki ad ve fotoğraf layout'ta durur
  redirect("/profil");
}


// Hesabı ve hesaba bağlı her şeyi kalıcı olarak siler (KVKK silme hakkı).
export async function hesabiSil(_onceki: { hata?: string }, formData: FormData): Promise<{ hata?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/giris");

  if (String(formData.get("onay") ?? "").trim().toLocaleUpperCase("tr-TR") !== "SİL") {
    return { hata: "Onaylamak için kutuya SİL yaz." };
  }

  await dosyalarimiSil(supabase, user.id);
  const { error } = await supabase.rpc("hesabimi_sil");
  if (error) {
    return { hata: "Hesap silinemedi. Biraz sonra yeniden dene ya da bize yaz." };
  }
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/?hesap=silindi");
}

// Girişliyken şifre değiştirme.
export async function sifreDegistir(_onceki: { hata?: string; tamam?: string }, formData: FormData): Promise<{ hata?: string; tamam?: string }> {
  const sifre = String(formData.get("password") ?? "");
  const tekrar = String(formData.get("passwordConfirm") ?? "");
  const hata = sifreDogrula(sifre) ?? sifreEslesmeDogrula(sifre, tekrar);
  if (hata) return { hata };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: sifre });
  if (error) {
    return {
      hata: /different from the old|same as/i.test(error.message)
        ? "Yeni şifre eskisiyle aynı olamaz."
        : "Şifre değiştirilemedi. Biraz sonra yeniden dene.",
    };
  }
  return { tamam: "Şifren değişti." };
}
