// Türkiye vizyonu: şu an gösterimde olanlar ve yakında gelecekler (web'deki /vizyon karşılığı).
import { router } from "expo-router";
import { Armchair, Clapperboard, Star } from "lucide-react-native";
import { useCallback, useEffect, useState } from "react";
import { FlatList, RefreshControl, Text, View } from "react-native";
import Afis from "@/components/Afis";
import { Secici } from "@/components/Kart";
import { BosDurum, Dugme, Metin, Yukleniyor } from "@/components/temel";
import UstCubuk from "@/components/UstCubuk";
import { posterUrl, vizyondakiler, yakindakiler, type Yapim } from "@/lib/tmdb";
import { bosluk, renk, yazi } from "@/tema";

const BOLUMLER = [
  ["simdi", "Şu an vizyonda"],
  ["yakinda", "Yakında"],
] as const;

export default function Vizyon() {
  const [bolum, setBolum] = useState<"simdi" | "yakinda">("simdi");
  const [listeler, setListeler] = useState<{ simdi: Yapim[]; yakinda: Yapim[] } | null>(null);
  const [hata, setHata] = useState(false);
  const [yenileniyor, setYenileniyor] = useState(false);

  const yukle = useCallback(async () => {
    try {
      const [simdi, yakinda] = await Promise.all([vizyondakiler(), yakindakiler()]);
      setListeler({ simdi, yakinda });
      setHata(false);
    } catch {
      setListeler((l) => l ?? { simdi: [], yakinda: [] });
      setHata(true);
    }
  }, []);

  useEffect(() => {
    void yukle();
  }, [yukle]);

  return (
    <View style={{ flex: 1, backgroundColor: renk.krem }}>
      <UstCubuk ustEtiket="Vizyon" baslik="Bu hafta perdede" />
      <FlatList
        data={listeler?.[bolum] ?? []}
        keyExtractor={(y) => String(y.id)}
        numColumns={2}
        columnWrapperStyle={{ gap: bosluk.l }}
        contentContainerStyle={{ padding: bosluk.l, gap: bosluk.l, paddingBottom: bosluk.xxl }}
        refreshControl={
          <RefreshControl
            refreshing={yenileniyor}
            tintColor={renk.zumrut}
            onRefresh={async () => {
              setYenileniyor(true);
              await yukle();
              setYenileniyor(false);
            }}
          />
        }
        ListHeaderComponent={
          <View style={{ gap: bosluk.m }}>
            <Dugme tur="altin" ikon={Armchair} onPress={() => router.push("/salon")}>
              Nerede izlesem?
            </Dugme>
            <Secici secenekler={BOLUMLER} deger={bolum} degistir={setBolum} />
          </View>
        }
        ListEmptyComponent={
          listeler === null ? (
            <Yukleniyor />
          ) : (
            <BosDurum
              ikon={Clapperboard}
              baslik="Liste gelmedi"
              aciklama={hata ? "Bağlantını kontrol edip aşağı çekerek yenile." : "Şu an gösterilecek film yok. Biraz sonra yeniden bak."}
            />
          )
        }
        ListFooterComponent={
          listeler?.[bolum].length ? (
            <Metin tur="kucuk" style={{ textAlign: "center", marginTop: bosluk.m }}>
              Film verileri TMDB tarafından sağlanır.
            </Metin>
          ) : undefined
        }
        renderItem={({ item: y }) => (
          // Tek kalan son film satırı doldurmasın diye en çok yarım genişlik.
          <View style={{ flex: 1, maxWidth: "48%" }}>
            <Afis url={posterUrl(y.posterYolu, "w500")} baslik={y.baslik} />
            <Text numberOfLines={2} style={{ marginTop: 8, fontFamily: yazi.yariKalin, fontSize: 15, lineHeight: 20, color: renk.yazi }}>
              {y.baslik}
            </Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
              {y.tmdbPuani ? <Star size={12} color={renk.altin} fill={renk.altin} /> : null}
              <Text style={{ fontFamily: yazi.govde, fontSize: 13, color: renk.yaziOrta }}>
                {y.tmdbPuani ? `${y.tmdbPuani.toFixed(1)} · ` : ""}
                {y.yil ?? "—"}
              </Text>
            </View>
          </View>
        )}
      />
    </View>
  );
}
