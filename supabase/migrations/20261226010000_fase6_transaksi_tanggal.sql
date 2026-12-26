-- Fase 6 — Mengizinkan field opsional `tanggal` pada tiap item transaksi
-- Jalankan di Supabase Dashboard → SQL Editor SETELAH Fase 5 live
-- (20261226000000_fase5_admin_data_periode.sql). Idempotent: aman dijalankan berulang.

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
    'id', 'tipe', 'grup', 'kategori', 'nominal', 'keterangan', 'nama', 'tanggal',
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

  -- transaksi: tiap item wajib id/tipe/grup/kategori/nominal valid; tanggal opsional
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
       or (v_item ? 'nama' and jsonb_typeof(v_item->'nama') is distinct from 'string')
       or (v_item ? 'tanggal' and (
             jsonb_typeof(v_item->'tanggal') is distinct from 'string'
             or (v_item->>'tanggal' <> '' and v_item->>'tanggal' !~ '^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$')
           )) then
      return 'payload_tidak_valid';
    end if;
  end loop;

  return null;
end;
$$;

revoke all on function private.validasi_data_admin(jsonb) from public;
revoke all on function private.validasi_data_admin(jsonb) from anon, authenticated;
