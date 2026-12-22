// supabase.js — integrasi Supabase Fase 1 (publikasi laporan terbit) &
// Fase 2 (arsip riwayat periode). Docs: docs/04-roadmap-supabase.md.
// Menggunakan fetch langsung ke PostgREST — tanpa dependency
// @supabase/supabase-js. Hanya anon key yang dipakai di client; RLS + RPC
// security definer menjaga data (docs/04 §Catatan keamanan).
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

// getRest(path) — GET ke PostgREST; mengembalikan array rows atau null.
async function getRest(path) {
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { headers: headers() });
    if (!res.ok) return null;
    const rows = await res.json();
    return Array.isArray(rows) ? rows : null;
  } catch {
    return null;
  }
}

// paketDariRows(rows) — ambil payload pertama yang valid (app === 'g-maal').
function paketDariRows(rows) {
  const paket = rows?.[0]?.payload;
  return paket && paket.app === 'g-maal' ? paket : null;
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
  const rows = await getRest('laporan_terbit?select=payload,terbit_at&order=terbit_at.desc&limit=1');
  return paketDariRows(rows);
}

// arsipkanPeriode(paket) — Fase 2: upsert snapshot paket publik (sudah
// tersanitasi) ke tabel riwayat_laporan per periode via RPC arsipkan_periode.
// Mengembalikan { ok, error?, periode? }.
export async function arsipkanPeriode(paket) {
  if (!supabaseTerkonfigurasi()) return { ok: false, error: 'belum_dikonfigurasi' };
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/arsipkan_periode`, {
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

// ambilPaketPeriode(periode) — Fase 2: ambil paket publik untuk satu periode
// (format 'YYYY-MM') dari arsip riwayat_laporan; fallback ke laporan_terbit
// terbaru untuk periode yang sama (periode berjalan yang sudah dipublikasikan
// tetapi belum tutup buku). Kedua request dikirim paralel — latensi total
// = request terlama, bukan jumlah keduanya. Mengembalikan paket atau null.
export async function ambilPaketPeriode(periode) {
  if (!supabaseTerkonfigurasi() || !/^\d{4}-\d{2}$/.test(periode ?? '')) return null;
  const per = encodeURIComponent(periode);
  const [rowsRiwayat, rowsTerbit] = await Promise.all([
    getRest(`riwayat_laporan?periode=eq.${per}&select=payload&limit=1`),
    getRest(`laporan_terbit?periode=eq.${per}&select=payload,terbit_at&order=terbit_at.desc&limit=1`),
  ]);
  return paketDariRows(rowsRiwayat) ?? paketDariRows(rowsTerbit);
}
