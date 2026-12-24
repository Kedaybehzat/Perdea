import { headers } from "next/headers";

// Sitenin kendi adresi (e-postadaki bağlantılar için).
// Yayında NEXT_PUBLIC_SITE_URL tanımlıysa onu, değilse isteğin geldiği adresi kullanır.
export async function siteAdresi(): Promise<string> {
  const ayar = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  if (ayar) return ayar;
  const h = await headers();
  const kaynak = h.get("origin");
  if (kaynak) return kaynak;
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const protokol = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${protokol}://${host}`;
}
