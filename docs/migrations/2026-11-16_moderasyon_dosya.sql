-- ============================================================================
-- Perdea — Moderasyon paneli · kendi dosyanı silme
-- Supabase SQL Editor'e yapıştırıp BİR KEZ çalıştır (tekrar çalıştırmak güvenli).
-- Önkoşul: 2026-11-11 tarihli dört dosya (salon_cosplay_oyun, 11b, 11c, 11d).
--
-- Kendini yönetici yapmak için (kullanıcı adını değiştir), bu dosyadan SONRA:
--   insert into yoneticiler (user_id) select id from users where username = 'senin_adin'
--   on conflict do nothing;
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1) YÖNETİCİLER
-- ----------------------------------------------------------------------------

create table if not exists yoneticiler (
  user_id uuid primary key references users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table yoneticiler enable row level security;
revoke all on yoneticiler from anon, authenticated;
-- Kimse API'den okuyamaz/yazamaz; yalnızca SQL Editor'den eklenir.

create or replace function yonetici_mi()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from yoneticiler where user_id = auth.uid());
$$;
revoke all on function yonetici_mi() from public, anon;
grant execute on function yonetici_mi() to authenticated;

-- ----------------------------------------------------------------------------
-- 2) ŞİKAYETLERE KARAR ALANLARI
-- ----------------------------------------------------------------------------

alter table sikayetler add column if not exists durum text not null default 'acik';
alter table sikayetler drop constraint if exists sikayetler_durum_check;
alter table sikayetler add constraint sikayetler_durum_check check (durum in ('acik', 'kaldirildi', 'reddedildi'));
alter table sikayetler add column if not exists karar_at timestamptz;
alter table sikayetler add column if not exists karar_veren uuid references users(id) on delete set null;
create index if not exists sikayetler_durum_idx on sikayetler (durum, created_at desc);

-- Aynı kişi aynı şeyi bir günde tekrar tekrar bildiremesin.
create or replace function _sikayet_tekrar()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if exists (
    select 1 from sikayetler
    where bildiren_id = new.bildiren_id and hedef_tur = new.hedef_tur and hedef_id = new.hedef_id
      and created_at > now() - interval '1 day'
  ) then
    return null; -- sessizce yok say
  end if;
  return new;
end $$;
drop trigger if exists sikayet_tekrar on sikayetler;
create trigger sikayet_tekrar before insert on sikayetler
for each row execute function _sikayet_tekrar();
revoke all on function _sikayet_tekrar() from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 3) ŞİKAYET LİSTESİ (yalnızca yönetici) — hedef başına gruplu, içerik özetiyle
-- ----------------------------------------------------------------------------

create or replace function _hedef_ozeti(p_tur text, p_id text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v jsonb;
  v_uuid uuid;
begin
  begin
    v_uuid := p_id::uuid;
  exception when others then
    v_uuid := null;
  end;

  if p_tur = 'entry' then
    select jsonb_build_object('metin', e.icerik, 'baslik', b.baslik, 'sahip_id', e.user_id, 'sahip', u.username,
                              'baglanti', '/baslik/' || b.slug || '#e-' || e.id)
      into v from entryler e join basliklar b on b.id = e.baslik_id join users u on u.id = e.user_id where e.id = v_uuid;
  elsif p_tur = 'gonderi' then
    select jsonb_build_object('metin', g.icerik, 'sahip_id', g.user_id, 'sahip', u.username, 'baglanti', '/topluluk')
      into v from gonderiler g join users u on u.id = g.user_id where g.id = v_uuid;
  elsif p_tur = 'bulusma' then
    select jsonb_build_object('metin', b.baslik || coalesce(' — ' || b.aciklama, ''), 'sahip_id', b.duzenleyen_id,
                              'sahip', u.username, 'baglanti', '/cosplay/' || b.id, 'iptal', b.durum = 'iptal')
      into v from bulusmalar b join users u on u.id = b.duzenleyen_id where b.id = v_uuid;
  elsif p_tur = 'salon' then
    select jsonb_build_object('metin', s.ad || ' (' || s.sehir || ')', 'sahip_id', s.ekleyen_id, 'sahip', u.username,
                              'baglanti', '/salonlar/' || s.id)
      into v from sinemalar s left join users u on u.id = s.ekleyen_id where s.id = v_uuid;
  elsif p_tur = 'oda' then
    select jsonb_build_object('metin', o.ad || coalesce(' — ' || o.tema, ''), 'sahip_id', o.kurucu_id, 'sahip', u.username,
                              'baglanti', '/oyun/' || o.kod)
      into v from oyun_odalari o join users u on u.id = o.kurucu_id where o.id = v_uuid;
  elsif p_tur = 'kullanici' then
    select jsonb_build_object('metin', coalesce(u.bio, ''), 'sahip_id', u.id, 'sahip', u.username, 'baglanti', '/u/' || u.username)
      into v from users u where u.id = v_uuid;
  elsif p_tur = 'sohbet' then
    -- Bildirilen sohbetin son 15 mesajı (yalnızca yönetici görür).
    select jsonb_build_object(
      'a_id', s.a_id, 'a', ua.username, 'b_id', s.b_id, 'b', ub.username,
      'mesajlar', coalesce((
        select jsonb_agg(jsonb_build_object('kim', um.username, 'tur', m.tur, 'metin', m.icerik, 'zaman', m.created_at) order by m.id)
        from (select * from mesajlar where sohbet_id = s.id order by id desc limit 15) m
        join users um on um.id = m.gonderen_id
      ), '[]'::jsonb)
    )
      into v from sohbetler s join users ua on ua.id = s.a_id join users ub on ub.id = s.b_id where s.id = v_uuid;
  end if;

  return v; -- null: içerik zaten silinmiş
end $$;
revoke all on function _hedef_ozeti(text, text) from public, anon, authenticated;

create or replace function sikayet_listesi(p_durum text default 'acik')
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not yonetici_mi() then raise exception 'PERDEA:YETKI_YOK'; end if;

  return coalesce((
    select jsonb_agg(x order by x->>'son' desc)
    from (
      select jsonb_build_object(
        'hedef_tur', s.hedef_tur,
        'hedef_id', s.hedef_id,
        'adet', count(*),
        'son', max(s.created_at),
        'sebepler', jsonb_agg(jsonb_build_object('id', s.id, 'sebep', s.sebep, 'bildiren', u.username,
                                                 'bildiren_id', s.bildiren_id, 'zaman', s.created_at)
                              order by s.created_at desc),
        'hedef', _hedef_ozeti(s.hedef_tur, s.hedef_id)
      ) as x
      from sikayetler s
      left join users u on u.id = s.bildiren_id
      where s.durum = p_durum
        and (p_durum = 'acik' or s.karar_at > now() - interval '30 days')
      group by s.hedef_tur, s.hedef_id
      limit 200
    ) t
  ), '[]'::jsonb);
end $$;

-- Karar: 'kaldir' içeriği siler (buluşmayı iptal eder), 'reddet' şikayeti kapatır.
create or replace function sikayet_karar(p_tur text, p_hedef text, p_karar text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uuid uuid;
begin
  if not yonetici_mi() then raise exception 'PERDEA:YETKI_YOK'; end if;
  if p_karar not in ('kaldir', 'reddet') then raise exception 'PERDEA:YETKI_YOK'; end if;

  if p_karar = 'kaldir' then
    begin
      v_uuid := p_hedef::uuid;
    exception when others then
      v_uuid := null;
    end;
    if p_tur = 'entry' then delete from entryler where id = v_uuid;
    elsif p_tur = 'gonderi' then delete from gonderiler where id = v_uuid;
    elsif p_tur = 'bulusma' then update bulusmalar set durum = 'iptal' where id = v_uuid;
    elsif p_tur = 'salon' then delete from sinemalar where id = v_uuid;
    elsif p_tur = 'oda' then delete from oyun_odalari where id = v_uuid;
    -- sohbet / kullanıcı: içerik kaldırılmaz; gerekiyorsa hesap kapatılır (hesap_kapat).
    end if;
  end if;

  update sikayetler
  set durum = case when p_karar = 'kaldir' then 'kaldirildi' else 'reddedildi' end,
      karar_at = now(),
      karar_veren = auth.uid()
  where hedef_tur = p_tur and hedef_id = p_hedef and durum = 'acik';
end $$;

-- Kuralları ağır ihlal eden hesabı kapat (her şeyiyle siler). Yönetici kendi hesabını kapatamaz.
create or replace function hesap_kapat(p_user uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not yonetici_mi() then raise exception 'PERDEA:YETKI_YOK'; end if;
  if p_user is null or p_user = auth.uid() then raise exception 'PERDEA:YETKI_YOK'; end if;
  if exists (select 1 from yoneticiler where user_id = p_user) then raise exception 'PERDEA:YETKI_YOK'; end if;

  update sikayetler set durum = 'kaldirildi', karar_at = now(), karar_veren = auth.uid()
  where durum = 'acik' and hedef_tur = 'kullanici' and hedef_id = p_user::text;

  delete from public.users where id = p_user;
  delete from auth.users where id = p_user;
end $$;

-- Bekleyen şikayet sayısı (menüdeki rozet için). Yönetici değilse null: menüde bağlantı hiç görünmez.
create or replace function bekleyen_sikayet_sayisi()
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select case when yonetici_mi()
    then (select count(distinct (hedef_tur, hedef_id))::integer from sikayetler where durum = 'acik')
    else null end;
$$;

revoke all on function sikayet_listesi(text), sikayet_karar(text, text, text), hesap_kapat(uuid), bekleyen_sikayet_sayisi()
  from public, anon;
grant execute on function sikayet_listesi(text), sikayet_karar(text, text, text), hesap_kapat(uuid), bekleyen_sikayet_sayisi()
  to authenticated;

-- ----------------------------------------------------------------------------
-- 4) KENDİ YÜKLEDİĞİN SOHBET DOSYASINI SİLEBİLME
--    Hesap silinirken uygulama önce kişinin yüklediği fotoğraf/ses dosyalarını siler.
--    (Supabase dosyaların SQL ile silinmesine izin vermez; Storage API gerekir.)
-- ----------------------------------------------------------------------------

drop policy if exists "sohbet medyasını yükleyen siler" on storage.objects;
create policy "sohbet medyasını yükleyen siler"
on storage.objects for delete to authenticated
using (bucket_id = 'sohbet-medya' and split_part(name, '/', 2) = auth.uid()::text);

-- Avatarlar kovasında listeleme (silmeden önce dosyaları bulmak için) — yalnızca kendi klasörün.
drop policy if exists "avatar sahibi görür" on storage.objects;
create policy "avatar sahibi görür"
on storage.objects for select to authenticated
using (bucket_id = 'avatarlar' and split_part(name, '/', 1) = auth.uid()::text);

-- Silinecek sohbet dosyalarımın yolları.
create or replace function medya_dosyalarim()
returns setof text
language sql
stable
security definer
set search_path = public
as $$
  select m.medya_yolu from mesajlar m
  where m.gonderen_id = auth.uid() and m.medya_yolu is not null;
$$;
revoke all on function medya_dosyalarim() from public, anon;
grant execute on function medya_dosyalarim() to authenticated;

-- ----------------------------------------------------------------------------
-- 5) KAYITTA PROFİLİ VERİTABANI OLUŞTURSUN
--    "Confirm email" açıkken kayıt anında oturum yoktur; uygulama users tablosuna
--    yazamaz. Bu yüzden profil satırı auth kaydıyla birlikte burada açılır.
--    Uygulama kullanıcı adını ve onayı signUp(..., { data }) ile gönderir.
-- ----------------------------------------------------------------------------

create or replace function _yeni_kullanici()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ad text := trim(coalesce(new.raw_user_meta_data ->> 'username', ''));
begin
  -- Panelden elle açılan hesaplarda kullanıcı adı yoksa dokunma (ilk girişte uygulama ister).
  if v_ad !~ '^[A-Za-z0-9_]{3,20}$' then
    return new;
  end if;
  insert into public.users (id, username, kvkk_onay_at)
  values (new.id, v_ad, case when new.raw_user_meta_data ->> 'kvkk_onay' = 'evet' then now() end)
  on conflict do nothing;
  return new;
end $$;
revoke all on function _yeni_kullanici() from public, anon, authenticated;

drop trigger if exists yeni_kullanici on auth.users;
create trigger yeni_kullanici after insert on auth.users
for each row execute function _yeni_kullanici();
