import { Calendar } from "lucide-react";

type Profil = {
  username: string;
  display_name: string | null;
  bio: string | null;
  avatar_url: string | null;
  created_at: string | null;
};

// Kapak + avatar + ad + bio. Kendi profilim ve başkasının profili aynı başlığı kullanır.
export default function ProfilUst({
  profil,
  bosBio,
  rozetler,
  children,
}: {
  profil: Profil;
  bosBio: string;
  rozetler?: React.ReactNode;
  children?: React.ReactNode; // sağdaki düğmeler
}) {
  const ad = profil.display_name || profil.username;
  const uyelik = profil.created_at
    ? new Date(profil.created_at).toLocaleDateString("tr-TR", { year: "numeric", month: "long" })
    : null;

  return (
    <>
      <div className="perde-zemin h-48 md:h-56" />
      <div className="max-w-6xl mx-auto px-6">
        <div className="-mt-16 md:-mt-20 flex items-end gap-5">
          {profil.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={profil.avatar_url}
              alt={ad}
              className="shrink-0 w-32 h-32 md:w-36 md:h-36 rounded-full border-4 border-stone-50 object-cover bg-stone-200 shadow-kart"
            />
          ) : (
            <div className="shrink-0 w-32 h-32 md:w-36 md:h-36 rounded-full border-4 border-stone-50 bg-emerald-100 text-emerald-800 flex items-center justify-center text-6xl font-display font-bold shadow-kart">
              {ad.charAt(0).toLocaleUpperCase("tr-TR")}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <h1 className="text-3xl md:text-4xl font-bold text-stone-900 truncate leading-tight">{ad}</h1>
            <p className="text-stone-500 text-sm">@{profil.username}</p>
          </div>
        </div>

        <div className="pt-5 flex flex-col md:flex-row md:items-start gap-4 md:gap-6">
          <div className="flex-1 min-w-0">
            <p className={`leading-relaxed max-w-2xl [overflow-wrap:anywhere] ${profil.bio ? "text-stone-700" : "text-stone-500 italic"}`}>
              {profil.bio || bosBio}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {uyelik && (
                <span className="inline-flex items-center gap-1.5 text-xs text-stone-600 bg-white border border-stone-200 px-3 py-1.5 rounded-full">
                  <Calendar className="w-3.5 h-3.5" />
                  {uyelik}’den beri üye
                </span>
              )}
              {rozetler}
            </div>
          </div>
          {children && <div className="flex items-start gap-2 flex-wrap shrink-0">{children}</div>}
        </div>
      </div>
    </>
  );
}
