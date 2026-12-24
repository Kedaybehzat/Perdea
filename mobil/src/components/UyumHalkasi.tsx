// Uyum yüzdesi: koyu zeminde dolan halka + ortada sayı (web'deki UyumHalkasi karşılığı).
import { Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { renk, yazi } from "@/tema";

const YARICAP = 17;
const CEVRE = 2 * Math.PI * YARICAP;

export default function UyumHalkasi({ yuzde, boyut = 124 }: { yuzde: number; boyut?: number }) {
  const y = Math.max(0, Math.min(100, Math.round(yuzde)));
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Yüzde ${y} uyum`}
      style={{ width: boyut, height: boyut, alignItems: "center", justifyContent: "center" }}
    >
      <Svg width={boyut} height={boyut} viewBox="0 0 40 40" style={{ position: "absolute", transform: [{ rotate: "-90deg" }] }}>
        <Circle cx={20} cy={20} r={YARICAP} fill="none" strokeWidth={3} stroke="rgba(255,255,255,0.15)" />
        {y > 0 ? (
          <Circle
            cx={20}
            cy={20}
            r={YARICAP}
            fill="none"
            strokeWidth={3}
            strokeLinecap="round"
            stroke={renk.altin}
            strokeDasharray={[(CEVRE * y) / 100, CEVRE]}
          />
        ) : null}
      </Svg>
      <Text style={{ fontFamily: yazi.baslik, fontSize: boyut * 0.28, lineHeight: boyut * 0.34, color: "#fff" }}>%{y}</Text>
      <Text style={{ fontFamily: yazi.kalin, fontSize: 11, letterSpacing: 2, color: "rgba(167,243,208,0.85)" }}>UYUM</Text>
    </View>
  );
}
