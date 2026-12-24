// Yapım sayfası (web'deki /yapim/film-603 karşılığı): künye, puan, favori, izleyeceğim, oyuncular, konuşulanlar.
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import { Bookmark, BookmarkCheck, Clapperboard, Heart, Play, Star, User } from "lucide-react-native";
import { useCallback, useEffect, useState } from "react";
import { KeyboardAvoidingView, Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Afis from "@/components/Afis";
import BildirModal, { type BildirHedefi } from "@/components/BildirModal";
import GonderiKarti, { GonderiFormu } from "@/components/GonderiKarti";
import { Kart } from "@/components/Kart";
import { KisiBaglantisi } from "@/components/Kisi";
import { PerdeZemin } from "@/components/Perde";
import { Avatar, BosDurum, Dugme, Metin, Yukleniyor } from "@/components/temel";
import UstCubuk from "@/components/UstCubuk";
import { AfisDugmesi } from "@/components/YapimIzgarasi";
import { useGonderiler } from "@/lib/gonderi";
import { useOturum } from "@/lib/oturum";
import { supabase } from "@/lib/supabase";
import { posterUrl, puanMetni, turAdi, yapimAyrintisi, yapimiHatirla, type YapimAyrintisi } from "@/lib/tmdb";
import {
  favoriYaz,
  izlenecekYaz,
  puanYaz,
  yapimdakiDurumum,
  yapimIdCoz,
  yapimOzeti,
  type BenimDurumum,
  type YapimOzeti,
} from "@/lib/yapim";
import { bosluk, kose, renk, yazi } from "@/tema";

type BaslikSatiri = { id: string; baslik: string; slug: string; entry_sayisi: number };

export default function YapimEkrani() {
  const { kod } = useLocalSearchParams<{ kod: string }>();
  const id = yapimIdCoz(kod);
  const [y, setY] = useState<YapimAyrintisi | null | undefined>(undefined);
  const [hata, setHata] = useState(false);

  const yukle = useCallback(async () => {
    setHata(false);
    setY(undefined);
    try {
      const gelen = id ? await yapimAyrintisi(id) : null;
      if (gelen) yapimiHatirla(gelen);
      setY(gelen);
    } catch {
      setHata(true);
      setY(null);
    }
  }, [id]);

  useEffect(() => {
    void yukle();
  }, [yukle]);

  if (y && id) return <Sayfa id={id} y={y} />;
  return (
    <View style={{ flex: 1, backgroundColor: renk.krem }}>
      <UstCubuk baslik="Yapım" />
      {y === undefined ? (
        <Yukleniyor />
      ) : (
        <View style={{ padding: bosluk.l }}>
          <BosDurum
            ikon={Clapperboard}
            baslik="Bu yapımın bilgisi gelmedi"
            aciklama={hata ? "Bağlantını kontrol edip yeniden dene." : "Kaldırılmış olabilir ya da film servisi şu an yanıt vermiyor."}
          >
            <Dugme onPress={yukle}>Yeniden dene</Dugme>
          </BosDurum>
        </View>
      )}
    </View>
  );
}

function Sayfa({ id, y }: { id: number; y: YapimAyrintisi }) {
  const { oturum } = useOturum();
  const benId = oturum?.user.id;
  const kenar = useSafeAreaInsets();
  const [ozet, setOzet] = useState<YapimOzeti | null>(null);
  const [basliklar, setBasliklar] = useState<BaslikSatiri[]>([]);
  const [bildir, setBildir] = useState<BildirHedefi>(null);
  const { gonderiler, begendiklerim, kurulumEksik, hata, yukle, devam, devamiVar, paylas, begen, sil } = useGonderiler(benId, id);

  const ozetiYenile = useCallback(() => yapimOzeti(id).then(setOzet), [id]);

  useEffect(() => {
    void ozetiYenile();
    void yukle();
    const q = y.baslik.toLocaleLowerCase("tr-TR").replace(/[%_,()]/g, " ");
    void supabase
      .from("baslik_ozet")
      .select("id, baslik, slug, entry_sayisi")
      .ilike("baslik", `%${q}%`)
      .order("entry_sayisi", { ascending: false })
      .limit(5)
      .then(({ data }) => setBasliklar((data ?? []) as BaslikSatiri[]));
  }, [ozetiYenile, yukle, y.baslik]);

  const arkaplan = posterUrl(y.arkaplanYolu, "w1280");

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: renk.krem }} behavior="padding">
      <UstCubuk ustEtiket={turAdi(y)} baslik={y.baslik} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: kenar.bottom + bosluk.xxl }}>
        <PerdeZemin>
          {arkaplan ? (
            <View style={[StyleSheet.absoluteFill, { backgroundColor: renk.perde900 }]} pointerEvents="none">
              <Image source={{ uri: arkaplan }} style={{ height: 260, opacity: 0.35 }} contentFit="cover" />
              <LinearGradient colors={["rgba(3,39,32,0.2)", renk.perde900]} style={{ position: "absolute", left: 0, right: 0, top: 0, height: 261 }} />
            </View>
          ) : null}
          <View style={{ padding: bosluk.l, paddingTop: bosluk.xl, gap: bosluk.l }}>
            <View style={{ flexDirection: "row", gap: bosluk.l, alignItems: "flex-end" }}>
              <Afis url={posterUrl(y.posterYolu, "w500")} baslik={y.baslik} style={{ width: 124 }} />
              <View style={{ flex: 1, gap: 6 }}>
                <Text accessibilityRole="header" style={s.baslik}>
                  {y.baslik}
                </Text>
                {y.orjinalBaslik && y.orjinalBaslik !== y.baslik ? <Text style={[s.kunye, { fontStyle: "italic" }]}>{y.orjinalBaslik}</Text> : null}
                <Text style={s.kunye}>{[y.yil, turAdi(y), y.sure].filter(Boolean).join(" · ")}</Text>
                {y.yaratici ? (
                  <Text style={s.kunye}>
                    {y.yaratici.etiket}: <Text style={{ fontFamily: yazi.yariKalin, color: "#fff" }}>{y.yaratici.adlar.join(", ")}</Text>
                  </Text>
                ) : null}
              </View>
            </View>

            {y.janrlar.length ? (
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: bosluk.s }}>
                {y.janrlar.map((j) => (
                  <Text key={j} style={s.janr}>
                    {j}
                  </Text>
                ))}
              </View>
            ) : null}

            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: bosluk.xl }}>
              {ozet ? <PuanKutusu etiket="PERDEA" deger={ozet.ortalama} alt={ozet.puan_sayisi ? `${ozet.puan_sayisi} puan` : "henüz puan yok"} /> : null}
              <PuanKutusu etiket="TMDB" deger={y.tmdbPuani || null} alt="dünya geneli" />
            </View>

            {benId ? <Eylemler benId={benId} id={id} degisti={ozetiYenile} /> : null}

            <Text style={s.ozet}>{y.ozet || "Bu yapımın Türkçe özeti henüz yok."}</Text>
            {y.fragman ? (
              <Pressable
                onPress={() => Linking.openURL(y.fragman!)}
                hitSlop={8}
                accessibilityRole="link"
                style={{ flexDirection: "row", alignItems: "center", gap: bosluk.s, alignSelf: "flex-start" }}
              >
                <Play size={16} color={renk.altin} fill={renk.altin} />
                <Text style={{ fontFamily: yazi.yariKalin, fontSize: 16, color: renk.altin }}>Fragmanı izle</Text>
              </Pressable>
            ) : null}
          </View>
        </PerdeZemin>

        <View style={{ padding: bosluk.l, gap: bosluk.xl }}>
          {y.oyuncular.length ? (
            <View style={{ gap: bosluk.m }}>
              <Metin tur="altBaslik">Oyuncular</Metin>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.tasan} contentContainerStyle={s.serit}>
                {y.oyuncular.map((o) => (
                  <View key={o.id} style={{ width: 96 }}>
                    <View style={s.oyuncu}>
                      {o.foto ? <Image source={{ uri: o.foto }} style={StyleSheet.absoluteFill} contentFit="cover" /> : <User size={28} color={renk.yaziSoluk} />}
                    </View>
                    <Text numberOfLines={2} style={{ marginTop: 6, fontFamily: yazi.yariKalin, fontSize: 13, lineHeight: 17, color: renk.yazi }}>
                      {o.ad}
                    </Text>
                    {o.rol ? (
                      <Text numberOfLines={2} style={{ fontFamily: yazi.govde, fontSize: 12, lineHeight: 16, color: renk.yaziOrta }}>
                        {o.rol}
                      </Text>
                    ) : null}
                  </View>
                ))}
              </ScrollView>
            </View>
          ) : null}

          {ozet ? <PerdeaKarti ozet={ozet} /> : null}

          {y.platformlar.length ? (
            <Kart style={{ gap: bosluk.m }}>
              <Metin tur="altBaslik">Nerede izlenir?</Metin>
              {y.platformlar.map((p) => (
                <View key={p.ad} style={{ flexDirection: "row", alignItems: "center", gap: bosluk.m }}>
                  {p.logo ? <Image source={{ uri: p.logo }} style={{ width: 36, height: 36, borderRadius: 8 }} /> : null}
                  <Metin style={{ flex: 1 }}>{p.ad}</Metin>
                </View>
              ))}
              <Metin
                tur="kucuk"
                onPress={y.platformBaglantisi ? () => Linking.openURL(y.platformBaglantisi!) : undefined}
                accessibilityRole={y.platformBaglantisi ? "link" : undefined}
              >
                Türkiye’de abonelikle. Kaynak: JustWatch
              </Metin>
            </Kart>
          ) : null}

          {!kurulumEksik ? (
            <View style={{ gap: bosluk.m }}>
              <Metin tur="altBaslik">Konuşulanlar</Metin>
              <GonderiFormu ipucu={`${y.baslik} hakkında ne düşünüyorsun?`} hata={hata} paylas={paylas} />
              {gonderiler?.length === 0 && !hata ? <Metin renk={renk.yaziOrta}>Henüz kimse yazmamış. İlk söz senin.</Metin> : null}
              {gonderiler?.map((g) => (
                <GonderiKarti
                  key={g.id}
                  gonderi={g}
                  benimMi={g.user_id === benId}
                  begenildi={begendiklerim.has(g.id)}
                  begen={() => begen(g)}
                  sil={() => sil(g)}
                  bildir={() => setBildir({ tur: "gonderi", id: g.id })}
                />
              ))}
              {devamiVar ? (
                <Dugme tur="cizgi" onPress={devam}>
                  Daha eskiler
                </Dugme>
              ) : null}
            </View>
          ) : null}

          <Kart style={{ gap: bosluk.m }}>
            <Metin tur="altBaslik">Başlıklar</Metin>
            {basliklar.map((b) => (
              <Pressable
                key={b.id}
                onPress={() => router.push({ pathname: "/baslik/[slug]", params: { slug: b.slug } })}
                accessibilityRole="link"
                accessibilityLabel={`${b.baslik}, ${b.entry_sayisi} entry`}
                style={{ flexDirection: "row", justifyContent: "space-between", gap: bosluk.m, paddingVertical: 4 }}
              >
                <Text style={{ flex: 1, fontFamily: yazi.orta, fontSize: 16, color: renk.yazi }}>{b.baslik}</Text>
                <Text style={{ fontFamily: yazi.govde, fontSize: 14, color: renk.yaziOrta }}>{b.entry_sayisi}</Text>
              </Pressable>
            ))}
            {/* an: aynı yapımdan ikinci kez gelince de form açılsın */}
            <Dugme
              tur="cizgi"
              onPress={() => router.navigate({ pathname: "/topluluk", params: { ac: y.baslik.slice(0, 80), an: String(Date.now()) } })}
            >
              Başlık aç
            </Dugme>
          </Kart>

          {y.benzerler.length ? (
            <View style={{ gap: bosluk.m }}>
              <Metin tur="altBaslik">Bunu seven şunu da izledi</Metin>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.tasan} contentContainerStyle={s.serit}>
                {y.benzerler.map((b) => (
                  <AfisDugmesi key={b.id} id={b.id} yapim={b} isimli style={{ width: 112 }} />
                ))}
              </ScrollView>
            </View>
          ) : null}

          <Metin tur="kucuk" style={{ textAlign: "center" }}>
            Film verileri TMDB tarafından sağlanır.
          </Metin>
        </View>
      </ScrollView>
      <BildirModal hedef={bildir} kapat={() => setBildir(null)} />
    </KeyboardAvoidingView>
  );
}

// Favori · İzleyeceğim · Puan. Hemen günceller, hata olursa geri alır ve nedenini yazar.
function Eylemler({ benId, id, degisti }: { benId: string; id: number; degisti: () => void }) {
  const [durum, setDurum] = useState<BenimDurumum | null>(null);
  const [bekliyor, setBekliyor] = useState(false);
  const [hata, setHata] = useState<string>();

  useEffect(() => {
    void yapimdakiDurumum(benId, id).then(setDurum);
  }, [benId, id]);

  async function uygula(degisim: Partial<BenimDurumum>, islem: () => Promise<{ hata?: string }>) {
    if (!durum || bekliyor) return;
    const onceki = durum;
    setHata(undefined);
    setDurum({ ...onceki, ...degisim });
    setBekliyor(true);
    const r = await islem();
    setBekliyor(false);
    if (r.hata) {
      setDurum(onceki);
      setHata(r.hata);
    } else degisti();
  }

  const favori = durum?.favori ?? false;
  const listede = durum?.listede ?? false;
  const puan = durum?.puan ?? null;

  return (
    <View style={{ gap: bosluk.l }}>
      <View style={{ flexDirection: "row", gap: bosluk.m }}>
        <Dugme
          ikon={Heart}
          tur={favori ? "tehlike" : "dolu"}
          devreDisi={!durum}
          onPress={() => uygula({ favori: !favori }, () => favoriYaz(benId, id, !favori))}
          style={s.eylem}
        >
          {favori ? "Favorinde" : "Favoriye ekle"}
        </Dugme>
        {durum?.listeHazir ? (
          <Pressable
            onPress={() => uygula({ listede: !listede }, () => izlenecekYaz(benId, id, !listede))}
            accessibilityRole="button"
            accessibilityState={{ selected: listede }}
            style={({ pressed }) => [s.eylem, s.izlenecek, pressed && { opacity: 0.85 }]}
          >
            {listede ? <BookmarkCheck size={18} color={renk.altin} /> : <Bookmark size={18} color="#fff" />}
            <Text style={{ fontFamily: yazi.yariKalin, fontSize: 16, color: "#fff" }}>{listede ? "Listende" : "İzleyeceğim"}</Text>
          </Pressable>
        ) : null}
      </View>
      <View style={{ gap: bosluk.s }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <Text style={{ fontFamily: yazi.yariKalin, fontSize: 15, color: "#ecfdf5" }}>{puan ? `Senin puanın: ${puan}/10` : "Puan ver"}</Text>
          {puan ? (
            <Text
              onPress={() => uygula({ puan: null }, () => puanYaz(benId, id, null))}
              accessibilityRole="button"
              style={{ fontFamily: yazi.govde, fontSize: 14, color: "rgba(236,253,245,0.8)", textDecorationLine: "underline" }}
            >
              Kaldır
            </Text>
          ) : null}
        </View>
        <View style={{ flexDirection: "row", gap: 4 }}>
          {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => {
            const dolu = puan !== null && n <= puan;
            return (
              <Pressable
                key={n}
                onPress={() => uygula({ puan: n }, () => puanYaz(benId, id, n))}
                disabled={!durum}
                accessibilityRole="button"
                accessibilityLabel={`10 üzerinden ${n}`}
                accessibilityState={{ selected: puan === n }}
                style={[s.puanKutu, dolu && { backgroundColor: renk.altin }]}
              >
                <Text style={{ fontFamily: yazi.kalin, fontSize: 15, color: dolu ? renk.perde950 : "#ecfdf5" }}>{n}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
      {hata ? (
        <Text accessibilityRole="alert" style={{ fontFamily: yazi.orta, fontSize: 14, color: "#fecdd3" }}>
          {hata}
        </Text>
      ) : null}
    </View>
  );
}

function PuanKutusu({ etiket, deger, alt }: { etiket: string; deger: number | null; alt: string }) {
  return (
    <View accessible accessibilityLabel={`${etiket} puanı ${puanMetni(deger)}, ${alt}`} style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
      <Star size={26} color={deger ? renk.altin : "rgba(255,255,255,0.3)"} fill={deger ? renk.altin : "transparent"} />
      <View>
        <Text style={{ fontFamily: yazi.kalin, fontSize: 10, letterSpacing: 1.8, color: "rgba(209,250,229,0.75)" }}>{etiket}</Text>
        <Text style={{ fontFamily: yazi.govde, fontSize: 13, color: "rgba(209,250,229,0.75)" }}>
          <Text style={{ fontFamily: yazi.baslik, fontSize: 22, color: "#fff" }}>{puanMetni(deger)}</Text> {alt}
        </Text>
      </View>
    </View>
  );
}

function PerdeaKarti({ ozet }: { ozet: YapimOzeti }) {
  const enCok = Math.max(1, ...ozet.dagilim);
  return (
    <Kart style={{ gap: bosluk.m }}>
      <Metin tur="altBaslik">Perdea’da</Metin>
      {ozet.puan_sayisi > 0 ? (
        <View
          accessible
          accessibilityLabel={`Puan dağılımı: ${ozet.dagilim.flatMap((n, i) => (n ? [`${i + 1} puan ${n} kişi`] : [])).join(", ")}`}
          style={{ flexDirection: "row", gap: 3 }}
        >
          {ozet.dagilim.map((adet, i) => (
            <View key={i} style={{ flex: 1, alignItems: "center", gap: 4 }}>
              <View style={{ height: 80, width: "100%", justifyContent: "flex-end", borderBottomWidth: 1, borderBottomColor: renk.cizgiKoyu }}>
                <View
                  style={{
                    height: adet ? Math.max(4, (adet / enCok) * 79) : 0,
                    backgroundColor: renk.zumrut,
                    borderTopLeftRadius: 4,
                    borderTopRightRadius: 4,
                  }}
                />
              </View>
              <Text style={{ fontFamily: yazi.govde, fontSize: 12, color: renk.yaziOrta }}>{i + 1}</Text>
            </View>
          ))}
        </View>
      ) : null}
      <Metin>
        {ozet.favori_sayisi > 0 ? `${ozet.favori_sayisi} kişinin favorisi.` : "Henüz kimsenin favorisi değil. İlk kalbi sen bırak."}
      </Metin>
      {ozet.sevenler.length ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: bosluk.s }}>
          {ozet.sevenler.map((k) => {
            const ad = k.display_name || k.username || "Perdea üyesi";
            return (
              <KisiBaglantisi key={k.id} username={k.username} ad={ad}>
                <Avatar ad={ad} url={k.avatar_url} boyut={42} />
              </KisiBaglantisi>
            );
          })}
        </View>
      ) : null}
    </Kart>
  );
}

const s = StyleSheet.create({
  baslik: { fontFamily: yazi.baslik, fontSize: 28, lineHeight: 32, color: "#fff", letterSpacing: -0.4 },
  kunye: { fontFamily: yazi.govde, fontSize: 14, lineHeight: 20, color: "rgba(236,253,245,0.88)" },
  janr: {
    fontFamily: yazi.orta,
    fontSize: 13,
    color: "#fff",
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: "rgba(255,255,255,0.12)",
  },
  ozet: { fontFamily: yazi.govde, fontSize: 16, lineHeight: 24, color: "rgba(236,253,245,0.92)" },
  eylem: { flex: 1, paddingHorizontal: bosluk.s },
  izlenecek: {
    minHeight: 50,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: bosluk.s,
    borderRadius: kose.m,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.28)",
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  puanKutu: { flex: 1, height: 44, borderRadius: 8, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.12)" },
  oyuncu: {
    width: 96,
    height: 124,
    borderRadius: kose.m,
    overflow: "hidden",
    backgroundColor: renk.kum,
    alignItems: "center",
    justifyContent: "center",
  },
  // Yatay şeritler ekran kenarına kadar kaysın.
  tasan: { marginHorizontal: -bosluk.l },
  serit: { paddingHorizontal: bosluk.l, gap: bosluk.m },
});
