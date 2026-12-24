'use client'

import { useEffect } from "react";
import Link from "next/link";
import { Clapperboard } from "lucide-react";

// Beklenmedik hata: beyaz ekran yerine "film koptu" ve yeniden deneme.
export default function HataSayfasi({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="bg-stone-50 min-h-[70vh] flex flex-col items-center justify-center px-6 py-16">
      <div className="max-w-md text-center" role="alert">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 mb-5">
          <Clapperboard className="w-7 h-7" />
        </div>
        <h1 className="text-4xl font-bold text-stone-900 mb-3">Film koptu</h1>
        <p className="text-stone-600 mb-6 leading-relaxed">
          Sayfa açılırken bir şey ters gitti. Bağlantın yerindeyse yeniden dene; çoğu zaman ikinci seferde düzelir.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button type="button" onClick={() => unstable_retry()} className="dugme">Yeniden dene</button>
          <Link href="/" className="dugme-cizgi">Ana sayfaya dön</Link>
        </div>
        {error.digest && <p className="mt-6 text-xs text-stone-400">Hata kodu: {error.digest}</p>}
      </div>
    </main>
  );
}
