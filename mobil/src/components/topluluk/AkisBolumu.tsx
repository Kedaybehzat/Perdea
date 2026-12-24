import { useFocusEffect } from "expo-router";
import { Rss } from "lucide-react-native";
import { useCallback, useEffect, useState } from "react";
import { FlatList, RefreshControl, View } from "react-native";
import BildirModal, { type BildirHedefi } from "@/components/BildirModal";
import GonderiKarti, { GonderiFormu } from "@/components/GonderiKarti";
import { BosDurum, Yukleniyor } from "@/components/temel";
import { useGonderiler } from "@/lib/gonderi";
import { useOturum } from "@/lib/oturum";
import { yapimlar, type Yapim } from "@/lib/tmdb";
import { bosluk, renk } from "@/tema";

export default function AkisBolumu({ ust }: { ust: React.ReactElement }) {
  const { oturum } = useOturum();
  const benId = oturum?.user.id;
  const { gonderiler, begendiklerim, hata, yukle, devam, paylas, begen, sil } = useGonderiler(benId);
  const [bildir, setBildir] = useState<BildirHedefi>(null);
  const [yapimHaritasi, setYapimHaritasi] = useState<Map<number, Yapim>>(new Map());
  const [yenileniyor, setYenileniyor] = useState(false);

  useFocusEffect(
    useCallback(() => {
      void yukle();
    }, [yukle])
  );

  // Gönderilerin hakkında olduğu yapımların adları.
  const yapimIdleri = [...new Set((gonderiler ?? []).flatMap((g) => (g.movie_id ? [g.movie_id] : [])))].join(",");
  useEffect(() => {
    if (yapimIdleri) void yapimlar(yapimIdleri.split(",").map(Number)).then(setYapimHaritasi);
  }, [yapimIdleri]);

  return (
    <>
      <FlatList
        style={{ flex: 1, backgroundColor: renk.krem }}
        data={gonderiler ?? []}
        keyExtractor={(g) => g.id}
        contentContainerStyle={{ paddingBottom: bosluk.xxl, gap: bosluk.m }}
        keyboardShouldPersistTaps="handled"
        onEndReached={devam}
        onEndReachedThreshold={0.6}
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
          <View style={{ gap: bosluk.l }}>
            {ust}
            <View style={{ marginHorizontal: bosluk.l }}>
              <GonderiFormu hata={hata} paylas={paylas} />
            </View>
          </View>
        }
        ListEmptyComponent={
          gonderiler === null ? (
            <Yukleniyor />
          ) : (
            <View style={{ paddingHorizontal: bosluk.l }}>
              <BosDurum ikon={Rss} baslik="Akış henüz sessiz" aciklama="İlk notu sen düş: bu hafta ne izledin?" />
            </View>
          )
        }
        renderItem={({ item: g }) => (
          <View style={{ marginHorizontal: bosluk.l }}>
            <GonderiKarti
              gonderi={g}
              benimMi={g.user_id === benId}
              begenildi={begendiklerim.has(g.id)}
              yapimAdi={g.movie_id ? yapimHaritasi.get(g.movie_id)?.baslik : undefined}
              begen={() => begen(g)}
              sil={() => sil(g)}
              bildir={() => setBildir({ tur: "gonderi", id: g.id })}
            />
          </View>
        )}
      />
      <BildirModal hedef={bildir} kapat={() => setBildir(null)} />
    </>
  );
}
