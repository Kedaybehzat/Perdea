-- ============================================================================
-- Perdea — Yapım sayfası · İzleme listesi · Vitrin seçimi · Yeni eşleşme hesabı
-- Supabase SQL Editor'e yapıştırıp BİR KEZ çalıştır (tekrar çalıştırmak güvenli).
-- Önkoşul: önceki altı dosya (schema.sql → 2026-11-16_moderasyon_dosya.sql).
-- NOT: 2026-11-11b dosyasını sonradan yeniden çalıştırırsan bunu da yeniden çalıştır
--      (gonderi_ozet görünümü orada eski haliyle kuruluyor).
--
-- movie_id kuralı: film artı (603), dizi EKSİ (-1399). Bkz. lib/tmdb.ts.
-- ============================================================================

create index if not exists favorites_movie_idx on favorites (movie_id);
create index if not exists ratings_movie_idx on ratings (movie_id);

-- ----------------------------------------------------------------------------
-- 1) İZLEME LİSTESİ — "sonra izlerim". Yalnızca sahibi görür.
-- ----------------------------------------------------------------------------

create table if not exists izleme_listesi (
  user_id uuid not null references users(id) on delete cascade,
  movie_id integer not null check (movie_id <> 0),
  created_at timestamptz not null default now(),
  primary key (user_id, movie_id)
);
create index if not exists izleme_listesi_zaman_idx on izleme_listesi (user_id, created_at desc);

alter table izleme_listesi enable row level security;

drop policy if exists "kişi kendi izleme listesini görür" on izleme_listesi;
create policy "kişi kendi izleme listesini görür"
on izleme_listesi for select to authenticated
using (auth.uid() = user_id);

drop policy if exists "kişi izleme listesine ekler" on izleme_listesi;
create policy "kişi izleme listesine ekler"
on izleme_listesi for insert to authenticated
with check (auth.uid() = user_id);

drop policy if exists "kişi izleme listesinden çıkarır" on izleme_listesi;
create policy "kişi izleme listesinden çıkarır"
on izleme_listesi for delete to authenticated
using (auth.uid() = user_id);

revoke all on izleme_listesi from anon, authenticated;
grant select, insert, delete on izleme_listesi to authenticated;

-- ----------------------------------------------------------------------------
-- 2) VİTRİN — profilde öne çıkan en çok 4 favori (sırasıyla). Boşsa son 4 favori.
-- ----------------------------------------------------------------------------

alter table users add column if not exists vitrin integer[] not null default '{}';
alter table users drop constraint if exists users_vitrin_check;
alter table users add constraint users_vitrin_check check (cardinality(vitrin) <= 4);

create or replace function _vitrin(p_user uuid)
returns integer[]
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    -- Favoriden çıkarılmış olanı gösterme.
    (select array_agg(v.id order by v.sira)
       from users u, unnest(u.vitrin) with ordinality as v(id, sira)
      where u.id = p_user
        and exists (select 1 from favorites f where f.user_id = p_user and f.movie_id = v.id)),
    (select array_agg(x.movie_id order by x.created_at desc)
       from (select movie_id, created_at from favorites where user_id = p_user
             order by created_at desc limit 4) x),
    '{}'
  );
$$;
revoke all on function _vitrin(uuid) from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 3) AKIŞ — gönderi bir yapım hakkında olabilir
-- ----------------------------------------------------------------------------

alter table gonderiler add column if not exists movie_id integer check (movie_id <> 0);
create index if not exists gonderiler_movie_idx on gonderiler (movie_id, created_at desc) where movie_id is not null;

drop view if exists gonderi_ozet;
create view gonderi_ozet
with (security_invoker = true) as
select
  g.id, g.user_id, g.icerik, g.created_at,
  u.username, u.display_name, u.avatar_url,
  (select count(*) from gonderi_begeni b where b.gonderi_id = g.id)::integer as begeni_sayisi,
  g.movie_id
from gonderiler g
join users u on u.id = g.user_id;

grant select on gonderi_ozet to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 4) YAPIM ÖZETİ — Perdea puanı, dağılım ve sevenler (girişsiz de okunur;
--    favori ve puanlar zaten herkese açık). Engelleşenler birbirini görmez.
-- ----------------------------------------------------------------------------

create or replace function yapim_ozeti(p_movie integer)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'ortalama', (select round(avg(score), 1) from ratings where movie_id = p_movie),
    'puan_sayisi', (select count(*) from ratings where movie_id = p_movie),
    'favori_sayisi', (select count(*) from favorites where movie_id = p_movie),
    -- 1'den 10'a kaçar kişi vermiş
    'dagilim', (select jsonb_agg((select count(*) from ratings r where r.movie_id = p_movie and r.score = n) order by n)
                from generate_series(1, 10) n),
    'sevenler', coalesce((
      select jsonb_agg(jsonb_build_object('id', x.id, 'username', x.username,
                                          'display_name', x.display_name, 'avatar_url', x.avatar_url)
                       order by x.created_at desc)
      from (
        select u.id, u.username, u.display_name, u.avatar_url, f.created_at
        from favorites f join users u on u.id = f.user_id
        where f.movie_id = p_movie
          and f.user_id is distinct from auth.uid()
          and (auth.uid() is null or not _engel_var(auth.uid(), f.user_id))
        order by f.created_at desc
        limit 12
      ) x
    ), '[]'::jsonb)
  );
$$;
revoke all on function yapim_ozeti(integer) from public;
grant execute on function yapim_ozeti(integer) to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 5) EŞLEŞME HESABI — web ve mobil aynı fonksiyonu çağırır
--
--    "Sevdiklerim" = favorilerim + 8 ve üstü puan verdiklerim.
--    liste benzerliği S = ortak sevilen / (kısa listenin boyu + 2)
--        (+2: tek filmlik listeler %100 çıkmasın; iki yönde de aynı sonuç)
--    puan benzerliği  P = 1 - ortalama puan farkı / 5   (ikimizin de puanladıkları)
--    P'nin ağırlığı ortak puan sayısıyla artar, en çok 0.35.
-- ----------------------------------------------------------------------------

create or replace function _sevdikleri(p_user uuid)
returns table (movie_id integer)
language sql
stable
security definer
set search_path = public
as $$
  select f.movie_id from favorites f where f.user_id = p_user
  union
  select r.movie_id from ratings r where r.user_id = p_user and r.score >= 8;
$$;
revoke all on function _sevdikleri(uuid) from public, anon, authenticated;

create or replace function _uyum(p_a uuid, p_b uuid)
returns table (uyum integer, ortak integer, puan_yakinligi integer, ortak_puan integer)
language sql
stable
security definer
set search_path = public
as $$
  with
  s as (
    select
      (select count(*) from _sevdikleri(p_a)) as na,
      (select count(*) from _sevdikleri(p_b)) as nb,
      (select count(*) from _sevdikleri(p_a) a join _sevdikleri(p_b) b using (movie_id)) as n
  ),
  p as (
    select count(*) as m, avg(abs(ra.score - rb.score)) as fark
    from ratings ra join ratings rb using (movie_id)
    where ra.user_id = p_a and rb.user_id = p_b
  ),
  h as (
    select s.n, p.m,
      s.n::numeric / (least(s.na, s.nb) + 2) as liste,
      greatest(0, 1 - coalesce(p.fark, 0) / 5) as puan,
      0.35 * p.m / (p.m + 2.0) as agirlik
    from s, p
  )
  select
    round(100 * ((1 - agirlik) * liste + agirlik * puan))::integer,
    n::integer,
    case when m > 0 then round(100 * puan)::integer end,
    m::integer
  from h;
$$;
revoke all on function _uyum(uuid, uuid) from public, anon, authenticated;

-- Eşleş sayfasının tamamı: benim sayılarım + en uygun adaylar.
create or replace function eslesme_adaylari(p_limit integer default 10)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_ben uuid := auth.uid();
begin
  if v_ben is null then raise exception 'PERDEA:GIRIS_GEREKLI'; end if;

  return jsonb_build_object(
    'favori_sayim', (select count(*) from favorites where user_id = v_ben),
    'puan_sayim', (select count(*) from ratings where user_id = v_ben),
    'sevdigim', (select count(*) from _sevdikleri(v_ben)),
    'gectigim', (select count(*) from matches where user_id = v_ben and karar = 'gec'),
    'adaylar', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', u.id, 'username', u.username, 'display_name', u.display_name,
        'bio', u.bio, 'avatar_url', u.avatar_url,
        'uyum', t.uyum, 'ortak', t.ortak,
        'puan_yakinligi', t.puan_yakinligi, 'ortak_puan', t.ortak_puan,
        'vitrin', to_jsonb(_vitrin(u.id))
      ) order by t.uyum desc, t.ortak desc, u.id)
      from (
        select k.user_id, y.*
        from (
          -- En çok ortağı olan 200 kişi arasından kesin hesap yap.
          select x.user_id
          from (
            select f.user_id, f.movie_id from favorites f
            where f.movie_id in (select movie_id from _sevdikleri(v_ben))
            union
            select r.user_id, r.movie_id from ratings r
            where r.score >= 8 and r.movie_id in (select movie_id from _sevdikleri(v_ben))
          ) x
          where x.user_id <> v_ben
            and not exists (select 1 from matches m where m.user_id = v_ben and m.aday_id = x.user_id)
            and not _engel_var(v_ben, x.user_id)
          group by x.user_id
          order by count(*) desc, x.user_id
          limit 200
        ) k
        cross join lateral _uyum(v_ben, k.user_id) y
        order by y.uyum desc, y.ortak desc, k.user_id
        limit least(greatest(coalesce(p_limit, 10), 1), 30)
      ) t
      join users u on u.id = t.user_id
    ), '[]'::jsonb)
  );
end $$;

-- Tek kişiyle uyumum (profil sayfası).
create or replace function uyum_ile(p_diger uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select case when auth.uid() is null or p_diger = auth.uid() then null
    else (select to_jsonb(y) from _uyum(auth.uid(), p_diger) y) end;
$$;

revoke all on function eslesme_adaylari(integer), uyum_ile(uuid) from public, anon;
grant execute on function eslesme_adaylari(integer), uyum_ile(uuid) to authenticated;

-- Geçtiğin kişiyi geri alabilme (beğeni geri alınmaz; sohbet ona bağlı).
drop policy if exists "kişi geçtiğini geri alır" on matches;
create policy "kişi geçtiğini geri alır"
on matches for delete to authenticated
using (auth.uid() = user_id and karar = 'gec');
grant delete on matches to authenticated;

-- Eskisi yalnızca "o beni beğendi mi"ye bakıyordu; beğenmeden soran biri karşı tarafın
-- beğenisini öğrenebiliyordu. Artık ancak iki taraf da beğendiyse true döner.
create or replace function karsilikli_eslesme(aday uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select auth.uid() is not null and _karsilikli(auth.uid(), aday);
$$;
