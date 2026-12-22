// supabase.js — integrasi Supabase Fase 1 (publikasi laporan terbit).
// Docs: docs/04-roadmap-supabase.md. Menggunakan fetch langsung ke PostgREST —
// tanpa dependency @supabase/supabase-js. Hanya anon key yang dipakai di
// client; RLS + RPC security definer menjaga data (docs/04 §Catatan keamanan).
//
// Env (opsional — fitur nonaktif & fallback aman bila belum diisi):
//   VITE_SUPABASE_URL      — https://<project>.supabase.co
//   VITE_SUPABASE_ANON_KEY — anon public key

import { passcodeAdmin } from './passcode.js';

// Normalisasi trailing slash agar env "...supabase.co/" tidak menghasilkan "//rest/v1".
const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/+$/, '');
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

export function supabaseTerkonfigurasi() {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

function headers() {
  return {
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    'Content-Type': 'application/json',
  };
}

// publikasikanLaporan(paket) — kirim paket publik (sudah tersanitasi oleh
// buatPaketPublik) ke RPC publish_laporan. Mengembalikan { ok, error? }.
export async function publikasikanLaporan(paket) {
  if (!supabaseTerkonfigurasi()) return { ok: false, error: 'belum_dikonfigurasi' };
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/publish_laporan`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ payload: paket, passcode: passcodeAdmin() }),
    });
    if (!res.ok) return { ok: false, error: `http_${res.status}` };
    const hasil = await res.json();
    return hasil && typeof hasil === 'object' ? hasil : { ok: false, error: 'respons_tidak_valid' };
  } catch {
    return { ok: false, error: 'jaringan' };
  }
}

// ambilLaporanTerbit() — ambil payload laporan paling baru dari tabel
// laporan_terbit (anon read via RLS). Mengembalikan paket atau null.
export async function ambilLaporanTerbit() {
  if (!supabaseTerkonfigurasi()) return null;
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/laporan_terbit?select=payload,terbit_at&order=terbit_at.desc&limit=1`,
      { headers: headers() },
    );
    if (!res.ok) return null;
    const rows = await res.json();
    const paket = Array.isArray(rows) ? rows[0]?.payload : null;
    if (!paket || paket.app !== 'g-maal') return null;
    return paket;
  } catch {
    return null;
  }
}
