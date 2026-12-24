// Üç sütunlu afiş ızgarası (favoriler, puanlananlar). Puan verilmişse köşede gösterir.
import { Text, View } from "react-native";
import Afis from "@/components/Afis";
import { posterUrl, type Yapim } from "@/lib/tmdb";
import { bosluk, renk, yazi } from "@/tema";

export default function YapimIzgarasi({
  satirlar,
  afisler,
}: {
  satirlar: { id: number; puan?: number }[];
  afisler: Map<number, Yapim>;
}) {
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: bosluk.m }}>
      {satirlar.map(({ id, puan }) => {
        const y = afisler.get(id);
        return (
          <View key={id} style={{ width: "30.6%" }}>
            <Afis url={y ? posterUrl(y.posterYolu) : null} baslik={y?.baslik ?? "Yapım"} />
            {puan ? (
              <View
                accessible
                accessibilityLabel={`${puan} puan`}
                style={{
                  position: "absolute",
                  top: 6,
                  right: 6,
                  minWidth: 26,
                  height: 26,
                  paddingHorizontal: 6,
                  borderRadius: 13,
                  backgroundColor: renk.altin,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text style={{ fontFamily: yazi.kalin, fontSize: 13, color: renk.perde950 }}>{puan}</Text>
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}
