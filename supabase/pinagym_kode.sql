-- =====================================================================
-- PinaGym: sinkron & backup lewat KODE SAMBUNG.
-- Jalankan sekali di Supabase > SQL Editor (aman dijalankan ulang).
-- Tidak perlu membuat user di Authentication.
--
-- Tabel terkunci (RLS tanpa policy). Aplikasi hanya memanggil fungsi pinagym_*
-- dengan kunci publik + kode gym acak (32 karakter) yang ada di dalam kode sambung.
-- =====================================================================
create sequence if not exists public.pinagym_seq;

create table if not exists public.pinagym_devices (
  store_id text not null,
  device_id text not null,
  label text,
  created_at timestamptz not null default now(),
  primary key (store_id, device_id)
);
create table if not exists public.pinagym_records (
  store_id text not null,
  coll text not null,
  id text not null,
  t bigint not null,
  del boolean not null default false,
  data jsonb,
  seq bigint not null,
  primary key (store_id, coll, id)
);
create index if not exists pinagym_records_store_seq on public.pinagym_records (store_id, seq);
create table if not exists public.pinagym_backups (
  id uuid primary key default gen_random_uuid(),
  store_id text not null,
  created_at timestamptz not null default now(),
  device text,
  kind text not null default 'auto',
  counts jsonb not null default '{}'::jsonb,
  data jsonb not null
);
create index if not exists pinagym_backups_store_time on public.pinagym_backups (store_id, created_at desc);

alter table public.pinagym_devices enable row level security;
alter table public.pinagym_records enable row level security;
alter table public.pinagym_backups enable row level security;
revoke all on public.pinagym_devices, public.pinagym_records, public.pinagym_backups from anon, authenticated;
revoke all on sequence public.pinagym_seq from anon, authenticated;

-- Pemeriksaan internal: perangkat harus sudah terdaftar di gym ini.
create or replace function public.pinagym_check(p_store text, p_device text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_store is null or p_store !~ '^[A-Za-z0-9]{24,64}$' then raise exception 'KODE_TIDAK_VALID'; end if;
  if not exists (select 1 from pinagym_devices d where d.store_id = p_store and d.device_id = p_device) then
    raise exception 'KODE_GYM_TIDAK_DITEMUKAN';
  end if;
end $$;

-- Daftarkan perangkat. p_create = true: gym baru; false: gabung ke gym yang sudah ada.
create or replace function public.pinagym_register(p_store text, p_device text, p_label text default null, p_create boolean default false)
returns int
language plpgsql security definer set search_path = public as $$
declare cnt int;
begin
  if p_store is null or p_store !~ '^[A-Za-z0-9]{24,64}$' then raise exception 'KODE_TIDAK_VALID'; end if;
  if p_device is null or length(p_device) not between 8 and 64 then raise exception 'PERANGKAT_TIDAK_VALID'; end if;
  perform pg_advisory_xact_lock(hashtextextended('pinagym:' || p_store, 0));
  select count(*) into cnt from pinagym_devices d where d.store_id = p_store;
  if exists (select 1 from pinagym_devices d where d.store_id = p_store and d.device_id = p_device) then return cnt; end if;
  if cnt = 0 and not coalesce(p_create, false) then raise exception 'KODE_GYM_TIDAK_DITEMUKAN'; end if;
  if cnt > 0 and coalesce(p_create, false) then raise exception 'KODE_SUDAH_DIPAKAI'; end if;
  if cnt >= 100 then raise exception 'PERANGKAT_PENUH'; end if;
  insert into pinagym_devices (store_id, device_id, label) values (p_store, p_device, left(coalesce(p_label, ''), 80));
  return cnt + 1;
end $$;

-- Kirim perubahan. Per data, perubahan terakhir (t terbesar) yang dipakai.
create or replace function public.pinagym_push(p_store text, p_device text, p_rows jsonb) returns int
language plpgsql security definer set search_path = public as $$
declare e jsonb; n int := 0;
begin
  perform pinagym_check(p_store, p_device);
  if jsonb_typeof(p_rows) is distinct from 'array' or jsonb_array_length(p_rows) > 1000 then raise exception 'FORMAT_TIDAK_VALID'; end if;
  -- satu pengirim pada satu waktu per gym, supaya perangkat lain tidak kelewatan urutan seq
  perform pg_advisory_xact_lock(hashtextextended('pinagym:' || p_store, 0));
  for e in select * from jsonb_array_elements(p_rows) loop
    insert into pinagym_records as r (store_id, coll, id, t, del, data, seq)
    values (p_store, e->>'coll', e->>'id', (e->>'t')::bigint, coalesce((e->>'del')::boolean, false), nullif(e->'data', 'null'::jsonb), nextval('public.pinagym_seq'))
    on conflict (store_id, coll, id) do update
      set t = excluded.t, del = excluded.del, data = excluded.data, seq = excluded.seq
      where excluded.t >= r.t;
    n := n + 1;
  end loop;
  return n;
end $$;

-- Ambil perubahan setelah urutan p_after.
create or replace function public.pinagym_pull(p_store text, p_device text, p_after bigint default 0, p_limit int default 500)
returns table (coll text, id text, t bigint, del boolean, data jsonb, seq bigint)
language plpgsql security definer set search_path = public as $$
begin
  perform pinagym_check(p_store, p_device);
  return query select r.coll, r.id, r.t, r.del, r.data, r.seq from pinagym_records r
    where r.store_id = p_store and r.seq > coalesce(p_after, 0)
    order by r.seq limit least(greatest(coalesce(p_limit, 500), 1), 1000);
end $$;

-- Backup harian: simpan (30 terakhir), daftar, ambil, hapus.
create or replace function public.pinagym_backup_add(p_store text, p_device text, p_label text, p_kind text, p_counts jsonb, p_data jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform pinagym_check(p_store, p_device);
  if jsonb_typeof(p_data) is distinct from 'object' then raise exception 'FORMAT_TIDAK_VALID'; end if;
  insert into pinagym_backups (store_id, device, kind, counts, data)
  values (p_store, left(p_label, 80), case when p_kind = 'auto' then 'auto' else 'manual' end, coalesce(p_counts, '{}'::jsonb), p_data);
  delete from pinagym_backups b where b.store_id = p_store and b.id not in
    (select x.id from pinagym_backups x where x.store_id = p_store order by x.created_at desc, x.id limit 30);
end $$;
create or replace function public.pinagym_backup_list(p_store text, p_device text)
returns table (id uuid, created_at timestamptz, device text, kind text, counts jsonb)
language plpgsql security definer set search_path = public as $$
begin
  perform pinagym_check(p_store, p_device);
  return query select b.id, b.created_at, b.device, b.kind, b.counts from pinagym_backups b where b.store_id = p_store order by b.created_at desc limit 100;
end $$;
create or replace function public.pinagym_backup_get(p_store text, p_device text, p_id uuid)
returns table (data jsonb, created_at timestamptz)
language plpgsql security definer set search_path = public as $$
begin
  perform pinagym_check(p_store, p_device);
  return query select b.data, b.created_at from pinagym_backups b where b.store_id = p_store and b.id = p_id;
end $$;
create or replace function public.pinagym_backup_del(p_store text, p_device text, p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform pinagym_check(p_store, p_device);
  delete from pinagym_backups b where b.store_id = p_store and b.id = p_id;
end $$;

revoke all on function public.pinagym_check(text, text) from public, anon, authenticated;
do $$ declare f text; begin
  foreach f in array array['pinagym_register(text,text,text,boolean)','pinagym_push(text,text,jsonb)','pinagym_pull(text,text,bigint,int)',
    'pinagym_backup_add(text,text,text,text,jsonb,jsonb)','pinagym_backup_list(text,text)','pinagym_backup_get(text,text,uuid)','pinagym_backup_del(text,text,uuid)'] loop
    execute 'revoke all on function public.' || f || ' from public';
    execute 'grant execute on function public.' || f || ' to anon, authenticated';
  end loop; end $$;
notify pgrst, 'reload schema';
