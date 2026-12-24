// Gönderi listesi: Topluluk → Akış ve yapım sayfasındaki "Konuşulanlar" aynı kancayı kullanır.
import { useCallback, useRef, useState } from "react";
import { engellediklerim } from "./engel";
import { hataMesaji, kurulumEksikMi } from "./hata";
import { supabase } from "./supabase";

export type Gonderi = {
  id: string;
  user_id: string;
  icerik: string;
  created_at: string;
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
  begeni_sayisi: number;
  movie_id?: number | null; // hakkında olduğu yapım (varsa)
};

const BOY = 30;

// movieId verilirse yalnızca o yapım hakkındakiler; yazılan gönderi de ona bağlanır.
export function useGonderiler(benId: string | undefined, movieId?: number) {
  const [gonderiler, setGonderiler] = useState<Gonderi[] | null>(null);
  const [begendiklerim, setBegendiklerim] = useState<Set<string>>(new Set());
  const [devamiVar, setDevamiVar] = useState(false);
  const [kurulumEksik, setKurulumEksik] = useState(false);
  const [hata, setHata] = useState<string>();
  const istekNo = useRef(0);
  const surenDevam = useRef(false);

  const getir = useCallback(
    async (oncesi?: Gonderi) => {
      const no = ++istekNo.current;
      const engelli = [...(await engellediklerim())];
      let sorgu = supabase.from("gonderi_ozet").select("*");
      if (movieId !== undefined) sorgu = sorgu.eq("movie_id", movieId);
      if (engelli.length) sorgu = sorgu.not("user_id", "in", `(${engelli.join(",")})`);
      // Sayfa numarası yerine tarih: araya yeni gönderi girerse satır atlanmaz.
      if (oncesi) sorgu = sorgu.lt("created_at", oncesi.created_at);
      const { data, error } = await sorgu.order("created_at", { ascending: false }).limit(BOY + 1);
      if (no !== istekNo.current) return;
      if (error) {
        setKurulumEksik(kurulumEksikMi(error));
        setHata(hataMesaji(error));
        setGonderiler((l) => l ?? []);
        return;
      }
      const gelen = ((data ?? []) as Gonderi[]).slice(0, BOY);
      setHata(undefined);
      setKurulumEksik(false);
      setDevamiVar((data ?? []).length > BOY);
      setGonderiler((l) => (oncesi ? [...(l ?? []), ...gelen] : gelen));
      if (!benId || !gelen.length) return;
      const { data: b } = await supabase
        .from("gonderi_begeni")
        .select("gonderi_id")
        .eq("user_id", benId)
        .in("gonderi_id", gelen.map((g) => g.id));
      if (no !== istekNo.current) return;
      const benimkiler = (b ?? []).map((r) => r.gonderi_id as string);
      setBegendiklerim((s) => new Set(oncesi ? [...s, ...benimkiler] : benimkiler));
    },
    [benId, movieId]
  );

  const yukle = useCallback(() => getir(), [getir]);

  async function devam() {
    const son = gonderiler?.[gonderiler.length - 1];
    if (!devamiVar || !son || surenDevam.current) return;
    surenDevam.current = true;
    await getir(son);
    surenDevam.current = false;
  }

  // Başarılıysa true.
  async function paylas(metin: string): Promise<boolean> {
    const temiz = metin.trim();
    if (!temiz || !benId) return false;
    setHata(undefined);
    const { error } = await supabase
      .from("gonderiler")
      .insert({ user_id: benId, icerik: temiz, ...(movieId !== undefined ? { movie_id: movieId } : {}) });
    if (error) {
      setHata(hataMesaji(error));
      return false;
    }
    await yukle();
    return true;
  }

  async function begen(g: Gonderi) {
    if (!benId) return;
    const vardi = begendiklerim.has(g.id);
    const yeni = new Set(begendiklerim);
    if (vardi) yeni.delete(g.id);
    else yeni.add(g.id);
    setBegendiklerim(yeni);
    setGonderiler((l) =>
      (l ?? []).map((x) => (x.id === g.id ? { ...x, begeni_sayisi: Math.max(0, x.begeni_sayisi + (vardi ? -1 : 1)) } : x))
    );
    const { error } = vardi
      ? await supabase.from("gonderi_begeni").delete().eq("gonderi_id", g.id).eq("user_id", benId)
      : await supabase
          .from("gonderi_begeni")
          .upsert({ gonderi_id: g.id, user_id: benId }, { onConflict: "gonderi_id,user_id", ignoreDuplicates: true });
    if (error) void yukle();
  }

  async function sil(g: Gonderi) {
    setGonderiler((l) => (l ?? []).filter((x) => x.id !== g.id));
    const { error } = await supabase.from("gonderiler").delete().eq("id", g.id);
    if (error) void yukle();
  }

  return { gonderiler, begendiklerim, devamiVar, kurulumEksik, hata, yukle, devam, paylas, begen, sil };
}
