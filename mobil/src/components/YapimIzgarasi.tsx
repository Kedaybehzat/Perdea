// Dokununca yapım sayfasını açan afiş ve bunlardan oluşan ızgara.
// Puan verilmişse köşede gösterir; `kose` ile sağ üste düğme konabilir (vitrin yıldızı, listeden çıkar).
import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import Afis from "@/components/Afis";
import { posterUrl, type Yapim } from "@/lib/tmdb";
import { yapimaGit, type ListeSatiri } from "@/lib/yapim";
import { bosluk, renk, yazi } from "@/tema";

export function AfisDugmesi({
  id,
  yapim,
  puan,
  isimli = false,
  kose,
  style,
}: {
  id: number;
  yapim?: Yapim;
  puan?: number;
  isimli?: boolean;
  kose?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const ad = yapim?.baslik ?? "Yapım";
  return (
    <View style={style}>
      <Pressable
        onPress={() => yapimaGit(id, yapim)}
        accessibilityRole="link"
        accessibilityLabel={puan ? `${ad}, ${puan} puan` : ad}
        style={({ pressed }) => pressed && { opacity: 0.85 }}
      >
        <Afis url={yapim ? posterUrl(yapim.posterYolu) : null} baslik={ad} />
        {puan ? (
          <View style={s.puan}>
            <Text style={s.puanYazi}>{puan}</Text>
          </View>
        ) : null}
        {isimli ? (
          <Text numberOfLines={2} style={s.ad}>
            {ad}
          </Text>
        ) : null}
      </Pressable>
      {kose ? <View style={s.kose}>{kose}</View> : null}
    </View>
  );
}

export default function YapimIzgarasi({
  satirlar,
  afisler,
  sutun = 3,
}: {
  satirlar: ListeSatiri[];
  afisler: Map<number, Yapim>;
  sutun?: 3 | 4;
}) {
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: sutun === 4 ? bosluk.s : bosluk.m }}>
      {satirlar.map(({ id, puan }) => (
        <AfisDugmesi key={id} id={id} yapim={afisler.get(id)} puan={puan} style={{ width: sutun === 4 ? "23%" : "30.6%" }} />
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  puan: {
    position: "absolute",
    top: 6,
    left: 6,
    minWidth: 26,
    height: 26,
    paddingHorizontal: 6,
    borderRadius: 13,
    backgroundColor: renk.altin,
    alignItems: "center",
    justifyContent: "center",
  },
  puanYazi: { fontFamily: yazi.kalin, fontSize: 13, color: renk.perde950 },
  kose: { position: "absolute", top: 6, right: 6 },
  ad: { marginTop: 6, fontFamily: yazi.yariKalin, fontSize: 13, lineHeight: 17, color: renk.yazi },
});
