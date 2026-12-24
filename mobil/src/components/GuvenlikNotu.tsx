import { ShieldCheck } from "lucide-react-native";
import { Text, View } from "react-native";
import { bosluk, renk, yazi } from "@/tema";

export default function GuvenlikNotu() {
  return (
    <View style={{ flexDirection: "row", gap: bosluk.s, alignItems: "flex-start", backgroundColor: renk.zumrutSoluk, borderRadius: 14, padding: bosluk.m }}>
      <ShieldCheck size={18} color={renk.zumrutKoyu} style={{ marginTop: 2 }} />
      <Text style={{ flex: 1, fontFamily: yazi.govde, fontSize: 13, lineHeight: 19, color: renk.perde800 }}>
        Kalabalık, halka açık yerlerde buluş. Gittiğin yeri bir yakınına haber ver.
      </Text>
    </View>
  );
}
