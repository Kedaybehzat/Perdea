// Profil başındaki sayılar: favori, puan, ortalama.
import { Flame, Heart, Star, type LucideIcon } from "lucide-react-native";
import { Text, View } from "react-native";
import type { ProfilOzeti } from "@/lib/profil";
import { bosluk, renk, yazi } from "@/tema";

export default function ProfilSayilari({ ozet }: { ozet: ProfilOzeti }) {
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: bosluk.s, marginTop: bosluk.s }}>
      <Sayi ikon={Heart} deger={ozet.favoriSayisi} etiket="favori" />
      <Sayi ikon={Star} deger={ozet.puanSayisi} etiket="puan" />
      <Sayi ikon={Flame} deger={ozet.ortalama} etiket="ortalama" />
    </View>
  );
}

function Sayi({ ikon: Ikon, deger, etiket }: { ikon: LucideIcon; deger: number | string; etiket: string }) {
  return (
    <View
      accessible
      accessibilityLabel={`${deger} ${etiket}`}
      style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.1)" }}
    >
      <Ikon size={15} color={renk.altin} />
      <Text style={{ fontFamily: yazi.baslik, fontSize: 19, color: "#fff" }}>{deger}</Text>
      <Text style={{ fontFamily: yazi.orta, fontSize: 13, color: "rgba(236,253,245,0.8)" }}>{etiket}</Text>
    </View>
  );
}
