// Favori / puan / izleme listesinin tamamı. `kim` (kullanıcı adı) verilmezse kendi listelerim.
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { Film, Star, X } from "lucide-react-native";
import { useCallback, useRef, useState } from "react";
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Secici } from "@/components/Kart";
import { BosDurum, Dugme, HataKutusu, Metin, Yukleniyor } from "@/components/temel";
import UstCubuk from "@/components/UstCubuk";
import { AfisDugmesi } from "@/components/YapimIzgarasi";
import { useOturum } from "@/lib/oturum";
import { supabase } from "@/lib/supabase";
import { yapimlar, type Yapim } from "@/lib/tmdb";
import { izlenecekYaz, listeSayfasi, vitrinDegistir, vitrinGetir, type ListeSatiri, type ListeTuru } from "@/lib/yapim";
import { bosluk, renk } from "@/tema";

const SEKMELER: [ListeTuru, string][] = [
  ["favori", "Favoriler"],
  ["puan", "Puanlar"],
  ["izlenecek", "İzlenecek"],
];

const BOS: Record<ListeTuru, string> = {
  favori: "Burada henüz favori yok.",
  puan: "Burada henüz puan yok.",
  izlenecek: "Bir yapımın sayfasında “İzleyeceğim”e bas, burada biriksin. Bu listeyi yalnızca sen görürsün.",
};

export default function Liste() {
  const p = useLocalSearchParams<{ kim?: string; tur?: string }>();
  const kendim = !p.kim;
  const sekmeler = kendim ? SEKMELER : SEKMELER.slice(0, 2);
  const { oturum } = useOturum();
  const benId = oturum?.user.id;
  const kenar = useSafeAreaInsets();
  const [tur, setTur] = useState<ListeTuru>(sekmeler.find(([t]) => t === p.tur)?.[0] ?? "favori");
  const [sirala, setSirala] = useState<"yeni" | "puan">("yeni");
  const [satirlar, setSatirlar] = useState<ListeSatiri[] | null>(null);
  const [toplam, setToplam] = useState(0);
  const [afisler, setAfisler] = useState<Map<number, Yapim>>(new Map());
  const [vitrin, setVitrin] = useState<number[]>([]);
  const [hata, setHata] = useState<string>();
  const [yenileniyor, setYenileniyor] = useState(false);
  const istekNo = useRef(0);
  const sayfa = useRef(1);
  const suruyor = useRef(false);

  const getir = useCallback(
    async (n: number) => {
      const no = ++istekNo.current;
      suruyor.current = true;
      let userId = benId;
      if (p.kim) {
        const { data } = await supabase.from("users").select("id").eq("username", p.kim).maybeSingle();
        userId = data?.id as string | undefined;
      }
      if (no !== istekNo.current) return;
      const s = userId ? await listeSayfasi(userId, tur, n, sirala) : { satirlar: [], toplam: 0, hata: "Bu kullanıcı bulunamadı." };
      if (no !== istekNo.current) return;
      sayfa.current = n;
      setHata(s.hata);
      setToplam(s.toplam);
      setSatirlar((l) => {
        if (n === 1 || !l) return s.satirlar;
        const eldeki = new Set(l.map((x) => x.id));
        return [...l, ...s.satirlar.filter((x) => !eldeki.has(x.id))];
      });
      suruyor.current = false;
      const y = await yapimlar(s.satirlar.map((x) => x.id));
      if (no === istekNo.current) setAfisler((h) => new Map([...h, ...y]));
    },
    [benId, p.kim, tur, sirala]
  );

  useFocusEffect(
    useCallback(() => {
      void getir(1);
      if (kendim && benId) void vitrinGetir(benId).then((v) => setVitrin(v.elleSecilmis ? v.idler : []));
    }, [getir, kendim, benId])
  );

  function sec(t: ListeTuru) {
    setSatirlar(null);
    setSirala("yeni");
    setTur(t);
  }

  async function vitrineKoy(id: number) {
    if (!benId) return;
    const r = await vitrinDegistir(benId, id, !vitrin.includes(id));
    setHata(r.hata);
    if (r.vitrin) setVitrin(r.vitrin);
  }

  async function listedenCikar(id: number) {
    if (!benId) return;
    const r = await izlenecekYaz(benId, id, false);
    setHata(r.hata);
    if (r.hata) return;
    setSatirlar((l) => (l ?? []).filter((x) => x.id !== id));
    setToplam((n) => Math.max(0, n - 1));
  }

  return (
    <View style={{ flex: 1, backgroundColor: renk.krem }}>
      <UstCubuk ustEtiket={kendim ? "Profil" : `@${p.kim}`} baslik={kendim ? "Listelerim" : "Listeleri"} />
      <FlatList
        data={satirlar ?? []}
        extraData={[afisler, vitrin]}
        keyExtractor={(x) => String(x.id)}
        numColumns={3}
        columnWrapperStyle={{ gap: bosluk.m }}
        contentContainerStyle={{ padding: bosluk.l, gap: bosluk.l, paddingBottom: kenar.bottom + bosluk.xxl }}
        onEndReached={() => {
          if (satirlar && satirlar.length < toplam && !suruyor.current) void getir(sayfa.current + 1);
        }}
        onEndReachedThreshold={0.6}
        refreshControl={
          <RefreshControl
            refreshing={yenileniyor}
            tintColor={renk.zumrut}
            onRefresh={async () => {
              setYenileniyor(true);
              await getir(1);
              setYenileniyor(false);
            }}
          />
        }
        ListHeaderComponent={
          <View style={{ gap: bosluk.m }}>
            <Secici secenekler={sekmeler} deger={tur} degistir={sec} />
            {satirlar && toplam > 0 ? (
              <View style={{ flexDirection: "row", justifyContent: "space-between", gap: bosluk.m }}>
                <Metin tur="kucuk">{toplam} yapım</Metin>
                {tur === "puan" && toplam > 1 ? (
                  <Metin
                    tur="kucuk"
                    renk={renk.zumrutKoyu}
                    accessibilityRole="button"
                    onPress={() => setSirala(sirala === "puan" ? "yeni" : "puan")}
                  >
                    {sirala === "puan" ? "Son puanlanana göre diz" : "Yüksek puana göre diz"}
                  </Metin>
                ) : null}
              </View>
            ) : null}
            {kendim && tur === "favori" && toplam > 0 ? (
              <Metin renk={renk.yaziOrta}>Yıldıza basarak profil vitrinine en çok 4 favori koy. Seçmezsen son eklediklerin görünür.</Metin>
            ) : null}
            <HataKutusu mesaj={hata} />
          </View>
        }
        ListEmptyComponent={
          satirlar === null ? (
            <Yukleniyor />
          ) : hata ? undefined : (
            <BosDurum ikon={Film} baslik="Liste boş" aciklama={BOS[tur]}>
              {kendim ? <Dugme onPress={() => router.navigate("/")}>Keşfet’e git</Dugme> : null}
            </BosDurum>
          )
        }
        renderItem={({ item: x }) => {
          const y = afisler.get(x.id);
          const ad = y?.baslik ?? "Yapım";
          const vitrinde = vitrin.includes(x.id);
          return (
            <AfisDugmesi
              id={x.id}
              yapim={y}
              puan={x.puan}
              isimli
              style={{ flex: 1, maxWidth: "31%" }}
              kose={
                !kendim || tur === "puan" ? null : (
                  <Pressable
                    onPress={() => (tur === "favori" ? vitrineKoy(x.id) : listedenCikar(x.id))}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityState={tur === "favori" ? { selected: vitrinde } : undefined}
                    accessibilityLabel={
                      tur === "izlenecek" ? `${ad}, listeden çıkar` : vitrinde ? `${ad}, vitrinden çıkar` : `${ad}, vitrine koy`
                    }
                    style={[s.dugme, vitrinde && tur === "favori" && { backgroundColor: renk.altin }]}
                  >
                    {tur === "izlenecek" ? (
                      <X size={17} color="#fff" />
                    ) : (
                      <Star size={17} color={vitrinde ? renk.perde950 : "#fff"} fill={vitrinde ? renk.perde950 : "transparent"} />
                    )}
                  </Pressable>
                )
              }
            />
          );
        }}
      />
    </View>
  );
}

const s = StyleSheet.create({
  dugme: { width: 34, height: 34, borderRadius: 17, backgroundColor: "rgba(0,0,0,0.5)", alignItems: "center", justifyContent: "center" },
});
