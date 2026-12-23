-- Fase 3 — Hardening Fase 1–2 (docs/04-roadmap-supabase.md §Fase 3)
-- Jalankan di Supabase Dashboard → SQL Editor SETELAH migrasi Fase 1 & 2.
-- Idempotent: aman dijalankan berulang.
--
-- Yang ditambal:
--  A. Validasi payload di SERVER (private.validasi_paket): whitelist key
--     rekursif + invariant numerik + batas ukuran + format/kewajaran periode.
--     Sebelumnya sanitasi 100% di frontend (buatPaketPublik) — RPC hanya cek
--     payload->>'app', sehingga passcode yang bocor bisa mengirim data mentah.
--  B. Rate limit per-IP di dalam RPC (private.catat_rate_limit, atomic upsert)
--     — menutup brute-force passcode & spam publish/arsip.
--  C. Dedup publish_laporan per periode (dulu insert baris baru tiap call →
--     spam rows & storage growth).
--  D. Arsip berjejak: setiap arsipkan_periode sukses dicatat penuh ke
--     public.arsip_log (append-only) — overwrite histori tidak lagi tanpa jejak.
--  E. Audit public.publish_log untuk SEMUA percobaan (sukses & gagal).
--  F. search_path = '' + qualifier schema di semua fungsi; fix bypass
--     passcode NULL (crypt(NULL,...) = NULL → kondisi `<>` lama bernilai NULL
--     → IF lolos → passcode null diterima!). Kini dipakai `is distinct from`.
--
-- BATASAN YANG DISADARI: passcode tetap dikirim dari client (di-bake ke
-- bundle) → verifikasi bcrypt di sini hanya obfuscation. Fase 3 membatasi
-- DAMPAK kebocoran passcode, bukan mencegahnya. Penutup penuh = Supabase
-- Auth (Fase 4).
--
-- Item Fase 3 yang SENGAJA tidak diimplementasi di file ini:
--  - #10 view laporan_terbit_terbaru: tabel tetap perlu anon-select untuk
--    fallback per-periode (ambilPaketPeriode); setelah dedup (#C) jumlah
--    baris terbatas per periode sehingga risiko scraping sudah kecil.
--  - #12 passcode terpisah publish vs admin: butuh env var kedua di client —
--    ditunda, nilai tambahnya kecil selama passcode tetap publik.
--  - #5 pre-request pgrst.db_pre_request: opsional, konfigurasi di luar
--    migrasi. Rate limit di dalam RPC (#B) sudah menutup brute-force per-IP.
--  - #13 rotasi passcode: tambahkan baris baru di app_config manual
--    (crypt('BARU', gen_salt('bf'))) — prosedur sama seperti Fase 1.
--  - #16 alert & #18 checklist dashboard: langkah manual, lihat docs/04.

create extension if not exists pgcrypto with schema extensions;

-- Schema private: tidak terekspos PostgREST (di luar db-schemas), hanya
-- diakses fungsi security definer milik postgres.
create schema if not exists private;
revoke all on schema private from public;
revoke all on schema private from anon, authenticated;

-- --- Wrapper pgcrypto -------------------------------------------------------
-- pgcrypto bisa terinstall di schema berbeda antar project (public/extensions).
-- Wrapper di private menyembunyikan letak schema aslinya agar fungsi RPC bisa
-- memakai search_path = '' dengan aman.
do $mig$
declare
  v_ext_schema text;
begin
  select n.nspname into v_ext_schema
    from pg_extension e
    join pg_namespace n on n.oid = e.extnamespace
   where e.extname = 'pgcrypto';

  if v_ext_schema is null then
    raise exception 'pgcrypto tidak ditemukan — jalankan migrasi Fase 1 dulu';
  end if;

  execute format(
    'create or replace function private.pgc_crypt(p_pass text, p_salt text)
       returns text language sql stable strict set search_path = ''''
     as %L',
    'select ' || v_ext_schema || '.crypt($1, $2)'
  );

  execute format(
    'create or replace function private.pgc_digest(p_data text, p_algo text)
       returns bytea language sql stable strict set search_path = ''''
     as %L',
    'select ' || v_ext_schema || '.digest($1, $2)'
  );
end
$mig$;

-- --- Tabel internal ---------------------------------------------------------

-- Rate limit per (ip_hash, aksi, window). ip disimpan sebagai hash sha256 —
-- tidak menyimpan IP mentah.
create table if not exists private.rate_limits (
  ip_hash text not null,
  aksi text not null,
  window_start timestamptz not null,
  hits integer not null default 0,
  primary key (ip_hash, aksi, window_start)
);

-- Audit semua pemanggilan RPC (sukses & gagal). RLS tanpa policy + revoke
-- grant → tidak bisa dibaca anon; hanya bisa ditulis lewat security definer.
create table if not exists public.publish_log (
  id uuid primary key default gen_random_uuid(),
  aksi text not null,
  periode text,
  ok boolean not null,
  alasan text,
  ip_hash text,
  dibuat_at timestamptz not null default now()
);

alter table public.publish_log enable row level security;
revoke all on public.publish_log from anon, authenticated;

-- Arsip append-only: snapshot payload SETIAP arsipkan_periode sukses.
-- riwayat_laporan tetap menyimpan versi terbaru per periode; tabel ini
-- menjaga histori penuh sehingga overwrite tidak menghapus jejak.
create table if not exists public.arsip_log (
  id uuid primary key default gen_random_uuid(),
  periode text not null,
  payload jsonb not null,
  ip_hash text,
  dibuat_at timestamptz not null default now()
);

alter table public.arsip_log enable row level security;
revoke all on public.arsip_log from anon, authenticated;

-- --- Helper functions (semua di schema private, invoker) --------------------

-- ip_hash_request() — hash sha256 dari IP client (x-forwarded-for, hop pertama).
-- Di luar konteks PostgREST (mis. SQL Editor) bernilai hash dari 'unknown'.
create or replace function private.ip_hash_request()
returns text
language plpgsql
stable
set search_path = ''
as $$
declare
  headers_json jsonb;
  xff text;
begin
  begin
    headers_json := nullif(current_setting('request.headers', true), '')::jsonb;
  exception when others then
    headers_json := null;
  end;

  xff := split_part(coalesce(headers_json ->> 'x-forwarded-for', ''), ',', 1);
  xff := btrim(xff);
  if xff = '' then
    xff := 'unknown';
  end if;

  return encode(private.pgc_digest(xff, 'sha256'), 'hex');
end;
$$;

-- catat_rate_limit(aksi, maks, window_detik) — atomic upsert counter per
-- window waktu (race-safe: INSERT ... ON CONFLICT DO UPDATE ... RETURNING
-- dalam satu statement). Mengembalikan true bila masih dalam kuota.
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
  v_ip text := private.ip_hash_request();
  v_window timestamptz :=
    to_timestamp(floor(extract(epoch from now()) / p_window_detik) * p_window_detik);
  v_hits integer;
begin
  insert into private.rate_limits (ip_hash, aksi, window_start, hits)
  values (v_ip, p_aksi, v_window, 1)
  on conflict (ip_hash, aksi, window_start)
  do update set hits = private.rate_limits.hits + 1
  returning hits into v_hits;

  -- bersih-bersih probabilistik ~2% per panggilan: buang window > 1 hari
  if random() < 0.02 then
    delete from private.rate_limits
    where window_start < now() - interval '1 day';
  end if;

  return v_hits <= p_maks;
end;
$$;

-- tulis_log(aksi, periode, ok, alasan, ip_hash) — insert audit.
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
  insert into public.publish_log (aksi, periode, ok, alasan, ip_hash)
  values (p_aksi, p_periode, p_ok, p_alasan, p_ip_hash);
end;
$$;

-- angka_jsonb(j) — numeric value bila j bertipe JSON number, else NULL.
create or replace function private.angka_jsonb(j jsonb)
returns numeric
language plpgsql
immutable
set search_path = ''
as $$
begin
  if j is null or jsonb_typeof(j) <> 'number' then
    return null;
  end if;
  return (j #>> '{}')::numeric;
end;
$$;

-- kunci_payload(j) — semua key object pada semua level (rekursif,
-- array ikut dibuka). Dipakai whitelist validator.
create or replace function private.kunci_payload(j jsonb)
returns setof text
language plpgsql
stable
set search_path = ''
as $$
declare
  t jsonb;
  stack jsonb[] := array[j];
  r record;
begin
  while coalesce(array_length(stack, 1), 0) > 0 loop
    t := stack[array_length(stack, 1)];
    stack := stack[1 : array_length(stack, 1) - 1];

    if jsonb_typeof(t) = 'object' then
      for r in select * from jsonb_each(t) loop
        return next r.key;
        stack := stack || r.value;
      end loop;
    elsif jsonb_typeof(t) = 'array' then
      for r in select * from jsonb_array_elements(t) loop
        stack := stack || r.value;
      end loop;
    end if;
  end loop;
end;
$$;

-- validasi_paket(payload) — kembalikan NULL bila valid, else kode error.
-- Cermin persis struktur keluaran buatPaketPublik() di frontend; key di luar
-- whitelist ditolak di SEMUA level (transaksi, saldoBsi, kasFisik, dll).
create or replace function private.validasi_paket(p_payload jsonb)
returns text
language plpgsql
stable
set search_path = ''
as $$
declare
  v_allowed text[] := array[
    'app', 'versi', 'periode', 'labelPeriode', 'kpi',
    'saldoOperasional', 'totalPemasukan', 'totalPengeluaran',
    'rincian', 'pemasukan', 'pengeluaran', 'kode', 'nama', 'grup', 'nominal',
    'danaAmanah', 'zakatMaal', 'zakatFisik', 'zakatRekening', 'itikaf',
    'kajianSpesial', 'total', 'kebutuhanTalanganRenovasi'
  ];
  v_r record;
  v_sm numeric;
  v_tm numeric;
  v_tp numeric;
  v_nom numeric;
  v_zf numeric;
  v_zr numeric;
  v_it numeric;
  v_ks numeric;
  v_da_total numeric;
  v_sisa numeric;
begin
  if p_payload is null or jsonb_typeof(p_payload) <> 'object' then
    return 'payload_tidak_valid';
  end if;
  if octet_length(p_payload::text) > 65536 then
    return 'payload_terlalu_besar';
  end if;
  if p_payload->>'app' is distinct from 'g-maal' then
    return 'payload_tidak_valid';
  end if;
  if jsonb_typeof(p_payload->'versi') is distinct from 'string'
     or jsonb_typeof(p_payload->'labelPeriode') is distinct from 'string' then
    return 'payload_tidak_valid';
  end if;

  -- periode: format YYYY-MM (bulan 01-12), tidak sebelum 2020-01, dan tidak
  -- lebih dari 1 bulan ke depan.
  if coalesce(p_payload->>'periode', '') !~ '^\d{4}-(0[1-9]|1[0-2])$'
     or p_payload->>'periode' < '2020-01'
     or p_payload->>'periode' > to_char(date_trunc('month', now()) + interval '1 month', 'YYYY-MM') then
    return 'periode_tidak_valid';
  end if;

  -- whitelist key rekursif: setiap key harus ada di v_allowed.
  for v_r in select private.kunci_payload(p_payload) as kunci loop
    if not (v_r.kunci = any (v_allowed)) then
      return 'payload_key_terlarang';
    end if;
  end loop;

  -- KPI: tiga field numerik + invariant saldoOperasional = masuk - keluar.
  if jsonb_typeof(p_payload->'kpi') is distinct from 'object' then
    return 'payload_tidak_valid';
  end if;
  v_sm := private.angka_jsonb(p_payload->'kpi'->'saldoOperasional');
  v_tm := private.angka_jsonb(p_payload->'kpi'->'totalPemasukan');
  v_tp := private.angka_jsonb(p_payload->'kpi'->'totalPengeluaran');
  if v_sm is null or v_tm is null or v_tp is null then
    return 'payload_tidak_valid';
  end if;
  if abs(v_sm - (v_tm - v_tp)) > 1 then
    return 'invariant_gagal';
  end if;

  -- rincian: kedua array wajib ada; tiap elemen objek dengan
  -- kode/nama/grup string dan nominal numerik dalam batas wajar.
  if jsonb_typeof(p_payload->'rincian') is distinct from 'object'
     or jsonb_typeof(p_payload->'rincian'->'pemasukan') is distinct from 'array'
     or jsonb_typeof(p_payload->'rincian'->'pengeluaran') is distinct from 'array' then
    return 'payload_tidak_valid';
  end if;

  for v_r in
    select e.value
      from jsonb_array_elements(p_payload->'rincian'->'pemasukan') e
    union all
    select e.value
      from jsonb_array_elements(p_payload->'rincian'->'pengeluaran') e
  loop
    v_nom := private.angka_jsonb(v_r.value->'nominal');
    if jsonb_typeof(v_r.value) is distinct from 'object'
       or v_nom is null
       or abs(v_nom) > 1000000000000000
       or jsonb_typeof(v_r.value->'kode') is distinct from 'string'
       or jsonb_typeof(v_r.value->'nama') is distinct from 'string'
       or jsonb_typeof(v_r.value->'grup') is distinct from 'string' then
      return 'payload_tidak_valid';
    end if;
  END LOOP;

  -- danaAmanah: lima komponen numerik + invariant total = jumlah 4 komponen
  -- (zakatMaal adalah turunan fisik+rekening, bukan komponen terpisah).
  if jsonb_typeof(p_payload->'danaAmanah') is distinct from 'object' then
    return 'payload_tidak_valid';
  END IF;
  v_zf := private.angka_jsonb(p_payload->'danaAmanah'->'zakatFisik');
  v_zr := private.angka_jsonb(p_payload->'danaAmanah'->'zakatRekening');
  v_it := private.angka_jsonb(p_payload->'danaAmanah'->'itikaf');
  v_ks := private.angka_jsonb(p_payload->'danaAmanah'->'kajianSpesial');
  v_da_total := private.angka_jsonb(p_payload->'danaAmanah'->'total');
  v_sisa := private.angka_jsonb(p_payload->'kebutuhanTalanganRenovasi');
  if v_zf is null or v_zr is null or v_it is null or v_ks is null
     or v_da_total is null or v_sisa is null then
    return 'payload_tidak_valid';
  end if;
  if abs(v_da_total - (v_zf + v_zr + v_it + v_ks)) > 1 then
    return 'invariant_gagal';
  end if;

  return null;
end;
$$;

-- --- Dedup laporan_terbit per periode (Fase 3 #C) ---------------------------
-- Hapus baris lama per periode (sisakan terbit_at terbaru), lalu unique
-- constraint agar on conflict di publish_laporan bekerja.
delete from public.laporan_terbit a
using public.laporan_terbit b
where a.periode is not null
  and a.periode = b.periode
  and (a.terbit_at < b.terbit_at
       or (a.terbit_at = b.terbit_at and a.ctid < b.ctid));

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'laporan_terbit_periode_key'
  ) then
    alter table public.laporan_terbit
      add constraint laporan_terbit_periode_key unique (periode);
  end if;
end
$$;

-- --- RPC publish_laporan (ditulis ulang) ------------------------------------
create or replace function public.publish_laporan(payload jsonb, passcode text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  hash_tersimpan text;
  v_periode text;
  v_alasan text;
  v_ip text := private.ip_hash_request();
begin
  -- rate limit: 10 panggilan / 10 menit per IP (termasuk yang gagal).
  if not private.catat_rate_limit('publish_laporan', 10, 600) then
    perform private.tulis_log('publish_laporan', null, false, 'rate_limit', v_ip);
    return jsonb_build_object('ok', false, 'error', 'rate_limit');
  end if;

  v_alasan := private.validasi_paket(payload);
  if v_alasan is not null then
    perform private.tulis_log('publish_laporan',
      case when jsonb_typeof(payload) = 'object' then payload->>'periode' end,
      false, v_alasan, v_ip);
    return jsonb_build_object('ok', false, 'error', v_alasan);
  end if;

  select value into hash_tersimpan
  from public.app_config
  where key = 'admin_passcode_hash';

  -- `is distinct from` (bukan `<>`) agar passcode NULL ikut ditolak —
  -- crypt(NULL, ...) = NULL dan NULL <> hash bernilai NULL (bukan true).
  if hash_tersimpan is null
     or passcode is null
     or private.pgc_crypt(passcode, hash_tersimpan) is distinct from hash_tersimpan then
    perform private.tulis_log('publish_laporan', payload->>'periode', false, 'passcode_salah', v_ip);
    return jsonb_build_object('ok', false, 'error', 'passcode_salah');
  end if;

  v_periode := payload->>'periode';

  -- upsert per periode: publikasi ulang periode yang sama memperbarui
  -- snapshot, bukan menumpuk baris baru.
  insert into public.laporan_terbit (periode, payload)
  values (v_periode, payload)
  on conflict (periode) do update
    set payload = excluded.payload,
        terbit_at = now();

  perform private.tulis_log('publish_laporan', v_periode, true, null, v_ip);
  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.publish_laporan(jsonb, text) from public;
grant execute on function public.publish_laporan(jsonb, text) to anon, authenticated;

-- --- RPC arsipkan_periode (ditulis ulang) -----------------------------------
create or replace function public.arsipkan_periode(payload jsonb, passcode text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  hash_tersimpan text;
  v_periode text;
  v_alasan text;
  v_ip text := private.ip_hash_request();
begin
  if not private.catat_rate_limit('arsipkan_periode', 10, 600) then
    perform private.tulis_log('arsipkan_periode', null, false, 'rate_limit', v_ip);
    return jsonb_build_object('ok', false, 'error', 'rate_limit');
  end if;

  v_alasan := private.validasi_paket(payload);
  if v_alasan is not null then
    perform private.tulis_log('arsipkan_periode',
      case when jsonb_typeof(payload) = 'object' then payload->>'periode' end,
      false, v_alasan, v_ip);
    return jsonb_build_object('ok', false, 'error', v_alasan);
  end if;

  select value into hash_tersimpan
  from public.app_config
  where key = 'admin_passcode_hash';

  if hash_tersimpan is null
     or passcode is null
     or private.pgc_crypt(passcode, hash_tersimpan) is distinct from hash_tersimpan then
    perform private.tulis_log('arsipkan_periode', payload->>'periode', false, 'passcode_salah', v_ip);
    return jsonb_build_object('ok', false, 'error', 'passcode_salah');
  end if;

  v_periode := payload->>'periode';

  -- arsip_log append-only: snapshot ini TETAP tersimpan walau upsert di
  -- bawah menimpa baris periode yang sama (jejak tamper-evidence).
  insert into public.arsip_log (periode, payload, ip_hash)
  values (v_periode, payload, v_ip);

  insert into public.riwayat_laporan (periode, payload)
  values (v_periode, payload)
  on conflict (periode) do update
    set payload = excluded.payload,
        diarsip_at = now();

  perform private.tulis_log('arsipkan_periode', v_periode, true, null, v_ip);
  return jsonb_build_object('ok', true, 'periode', v_periode);
end;
$$;

revoke all on function public.arsipkan_periode(jsonb, text) from public;
grant execute on function public.arsipkan_periode(jsonb, text) to anon, authenticated;

-- --- Kunci helper internal ---------------------------------------------------
-- Schema private sudah di-revoke; ini pengaman tambahan bila ada yang mencoba
-- memanggil langsung (mis. lewat RPC lain yang compromised).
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
