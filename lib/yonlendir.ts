// Giriş yapınca kaldığı sayfaya dönmek için ?sonra=/yol. Yalnızca site içi yollar kabul edilir.
export function guvenliYol(yol: unknown): string {
  if (typeof yol !== "string" || !/^\/(?![/\\])[^\s\\]*$/.test(yol) || yol.length > 300) return "/";
  return yol;
}

export function girisAdresi(sonra: string): string {
  const yol = guvenliYol(sonra);
  return yol === "/" ? "/giris" : `/giris?sonra=${encodeURIComponent(yol)}`;
}
