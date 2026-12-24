import * as Haptics from "expo-haptics";
import { router, useFocusEffect } from "expo-router";
import { ChevronDown, ChevronRight, Clapperboard, Heart, Search, SearchX, Star, X } from "lucide-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, FlatList, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Secici } from "@/components/Kart";
import PerdeBaslik from "@/components/Perde";
import SecenekPenceresi from "@/components/SecenekPenceresi";
import { BosDurum, Dugme, Metin, Yukleniyor } from "@/components/temel";
import { AfisDugmesi } from "@/components/YapimIzgarasi";
import {
  BOS_SECIM,
  janrSecenekleri,
  SIRALAMALAR,
  turDegistir,
  yilSecenekleri,
  type KesfetSecimi,
  type KesfetSirasi,
  type KesfetTuru,
} from "@/lib/kesfet-secimi";
import { useOturum } from "@/lib/oturum";
import { supabase } from "@/lib/supabase";
import { kesfet, puanMetni, yapimiHatirla, type Yapim } from "@/lib/tmdb";
import { favoriYaz } from "@/lib/yapim";
import { bosluk, kose, renk, yazi } from "@/tema";

const TURLER: [KesfetTuru, string][] = [
  ["hepsi", "Hepsi"],
  ["film", "Film"],
  ["dizi", "Dizi"],
  ["anime", "Anime"],
];

const titre = () => {
  if (Platform.OS !== "web") void Haptics.selectionAsync();
};

type Suzgec = "janr" | "yil" | "sirala";

export default function Kesfet() {
  const { oturum } = useOturum();
  const benId = oturum?.user.id;
  const [secim, setSecim] = useState<KesfetSecimi>(BOS_SECIM);
  const [sorgu, setSorgu] = useState("");
  const [liste, setListe] = useState<Yapim[] | null>(null);
  const [devamiVar, setDevamiVar] = useState(false);
  const [devamGeliyor, setDevamGeliyor] = useState(false);
  const [hata, setHata] = useState(false);
  const [yenileniyor, setYenileniyor] = useState(false);
  const [favoriler, setFavoriler] = useState<Set<number>>(new Set());
  const [puanlar, setPuanlar] = useState<Map<number, number>>(new Map());
  const [acikSuzgec, setAcikSuzgec] = useState<Suzgec | null>(null);
  const istekNo = useRef(0);
  const sayfa = useRef(1);
  const suruyor = useRef(false);
  const listedekiler = useRef<number[]>([]);

  const durumlariGetir = useCallback(
    async (idler: number[]) => {
      if (!benId || !idler.length) return;
      const [{ data: f, error: fHata }, { data: p, error: pHata }] = await Promise.all([
        supabase.from("favorites").select("movie_id").eq("user_id", benId).in("movie_id", idler),
        supabase.from("ratings").select("movie_id, score").eq("user_id", benId).in("movie_id", idler),
      ]);
      if (fHata || pHata) return;
      setFavoriler((s) => {
        const yeni = new Set(s);
        idler.forEach((id) => yeni.delete(id));
        f.forEach((r) => yeni.add(r.movie_id as number));
        return yeni;
      });
      setPuanlar((m) => {
        const yeni = new Map(m);
        idler.forEach((id) => yeni.delete(id));
        p.forEach((r) => yeni.set(r.movie_id as number, r.score as number));
        return yeni;
      });
    },
    [benId]
  );

  const getir = useCallback(
    async (ilkSayfa: number) => {
      const no = ++istekNo.current;
      suruyor.current = true;
      setHata(false);
      if (ilkSayfa > 1) setDevamGeliyor(true);
      try {
        // Aramada tür süzgeci sunucuda sayfa sayfa uygulanıyor; boş kalan sayfaları atla (en çok 4 sayfa).
        let n = ilkSayfa;
        let sonuc = await kesfet(secim, n);
        while (!sonuc.yapimlar.length && n < sonuc.toplamSayfa && n < ilkSayfa + 3) sonuc = await kesfet(secim, ++n);
        if (no !== istekNo.current) return;
        const eldeki = new Set(ilkSayfa === 1 ? [] : listedekiler.current);
        // Gündem sayfalar arasında kayabiliyor; aynı yapım iki kez gelmesin.
        const yeniler = sonuc.yapimlar.filter((y) => !eldeki.has(y.id) && eldeki.add(y.id));
        yeniler.forEach(yapimiHatirla);
        listedekiler.current = [...eldeki];
        sayfa.current = n;
        setDevamiVar(n < sonuc.toplamSayfa);
        setListe((l) => (ilkSayfa === 1 ? yeniler : [...(l ?? []), ...yeniler]));
        void durumlariGetir(yeniler.map((y) => y.id));
      } catch {
        if (no !== istekNo.current) return;
        setHata(true);
        setListe((l) => l ?? []);
      }
      suruyor.current = false;
      setDevamGeliyor(false);
    },
    [secim, durumlariGetir]
  );

  useEffect(() => {
    setListe(null);
    setDevamGeliyor(false);
    listedekiler.current = [];
    void getir(1);
  }, [getir]);

  // Yapım sayfasında verilen puan ve favori, geri dönünce burada da görünsün.
  useFocusEffect(
    useCallback(() => {
      const idler = listedekiler.current;
      for (let i = 0; i < idler.length; i += 100) void durumlariGetir(idler.slice(i, i + 100));
    }, [durumlariGetir])
  );

  async function favoriDegistir(y: Yapim) {
    if (!benId) return;
    titre();
    const vardi = favoriler.has(y.id);
    const uygula = (ekle: boolean) =>
      setFavoriler((s) => {
        const yeni = new Set(s);
        if (ekle) yeni.add(y.id);
        else yeni.delete(y.id);
        return yeni;
      });
    uygula(!vardi);
    if ((await favoriYaz(benId, y.id, !vardi)).hata) uygula(vardi);
  }

  const suzgecler: Record<Suzgec, { baslik: string; bos: string; secenekler: [string, string][] }> = {
    janr: { baslik: "Tür", bos: "Tüm türler", secenekler: [["", "Tüm türler"], ...janrSecenekleri(secim.tur)] },
    yil: { baslik: "Yıl", bos: "Tüm yıllar", secenekler: [["", "Tüm yıllar"], ...yilSecenekleri()] },
    sirala: { baslik: "Sıralama", bos: "Gündem", secenekler: SIRALAMALAR },
  };
  const suzgecVar = Boolean(secim.janr || secim.yil || secim.sirala !== "gundem");
  const temizle = () => {
    setSorgu("");
    setSecim({ ...BOS_SECIM, tur: secim.tur });
  };

  return (
    <View style={{ flex: 1, backgroundColor: renk.krem }}>
      <FlatList
        data={liste ?? []}
        extraData={[favoriler, puanlar]}
        keyExtractor={(y) => String(y.id)}
        numColumns={3}
        columnWrapperStyle={{ gap: bosluk.m, paddingHorizontal: bosluk.l }}
        contentContainerStyle={{ gap: bosluk.l, paddingBottom: bosluk.xxl }}
        keyboardShouldPersistTaps="handled"
        onEndReached={() => {
          if (liste?.length && devamiVar && !hata && !suruyor.current) void getir(sayfa.current + 1);
        }}
        onEndReachedThreshold={0.8}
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
          <View style={{ gap: bosluk.l }}>
            <PerdeBaslik ustEtiket="Keşfet" baslik="Bu hafta" vurgu="ne izlenir?">
              <View style={s.arama}>
                <Search size={18} color={renk.yaziSoluk} />
                <TextInput
                  value={sorgu}
                  onChangeText={setSorgu}
                  onSubmitEditing={() => setSecim({ ...secim, sorgu: sorgu.trim() })}
                  placeholder="Film, dizi, anime ara"
                  placeholderTextColor={renk.yaziSoluk}
                  returnKeyType="search"
                  maxLength={80}
                  accessibilityLabel="Film, dizi, anime ara"
                  style={s.aramaGirdi}
                />
                {sorgu ? (
                  <Pressable
                    onPress={() => {
                      setSorgu("");
                      setSecim({ ...secim, sorgu: "" });
                    }}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel="Aramayı temizle"
                  >
                    <X size={18} color={renk.yaziOrta} />
                  </Pressable>
                ) : null}
              </View>
            </PerdeBaslik>

            <View style={{ gap: bosluk.m }}>
              <Secici
                secenekler={TURLER}
                deger={secim.tur}
                degistir={(t) => setSecim(turDegistir(secim, t))}
                style={{ marginHorizontal: bosluk.l }}
              />
              {/* Aramada TMDB süzgeç desteklemiyor. */}
              {!secim.sorgu ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: bosluk.s, paddingHorizontal: bosluk.l }}>
                  {(["janr", "yil", "sirala"] as const).map((ad) => {
                    const { baslik, bos, secenekler } = suzgecler[ad];
                    const etiket = secenekler.find(([kod]) => kod === secim[ad])?.[1] ?? bos;
                    const etkin = secim[ad] !== BOS_SECIM[ad];
                    return (
                      <Pressable
                        key={ad}
                        onPress={() => setAcikSuzgec(ad)}
                        accessibilityRole="button"
                        accessibilityLabel={`${baslik}: ${etiket}`}
                        style={[s.suzgec, etkin && { backgroundColor: renk.zumrutSoluk, borderColor: renk.zumrut }]}
                      >
                        <Text style={{ fontFamily: yazi.yariKalin, fontSize: 14, color: etkin ? renk.zumrutKoyu : renk.yazi }}>{etiket}</Text>
                        <ChevronDown size={16} color={etkin ? renk.zumrutKoyu : renk.yaziOrta} />
                      </Pressable>
                    );
                  })}
                  {suzgecVar ? (
                    <Pressable onPress={temizle} accessibilityRole="button" style={[s.suzgec, { borderColor: "transparent", backgroundColor: "transparent" }]}>
                      <Text style={{ fontFamily: yazi.yariKalin, fontSize: 14, color: renk.yaziOrta }}>Temizle</Text>
                    </Pressable>
                  ) : null}
                </ScrollView>
              ) : null}
            </View>

            {!secim.sorgu && !suzgecVar ? (
              <Pressable onPress={() => router.push("/vizyon")} accessibilityRole="button" style={({ pressed }) => [s.vizyon, pressed && { opacity: 0.9 }]}>
                <Clapperboard size={22} color={renk.altin} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: yazi.baslik, fontSize: 17, color: "#fff" }}>Vizyondakiler</Text>
                  <Text style={{ fontFamily: yazi.govde, fontSize: 13, color: "rgba(236,253,245,0.8)" }}>Bu hafta sinemada ve yakında</Text>
                </View>
                <ChevronRight size={20} color="#fff" />
              </Pressable>
            ) : null}

            {secim.sorgu && liste?.length ? (
              <Metin tur="kucuk" style={{ paddingHorizontal: bosluk.l }}>
                “{secim.sorgu}” için sonuçlar
              </Metin>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          liste === null ? (
            <Yukleniyor />
          ) : (
            <View style={{ paddingHorizontal: bosluk.l }}>
              {hata ? (
                <BosDurum ikon={SearchX} baslik="Liste gelmedi" aciklama="Bağlantını kontrol edip yeniden dene.">
                  <Dugme onPress={() => getir(1)}>Yeniden dene</Dugme>
                </BosDurum>
              ) : (
                <BosDurum
                  ikon={SearchX}
                  baslik="Bunu bulamadık"
                  aciklama={
                    secim.sorgu
                      ? `“${secim.sorgu}” için sonuç yok. Özgün adıyla ya da daha kısa yazarak dene.`
                      : "Bu süzgeçlere uyan yapım yok. Birini gevşetip yeniden dene."
                  }
                >
                  <Dugme tur="cizgi" onPress={temizle}>
                    Temizle
                  </Dugme>
                </BosDurum>
              )}
            </View>
          )
        }
        ListFooterComponent={
          devamGeliyor ? (
            <ActivityIndicator color={renk.zumrut} style={{ marginVertical: bosluk.l }} />
          ) : hata && liste?.length ? (
            <Dugme tur="cizgi" onPress={() => getir(sayfa.current + 1)} style={{ marginHorizontal: bosluk.l }}>
              Devamı gelmedi, yeniden dene
            </Dugme>
          ) : undefined
        }
        renderItem={({ item: y }) => {
          const favori = favoriler.has(y.id);
          return (
            <View style={{ flex: 1 / 3 }}>
              <AfisDugmesi
                id={y.id}
                yapim={y}
                puan={puanlar.get(y.id)}
                kose={
                  <Pressable
                    onPress={() => favoriDegistir(y)}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={favori ? `${y.baslik}, favoriden çıkar` : `${y.baslik}, favoriye ekle`}
                    accessibilityState={{ selected: favori }}
                    style={[s.kalp, favori && { backgroundColor: renk.gul }]}
                  >
                    <Heart size={16} color="#fff" fill={favori ? "#fff" : "transparent"} />
                  </Pressable>
                }
              />
              <Text style={s.ad} numberOfLines={1}>
                {y.baslik}
              </Text>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                <Star size={11} color={renk.altin} fill={renk.altin} />
                <Text style={s.alt}>
                  {puanMetni(y.tmdbPuani)} · {y.yil ?? "—"}
                </Text>
              </View>
            </View>
          );
        }}
      />

      {acikSuzgec ? (
        <SecenekPenceresi
          baslik={suzgecler[acikSuzgec].baslik}
          secenekler={suzgecler[acikSuzgec].secenekler}
          deger={secim[acikSuzgec]}
          sec={(kod) =>
            setSecim(acikSuzgec === "sirala" ? { ...secim, sirala: kod as KesfetSirasi } : { ...secim, [acikSuzgec]: kod })
          }
          kapat={() => setAcikSuzgec(null)}
        />
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  arama: {
    flexDirection: "row",
    alignItems: "center",
    gap: bosluk.s,
    backgroundColor: "#fff",
    borderRadius: kose.m,
    paddingHorizontal: bosluk.m,
    minHeight: 48,
  },
  aramaGirdi: { flex: 1, fontFamily: yazi.govde, fontSize: 16, color: renk.yazi, paddingVertical: 10 },
  suzgec: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 42,
    paddingHorizontal: 14,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: renk.cizgiKoyu,
    backgroundColor: renk.kagit,
  },
  vizyon: {
    flexDirection: "row",
    alignItems: "center",
    gap: bosluk.m,
    marginHorizontal: bosluk.l,
    padding: bosluk.l,
    borderRadius: kose.l,
    backgroundColor: renk.perde800,
  },
  kalp: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(0,0,0,0.45)",
    alignItems: "center",
    justifyContent: "center",
  },
  ad: { marginTop: 6, fontFamily: yazi.yariKalin, fontSize: 13, color: renk.yazi },
  alt: { fontFamily: yazi.govde, fontSize: 12, color: renk.yaziOrta },
});
