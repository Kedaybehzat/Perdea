// Yapım sayfasının adresi. İçeride diziler eksi sayı (-1399), adreste okunur hali: /yapim/dizi-1399
export function yapimYolu(id: number): string {
  return id < 0 ? `/yapim/dizi-${-id}` : `/yapim/film-${id}`;
}

export function yapimIdCoz(parca: string): number | null {
  const m = parca.match(/^(film|dizi)-([1-9]\d{0,8})$/);
  if (!m) return null;
  return m[1] === "dizi" ? -Number(m[2]) : Number(m[2]);
}
