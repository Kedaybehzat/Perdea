import { router, useFocusEffect } from "expo-router";
import { Bell, ChevronRight, Film, LogOut, Pencil, Star, type LucideIcon } from "lucide-react-native";
import { useCallback, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PerdeZemin } from "@/components/Perde";
import ProfilSayilari from "@/components/ProfilSayilari";
import YapimIzgarasi from "@/components/YapimIzgarasi";
import { Avatar, BosDurum, Dugme, Metin } from "@/components/temel";
import { useOturum } from "@/lib/oturum";
import { BOS_OZET, profilOzeti } from "@/lib/profil";
import { pushSil } from "@/lib/push";
import { useSayilar } from "@/lib/sayac";
import { supabase } from "@/lib/supabase";
import { yapimlar, type Yapim } from "@/lib/tmdb";
import { bosluk, kose, renk, yazi } from "@/tema";


export default function Profil() {
  const { oturum, profil, profiliYenile } = useOturum();
  const benId = oturum?.user.id;
  const kenar = useSafeAreaInsets();
  const { bildirim } = useSayilar();
  const [ozet, setOzet] = useState(BOS_OZET);
  const [afisler, setAfisler] = useState<Map<number, Yapim>>(new Map());
  const [cikiyor, setCikiyor] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (!benId) return;
      void profiliYenile();
      (async () => {
        const o = await profilOzeti(benId, 30);
        setOzet(o);
        setAfisler(await yapimlar([...o.favoriler, ...o.puanlar.map((p) => p.id)]));
      })();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [benId])
  );

  const ad = profil?.display_name || profil?.username || "Perdea üyesi";

  return (
    <ScrollView style={{ flex: 1, backgroundColor: renk.krem }} contentContainerStyle={{ paddingBottom: bosluk.xxl }}>
      <PerdeZemin style={{ paddingTop: kenar.top + bosluk.xl, paddingBottom: bosluk.xl, paddingHorizontal: bosluk.xl, alignItems: "center", gap: bosluk.m }}>
        <View style={{ padding: 4, borderRadius: 60, backgroundColor: "rgba(255,255,255,0.15)" }}>
          <Avatar ad={ad} url={profil?.avatar_url} boyut={96} />
        </View>
        <Text style={{ fontFamily: yazi.baslik, fontSize: 30, color: "#fff", textAlign: "center" }} accessibilityRole="header">
          {ad}
        </Text>
        {profil?.username ? <Text style={{ fontFamily: yazi.govde, fontSize: 15, color: "rgba(236,253,245,0.8)" }}>@{profil.username}</Text> : null}
        {profil?.bio ? (
          <Text style={{ fontFamily: yazi.govde, fontSize: 15, lineHeight: 21, color: "rgba(236,253,245,0.92)", textAlign: "center" }}>
            {profil.bio}
          </Text>
        ) : null}
        <ProfilSayilari ozet={ozet} />
      </PerdeZemin>

      <View style={{ padding: bosluk.l, gap: bosluk.l }}>
        <Metin tur="altBaslik">Favorilerim</Metin>
        {ozet.favoriler.length === 0 ? (
          <BosDurum ikon={Film} baslik="Henüz favorin yok" aciklama="Keşfet’te sevdiğin yapımları kalple işaretle; eşleşmelerin onlardan çıkıyor." />
        ) : (
          <YapimIzgarasi satirlar={ozet.favoriler.map((id) => ({ id }))} afisler={afisler} />
        )}

        <Metin tur="altBaslik">Puanladıklarım</Metin>
        {ozet.puanlar.length === 0 ? (
          <BosDurum ikon={Star} baslik="Henüz puan vermedin" aciklama="Keşfet’te bir yapıma dokunup puan ver, burada görünsün." />
        ) : (
          <YapimIzgarasi satirlar={ozet.puanlar} afisler={afisler} />
        )}

        <View style={s.kutu}>
          <Satir ikon={Bell} etiket="Bildirimler" sayi={bildirim} onPress={() => router.push("/bildirimler")} />
          <Satir ikon={Pencil} etiket="Profili düzenle" onPress={() => router.push("/profil-duzenle")} />
          <Dugme
            tur="cizgi"
            ikon={LogOut}
            bekliyor={cikiyor}
            onPress={async () => {
              setCikiyor(true);
              await pushSil();
              await supabase.auth.signOut();
            }}
          >
            Çıkış yap
          </Dugme>
        </View>
      </View>
    </ScrollView>
  );
}

function Satir({ ikon: Ikon, etiket, sayi, onPress }: { ikon: LucideIcon; etiket: string; sayi?: number; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={sayi ? `${etiket}, ${sayi} yeni` : etiket}
      style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: bosluk.m, paddingVertical: 10, opacity: pressed ? 0.7 : 1 })}
    >
      <Ikon size={20} color={renk.zumrutKoyu} />
      <Text style={{ flex: 1, fontFamily: yazi.yariKalin, fontSize: 16, color: renk.yazi }}>{etiket}</Text>
      {sayi ? (
        <View style={{ minWidth: 22, height: 22, paddingHorizontal: 6, borderRadius: 11, backgroundColor: renk.gul, alignItems: "center", justifyContent: "center" }}>
          <Text style={{ fontFamily: yazi.kalin, fontSize: 12, color: "#fff" }}>{sayi > 99 ? "99+" : sayi}</Text>
        </View>
      ) : null}
      <ChevronRight size={18} color={renk.yaziSoluk} />
    </Pressable>
  );
}

const s = StyleSheet.create({
  kutu: { backgroundColor: renk.kagit, borderRadius: kose.l, borderWidth: 1, borderColor: renk.cizgi, padding: bosluk.l, gap: bosluk.m },
});
