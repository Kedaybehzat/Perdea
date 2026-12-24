// ?sayfa=3 → 3. Bozuk ya da eksikse 1.
export function sayfaOku(deger: string | string[] | undefined): number {
  const n = Number.parseInt(Array.isArray(deger) ? deger[0] : deger ?? "", 10);
  return Number.isFinite(n) ? Math.min(Math.max(n, 1), 1000) : 1;
}
