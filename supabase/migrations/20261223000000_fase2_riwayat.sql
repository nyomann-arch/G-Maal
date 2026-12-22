-- Fase 2 Roadmap Supabase — Arsip riwayat periode (docs/04-roadmap-supabase.md)
-- Jalankan di Supabase Dashboard → SQL Editor SETELAH migrasi Fase 1
-- (20261222000000_fase1_laporan_terbit.sql) karena memakai app_config + pgcrypto.
--
-- Mengarsipkan satu snapshot paket publik (buatPaketPublik — SUDAH tersanitasi)
-- per periode saat Admin menekan "Tutup Buku". Arsip dapat dibuka publik lewat
-- route /p/<periode> (mis. /p/2026-06).

-- Tabel arsip: SATU baris per periode (periode unik, upsert saat tutup buku
-- diulang). Kolom `payload` identik dengan laporan_terbit.payload.
create table if not exists public.riwayat_laporan (
  id uuid primary key default gen_random_uuid(),
  periode text not null unique,
  payload jsonb not null,
  diarsip_at timestamptz not null default now()
);

alter table public.riwayat_laporan enable row level security;

-- Publik (anon) boleh membaca arsip; tidak boleh menulis langsung.
drop policy if exists "anon baca riwayat laporan" on public.riwayat_laporan;
create policy "anon baca riwayat laporan"
  on public.riwayat_laporan
  for select
  to anon
  using (true);

grant select on public.riwayat_laporan to anon;

-- RPC arsip: verifikasi passcode terhadap hash bcrypt di app_config (sama
-- seperti publish_laporan Fase 1), lalu UPSERT per periode — tutup buku yang
-- diulang untuk periode yang sama memperbarui snapshot, bukan menduplikasi.
create or replace function public.arsipkan_periode(payload jsonb, passcode text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  hash_tersimpan text;
  periode_baru text;
begin
  if payload is null
     or payload->>'app' is distinct from 'g-maal'
     or coalesce(payload->>'periode', '') !~ '^\d{4}-\d{2}$' then
    return jsonb_build_object('ok', false, 'error', 'payload_tidak_valid');
  end if;

  select value into hash_tersimpan
  from public.app_config
  where key = 'admin_passcode_hash';

  if hash_tersimpan is null or crypt(passcode, hash_tersimpan) <> hash_tersimpan then
    return jsonb_build_object('ok', false, 'error', 'passcode_salah');
  end if;

  periode_baru := payload->>'periode';

  insert into public.riwayat_laporan (periode, payload)
  values (periode_baru, payload)
  on conflict (periode) do update
    set payload = excluded.payload,
        diarsip_at = now();

  return jsonb_build_object('ok', true, 'periode', periode_baru);
end;
$$;

revoke all on function public.arsipkan_periode(jsonb, text) from public;
grant execute on function public.arsipkan_periode(jsonb, text) to anon, authenticated;
