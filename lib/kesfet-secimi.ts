// Keşfet süzgeçleri: adres çubuğu ↔ seçim. Hem sunucu hem istemci kullanır.

export type KesfetTuru = "hepsi" | "film" | "dizi" | "anime";
export type KesfetSirasi = "gundem" | "puan" | "yeni";

export type KesfetSecimi = {
  sorgu: string;
  tur: KesfetTuru;
  janr: string;
  yil: string;
  sirala: KesfetSirasi;
  sayfa: number;
};

// TMDB film ve dizi için ayrı tür numaraları kullanıyor; karşılığı olmayan boş.
export const JANRLAR: { kod: string; ad: string; film?: number; dizi?: number }[] = [
  { kod: "aksiyon", ad: "Aksiyon", film: 28, dizi: 10759 },
  { kod: "macera", ad: "Macera", film: 12, dizi: 10759 },
  { kod: "komedi", ad: "Komedi", film: 35, dizi: 35 },
  { kod: "dram", ad: "Dram", film: 18, dizi: 18 },
  { kod: "suc", ad: "Suç", film: 80, dizi: 80 },
  { kod: "gizem", ad: "Gizem", film: 9648, dizi: 9648 },
  { kod: "gerilim", ad: "Gerilim", film: 53 },
  { kod: "korku", ad: "Korku", film: 27 },
  { kod: "bilim-kurgu", ad: "Bilim kurgu", film: 878, dizi: 10765 },
  { kod: "fantastik", ad: "Fantastik", film: 14, dizi: 10765 },
  { kod: "romantik", ad: "Romantik", film: 10749 },
  { kod: "animasyon", ad: "Animasyon", film: 16, dizi: 16 },
  { kod: "belgesel", ad: "Belgesel", film: 99, dizi: 99 },
  { kod: "aile", ad: "Aile", film: 10751, dizi: 10751 },
  { kod: "savas", ad: "Savaş", film: 10752, dizi: 10768 },
  { kod: "tarih", ad: "Tarih", film: 36 },
  { kod: "muzik", ad: "Müzik", film: 10402 },
  { kod: "western", ad: "Western", film: 37, dizi: 37 },
];

// Seçilen türde işe yarayan janrlar (dizide "Korku" yok, animede "Animasyon" gereksiz).
export function janrlarFor(tur: KesfetTuru) {
  return JANRLAR.filter((j) => {
    if (tur === "film") return j.film;
    if (tur === "dizi") return j.dizi;
    if (tur === "anime") return j.dizi && j.kod !== "animasyon";
    return true;
  });
}

const ON_YILLAR: [string, string][] = [
  ["2010-2019", "2010'lar"],
  ["2000-2009", "2000'ler"],
  ["1990-1999", "90'lar"],
  ["1980-1989", "80'ler"],
  ["1970-1979", "70'ler"],
  ["1900-1969", "Daha eski"],
];

export function yilSecenekleri(buYil: number): [string, string][] {
  const yillar: [string, string][] = [];
  for (let y = buYil; y >= 2020; y--) yillar.push([String(y), String(y)]);
  return [...yillar, ...ON_YILLAR];
}

export function yilAraligi(yil: string): [number, number] | null {
  const m = yil.match(/^(\d{4})(?:-(\d{4}))?$/);
  if (!m) return null;
  return [Number(m[1]), Number(m[2] ?? m[1])];
}

export function suzgecVarMi(s: Pick<KesfetSecimi, "janr" | "yil" | "sirala">): boolean {
  return Boolean(s.janr || s.yil || s.sirala !== "gundem");
}

type Ham = Record<string, string | string[] | undefined>;

export function secimOku(p: Ham): KesfetSecimi {
  const al = (ad: string) => {
    const d = p[ad];
    return (Array.isArray(d) ? d[0] : d) ?? "";
  };
  const tur = al("tur");
  const seciliTur: KesfetTuru = tur === "film" || tur === "dizi" || tur === "anime" ? tur : "hepsi";
  const sirala = al("sirala");
  const sayfa = Number.parseInt(al("sayfa"), 10);
  return {
    sorgu: al("q").trim().slice(0, 80),
    tur: seciliTur,
    janr: janrlarFor(seciliTur).some((j) => j.kod === al("janr")) ? al("janr") : "",
    yil: yilAraligi(al("yil")) ? al("yil") : "",
    sirala: sirala === "puan" || sirala === "yeni" ? sirala : "gundem",
    sayfa: Number.isFinite(sayfa) ? Math.min(Math.max(sayfa, 1), 500) : 1,
  };
}

// Seçimi değiştirip adres üret. Sayfa verilmezse başa döner.
export function kesfetAdresi(s: KesfetSecimi, degisen: Partial<KesfetSecimi> = {}): string {
  const y = { ...s, sayfa: 1, ...degisen };
  if (y.janr && !janrlarFor(y.tur).some((j) => j.kod === y.janr)) y.janr = "";
  const p = new URLSearchParams();
  if (y.sorgu) p.set("q", y.sorgu);
  if (y.tur !== "hepsi") p.set("tur", y.tur);
  // Aramada süzgeç kullanılamıyor (TMDB desteklemiyor); adrese de yazma.
  if (!y.sorgu) {
    if (y.janr) p.set("janr", y.janr);
    if (y.yil) p.set("yil", y.yil);
    if (y.sirala !== "gundem") p.set("sirala", y.sirala);
  }
  if (y.sayfa > 1) p.set("sayfa", String(y.sayfa));
  const t = p.toString();
  return t ? `/kesfet?${t}` : "/kesfet";
}
