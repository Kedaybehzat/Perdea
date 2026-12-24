// Akıştaki tek gönderi ve gönderi yazma kutusu. yapimAdi verilirse hangi yapım hakkında olduğunu da gösterir.
import { Clapperboard, Flag, Heart, Trash2 } from "lucide-react-native";
import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { KisiBaglantisi, profileGit } from "@/components/Kisi";
import { Avatar, Dugme, HataKutusu } from "@/components/temel";
import type { Gonderi } from "@/lib/gonderi";
import { yapimaGit } from "@/lib/yapim";
import { goreceli } from "@/lib/zaman";
import { bosluk, kose, renk, yazi } from "@/tema";

export default function GonderiKarti({
  gonderi: g,
  benimMi,
  begenildi,
  yapimAdi,
  begen,
  sil,
  bildir,
}: {
  gonderi: Gonderi;
  benimMi: boolean;
  begenildi: boolean;
  yapimAdi?: string;
  begen: () => void;
  sil: () => void;
  bildir: () => void;
}) {
  const ad = g.display_name || g.username || "Perdea üyesi";
  return (
    <View style={[s.kart, { flexDirection: "row", gap: bosluk.m }]}>
      <KisiBaglantisi username={g.username} ad={ad}>
        <Avatar ad={ad} url={g.avatar_url} boyut={42} />
      </KisiBaglantisi>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: yazi.govde, fontSize: 13, color: renk.yaziOrta }}>
          <Text onPress={() => profileGit(g.username)} style={{ fontFamily: yazi.yariKalin, color: renk.yazi }}>
            {ad}
          </Text>{" "}
          · {goreceli(g.created_at)}
        </Text>
        {g.movie_id && yapimAdi ? (
          <Pressable onPress={() => yapimaGit(g.movie_id!)} hitSlop={6} accessibilityRole="link" accessibilityLabel={`${yapimAdi} sayfasını aç`} style={s.yapim}>
            <Clapperboard size={14} color={renk.perde800} />
            <Text numberOfLines={1} style={{ flexShrink: 1, fontFamily: yazi.yariKalin, fontSize: 13, color: renk.perde800 }}>
              {yapimAdi}
            </Text>
          </Pressable>
        ) : null}
        <Text style={{ fontFamily: yazi.govde, fontSize: 17, lineHeight: 25, color: renk.yazi, marginTop: 4 }}>{g.icerik}</Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: bosluk.s, marginTop: bosluk.s, marginLeft: -8 }}>
          <Pressable
            onPress={begen}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={begenildi ? "Beğeniyi geri al" : "Beğen"}
            accessibilityState={{ selected: begenildi }}
            style={[s.begen, begenildi && { backgroundColor: renk.gulSoluk }]}
          >
            <Heart size={17} color={begenildi ? renk.gul : renk.yaziOrta} fill={begenildi ? renk.gul : "transparent"} />
            <Text style={{ fontFamily: yazi.yariKalin, fontSize: 14, color: begenildi ? renk.gul : renk.yaziOrta }}>{g.begeni_sayisi}</Text>
          </Pressable>
          <Pressable
            onPress={benimMi ? sil : bildir}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={benimMi ? "Gönderiyi sil" : "Bildir"}
            style={{ padding: 8 }}
          >
            {benimMi ? <Trash2 size={17} color={renk.yaziSoluk} /> : <Flag size={16} color={renk.yaziSoluk} />}
          </Pressable>
        </View>
      </View>
    </View>
  );
}

export function GonderiFormu({
  ipucu = "Ne izledin, ne düşünüyorsun?",
  hata,
  paylas,
}: {
  ipucu?: string;
  hata?: string;
  paylas: (metin: string) => Promise<boolean>;
}) {
  const [metin, setMetin] = useState("");
  const [bekliyor, setBekliyor] = useState(false);

  async function gonder() {
    setBekliyor(true);
    if (await paylas(metin)) setMetin("");
    setBekliyor(false);
  }

  return (
    <View style={[s.kart, { gap: bosluk.m }]}>
      <TextInput
        value={metin}
        onChangeText={setMetin}
        placeholder={ipucu}
        placeholderTextColor={renk.yaziSoluk}
        multiline
        maxLength={500}
        accessibilityLabel="Gönderin"
        style={s.girdi}
      />
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Text style={{ fontFamily: yazi.govde, fontSize: 12, color: renk.yaziSoluk }}>{metin.length}/500</Text>
        <Dugme onPress={gonder} bekliyor={bekliyor} devreDisi={!metin.trim()} style={{ minHeight: 42 }}>
          Paylaş
        </Dugme>
      </View>
      <HataKutusu mesaj={hata} />
    </View>
  );
}

const s = StyleSheet.create({
  kart: { backgroundColor: renk.kagit, borderRadius: kose.l, borderWidth: 1, borderColor: renk.cizgi, padding: bosluk.l },
  girdi: { minHeight: 72, fontFamily: yazi.govde, fontSize: 16, lineHeight: 22, color: renk.yazi, textAlignVertical: "top" },
  begen: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 18 },
  yapim: {
    alignSelf: "flex-start",
    maxWidth: "100%",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: renk.zumrutSoluk,
  },
});
