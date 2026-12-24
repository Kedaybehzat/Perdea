// Başka bir üyenin profili (web'deki /u/[username] karşılığı).
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { Ban, Film, Flag, Heart, MessageCircle, Sparkles, Star } from "lucide-react-native";
import { useCallback, useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import BildirModal, { type BildirHedefi } from "@/components/BildirModal";
import { Kart } from "@/components/Kart";
import { PerdeZemin } from "@/components/Perde";
import ProfilSayilari from "@/components/ProfilSayilari";
import { Avatar, BosDurum, Dugme, HataKutusu, Metin, Yukleniyor } from "@/components/temel";
import UstCubuk from "@/components/UstCubuk";
import YapimIzgarasi from "@/components/YapimIzgarasi";
import { hataMesaji } from "@/lib/hata";
import { useOturum, type Profil } from "@/lib/oturum";
import { BOS_OZET, ortakFavoriSayisi, profilOzeti } from "@/lib/profil";
import { supabase } from "@/lib/supabase";
import { yapimlar, type Yapim } from "@/lib/tmdb";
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
  const [ortak, setOrtak] = useState(0);
  const [afisler, setAfisler] = useState<Map<number, Yapim>>(new Map());
  const [engelledim, setEngelledim] = useState(false);
  const [bildir, setBildir] = useState<BildirHedefi>(null);
  const [hata, setHata] = useState<string>();
  const [yuklemeHatasi, setYuklemeHatasi] = useState<string>();
  const [bekliyor, setBekliyor] = useState<"mesaj" | "engel" | null>(null);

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
    const [o, ortakSayi, engel] = await Promise.all([
      profilOzeti(k.id, 12),
      ortakFavoriSayisi(benId, k.id),
      supabase.from("engeller").select("engellenen_id").eq("engellenen_id", k.id).maybeSingle(),
    ]);
    setOzet(o);
    setOrtak(ortakSayi);
    setEngelledim(Boolean(engel.data));
    setKisi(k);
    setAfisler(await yapimlar([...o.favoriler, ...o.puanlar.map((p) => p.id)]));
  }, [username, benId]);

  useEffect(() => {
    void yukle();
  }, [yukle]);

  async function mesajYaz() {
    if (!kisi) return;
    setBekliyor("mesaj");
    setHata(undefined);
    const { data, error } = await supabase.rpc("sohbet_ac", { p_diger: kisi.id });
    setBekliyor(null);
    if (error || !data) return setHata(hataMesaji(error));
    router.push({ pathname: "/sohbet/[id]", params: { id: String(data) } });
  }

  async function engelDegistir() {
    if (!kisi || !benId) return;
    setBekliyor("engel");
    setHata(undefined);
    const { error } = engelledim
      ? await supabase.from("engeller").delete().eq("engelleyen_id", benId).eq("engellenen_id", kisi.id)
      : await supabase
          .from("engeller")
          .upsert({ engelleyen_id: benId, engellenen_id: kisi.id }, { onConflict: "engelleyen_id,engellenen_id", ignoreDuplicates: true });
    setBekliyor(null);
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
          {ortak > 0 ? (
            <View style={s.ortak}>
              <Sparkles size={18} color={renk.zumrutKoyu} />
              <Text style={s.ortakYazi}>{ortak} ortak favoriniz var.</Text>
            </View>
          ) : null}
          <HataKutusu mesaj={hata} />
          {engelledim ? (
            <Metin renk={renk.yaziOrta} style={{ textAlign: "center" }}>
              Bu kişiyi engelledin. Yazdıklarını görmezsin, birbirinize mesaj atamazsınız.
            </Metin>
          ) : (
            <Dugme ikon={MessageCircle} onPress={mesajYaz} bekliyor={bekliyor === "mesaj"}>
              Mesaj yaz
            </Dugme>
          )}

          <Metin tur="altBaslik">Favori vitrini</Metin>
          {ozet.favoriler.length ? (
            <YapimIzgarasi satirlar={ozet.favoriler.map((id) => ({ id }))} afisler={afisler} />
          ) : (
            <BosDurum ikon={Heart} baslik="Vitrini henüz boş" />
          )}

          <Metin tur="altBaslik">Puanladıkları</Metin>
          {ozet.puanlar.length ? (
            <YapimIzgarasi satirlar={ozet.puanlar} afisler={afisler} />
          ) : (
            <BosDurum ikon={ozet.favoriler.length ? Star : Film} baslik="Henüz puan vermemiş" />
          )}

          <Kart style={{ gap: bosluk.m }}>
            <Dugme tur="cizgi" ikon={Flag} onPress={() => setBildir({ tur: "kullanici", id: kisi.id })}>
              Bu kişiyi bildir
            </Dugme>
            <Dugme tur="cizgi" ikon={Ban} onPress={engelDegistir} bekliyor={bekliyor === "engel"}>
              {engelledim ? "Engeli kaldır" : "Engelle"}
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
  ortak: {
    flexDirection: "row",
    alignItems: "center",
    gap: bosluk.s,
    padding: bosluk.m,
    borderRadius: 14,
    backgroundColor: renk.zumrutSoluk,
    borderWidth: 1,
    borderColor: renk.zumrutAcik,
  },
  ortakYazi: { flex: 1, fontFamily: yazi.yariKalin, fontSize: 15, color: renk.perde800 },
});
