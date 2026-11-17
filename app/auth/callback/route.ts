// E-postadaki bağlantıdan (şifre sıfırlama) dönüş: tek kullanımlık kodu oturuma çevirir.
// Supabase → Authentication → URL Configuration → Redirect URLs'e bu adres eklenmeli:
//   https://<site>/auth/callback
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Yalnızca sitenin kendi sayfalarına yönlendir (açık yönlendirme açığı olmasın).
const izinli = ["/sifre-yenile", "/"];

export async function GET(istek: NextRequest) {
  const kod = istek.nextUrl.searchParams.get("code");
  const sonraki = istek.nextUrl.searchParams.get("next") ?? "/";
  const hedef = izinli.includes(sonraki) ? sonraki : "/";

  if (kod) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(kod);
    if (!error) return NextResponse.redirect(new URL(hedef, istek.nextUrl.origin));
  }
  return NextResponse.redirect(
    new URL(
      "/sifremi-unuttum?hata=" + encodeURIComponent("Bağlantının süresi dolmuş ya da daha önce kullanılmış. Yeni bağlantı iste."),
      istek.nextUrl.origin
    )
  );
}
