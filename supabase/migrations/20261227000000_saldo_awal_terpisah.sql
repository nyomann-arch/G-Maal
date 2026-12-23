-- Pisahkan saldo awal operasional dari pemasukan pada paket publik.
-- Payload lama tetap diterima dengan invariant sebelumnya.
create or replace function private.validasi_paket(p_payload jsonb)
returns text
language plpgsql
stable
set search_path = ''
as $$
declare
  v_allowed text[] := array[
    'app', 'versi', 'periode', 'labelPeriode', 'kpi',
    'saldoOperasional', 'saldoAwalOperasional', 'totalPemasukan', 'totalPengeluaran',
    'rincian', 'pemasukan', 'pengeluaran', 'kode', 'nama', 'grup', 'nominal',
    'danaAmanah', 'zakatMaal', 'zakatFisik', 'zakatRekening', 'itikaf',
    'kajianSpesial', 'total', 'kebutuhanTalanganRenovasi'
  ];
  v_r record;
  v_sm numeric;
  v_sa numeric;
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

  if coalesce(p_payload->>'periode', '') !~ '^\d{4}-(0[1-9]|1[0-2])$'
     or p_payload->>'periode' < '2020-01'
     or p_payload->>'periode' > to_char(date_trunc('month', now()) + interval '1 month', 'YYYY-MM') then
    return 'periode_tidak_valid';
  end if;

  for v_r in select private.kunci_payload(p_payload) as kunci loop
    if not (v_r.kunci = any (v_allowed)) then
      return 'payload_key_terlarang';
    end if;
  end loop;

  if jsonb_typeof(p_payload->'kpi') is distinct from 'object' then
    return 'payload_tidak_valid';
  end if;
  v_sm := private.angka_jsonb(p_payload->'kpi'->'saldoOperasional');
  v_tm := private.angka_jsonb(p_payload->'kpi'->'totalPemasukan');
  v_tp := private.angka_jsonb(p_payload->'kpi'->'totalPengeluaran');
  if v_sm is null or v_tm is null or v_tp is null then
    return 'payload_tidak_valid';
  end if;
  if (p_payload->'kpi') ? 'saldoAwalOperasional' then
    v_sa := private.angka_jsonb(p_payload->'kpi'->'saldoAwalOperasional');
    if v_sa is null then
      return 'payload_tidak_valid';
    end if;
    if abs(v_sm - (v_sa + v_tm - v_tp)) > 1 then
      return 'invariant_gagal';
    end if;
  elsif abs(v_sm - (v_tm - v_tp)) > 1 then
    return 'invariant_gagal';
  end if;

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
  end loop;

  if jsonb_typeof(p_payload->'danaAmanah') is distinct from 'object' then
    return 'payload_tidak_valid';
  end if;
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
