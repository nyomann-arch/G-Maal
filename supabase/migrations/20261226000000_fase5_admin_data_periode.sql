-- Fase 5 — Data kerja admin per periode di cloud (lintas perangkat)
-- Jalankan di Supabase Dashboard → SQL Editor SETELAH Fase 4 live
-- (20261225000000_fase4_admin_data.sql). Idempotent: aman dijalankan berulang.
--
-- Yang berubah:
--  A. Tabel public.admin_data_periode — menyimpan state kerja admin terpisah
--     per `periode` ('YYYY-MM' atau '' untuk belum diset), dengan `revision`
--     masing-masing untuk optimistic concurrency.
--  B. Migrasi data awal dari public.admin_data (id = 1) ke admin_data_periode.
--  C. RPC admin_ambil_periode(p_periode) & admin_simpan_periode(payload, base_revision).
--  D. admin_ambil_data() & admin_simpan_data() tetap dipertahankan sebagai pointer
--     periode terakhir yang aktif agar kompatibel dengan client sebelumnya.

-- --- A. Tabel admin_data_periode ---------------------------------------------

create table if not exists public.admin_data_periode (
  periode text primary key,
  version text not null,
  label_periode text not null,
  saldo_awal jsonb not null,
  transaksi jsonb not null,
  rekonsiliasi jsonb not null,
  revision bigint not null default 0,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users
);

alter table public.admin_data_periode enable row level security;

drop policy if exists "authenticated kelola admin_data_periode" on public.admin_data_periode;
create policy "authenticated kelola admin_data_periode"
  on public.admin_data_periode
  for all
  to authenticated
  using (true)
  with check (true);

grant select, insert, update on public.admin_data_periode to authenticated;
revoke all on public.admin_data_periode from anon;

-- --- B. Migrasi data eksisting dari admin_data (id = 1) ----------------------

insert into public.admin_data_periode (
  periode, version, label_periode, saldo_awal, transaksi,
  rekonsiliasi, revision, updated_at, updated_by
)
select
  coalesce(periode, ''), version, label_periode, saldo_awal, transaksi,
  rekonsiliasi, revision, updated_at, updated_by
from public.admin_data
where id = 1
on conflict (periode) do nothing;

-- --- C. RPC admin_ambil_periode(p_periode) -----------------------------------

create or replace function public.admin_ambil_periode(p_periode text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_periode text := coalesce(p_periode, '');
  v_row public.admin_data_periode%rowtype;
begin
  if auth.uid() is null then
    return jsonb_build_object('ok', false, 'error', 'auth_ditolak');
  end if;

  if v_periode <> ''
     and (v_periode !~ '^\d{4}-(0[1-9]|1[0-2])$'
          or v_periode < '2020-01'
          or v_periode > to_char(date_trunc('month', now()) + interval '1 month', 'YYYY-MM')) then
    return jsonb_build_object('ok', false, 'error', 'periode_tidak_valid');
  end if;

  select * into v_row from public.admin_data_periode where periode = v_periode;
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

revoke all on function public.admin_ambil_periode(text) from public;
grant execute on function public.admin_ambil_periode(text) to authenticated;

-- --- D. RPC admin_simpan_periode(payload, base_revision) ---------------------

create or replace function public.admin_simpan_periode(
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
  v_periode text;
  v_rev bigint;
  v_baru bigint;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'auth_ditolak');
  end if;

  if not private.catat_rate_limit('admin_simpan_data', 240, 600) then
    return jsonb_build_object('ok', false, 'error', 'rate_limit');
  end if;

  v_alasan := private.validasi_data_admin(payload);
  if v_alasan is not null then
    insert into public.admin_sync_log (aksi, ok, alasan, revision)
    values ('simpan_periode', false, v_alasan, base_revision);
    return jsonb_build_object('ok', false, 'error', v_alasan);
  end if;

  v_periode := coalesce(payload->>'periode', '');
  select revision into v_rev from public.admin_data_periode where periode = v_periode;

  if found then
    update public.admin_data_periode
       set version = payload->>'version',
           label_periode = payload->>'labelPeriode',
           saldo_awal = payload->'saldoAwal',
           transaksi = payload->'transaksi',
           rekonsiliasi = payload->'rekonsiliasi',
           revision = revision + 1,
           updated_at = now(),
           updated_by = v_uid
     where periode = v_periode
       and revision = base_revision
    returning revision into v_baru;

    if v_baru is null then
      insert into public.admin_sync_log (aksi, ok, alasan, revision)
      values ('simpan_periode', false, 'konflik', base_revision);
      return jsonb_build_object('ok', false, 'error', 'konflik');
    end if;
  else
    if base_revision is not null and base_revision <> 0 then
      insert into public.admin_sync_log (aksi, ok, alasan, revision)
      values ('simpan_periode', false, 'konflik', base_revision);
      return jsonb_build_object('ok', false, 'error', 'konflik');
    end if;

    insert into public.admin_data_periode (
      periode, version, label_periode, saldo_awal, transaksi,
      rekonsiliasi, revision, updated_by
    ) values (
      v_periode, payload->>'version', payload->>'labelPeriode',
      payload->'saldoAwal', payload->'transaksi', payload->'rekonsiliasi',
      1, v_uid
    )
    returning revision into v_baru;
  end if;

  -- Sinkronkan pointer periode aktif di admin_data (id = 1) agar perangkat
  -- lain yang baru login langsung membuka periode terakhir yang aktif.
  insert into public.admin_data (
    id, version, periode, label_periode, saldo_awal, transaksi,
    rekonsiliasi, revision, updated_at, updated_by
  ) values (
    1, payload->>'version', v_periode, payload->>'labelPeriode',
    payload->'saldoAwal', payload->'transaksi', payload->'rekonsiliasi',
    v_baru, now(), v_uid
  )
  on conflict (id) do update
    set version = excluded.version,
        periode = excluded.periode,
        label_periode = excluded.label_periode,
        saldo_awal = excluded.saldo_awal,
        transaksi = excluded.transaksi,
        rekonsiliasi = excluded.rekonsiliasi,
        revision = excluded.revision,
        updated_at = excluded.updated_at,
        updated_by = excluded.updated_by;

  insert into public.admin_sync_log (aksi, ok, revision)
  values ('simpan_periode', true, v_baru);
  return jsonb_build_object('ok', true, 'revision', v_baru);
end;
$$;

revoke all on function public.admin_simpan_periode(jsonb, bigint) from public;
grant execute on function public.admin_simpan_periode(jsonb, bigint) to authenticated;

-- --- E. Perbarui admin_ambil_data() agar membaca revision dari admin_data_periode

create or replace function public.admin_ambil_data()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ptr public.admin_data%rowtype;
  v_row public.admin_data_periode%rowtype;
begin
  if auth.uid() is null then
    return jsonb_build_object('ok', false, 'error', 'auth_ditolak');
  end if;

  select * into v_ptr from public.admin_data where id = 1;
  if not found then
    return jsonb_build_object('ok', true, 'ada', false, 'revision', 0);
  end if;

  select * into v_row from public.admin_data_periode where periode = coalesce(v_ptr.periode, '');
  if found then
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
  end if;

  return jsonb_build_object(
    'ok', true,
    'ada', true,
    'revision', v_ptr.revision,
    'data', jsonb_build_object(
      'version', v_ptr.version,
      'periode', v_ptr.periode,
      'labelPeriode', v_ptr.label_periode,
      'saldoAwal', v_ptr.saldo_awal,
      'transaksi', v_ptr.transaksi,
      'rekonsiliasi', v_ptr.rekonsiliasi
    )
  );
end;
$$;
