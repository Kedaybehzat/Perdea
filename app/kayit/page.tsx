import Link from 'next/link'
import { MailCheck } from 'lucide-react'
import AuthKabuk from '@/components/AuthKabuk'
import KayitFormu from './KayitFormu'

export const metadata = { title: 'Kayıt Ol — Perdea' }

export default async function KayitPage({
  searchParams,
}: {
  searchParams: Promise<{ hata?: string; eposta?: string }>
}) {
  const params = await searchParams
  const hata = params.hata

  return (
    <AuthKabuk
      slogan={
        <>
          Yerin ayrıldı. <em className="text-emerald-300">Perde</em> birazdan açılıyor.
        </>
      }
    >
      {params.eposta === 'gonderildi' ? (
        <div className="text-center" role="status">
          <span className="mx-auto mb-5 w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <MailCheck className="w-7 h-7" />
          </span>
          <h1 className="font-display text-3xl font-bold text-stone-900">E-postanı kontrol et</h1>
          <p className="mt-3 text-stone-600 leading-relaxed">
            Hesabını açmak için sana bir doğrulama bağlantısı gönderdik. Bağlantıya tıklayınca
            giriş yapmış olarak Perdea&apos;ya dönersin. Gelmediyse spam klasörüne de bak.
          </p>
          <Link href="/giris" className="dugme mt-6">Giriş sayfasına git</Link>
        </div>
      ) : (
        <KayitFormu hata={hata} />
      )}
    </AuthKabuk>
  )
}
