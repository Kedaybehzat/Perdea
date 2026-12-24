// Veritabanı hatalarını kullanıcıya gösterilecek cümleye çevirir.
// (Web'deki lib/hata.ts ile aynı kodlar; yeni kod eklenince ikisini de güncelle.)
const mesajlar: Record<string, string> = {
  GIRIS_GEREKLI: "Bunun için giriş yapmalısın.",
  YETKI_YOK: "Bunu yapmaya yetkin yok.",
  METIN_UZUN: "Metin çok uzun ya da boş.",
  // buluşma
  BULUSMA_YOK: "Buluşma bulunamadı.",
  BULUSMA_IPTAL: "Bu buluşma iptal edilmiş.",
  BULUSMA_GECMIS: "Bu buluşmanın tarihi geçmiş.",
  KONTENJAN_DOLU: "Kontenjan dolmuş.",
  // oyun
  ODA_YOK: "Böyle bir oda yok. Kodu kontrol et.",
  ODA_DOLU: "Oda dolu.",
  OYUN_BASLADI: "Oyun başlamış, şu an katılamazsın.",
  OYUN_SURUYOR: "Oyun sürerken bu yapılamaz.",
  AZ_OYUNCU: "Başlamak için en az 2 oyuncu gerekli.",
  AD_GECERSIZ: "Oda adı 2–50 karakter olmalı.",
  KAPASITE_GECERSIZ: "Kapasite 2 ile 8 arasında olmalı.",
  ASAMA_YANLIS: "Oyun şu an bu aşamada değil.",
  KARAKTER_GECERSIZ: "Karakter adı 1–60 karakter olmalı.",
  SIRA_SENDE_DEGIL: "Sıra sende değil.",
  SORU_BEKLIYOR: "Önce sorduğun sorunun cevaplanmasını bekle.",
  SORU_YOK: "Soru bulunamadı.",
  SORU_KAPANDI: "Bu soru kapandı.",
  KENDI_SORUN: "Kendi soruna cevap veremezsin.",
  CEVAP_GECERSIZ: "Geçersiz cevap.",
  CEVAP_BEKLE: "Sırayı devretmeden önce en az bir cevap bekle.",
  // sohbet
  ESLESME_YOK: "Yalnızca karşılıklı eşleştiğin kişilerle yazışabilirsin.",
  ENGELLI: "Bu kişiyle mesajlaşma kapalı.",
  SOHBET_YOK: "Sohbet bulunamadı.",
  MEDYA_GECERSIZ: "Dosya gönderilemedi. Yeniden dener misin?",
  COK_HIZLI: "Biraz yavaş. Birkaç dakika sonra yeniden dene.",
  // başlık
  BASLIK_GECERSIZ: "Başlık 3–80 karakter olmalı.",
};

export function hataMesaji(hata: { message?: string; code?: string } | null | undefined): string {
  const metin = hata?.message ?? "";
  const kod = metin.match(/PERDEA:([A-Z_]+)/)?.[1];
  if (kod && mesajlar[kod]) return mesajlar[kod];
  if (/Network request failed|Failed to fetch/i.test(metin)) {
    return "Bağlantı kurulamadı. İnternetini kontrol edip yeniden dene.";
  }
  if (kurulumEksikMi(hata)) {
    return "Bu özellik henüz kurulmamış (veritabanı dosyaları çalıştırılmalı).";
  }
  return "Bir şeyler ters gitti. Biraz sonra yeniden dene.";
}

// Tablo, sütun ya da fonksiyon henüz yok mu? (SQL dosyası çalıştırılmamış)
export function kurulumEksikMi(hata: { code?: string } | null | undefined): boolean {
  return ["42P01", "42703", "42883", "PGRST202", "PGRST204", "PGRST205"].includes(hata?.code ?? "");
}

// Supabase giriş/kayıt hatalarını Türkçeleştir.
export function girisHatasi(mesaj: string): string {
  if (/Invalid login credentials/i.test(mesaj)) return "E-posta ya da şifre hatalı.";
  if (/already registered|already been registered/i.test(mesaj)) return "Bu e-posta zaten kayıtlı. Giriş yapmayı dene.";
  if (/Password should be/i.test(mesaj)) return "Şifre en az 8 karakter olmalı.";
  if (/rate limit|too many/i.test(mesaj)) return "Çok fazla deneme yaptın. Birkaç dakika bekle.";
  if (/Network request failed|Failed to fetch/i.test(mesaj)) return "Bağlantı kurulamadı. İnternetini kontrol et.";
  return "İşlem tamamlanamadı. Bilgileri kontrol edip yeniden dene.";
}
