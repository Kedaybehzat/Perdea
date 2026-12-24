// Topluluğun verdiği puanların dağılımı (1–10). Tek seri, tek renk; sayı üstüne gelince görünür.
export default function PuanDagilimi({ dagilim }: { dagilim: number[] }) {
  const enCok = Math.max(1, ...dagilim);
  return (
    <figure>
      <div className="flex items-end gap-0.5 h-24 border-b border-stone-300" aria-hidden>
        {dagilim.map((adet, i) => (
          <div key={i} className="group relative flex-1 h-full flex items-end" title={`${i + 1} puan: ${adet} kişi`}>
            <div
              className="w-full rounded-t bg-emerald-600 group-hover:bg-emerald-700 transition-colors"
              style={{ height: adet ? `${Math.max(4, (adet / enCok) * 100)}%` : 0 }}
            />
            <span className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1 hidden group-hover:block whitespace-nowrap rounded-lg bg-stone-900 text-white text-xs px-2 py-1 z-10">
              {i + 1} puan · {adet} kişi
            </span>
          </div>
        ))}
      </div>
      <div className="flex gap-0.5 mt-1.5" aria-hidden>
        {dagilim.map((_, i) => (
          <span key={i} className="flex-1 text-center text-xs text-stone-500 tabular-nums">
            {i + 1}
          </span>
        ))}
      </div>
      <table className="sr-only">
        <caption>Puan dağılımı</caption>
        <tbody>
          {dagilim.map((adet, i) => (
            <tr key={i}>
              <th scope="row">{i + 1} puan</th>
              <td>{adet} kişi</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
