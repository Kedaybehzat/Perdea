// Sohbet yalnızca karşılıklı beğenide açılır; o yüzden eşleşmeden önce "Mesaj yaz" göstermeyiz.
import { router } from "expo-router";
import { Clock, Heart, MessageCircle } from "lucide-react-native";
import { useState } from "react";
import { View } from "react-native";
import { Dugme, HataKutusu, Metin } from "@/components/temel";
import { kararVer, type EslesmeDurumu } from "@/lib/eslesme";
import { hataMesaji } from "@/lib/hata";
import { supabase } from "@/lib/supabase";
import { bosluk, renk } from "@/tema";

export default function TanisDugmesi({
  benId,
  kisiId,
  ad,
  durum,
  degisti,
}: {
  benId: string;
  kisiId: string;
  ad: string;
  durum: EslesmeDurumu;
  degisti: (d: EslesmeDurumu) => void;
}) {
  const [bekliyor, setBekliyor] = useState(false);
  const [hata, setHata] = useState<string>();

  async function begen() {
    setBekliyor(true);
    setHata(undefined);
    const sonuc = await kararVer(benId, kisiId, "begen");
    setBekliyor(false);
    if (sonuc.hata) return setHata("Beğenin kaydedilemedi. Yeniden dener misin?");
    degisti(sonuc.eslesti ? "eslesti" : "bekliyor");
  }

  async function mesajYaz() {
    setBekliyor(true);
    setHata(undefined);
    const { data, error } = await supabase.rpc("sohbet_ac", { p_diger: kisiId });
    setBekliyor(false);
    if (error || !data) return setHata(hataMesaji(error));
    router.push({ pathname: "/sohbet/[id]", params: { id: String(data) } });
  }

  return (
    <View style={{ gap: bosluk.s }}>
      {durum === "eslesti" ? (
        <Dugme ikon={MessageCircle} onPress={mesajYaz} bekliyor={bekliyor}>
          Mesaj yaz
        </Dugme>
      ) : durum === "bekliyor" ? (
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: bosluk.s }}>
          <Clock size={16} color={renk.yaziOrta} />
          <Metin tur="kucuk" style={{ flexShrink: 1, fontSize: 14 }}>
            Beğendin. {ad} de seni beğenirse sohbet açılır.
          </Metin>
        </View>
      ) : (
        <>
          <Dugme ikon={Heart} onPress={begen} bekliyor={bekliyor}>
            Beğen
          </Dugme>
          <Metin tur="kucuk" style={{ textAlign: "center" }}>
            O da seni beğenirse sohbet açılır.
          </Metin>
        </>
      )}
      <HataKutusu mesaj={hata} />
    </View>
  );
}
