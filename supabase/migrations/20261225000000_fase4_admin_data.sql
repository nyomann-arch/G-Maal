-- Fase 4 — Data kerja admin di cloud + Supabase Auth
-- (docs/04-roadmap-supabase.md §Fase 4)
-- Jalankan di Supabase Dashboard → SQL Editor SETELAH Fase 3 live
-- (20261224000000_fase3_hardening.sql). Idempotent: aman dijalankan berulang.
--
-- Yang berubah:
--  A. Tabel public.admin_data — SATU baris berisi seluruh state kerja admin
--     (version/periode/labelPeriode/saldoAwal/transaksi/rekonsiliasi) +
--     revision untuk optimistic concurrency. Hanya role authenticated.
--  B. RPC admin_ambil_data() & admin_simpan_data(payload, base_revision) —
--     security definer, wajib auth.uid() (JWT Supabase Auth).
--  C. publish_laporan & arsipkan_periode DIMIGRASI ke Auth: signature lama
--     (payload, passcode) DIHAPUS, diganti (payload) dengan cek auth.uid().
--     Passcode bcrypt tidak lagi dipakai untuk RPC manapun — celah
--     passcode-di-bundle (docs/04 §Fase 3 #14) tertutup.
--  D. Rate limit berpindah dari IP ke ACTOR (uid auth, fallback ip_hash) —
--     private.catat_rate_limit memakai private.actor_key().
--  E. Audit publish_log/arsip_log mendapat kolom actor uuid; tabel baru
--     public.admin_sync_log mencatat event tarik/simpan data admin.
--
-- PRASYARAT manual (di luar file ini):
--  - Authentication → Providers → Email AKTIF, "Allow new users to sign up"
--    DIMATIKAN.
--  - User admin dibuat manual: Authentication → Users → Add user.
--  - Client lama (masih kirim passcode) TIDAK kompatibel — deploy atomik.

-- --- A. Tabel admin_data -----------------------------------------------------

create table if not exists public.admin_data (
  id smallint primary key default 1 check (id = 1),
  version text not null,
  periode text not null,
  label_periode text not null,
  saldo_awal jsonb not null,
  transaksi jsonb not null,
  rekonsiliasi jsonb not null,
  revision bigint not null default 0,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users
);

alter table public.admin_data enable row level security;

-- Hanya authenticated (pemegang JWT admin) yang boleh baca/tulis langsung.
-- anon tidak diberi grant sama sekali → PostgREST menolak sebelum RLS.
drop policy if exists "authenticated kelola admin_data" on public.admin_data;
create policy "authenticated kelola admin_data"
  on public.admin_data
  for all
  to authenticated
  using (true)
  with check (true);

grant select, insert, update on public.admin_data to authenticated;
revoke all on public.admin_data from anon;

-- --- B. Validasi payload data admin ------------------------------------------
-- Cermin struktur data kerja (skema gmaal:data:v1 v2.1). Whitelist key
-- rekursif + cek tipe per level; nominal transaksi wajib >= 0, saldoAwal
-- boleh negatif (mis. talanganRenovasi). Batas 256KB.
create or replace function private.validasi_data_admin(p_payload jsonb)
returns text
language plpgsql
stable
set search_path = ''
as $$
declare
  v_allowed text[] := array[
    'version', 'periode', 'labelPeriode', 'saldoAwal', 'transaksi',
    'rekonsiliasi',
    'operasional', 'talanganRenovasi', 'zakatFisik', 'zakatRekening',
    'itikaf', 'kajianSpesial',
    'id', 'tipe', 'grup', 'kategori', 'nominal', 'keterangan', 'nama',
    'kasKecilFisik', 'saldoRekeningBSI', 'catatanMutasi'
  ];
  v_r record;
  v_item jsonb;
  v_nom numeric;
begin
  if p_payload is null or jsonb_typeof(p_payload) <> 'object' then
    return 'payload_tidak_valid';
  end if;
  if octet_length(p_payload::text) > 262144 then
    return 'payload_terlalu_besar';
  end if;

  -- whitelist key rekursif di semua level
  for v_r in select private.kunci_payload(p_payload) as kunci loop
    if not (v_r.kunci = any (v_allowed)) then
      return 'payload_key_terlarang';
    end if;
  end loop;

  -- field wajib tingkat atas
  if jsonb_typeof(p_payload->'version') is distinct from 'string'
     or jsonb_typeof(p_payload->'periode') is distinct from 'string'
     or jsonb_typeof(p_payload->'labelPeriode') is distinct from 'string'
     or jsonb_typeof(p_payload->'saldoAwal') is distinct from 'object'
     or jsonb_typeof(p_payload->'transaksi') is distinct from 'array'
     or jsonb_typeof(p_payload->'rekonsiliasi') is distinct from 'object' then
    return 'payload_tidak_valid';
  end if;

  -- periode: '' (belum diset) atau YYYY-MM wajar
  if coalesce(p_payload->>'periode', '') <> ''
     and (p_payload->>'periode' !~ '^\d{4}-(0[1-9]|1[0-2])$'
          or p_payload->>'periode' < '2020-01'
          or p_payload->>'periode' > to_char(date_trunc('month', now()) + interval '1 month', 'YYYY-MM')) then
    return 'periode_tidak_valid';
  end if;

  -- saldoAwal: setiap value harus numerik finite (boleh negatif)
  for v_r in select * from jsonb_each(p_payload->'saldoAwal') loop
    if private.angka_jsonb(v_r.value) is null then
      return 'payload_tidak_valid';
    end if;
  end loop;

  -- rekonsiliasi: kasKecilFisik/saldoRekeningBSI numerik, catatanMutasi string
  if p_payload->'rekonsiliasi' ? 'kasKecilFisik'
     and private.angka_jsonb(p_payload->'rekonsiliasi'->'kasKecilFisik') is null then
    return 'payload_tidak_valid';
  end if;
  if p_payload->'rekonsiliasi' ? 'saldoRekeningBSI'
     and private.angka_jsonb(p_payload->'rekonsiliasi'->'saldoRekeningBSI') is null then
    return 'payload_tidak_valid';
  end if;
  if p_payload->'rekonsiliasi' ? 'catatanMutasi'
     and jsonb_typeof(p_payload->'rekonsiliasi'->'catatanMutasi') is distinct from 'string' then
    return 'payload_tidak_valid';
  end if;

  -- transaksi: tiap item wajib id/tipe/grup/kategori/nominal valid
  for v_item in select value from jsonb_array_elements(p_payload->'transaksi') loop
    v_nom := private.angka_jsonb(v_item->'nominal');
    if jsonb_typeof(v_item) is distinct from 'object'
       or jsonb_typeof(v_item->'id') is distinct from 'string'
       or v_item->>'tipe' not in ('masuk', 'keluar')
       or v_item->>'grup' not in ('operasional', 'renovasi', 'amanah')
       or jsonb_typeof(v_item->'kategori') is distinct from 'string'
       or v_nom is null
       or v_nom < 0
       or abs(v_nom) > 1000000000000000
       or (v_item ? 'keterangan' and jsonb_typeof(v_item->'keterangan') is distinct from 'string')
       or (v_item ? 'nama' and jsonb_typeof(v_item->'nama') is distinct from 'string') then
      return 'payload_tidak_valid';
    end if;
  end loop;

  return null;
end;
$$;

-- --- C. Actor key untuk rate limit & audit ------------------------------------
-- uid auth.users bila login via Supabase Auth; fallback hash IP untuk
-- konteks non-PostgREST (SQL Editor) atau token lama.
create or replace function private.actor_key()
returns text
language plpgsql
stable
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is not null then
    return 'uid:' || v_uid::text;
  end if;
  return 'ip:' || private.ip_hash_request();
end;
$$;

-- catat_rate_limit: ganti kunci ip_hash → actor_key (kolom ip_hash tetap,
-- kini menyimpan 'uid:<uuid>' atau 'ip:<hash>').
create or replace function private.catat_rate_limit(
  p_aksi text,
  p_maks integer,
  p_window_detik integer
)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  v_actor text := private.actor_key();
  v_window timestamptz :=
    to_timestamp(floor(extract(epoch from now()) / p_window_detik) * p_window_detik);
  v_hits integer;
begin
  insert into private.rate_limits (ip_hash, aksi, window_start, hits)
  values (v_actor, p_aksi, v_window, 1)
  on conflict (ip_hash, aksi, window_start)
  do update set hits = private.rate_limits.hits + 1
  returning hits into v_hits;

  if random() < 0.02 then
    delete from private.rate_limits
    where window_start < now() - interval '1 day';
  end if;

  return v_hits <= p_maks;
end;
$$;

-- --- D. Kolom actor di tabel audit --------------------------------------------

alter table public.publish_log add column if not exists actor uuid;
alter table public.arsip_log add column if not exists actor uuid;

-- tulis_log kini ikut mencatat auth.uid() sebagai actor.
create or replace function private.tulis_log(
  p_aksi text,
  p_periode text,
  p_ok boolean,
  p_alasan text,
  p_ip_hash text
)
returns void
language plpgsql
set search_path = ''
as $$
begin
  insert into public.publish_log (aksi, periode, ok, alasan, ip_hash, actor)
  values (p_aksi, p_periode, p_ok, p_alasan, p_ip_hash, auth.uid());
end;
$$;

-- admin_sync_log: jejak tarik/simpan data admin (append-only, tanpa akses
-- anon/authenticated — hanya lewat security definer).
create table if not exists public.admin_sync_log (
  id uuid primary key default gen_random_uuid(),
  aksi text not null,
  ok boolean not null,
  alasan text,
  revision bigint,
  dibuat_at timestamptz not null default now()
);

alter table public.admin_sync_log enable row level security;
revoke all on public.admin_sync_log from anon, authenticated;

-- --- E. RPC admin_ambil_data --------------------------------------------------
create or replace function public.admin_ambil_data()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row public.admin_data%rowtype;
begin
  if auth.uid() is null then
    return jsonb_build_object('ok', false, 'error', 'auth_ditolak');
  end if;

  select * into v_row from public.admin_data where id = 1;
  if not found then
    return jsonb_build_object('ok', true, 'ada', false, 'revision', 0);
  end if;

  return jsonb_build_object(
    'ok', true,
    'ada', true,
    'revision', v_row.revision,
    'data', jsonb_build_object(
      'version', v_row.version,
      'periode', v_row.periode,
      'labelPeriode', v_row.label_periode,
      'saldoAwal', v_row.saldo_awal,
      'transaksi', v_row.transaksi,
      'rekonsiliasi', v_row.rekonsiliasi
    )
  );
end;
$$;

revoke all on function public.admin_ambil_data() from public;
grant execute on function public.admin_ambil_data() to authenticated;

-- --- F. RPC admin_simpan_data -------------------------------------------------
-- Optimistic concurrency: update hanya bila revision = base_revision.
-- base_revision 0/null + tabel kosong → insert (seed pertama).
create or replace function public.admin_simpan_data(
  payload jsonb,
  base_revision bigint
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_alasan text;
  v_rev bigint;
  v_baru bigint;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'auth_ditolak');
  end if;

  -- rate limit longgar: sinkronisasi debounce bisa sering saat edit aktif
  if not private.catat_rate_limit('admin_simpan_data', 240, 600) then
    return jsonb_build_object('ok', false, 'error', 'rate_limit');
  end if;

  v_alasan := private.validasi_data_admin(payload);
  if v_alasan is not null then
    insert into public.admin_sync_log (aksi, ok, alasan, revision)
    values ('simpan', false, v_alasan, base_revision);
    return jsonb_build_object('ok', false, 'error', v_alasan);
  end if;

  select revision into v_rev from public.admin_data where id = 1;

  if found then
    update public.admin_data
       set version = payload->>'version',
           periode = payload->>'periode',
           label_periode = payload->>'labelPeriode',
           saldo_awal = payload->'saldoAwal',
           transaksi = payload->'transaksi',
           rekonsiliasi = payload->'rekonsiliasi',
           revision = revision + 1,
           updated_at = now(),
           updated_by = v_uid
     where id = 1
       and revision = base_revision
    returning revision into v_baru;

    if v_baru is null then
      insert into public.admin_sync_log (aksi, ok, alasan, revision)
      values ('simpan', false, 'konflik', base_revision);
      return jsonb_build_object('ok', false, 'error', 'konflik');
    end if;
  else
    -- tabel kosong: hanya boleh insert bila client menganggap kosong (0/null)
    if base_revision is not null and base_revision <> 0 then
      insert into public.admin_sync_log (aksi, ok, alasan, revision)
      values ('simpan', false, 'konflik', base_revision);
      return jsonb_build_object('ok', false, 'error', 'konflik');
    end if;

    insert into public.admin_data (
      id, version, periode, label_periode, saldo_awal, transaksi,
      rekonsiliasi, revision, updated_by
    ) values (
      1, payload->>'version', payload->>'periode', payload->>'labelPeriode',
      payload->'saldoAwal', payload->'transaksi', payload->'rekonsiliasi',
      1, v_uid
    )
    returning revision into v_baru;
  end if;

  insert into public.admin_sync_log (aksi, ok, revision)
  values ('simpan', true, v_baru);
  return jsonb_build_object('ok', true, 'revision', v_baru);
end;
$$;

revoke all on function public.admin_simpan_data(jsonb, bigint) from public;
grant execute on function public.admin_simpan_data(jsonb, bigint) to authenticated;

-- --- G. Migrasi publish_laporan & arsipkan_periode ke Supabase Auth ----------
-- Signature lama (payload, passcode) DIHAPUS — passcode tidak lagi menjadi
-- jalur autentikasi RPC manapun. Versi baru (payload) mewajibkan JWT
-- authenticated (auth.uid() not null). Rate limit kini per-actor.

drop function if exists public.publish_laporan(jsonb, text);
drop function if exists public.arsipkan_periode(jsonb, text);

create or replace function public.publish_laporan(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_alasan text;
  v_actor text := private.actor_key();
  v_periode text;
begin
  if auth.uid() is null then
    perform private.tulis_log('publish_laporan',
      case when jsonb_typeof(payload) = 'object' then payload->>'periode' end,
      false, 'auth_ditolak', v_actor);
    return jsonb_build_object('ok', false, 'error', 'auth_ditolak');
  end if;

  if not private.catat_rate_limit('publish_laporan', 10, 600) then
    perform private.tulis_log('publish_laporan', null, false, 'rate_limit', v_actor);
    return jsonb_build_object('ok', false, 'error', 'rate_limit');
  end if;

  v_alasan := private.validasi_paket(payload);
  if v_alasan is not null then
    perform private.tulis_log('publish_laporan',
      case when jsonb_typeof(payload) = 'object' then payload->>'periode' end,
      false, v_alasan, v_actor);
    return jsonb_build_object('ok', false, 'error', v_alasan);
  end if;

  v_periode := payload->>'periode';

  insert into public.laporan_terbit (periode, payload)
  values (v_periode, payload)
  on conflict (periode) do update
    set payload = excluded.payload,
        terbit_at = now();

  perform private.tulis_log('publish_laporan', v_periode, true, null, v_actor);
  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.arsipkan_periode(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_alasan text;
  v_actor text := private.actor_key();
  v_periode text;
begin
  if auth.uid() is null then
    perform private.tulis_log('arsipkan_periode',
      case when jsonb_typeof(payload) = 'object' then payload->>'periode' end,
      false, 'auth_ditolak', v_actor);
    return jsonb_build_object('ok', false, 'error', 'auth_ditolak');
  end if;

  if not private.catat_rate_limit('arsipkan_periode', 10, 600) then
    perform private.tulis_log('arsipkan_periode', null, false, 'rate_limit', v_actor);
    return jsonb_build_object('ok', false, 'error', 'rate_limit');
  end if;

  v_alasan := private.validasi_paket(payload);
  if v_alasan is not null then
    perform private.tulis_log('arsipkan_periode',
      case when jsonb_typeof(payload) = 'object' then payload->>'periode' end,
      false, v_alasan, v_actor);
    return jsonb_build_object('ok', false, 'error', v_alasan);
  end if;

  v_periode := payload->>'periode';

  insert into public.arsip_log (periode, payload, ip_hash, actor)
  values (v_periode, payload, v_actor, auth.uid());

  insert into public.riwayat_laporan (periode, payload)
  values (v_periode, payload)
  on conflict (periode) do update
    set payload = excluded.payload,
        diarsip_at = now();

  perform private.tulis_log('arsipkan_periode', v_periode, true, null, v_actor);
  return jsonb_build_object('ok', true, 'periode', v_periode);
end;
$$;

revoke all on function public.publish_laporan(jsonb) from public;
grant execute on function public.publish_laporan(jsonb) to authenticated;
revoke all on function public.arsipkan_periode(jsonb) from public;
grant execute on function public.arsipkan_periode(jsonb) to authenticated;

-- --- H. Kunci helper internal (ulangi revoke agar idempotent) -----------------
revoke all on function private.actor_key() from public;
revoke all on function private.actor_key() from anon, authenticated;
revoke all on function private.validasi_data_admin(jsonb) from public;
revoke all on function private.validasi_data_admin(jsonb) from anon, authenticated;
revoke all on function private.ip_hash_request() from public;
revoke all on function private.ip_hash_request() from anon, authenticated;
revoke all on function private.catat_rate_limit(text, integer, integer) from public;
revoke all on function private.catat_rate_limit(text, integer, integer) from anon, authenticated;
revoke all on function private.tulis_log(text, text, boolean, text, text) from public;
revoke all on function private.tulis_log(text, text, boolean, text, text) from anon, authenticated;
revoke all on function private.angka_jsonb(jsonb) from public;
revoke all on function private.angka_jsonb(jsonb) from anon, authenticated;
revoke all on function private.kunci_payload(jsonb) from public;
revoke all on function private.kunci_payload(jsonb) from anon, authenticated;
revoke all on function private.validasi_paket(jsonb) from public;
revoke all on function private.validasi_paket(jsonb) from anon, authenticated;
revoke all on function private.pgc_crypt(text, text) from public;
revoke all on function private.pgc_crypt(text, text) from anon, authenticated;
revoke all on function private.pgc_digest(text, text) from public;
revoke all on function private.pgc_digest(text, text) from anon, authenticated;
