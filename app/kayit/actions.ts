'use server'

import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import { siteAdresi } from "@/lib/site"
import {
  emailDogrula,
  sifreDogrula,
  sifreEslesmeDogrula,
  kullaniciAdiDogrula,
} from "@/lib/validation"

export async function kayitOl(formData: FormData) {
  const supabase = await createClient()

  const email = formData.get('email') as string
  const password = formData.get('password') as string
  const passwordConfirm = formData.get('passwordConfirm') as string
  const username = formData.get('username') as string

  // ADIM 0: DOĞRULAMA (Supabase'e gitmeden önce)
  const hata =
    emailDogrula(email) ??
    sifreDogrula(password) ??
    sifreEslesmeDogrula(password, passwordConfirm) ??
    kullaniciAdiDogrula(username)

  if (hata) {
    redirect('/kayit?hata=' + encodeURIComponent(hata))
  }

  // Yaş beyanı + koşullar + KVKK açık rızası olmadan hesap açılmaz.
  if (formData.get('onay') !== 'evet') {
    redirect('/kayit?hata=' + encodeURIComponent('Devam etmek için 18 yaş beyanını ve koşulları onaylamalısın.'))
  }

  // ADIM 1: kullanıcı adı boşta mı? (Profil, auth kaydıyla birlikte veritabanında açılıyor.)
  const { data: alinmis } = await supabase.from('users').select('id').eq('username', username).maybeSingle()
  if (alinmis) {
    redirect('/kayit?hata=' + encodeURIComponent('Bu kullanıcı adı zaten alınmış.'))
  }

  // ADIM 2: auth kimliği oluştur. Kullanıcı adı ve onay, profili açan veritabanı tetikleyicisine gider.
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { username, kvkk_onay: 'evet' },
      emailRedirectTo: `${await siteAdresi()}/auth/callback?next=/`,
    },
  })

  if (error) {
    redirect('/kayit?hata=' + encodeURIComponent(kayitHatasi(error.message)))
  }

  // "Confirm email" açıksa oturum yok: önce e-postadaki bağlantıya tıklanmalı.
  if (!data.session) {
    redirect('/kayit?eposta=gonderildi')
  }

  // ADIM 3: profil satırı (tetikleyici henüz kurulmadıysa uygulama ekler).
  const { data: profil } = await supabase.from('users').select('id').eq('id', data.user!.id).maybeSingle()
  if (!profil) {
    let { error: profilHatasi } = await supabase.from('users').insert({
      id: data.user!.id,
      username: username,
      kvkk_onay_at: new Date().toISOString(),
    })
    // Onay sütunu henüz yoksa (son migration çalışmadıysa) kayıt yine de tamamlansın.
    if (profilHatasi && (profilHatasi.code === 'PGRST204' || profilHatasi.code === '42703')) {
      ;({ error: profilHatasi } = await supabase.from('users').insert({
        id: data.user!.id,
        username: username,
      }))
    }
    if (profilHatasi) {
      await supabase.auth.signOut()
      if (profilHatasi.code === '23505') {
        redirect('/kayit?hata=' + encodeURIComponent('Bu kullanıcı adı zaten alınmış.'))
      }
      redirect('/kayit?hata=' + encodeURIComponent('Profil oluşturulamadı. Biraz sonra yeniden dene.'))
    }
  }

  redirect('/')
}

function kayitHatasi(mesaj: string): string {
  if (/already registered|already been registered/i.test(mesaj)) return 'Bu e-postayla zaten bir hesap var. Giriş yapmayı dene.'
  if (/rate limit|too many/i.test(mesaj)) return 'Çok fazla deneme yapıldı. Birkaç dakika sonra yeniden dene.'
  if (/Password should be/i.test(mesaj)) return 'Şifre en az 8 karakter olmalı.'
  if (/invalid.*email|email.*invalid/i.test(mesaj)) return 'Bu e-posta adresi kabul edilmedi.'
  return 'Kayıt tamamlanamadı. Biraz sonra yeniden dene.'
}
