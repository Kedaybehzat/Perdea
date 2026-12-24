// Başka bir üyenin profili (web'deki /u/[username] karşılığı).
import { Redirect, router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { Ban, Flag, Heart, Star } from "lucide-react-native";
import { useCallback, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import BildirModal, { type BildirHedefi } from "@/components/BildirModal";
import { Kart } from "@/components/Kart";
import { PerdeZemin } from "@/components/Perde";
import ProfilSayilari from "@/components/ProfilSayilari";
import { Avatar, BolumBasligi, BosDurum, Dugme, HataKutusu, Yukleniyor } from "@/components/temel";
import TanisDugmesi from "@/components/TanisDugmesi";
import UstCubuk from "@/components/UstCubuk";
import UyumHalkasi from "@/components/UyumHalkasi";
import YapimIzgarasi from "@/components/YapimIzgarasi";
import { eslesmeDurumu, uyumIle, type EslesmeDurumu, type Uyum } from "@/lib/eslesme";
import { hataMesaji } from "@/lib/hata";
import { useOturum, type Profil } from "@/lib/oturum";
import { BOS_OZET, ortakFavoriler, profilOzeti } from "@/lib/profil";
import { supabase } from "@/lib/supabase";
import { yapimlar, type Yapim } from "@/lib/tmdb";
import type { ListeTuru } from "@/lib/yapim";
import { ayYil } from "@/lib/zaman";
import { bosluk, renk, yazi } from "@/tema";

type Kisi = Profil & { created_at: string | null };

export default function KisiProfili() {
  const { username } = useLocalSearchParams<{ username: string }>();
  const { oturum } = useOturum();
  const benId = oturum?.user.id;
  const kenar = useSafeAreaInsets();
  const [kisi, setKisi] = useState<Kisi | null | undefined>(undefined);
  const [ozet, setOzet] = useState(BOS_OZET);
  const [ortak, setOrtak] = useState<number[]>([]);
  const [uyum, setUyum] = useState<Uyum | null>(null);
  const [durum, setDurum] = useState<EslesmeDurumu>("yok");
  const [afisler, setAfisler] = useState<Map<number, Yapim>>(new Map());
  const [engelledim, setEngelledim] = useState(false);
  const [bildir, setBildir] = useState<BildirHedefi>(null);
  const [hata, setHata] = useState<string>();
  const [yuklemeHatasi, setYuklemeHatasi] = useState<string>();
  const [bekliyor, setBekliyor] = useState(false);

  const yukle = useCallback(async () => {
    if (!benId) return;
    setYuklemeHatasi(undefined);
    const { data, error } = await supabase
      .from("users")
      .select("id, username, display_name, bio, avatar_url, created_at")
      .eq("username", username)
      .maybeSingle();
    if (error) {
      setYuklemeHatasi(hataMesaji(error));
      setKisi(null);
      return;
    }
    const k = data as Kisi | null;
    if (!k || k.id === benId) return setKisi(k);
    const [o, ortaklar, u, d, engel] = await Promise.all([
      profilOzeti(k.id),
      ortakFavoriler(benId, k.id),
      uyumIle(k.id),
      eslesmeDurumu(benId, k.id),
      supabase.from("engeller").select("engellenen_id").eq("engellenen_id", k.id).maybeSingle(),
    ]);
    setOzet(o);
    setOrtak(ortaklar);
    setUyum(u);
    setDurum(d);
    setEngelledim(Boolean(engel.data));
    setKisi(k);
    setAfisler(await yapimlar([...o.vitrin, ...o.puanlar.map((p) => p.id), ...ortaklar.slice(0, 6)]));
  }, [username, benId]);

  useFocusEffect(
    useCallback(() => {
      void yukle();
    }, [yukle])
  );

  async function engelDegistir() {
    if (!kisi || !benId) return;
    setBekliyor(true);
    setHata(undefined);
    const { error } = engelledim
      ? await supabase.from("engeller").delete().eq("engelleyen_id", benId).eq("engellenen_id", kisi.id)
      : await supabase
          .from("engeller")
          .upsert({ engelleyen_id: benId, engellenen_id: kisi.id }, { onConflict: "engelleyen_id,engellenen_id", ignoreDuplicates: true });
    setBekliyor(false);
    if (error) return setHata(hataMesaji(error));
    setEngelledim(!engelledim);
  }

  if (!kisi) {
    return (
      <View style={{ flex: 1, backgroundColor: renk.krem }}>
        <UstCubuk ustEtiket="Profil" baslik={`@${username}`} />
        {kisi === undefined ? (
          <Yukleniyor />
        ) : (
          <View style={{ padding: bosluk.xl, gap: bosluk.m }}>
            <HataKutusu mesaj={yuklemeHatasi ?? "Bu kullanıcı bulunamadı."} />
            {yuklemeHatasi ? <Dugme onPress={yukle}>Yeniden dene</Dugme> : null}
          </View>
        )}
      </View>
    );
  }
  if (kisi.id === benId) return <Redirect href="/profil" />;

  const ad = kisi.display_name || kisi.username || "Perdea üyesi";
  if (engelledim) {
    return (
      <View style={{ flex: 1, backgroundColor: renk.krem }}>
        <UstCubuk ustEtiket="Profil" baslik={`@${kisi.username}`} />
        <View style={{ padding: bosluk.l, gap: bosluk.m }}>
          <BosDurum ikon={Ban} baslik="Bu kişiyi engelledin" aciklama="Yazdıklarını görmezsin, birbirinize mesaj atamazsınız. Profilini yeniden görmek için engeli kaldır.">
            <Dugme tur="cizgi" onPress={engelDegistir} bekliyor={bekliyor}>
              Engeli kaldır
            </Dugme>
          </BosDurum>
          <HataKutusu mesaj={hata} />
        </View>
      </View>
    );
  }

  const listeyeGit = (tur: ListeTuru) => router.push({ pathname: "/liste", params: { kim: kisi.username, tur } });
  return (
    <View style={{ flex: 1, backgroundColor: renk.krem }}>
      <UstCubuk ustEtiket="Profil" baslik={`@${kisi.username}`} />
      <ScrollView contentContainerStyle={{ paddingBottom: kenar.bottom + bosluk.xxl }}>
        <PerdeZemin style={{ paddingVertical: bosluk.xl, paddingHorizontal: bosluk.xl, alignItems: "center", gap: bosluk.m }}>
          <View style={s.halka}>
            <Avatar ad={ad} url={kisi.avatar_url} boyut={96} />
          </View>
          <Text accessibilityRole="header" style={s.ad}>
            {ad}
          </Text>
          <Text style={s.bio}>{kisi.bio || "Henüz bir bio yok."}</Text>
          {kisi.created_at ? <Text style={s.tarih}>{ayYil(kisi.created_at)} tarihinden beri üye</Text> : null}
          <ProfilSayilari ozet={ozet} />
        </PerdeZemin>

        <View style={{ padding: bosluk.l, gap: bosluk.l }}>
          {benId ? <TanisDugmesi benId={benId} kisiId={kisi.id} ad={ad} durum={durum} degisti={setDurum} /> : null}
          <HataKutusu mesaj={hata} />

          {uyum || ortak.length ? (
            <PerdeZemin style={s.ortak}>
              {uyum ? <UyumHalkasi yuzde={uyum.uyum} boyut={116} /> : null}
              <Text style={s.ortakBaslik}>{ortak.length ? `${ortak.length} ortak favoriniz var` : "Henüz ortak favoriniz yok"}</Text>
              {ortak.length ? (
                <View style={{ alignSelf: "stretch" }}>
                  <YapimIzgarasi satirlar={ortak.slice(0, 6).map((id) => ({ id }))} afisler={afisler} />
                </View>
              ) : null}
              {uyum?.puan_yakinligi != null ? (
                <Text style={s.tarih}>
                  İkinizin de puanladığı {uyum.ortak_puan} yapımda puanlarınız %{uyum.puan_yakinligi} yakın.
                </Text>
              ) : null}
            </PerdeZemin>
          ) : null}

          <BolumBasligi
            baslik="Favori vitrini"
            link={ozet.favoriSayisi > ozet.vitrin.length ? `Tümü (${ozet.favoriSayisi})` : undefined}
            onPress={() => listeyeGit("favori")}
          />
          {ozet.vitrin.length ? (
            <YapimIzgarasi satirlar={ozet.vitrin.map((id) => ({ id }))} afisler={afisler} sutun={4} />
          ) : (
            <BosDurum ikon={Heart} baslik="Vitrini henüz boş" />
          )}

          <BolumBasligi
            baslik="Puanladıkları"
            link={ozet.puanSayisi > ozet.puanlar.length ? `Tümü (${ozet.puanSayisi})` : undefined}
            onPress={() => listeyeGit("puan")}
          />
          {ozet.puanlar.length ? (
            <YapimIzgarasi satirlar={ozet.puanlar} afisler={afisler} />
          ) : (
            <BosDurum ikon={Star} baslik="Henüz puan vermemiş" />
          )}

          <Kart style={{ gap: bosluk.m }}>
            <Dugme tur="cizgi" ikon={Flag} onPress={() => setBildir({ tur: "kullanici", id: kisi.id })}>
              Bu kişiyi bildir
            </Dugme>
            <Dugme tur="cizgi" ikon={Ban} onPress={engelDegistir} bekliyor={bekliyor}>
              Engelle
            </Dugme>
          </Kart>
        </View>
      </ScrollView>
      <BildirModal hedef={bildir} kapat={() => setBildir(null)} />
    </View>
  );
}

const s = StyleSheet.create({
  halka: { padding: 4, borderRadius: 60, backgroundColor: "rgba(255,255,255,0.15)" },
  ad: { fontFamily: yazi.baslik, fontSize: 30, color: "#fff", textAlign: "center" },
  bio: { fontFamily: yazi.govde, fontSize: 15, lineHeight: 21, color: "rgba(236,253,245,0.92)", textAlign: "center" },
  tarih: { fontFamily: yazi.govde, fontSize: 13, color: "rgba(236,253,245,0.75)" },
  ortak: { alignItems: "center", gap: bosluk.m, padding: bosluk.l, borderRadius: 20 },
  ortakBaslik: { fontFamily: yazi.baslik, fontSize: 20, color: "#fff", textAlign: "center" },
});
