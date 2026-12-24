import { router, useFocusEffect } from "expo-router";
import { Heart, Sparkles, Star, Undo2, Users, X } from "lucide-react-native";
import { useCallback, useRef, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { KisiBaglantisi, profileGit } from "@/components/Kisi";
import PerdeBaslik, { PerdeZemin } from "@/components/Perde";
import { Avatar, BosDurum, Dugme, HataKutusu, Metin, Yukleniyor } from "@/components/temel";
import { AfisDugmesi } from "@/components/YapimIzgarasi";
import UyumHalkasi from "@/components/UyumHalkasi";
import { adaylariGetir, gecmeyiGeriAl, kararVer, sonGectigim, type EslesmeSonucu, type Aday } from "@/lib/eslesme";
import { hataMesaji } from "@/lib/hata";
import { useOturum } from "@/lib/oturum";
import { yapimlar, type Yapim } from "@/lib/tmdb";
import { bosluk, golge, kose, renk, yazi } from "@/tema";

export default function Eslesme() {
  const { oturum } = useOturum();
  const benId = oturum?.user.id;
  const [adaylar, setAdaylar] = useState<Aday[] | null>(null);
  const [sayilar, setSayilar] = useState<Omit<EslesmeSonucu, "adaylar">>({ sevdigim: 0, gectigim: 0 });
  const [sonGecilen, setSonGecilen] = useState<{ id: string; ad: string } | null>(null);
  const [yuklemeHatasi, setYuklemeHatasi] = useState<string>();
  const istekNo = useRef(0);
  const [afisler, setAfisler] = useState<Map<number, Yapim>>(new Map());
  const [bekliyor, setBekliyor] = useState(false);
  const [hata, setHata] = useState<string>();
  const [eslesen, setEslesen] = useState<Aday | null>(null);

  const yukle = useCallback(async () => {
    if (!benId) return;
    const no = ++istekNo.current;
    try {
      const [{ adaylar: gelen, ...s }, son] = await Promise.all([adaylariGetir(benId), sonGectigim(benId)]);
      if (no !== istekNo.current) return;
      setYuklemeHatasi(undefined);
      setSayilar(s);
      setSonGecilen(son);
      setAdaylar(gelen);
      const y = await yapimlar(gelen.flatMap((a) => a.favoriIlk4));
      if (no === istekNo.current) setAfisler(y);
    } catch (e) {
      if (no !== istekNo.current) return;
      setYuklemeHatasi(hataMesaji(e as { message?: string; code?: string }));
      setAdaylar((a) => a ?? []);
    }
  }, [benId]);

  useFocusEffect(
    useCallback(() => {
      void yukle();
    }, [yukle])
  );

  async function karar(aday: Aday, k: "begen" | "gec") {
    if (!benId || bekliyor) return;
    setBekliyor(true);
    setHata(undefined);
    istekNo.current++; // süren liste isteği bu kişiyi geri getirmesin
    const sonuc = await kararVer(benId, aday.userId, k);
    setBekliyor(false);
    if (sonuc.hata) {
      setHata("Kararın kaydedilemedi. Yeniden dener misin?");
      return;
    }
    setAdaylar((a) => (a ?? []).filter((x) => x.userId !== aday.userId));
    if (sonuc.eslesti) setEslesen(aday);
    void yukle();
  }

  async function geriAl(adayId?: string) {
    if (!benId || bekliyor) return;
    setBekliyor(true);
    const sonuc = await gecmeyiGeriAl(benId, adayId);
    setHata(sonuc.hata);
    if (!sonuc.hata) await yukle();
    setBekliyor(false);
  }

  const geriAlSatiri =
    sonGecilen && sayilar.gectigim > 0 ? (
      <GeriAl metin={`${sonGecilen.ad} geçildi.`} dugme="Geri al" onPress={() => geriAl(sonGecilen.id)} />
    ) : null;

  const aday = adaylar?.[0];
  const ad = aday ? aday.displayName || aday.username || "Perdea üyesi" : "";

  return (
    <View style={{ flex: 1, backgroundColor: renk.krem }}>
      <ScrollView contentContainerStyle={{ paddingBottom: bosluk.xxl }}>
        <PerdeBaslik ustEtiket="Eşleş" baslik="Aynı sahnede" vurgu="duygulananlar" />
        <View style={{ padding: bosluk.l, gap: bosluk.l }}>
          {adaylar?.length ? geriAlSatiri : null}
          {adaylar === null ? (
            <Yukleniyor />
          ) : !aday && yuklemeHatasi ? (
            <View style={{ gap: bosluk.m }}>
              <HataKutusu mesaj={yuklemeHatasi} />
              <Dugme onPress={yukle}>Yeniden dene</Dugme>
            </View>
          ) : !aday ? (
            sayilar.sevdigim === 0 ? (
              <BosDurum
                ikon={Heart}
                baslik="Önce birkaç favori seç"
                aciklama="Eşleşmeler favorilerinden çıkıyor. Keşfet’te sevdiğin 3–5 yapımı kalple işaretle."
              >
                <Dugme onPress={() => router.navigate("/")}>Keşfet’e git</Dugme>
              </BosDurum>
            ) : (
              <BosDurum
                ikon={Users}
                baslik={sayilar.gectigim > 0 ? "Şimdilik herkese baktın" : "Şimdilik bu kadar"}
                aciklama="Favorilerinle örtüşen yeni biri çıkınca burada görürsün. Favori ekledikçe ihtimal artar."
              >
                {geriAlSatiri}
                {sayilar.gectigim > 0 ? (
                  <GeriAl metin={`${sayilar.gectigim} kişiyi geçtin.`} dugme="Hepsine yeniden bak" onPress={() => geriAl()} />
                ) : null}
                <HataKutusu mesaj={hata} />
              </BosDurum>
            )
          ) : (
            <View style={[s.kart, golge]}>
              <View style={{ padding: bosluk.xl, gap: bosluk.l }}>
                <View style={{ flexDirection: "row", gap: bosluk.l, alignItems: "center" }}>
                  <KisiBaglantisi username={aday.username} ad={ad}>
                    <Avatar ad={ad} url={aday.avatarUrl} boyut={72} />
                  </KisiBaglantisi>
                  <View style={{ flex: 1 }}>
                    <Metin tur="baslik" style={{ fontSize: 28, lineHeight: 32 }} numberOfLines={2}>
                      {ad}
                    </Metin>
                    {aday.username ? (
                      <Metin tur="kucuk" onPress={() => profileGit(aday.username)} renk={renk.zumrutKoyu}>
                        @{aday.username} · profili gör
                      </Metin>
                    ) : null}
                  </View>
                </View>
                {aday.bio ? <Metin renk={renk.yaziOrta}>{aday.bio}</Metin> : null}

                <View>
                  <Metin tur="etiket" renk={renk.yaziOrta} style={{ marginBottom: bosluk.s }}>
                    Favori vitrini
                  </Metin>
                  <View style={{ flexDirection: "row", gap: bosluk.s }}>
                    {aday.favoriIlk4.map((id) => (
                      <AfisDugmesi key={id} id={id} yapim={afisler.get(id)} style={{ flex: 1 }} />
                    ))}
                    {Array.from({ length: Math.max(0, 4 - aday.favoriIlk4.length) }, (_, i) => (
                      <View key={`b${i}`} style={{ flex: 1 }} />
                    ))}
                  </View>
                </View>
              </View>

              <PerdeZemin style={{ padding: bosluk.xl, gap: bosluk.m }}>
                <View style={{ alignItems: "center", marginBottom: bosluk.s }}>
                  <UyumHalkasi yuzde={aday.uyumYuzdesi} />
                </View>
                <Satir ikon={Heart} metin={`İkinizin de sevdiği ${aday.ortakSayisi} yapım var.`} />
                {aday.puanYakinligi != null ? (
                  <Satir ikon={Star} metin={`İkinizin de puanladığı ${aday.ortakPuanSayisi} yapımda puanlarınız %${aday.puanYakinligi} yakın.`} />
                ) : null}
              </PerdeZemin>

              <View style={{ padding: bosluk.l, gap: bosluk.m }}>
                <HataKutusu mesaj={hata} />
                <View style={{ flexDirection: "row", gap: bosluk.m }}>
                  <Dugme tur="cizgi" ikon={X} onPress={() => karar(aday, "gec")} devreDisi={bekliyor} style={{ flex: 1 }}>
                    Geç
                  </Dugme>
                  <Dugme ikon={Heart} onPress={() => karar(aday, "begen")} bekliyor={bekliyor} style={{ flex: 1.4 }}>
                    Beğen
                  </Dugme>
                </View>
              </View>
            </View>
          )}

          {adaylar && adaylar.length > 1 ? (
            <View style={{ gap: bosluk.m }}>
              <Metin tur="altBaslik">Sırada bekleyenler</Metin>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: bosluk.m }}>
                {adaylar.slice(1).map((a) => {
                  const isim = a.displayName || a.username || "Üye";
                  return (
                    <KisiBaglantisi key={a.userId} username={a.username} ad={isim} style={s.siradaki}>
                      <Avatar ad={isim} url={a.avatarUrl} boyut={56} />
                      <Text numberOfLines={1} style={{ fontFamily: yazi.yariKalin, fontSize: 14, color: renk.yazi }}>
                        {isim}
                      </Text>
                      <Text style={{ fontFamily: yazi.yariKalin, fontSize: 13, color: renk.zumrutKoyu }}>%{a.uyumYuzdesi} uyum</Text>
                    </KisiBaglantisi>
                  );
                })}
              </ScrollView>
            </View>
          ) : null}
        </View>
      </ScrollView>

      <Modal visible={eslesen !== null} transparent animationType="fade" onRequestClose={() => setEslesen(null)}>
        <View style={s.kutlamaArka}>
          <View style={s.kutlama} accessibilityViewIsModal>
            <View style={s.kutlamaIkon}>
              <Sparkles size={28} color={renk.altinKoyu} />
            </View>
            <Metin tur="baslik" style={{ textAlign: "center" }}>
              Eşleştiniz!
            </Metin>
            <Metin renk={renk.yaziOrta} style={{ textAlign: "center" }}>
              {eslesen ? eslesen.displayName || eslesen.username : ""} de seni beğendi. İlk mesajı ortak bir favoriden aç.
            </Metin>
            <Dugme
              onPress={() => {
                setEslesen(null);
                router.navigate("/sohbet");
              }}
              style={{ alignSelf: "stretch" }}
            >
              Sohbete git
            </Dugme>
            <Dugme tur="cizgi" onPress={() => setEslesen(null)} style={{ alignSelf: "stretch" }}>
              Devam et
            </Dugme>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function GeriAl({ metin, dugme, onPress }: { metin: string; dugme: string; onPress: () => void }) {
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: bosluk.s }}>
      <Metin tur="kucuk" style={{ fontSize: 14 }}>
        {metin}
      </Metin>
      <Pressable
        onPress={onPress}
        hitSlop={10}
        accessibilityRole="button"
        style={{ flexDirection: "row", alignItems: "center", gap: 4, paddingVertical: 4 }}
      >
        <Undo2 size={16} color={renk.zumrutKoyu} />
        <Text style={{ fontFamily: yazi.yariKalin, fontSize: 14, color: renk.zumrutKoyu }}>{dugme}</Text>
      </Pressable>
    </View>
  );
}

function Satir({ ikon: Ikon, metin }: { ikon: typeof Heart; metin: string }) {
  return (
    <View style={{ flexDirection: "row", gap: 10, alignItems: "flex-start" }}>
      <Ikon size={16} color={renk.nane} style={{ marginTop: 3 }} />
      <Text style={{ flex: 1, fontFamily: yazi.govde, fontSize: 15, lineHeight: 21, color: "rgba(236,253,245,0.92)" }}>
        {metin}
      </Text>
    </View>
  );
}

const s = StyleSheet.create({
  kart: {
    backgroundColor: renk.kagit,
    borderRadius: kose.xl,
    borderWidth: 1,
    borderColor: renk.cizgi,
    overflow: "hidden",
  },
  siradaki: {
    width: 116,
    alignItems: "center",
    gap: 6,
    padding: bosluk.m,
    borderRadius: kose.l,
    borderWidth: 1,
    borderColor: renk.cizgi,
    backgroundColor: renk.kagit,
  },
  kutlamaArka: { flex: 1, backgroundColor: "rgba(3,39,32,0.75)", alignItems: "center", justifyContent: "center", padding: bosluk.xl },
  kutlama: {
    width: "100%",
    maxWidth: 380,
    backgroundColor: renk.kagit,
    borderRadius: kose.xl,
    padding: bosluk.xl,
    alignItems: "center",
    gap: bosluk.m,
  },
  kutlamaIkon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#fef3c7",
    alignItems: "center",
    justifyContent: "center",
  },
});
