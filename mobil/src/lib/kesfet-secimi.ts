// Keşfet süzgeçleri. Kodlar web'deki lib/kesfet-secimi.ts ile aynı; orası değişirse burayı da güncelle.
export type KesfetTuru = "hepsi" | "film" | "dizi" | "anime";
export type KesfetSirasi = "gundem" | "puan" | "yeni";

export type KesfetSecimi = {
  sorgu: string;
  tur: KesfetTuru;
  janr: string;
  yil: string;
  sirala: KesfetSirasi;
};

export const BOS_SECIM: KesfetSecimi = { sorgu: "", tur: "hepsi", janr: "", yil: "", sirala: "gundem" };

// yalnizFilm: TMDB bu türü yalnızca filmlerde tutuyor.
const JANRLAR: { kod: string; ad: string; yalnizFilm?: true }[] = [
  { kod: "aksiyon", ad: "Aksiyon" },
  { kod: "macera", ad: "Macera" },
  { kod: "komedi", ad: "Komedi" },
  { kod: "dram", ad: "Dram" },
  { kod: "suc", ad: "Suç" },
  { kod: "gizem", ad: "Gizem" },
  { kod: "gerilim", ad: "Gerilim", yalnizFilm: true },
  { kod: "korku", ad: "Korku", yalnizFilm: true },
  { kod: "bilim-kurgu", ad: "Bilim kurgu" },
  { kod: "fantastik", ad: "Fantastik" },
  { kod: "romantik", ad: "Romantik", yalnizFilm: true },
  { kod: "animasyon", ad: "Animasyon" },
  { kod: "belgesel", ad: "Belgesel" },
  { kod: "aile", ad: "Aile" },
  { kod: "savas", ad: "Savaş" },
  { kod: "tarih", ad: "Tarih", yalnizFilm: true },
  { kod: "muzik", ad: "Müzik", yalnizFilm: true },
  { kod: "western", ad: "Western" },
];

export function janrSecenekleri(tur: KesfetTuru): [string, string][] {
  return JANRLAR.filter((j) => {
    if (tur === "dizi") return !j.yalnizFilm;
    if (tur === "anime") return !j.yalnizFilm && j.kod !== "animasyon";
    return true;
  }).map((j) => [j.kod, j.ad]);
}

export function yilSecenekleri(): [string, string][] {
  const yillar: [string, string][] = [];
  for (let y = new Date().getFullYear(); y >= 2020; y--) yillar.push([String(y), String(y)]);
  return [
    ...yillar,
    ["2010-2019", "2010'lar"],
    ["2000-2009", "2000'ler"],
    ["1990-1999", "90'lar"],
    ["1980-1989", "80'ler"],
    ["1970-1979", "70'ler"],
    ["1900-1969", "Daha eski"],
  ];
}

export const SIRALAMALAR: [KesfetSirasi, string][] = [
  ["gundem", "Gündem"],
  ["puan", "En yüksek puan"],
  ["yeni", "En yeni"],
];

// Tür değişince o türde olmayan janrı bırak.
export function turDegistir(s: KesfetSecimi, tur: KesfetTuru): KesfetSecimi {
  return { ...s, tur, janr: janrSecenekleri(tur).some(([kod]) => kod === s.janr) ? s.janr : "" };
}
