// Profili düzenle: engellediğim kişiler ve engeli kaldırma. Kimse yoksa hiç görünmez.
import { useEffect, useState } from "react";
import { View } from "react-native";
import { Kart } from "@/components/Kart";
import { Avatar, Dugme, HataKutusu, Metin } from "@/components/temel";
import { engeliKaldir, engellediklerimListesi, type EngelliKisi } from "@/lib/engel";
import { useOturum } from "@/lib/oturum";
import { bosluk, yazi } from "@/tema";

export default function Engellenenler() {
  const benId = useOturum().oturum?.user.id;
  const [kisiler, setKisiler] = useState<EngelliKisi[]>([]);
  const [bekleyen, setBekleyen] = useState<string>();
  const [hata, setHata] = useState<string>();

  useEffect(() => {
    void engellediklerimListesi().then(setKisiler);
  }, []);

  async function kaldir(id: string) {
    if (!benId) return;
    setBekleyen(id);
    const sonuc = await engeliKaldir(benId, id);
    setBekleyen(undefined);
    setHata(sonuc.hata);
    if (!sonuc.hata) setKisiler((l) => l.filter((k) => k.id !== id));
  }

  if (!kisiler.length) return null;
  return (
    <Kart style={{ gap: bosluk.m, marginTop: bosluk.l }}>
      <Metin tur="altBaslik">Engellediklerin</Metin>
      {kisiler.map((k) => {
        const ad = k.display_name || k.username || "Perdea üyesi";
        return (
          <View key={k.id} style={{ flexDirection: "row", alignItems: "center", gap: bosluk.m }}>
            <Avatar ad={ad} url={k.avatar_url} boyut={40} />
            <Metin numberOfLines={1} style={{ flex: 1, fontFamily: yazi.yariKalin }}>
              {ad}
            </Metin>
            <Dugme
              tur="cizgi"
              onPress={() => kaldir(k.id)}
              bekliyor={bekleyen === k.id}
              erisimEtiketi={`${ad} engelini kaldır`}
              style={{ minHeight: 42, paddingHorizontal: bosluk.l }}
            >
              Kaldır
            </Dugme>
          </View>
        );
      })}
      <HataKutusu mesaj={hata} />
    </Kart>
  );
}
