import { router, useFocusEffect } from "expo-router";
import { PartyPopper, Plus } from "lucide-react-native";
import { useCallback, useState } from "react";
import { FlatList, Pressable, RefreshControl, Text, View } from "react-native";
import GuvenlikNotu from "@/components/GuvenlikNotu";
import { Kart, Secici } from "@/components/Kart";
import UstCubuk from "@/components/UstCubuk";
import { Alan, BosDurum, Dugme, HataKutusu, Metin, Yukleniyor } from "@/components/temel";
import { hataMesaji } from "@/lib/hata";
import { supabase } from "@/lib/supabase";
import { bosluk, buyuk, renk, yazi } from "@/tema";

export type Bulusma = {
  id: string;
  duzenleyen_id: string;
  baslik: string;
  aciklama: string | null;
  tema: string | null;
  sehir: string;
  mekan: string;
  zaman: string;
  kontenjan: number | null;
  durum: "acik" | "iptal";
  katilimci_sayisi: number;
};

const gunB = new Intl.DateTimeFormat("tr-TR", { day: "numeric" });
const ayB = new Intl.DateTimeFormat("tr-TR", { month: "short" });
export const tamTarih = (iso: string) =>
  new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", weekday: "long", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

const ZAMANLAR = [
  ["yaklasan", "Yaklaşan"],
  ["gecmis", "Geçmiş"],
] as const;
const kucuk = (t: string) => t.trim().toLocaleLowerCase("tr-TR");

export default function Bulusmalar() {
  const [liste, setListe] = useState<Bulusma[] | null>(null);
  const [zaman, setZaman] = useState<"yaklasan" | "gecmis">("yaklasan");
  const [sehir, setSehir] = useState("");
  const gecmis = zaman === "gecmis";
  const [hata, setHata] = useState<string>();
  const [yenileniyor, setYenileniyor] = useState(false);

  const yukle = useCallback(async () => {
    const esik = new Date(Date.now() - 3 * 3600 * 1000).toISOString();
    const { data, error } = await (gecmis
      ? supabase.from("bulusma_ozet").select("*").lt("zaman", esik).order("zaman", { ascending: false })
      : supabase.from("bulusma_ozet").select("*").gte("zaman", esik).order("zaman", { ascending: true })
    ).limit(200);
    if (error) setHata(hataMesaji(error));
    setListe((data ?? []) as Bulusma[]);
  }, [gecmis]);

  useFocusEffect(
    useCallback(() => {
      void yukle();
    }, [yukle])
  );

  const q = kucuk(sehir);
  const gorunen = (liste ?? []).filter((b) => !q || kucuk(b.sehir).includes(q));

  return (
    <View style={{ flex: 1, backgroundColor: renk.krem }}>
      <UstCubuk ustEtiket="Cosplay" baslik="Buluşmalar" />
      <FlatList
        data={gorunen}
        keyExtractor={(b) => b.id}
        contentContainerStyle={{ padding: bosluk.l, gap: bosluk.m }}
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
          <View style={{ gap: bosluk.m, marginBottom: bosluk.s }}>
            <Dugme ikon={Plus} onPress={() => router.push("/cosplay/yeni")}>
              Buluşma düzenle
            </Dugme>
            <Secici secenekler={ZAMANLAR} deger={zaman} degistir={setZaman} />
            <Alan value={sehir} onChangeText={setSehir} placeholder="Şehre göre süz (örn. İzmir)" accessibilityLabel="Şehir" />
            {!gecmis ? <GuvenlikNotu /> : null}
            <HataKutusu mesaj={hata} />
          </View>
        }
        ListEmptyComponent={
          liste === null ? (
            <Yukleniyor />
          ) : (
            <BosDurum ikon={PartyPopper} baslik={gecmis ? "Geçmiş buluşma yok" : "Yaklaşan buluşma yok"} aciklama={gecmis ? undefined : "İlkini sen düzenle: hangi karakter olarak geleceksin?"} />
          )
        }
        renderItem={({ item: b }) => {
          const t = new Date(b.zaman);
          const dolu = b.kontenjan != null && b.katilimci_sayisi >= b.kontenjan;
          return (
            <Pressable
              onPress={() => router.push({ pathname: "/cosplay/[id]", params: { id: b.id } })}
              accessibilityRole="button"
              accessibilityLabel={`${b.baslik}, ${b.sehir}, ${tamTarih(b.zaman)}`}
            >
              <Kart style={{ flexDirection: "row", gap: bosluk.l, alignItems: "center", opacity: b.durum === "iptal" ? 0.6 : 1 }}>
                <View style={{ alignItems: "center", width: 48 }}>
                  <Text style={{ fontFamily: yazi.baslik, fontSize: 30, lineHeight: 32, color: renk.zumrutKoyu }}>{gunB.format(t)}</Text>
                  <Text style={{ fontFamily: yazi.kalin, fontSize: 11, letterSpacing: 1, color: renk.yaziOrta }}>{buyuk(ayB.format(t))}</Text>
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ fontFamily: yazi.baslik, fontSize: 18, color: renk.yazi }} numberOfLines={2}>
                    {b.baslik}
                  </Text>
                  <Metin tur="kucuk" numberOfLines={1}>
                    {b.sehir} · {b.mekan}
                  </Metin>
                  <Text style={{ fontFamily: yazi.yariKalin, fontSize: 12, color: b.durum === "iptal" ? renk.gul : dolu ? renk.altinKoyu : renk.zumrutKoyu }}>
                    {b.durum === "iptal"
                      ? "İptal edildi"
                      : `${b.katilimci_sayisi}${b.kontenjan ? ` / ${b.kontenjan}` : ""} kişi${dolu ? " · dolu" : ""}`}
                  </Text>
                </View>
              </Kart>
            </Pressable>
          );
        }}
      />
    </View>
  );
}
