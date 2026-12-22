-- Fase 1 Roadmap Supabase — Publikasi laporan otomatis (docs/04-roadmap-supabase.md)
-- Jalankan di Supabase Dashboard → SQL Editor.
--
-- Setelah migrasi, daftarkan hash passcode admin SEKALI (ganti GANTI_PASSCODE
-- dengan nilai VITE_ADMIN_PASSCODE yang sama dengan yang di-bake ke frontend):
--
--   insert into public.app_config (key, value)
--   values ('admin_passcode_hash', crypt('GANTI_PASSCODE', gen_salt('bf')))
--   on conflict (key) do update set value = excluded.value;

create extension if not exists pgcrypto;

-- Tabel laporan terbit: satu baris per publikasi. Kolom `payload` adalah hasil
-- buatPaketPublik() di frontend — SUDAH tersanitasi (tanpa transaksi mentah,
-- nama kafalah, kas fisik, saldo BSI, selisih Check & Balance).
create table if not exists public.laporan_terbit (
  id uuid primary key default gen_random_uuid(),
  periode text,
  payload jsonb not null,
  terbit_at timestamptz not null default now()
);

alter table public.laporan_terbit enable row level security;

-- Publik (anon) boleh membaca laporan terbit; tidak boleh menulis.
-- drop policy if exists agar migrasi idempotent (aman dijalankan berulang).
drop policy if exists "anon baca laporan terbit" on public.laporan_terbit;
create policy "anon baca laporan terbit"
  on public.laporan_terbit
  for select
  to anon
  using (true);

grant select on public.laporan_terbit to anon;

-- Konfigurasi rahasia server-side. RLS aktif TANPA policy → tidak ada akses
-- sama sekali untuk anon/authenticated; hanya bisa dibaca lewat fungsi
-- security definer di bawah (owner = postgres, bypass RLS).
create table if not exists public.app_config (
  key text primary key,
  value text not null
);

alter table public.app_config enable row level security;

-- RPC publikasi: verifikasi passcode terhadap hash bcrypt (pgcrypto), lalu
-- menyimpan payload tersanitasi. Mengembalikan jsonb { ok, error? }.
create or replace function public.publish_laporan(payload jsonb, passcode text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  hash_tersimpan text;
begin
  if payload is null or payload->>'app' is distinct from 'g-maal' then
    return jsonb_build_object('ok', false, 'error', 'payload_tidak_valid');
  end if;

  select value into hash_tersimpan
  from public.app_config
  where key = 'admin_passcode_hash';

  if hash_tersimpan is null or crypt(passcode, hash_tersimpan) <> hash_tersimpan then
    return jsonb_build_object('ok', false, 'error', 'passcode_salah');
  end if;

  insert into public.laporan_terbit (periode, payload)
  values (payload->>'periode', payload);

  return jsonb_build_object('ok', true);
end;
$$;

-- Hanya anon/authenticated yang boleh memanggil; bukan PUBLIC.
revoke all on function public.publish_laporan(jsonb, text) from public;
grant execute on function public.publish_laporan(jsonb, text) to anon, authenticated;
