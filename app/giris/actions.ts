'use server'

import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import { guvenliYol } from "@/lib/yonlendir"
import { emailDogrula, sifreDogrula} from "@/lib/validation"

export async function girisYap(formData: FormData) {
  const supabase = await createClient()

  // 1. formdan email ve password'ü çek (username YOK)
  const email = formData.get('email') as string
  const password = formData.get('password') as string
  const sonra = guvenliYol(formData.get('sonra'))
  const hataylaDon = (mesaj: string): never =>
    redirect(`/giris?hata=${encodeURIComponent(mesaj)}${sonra !== '/' ? `&sonra=${encodeURIComponent(sonra)}` : ''}`)

  // 2. DOĞRULAMA: emailDogrula ?? sifreDogrula  (?? zinciriyle, kayıttaki gibi)
  //    hata varsa → redirect('/giris?hata=' + encodeURIComponent(hata))
  const hata =
  emailDogrula(email) ??
  sifreDogrula(password)

  if(hata){
    hataylaDon(hata)
  }

  // 3. giriş yap
  const { error } = await supabase.auth.signInWithPassword({ email, password })

  if (error) {
    const mesaj = /Invalid login credentials/i.test(error.message)
      ? 'E-posta ya da şifre hatalı.'
      : /rate limit|too many/i.test(error.message)
        ? 'Çok fazla deneme yaptın. Birkaç dakika bekle.'
        : 'Giriş yapılamadı. Biraz sonra yeniden dene.'
    hataylaDon(mesaj)
  }

  // 4. başarılıysa geldiği sayfaya (yoksa anasayfaya)
  redirect(sonra)
}