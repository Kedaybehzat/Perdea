// Alttan açılan tek seçimli liste (Keşfet süzgeçleri).
import { Check } from "lucide-react-native";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Metin } from "@/components/temel";
import { bosluk, kose, renk, yazi } from "@/tema";

export default function SecenekPenceresi({
  baslik,
  secenekler,
  deger,
  sec,
  kapat,
}: {
  baslik: string;
  secenekler: [string, string][];
  deger: string;
  sec: (kod: string) => void;
  kapat: () => void;
}) {
  const kenar = useSafeAreaInsets();
  return (
    <Modal visible transparent animationType="slide" onRequestClose={kapat}>
      <Pressable style={s.arka} onPress={kapat} accessibilityRole="button" accessibilityLabel="Kapat" />
      <View style={s.cekmece} accessibilityViewIsModal>
        <Metin tur="altBaslik" style={{ paddingHorizontal: bosluk.xl, marginBottom: bosluk.s }}>
          {baslik}
        </Metin>
        <ScrollView contentContainerStyle={{ paddingBottom: kenar.bottom + bosluk.l }}>
          {secenekler.map(([kod, ad]) => {
            const secili = kod === deger;
            return (
              <Pressable
                key={kod}
                onPress={() => {
                  sec(kod);
                  kapat();
                }}
                accessibilityRole="radio"
                accessibilityState={{ checked: secili }}
                accessibilityLabel={ad}
                style={({ pressed }) => [s.satir, pressed && { backgroundColor: renk.kum }]}
              >
                <Text style={{ flex: 1, fontFamily: secili ? yazi.kalin : yazi.orta, fontSize: 17, color: secili ? renk.zumrutKoyu : renk.yazi }}>
                  {ad}
                </Text>
                {secili ? <Check size={20} color={renk.zumrutKoyu} /> : null}
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  arka: { flex: 1, backgroundColor: "rgba(3,39,32,0.55)" },
  cekmece: {
    maxHeight: "70%",
    backgroundColor: renk.krem,
    borderTopLeftRadius: kose.xl,
    borderTopRightRadius: kose.xl,
    paddingTop: bosluk.xl,
  },
  satir: { flexDirection: "row", alignItems: "center", minHeight: 50, paddingHorizontal: bosluk.xl },
});
