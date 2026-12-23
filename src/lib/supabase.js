// supabase.js — integrasi Supabase Fase 1–4 (docs/04-roadmap-supabase.md).
// Menggunakan fetch langsung ke PostgREST/RPC + GoTrue (supabaseAuth.js)
// — tanpa dependency @supabase/supabase-js.
//
// Env (opsional — fitur nonaktif & fallback aman bila belum diisi):
//   VITE_SUPABASE_URL      — https://<project>.supabase.co
//   VITE_SUPABASE_ANON_KEY — anon public key
//
// Fase 4: bila env terisi, SEMUA request membawa JWT Supabase Auth
// (role `authenticated`) — RPC publish/arsip/admin_data mewajibkan
// auth.uid() di server. Tanpa env, perilaku identik dengan mode lokal.

import { getAccessToken, paksaRefreshToken, statusRefreshTerakhir } from './supabaseAuth.js';

// Normalisasi trailing slash agar env "...supabase.co/" tidak menghasilkan "//rest/v1".
const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/+$/, '');
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

export function supabaseTerkonfigurasi() {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

// Timeout semua request — tanpa ini fetch bisa hang dan UI stuck di loading.
const TIMEOUT_MS = 12000;

async function headers(tokenOverride) {
  // JWT admin bila sudah login (role authenticated); anon key untuk akses
  // publik (baca laporan_terbit/riwayat_laporan).
  const token = tokenOverride !== undefined ? tokenOverride : await getAccessToken();
  return {
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${token ?? SUPABASE_ANON_KEY}`,
    'Content-Type': 'application/json',
  };
}

// kodeErrorSupabase(e) — normalisasi exception fetch → kode error stabil.
function kodeErrorSupabase(e) {
  return e?.name === 'TimeoutError' || e?.name === 'AbortError' ? 'timeout' : 'jaringan';
}

// pesanErrorSupabase(error) — petakan kode error RPC/fetch ke pesan
// Indonesia yang bisa ditampilkan ke admin.
export function pesanErrorSupabase(error) {
  switch (error) {
    case 'rate_limit':
      return 'Terlalu banyak percobaan — tunggu ±10 menit lalu coba lagi.';
    case 'passcode_salah':
      return 'Passcode admin tidak cocok dengan server.';
    case 'auth_gagal':
      return 'Email atau password salah.';
    case 'auth_ditolak':
    case 'sesi_kedaluwarsa':
      return 'Sesi berakhir — silakan masuk ulang.';
    case 'konflik':
      return 'Data di server lebih baru — menyinkronkan ulang.';
    case 'payload_tidak_valid':
    case 'payload_key_terlarang':
    case 'payload_terlalu_besar':
    case 'invariant_gagal':
    case 'periode_tidak_valid':
      return 'Data laporan ditolak server — format tidak valid.';
    case 'belum_dikonfigurasi':
      return 'Supabase belum dikonfigurasi.';
    case 'timeout':
      return 'Koneksi ke server timeout — periksa internet lalu coba lagi.';
    case 'jaringan':
      return 'Koneksi gagal — periksa internet lalu coba lagi.';
    default:
      return error?.startsWith('http_')
        ? `Server menolak permintaan (${error.slice(5)}).`
        : 'Terjadi kesalahan yang tidak dikenal.';
  }
}

// getRest(path) — GET ke PostgREST; mengembalikan array rows atau null.
async function getRest(path) {
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
      headers: await headers(),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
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

// kirimRpc(path, argumen, token) — POST ke endpoint PostgREST; satu percobaan.
async function kirimRpc(path, argumen, token) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    method: 'POST',
    headers: await headers(token),
    body: JSON.stringify(argumen),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) return { ok: false, error: `http_${res.status}`, status: res.status };
  let hasil;
  try {
    hasil = await res.json();
  } catch {
    return { ok: false, error: 'respons_tidak_valid' };
  }
  return hasil && typeof hasil === 'object'
    ? hasil
    : { ok: false, error: 'respons_tidak_valid' };
}

// panggilRpc(nama, argumen) — POST ke /rest/v1/rpc/<nama>. Bila server
// menjawab 401 (token kedaluwarsa), refresh sekali lalu retry.
// Mengembalikan { ok, ... } dari server, atau { ok:false, error } ternormalisasi.
async function panggilRpc(nama, argumen) {
  try {
    let hasil = await kirimRpc(`rpc/${nama}`, argumen);
    if (hasil.status === 401) {
      const tokenBaru = await paksaRefreshToken();
      if (tokenBaru) {
        hasil = await kirimRpc(`rpc/${nama}`, argumen, tokenBaru);
      } else {
        // Bedakan sesi dicabut vs gangguan jaringan — jangan salah
        // melaporkan 'sesi_kedaluwarsa' saat offline.
        return {
          ok: false,
          error: statusRefreshTerakhir() === 'jaringan' ? 'jaringan' : 'sesi_kedaluwarsa',
        };
      }
    }
    const { status: _status, ...rest } = hasil;
    return rest;
  } catch (e) {
    return { ok: false, error: kodeErrorSupabase(e) };
  }
}

// --- Fase 1–2: publikasi & arsip (butuh JWT admin sejak Fase 4) -------------

// publikasikanLaporan(paket) — kirim paket publik (sudah tersanitasi oleh
// buatPaketPublik) ke RPC publish_laporan. Mengembalikan { ok, error? }.
export async function publikasikanLaporan(paket) {
  if (!supabaseTerkonfigurasi()) return { ok: false, error: 'belum_dikonfigurasi' };
  return panggilRpc('publish_laporan', { payload: paket });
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
  return panggilRpc('arsipkan_periode', { payload: paket });
}

// ambilPaketPeriode(periode) — Fase 2: ambil paket publik untuk satu periode
// (format 'YYYY-MM') dari arsip riwayat_laporan; fallback ke laporan_terbit
// terbaru untuk periode yang sama (periode berjalan yang sudah dipublikasikan
// tetapi belum tutup buku). Kedua request dikirim paralel — latensi total
// = request terlama, bukan jumlah keduanya. Mengembalikan paket atau null.
export async function ambilPaketPeriode(periode) {
  if (!supabaseTerkonfigurasi() || !/^\d{4}-(0[1-9]|1[0-2])$/.test(periode ?? '')) return null;
  const per = encodeURIComponent(periode);
  const [rowsRiwayat, rowsTerbit] = await Promise.all([
    getRest(`riwayat_laporan?periode=eq.${per}&select=payload&limit=1`),
    getRest(`laporan_terbit?periode=eq.${per}&select=payload,terbit_at&order=terbit_at.desc&limit=1`),
  ]);
  return paketDariRows(rowsRiwayat) ?? paketDariRows(rowsTerbit);
}

// --- Fase 4: data kerja admin di cloud ---------------------------------------

// tarikDataAdmin() — ambil state kerja admin dari RPC admin_ambil_data.
// Mengembalikan { ok, ada, revision, data? , error? }.
export async function tarikDataAdmin() {
  if (!supabaseTerkonfigurasi()) return { ok: false, error: 'belum_dikonfigurasi' };
  return panggilRpc('admin_ambil_data', {});
}

// simpanDataAdmin(data, baseRevision) — upsert seluruh state kerja admin via
// RPC admin_simpan_data dengan optimistic concurrency. Mengembalikan
// { ok, revision?, error? }; error 'konflik' → revision server berbeda.
export async function simpanDataAdmin(data, baseRevision) {
  if (!supabaseTerkonfigurasi()) return { ok: false, error: 'belum_dikonfigurasi' };
  return panggilRpc('admin_simpan_data', { payload: data, base_revision: baseRevision });
}

// --- Fase 5: data kerja admin per periode di cloud (lintas perangkat) --------

// tarikDataPeriode(periode) — ambil state kerja admin untuk satu periode
// ('YYYY-MM' atau '') dari RPC admin_ambil_periode.
export async function tarikDataPeriode(periode) {
  if (!supabaseTerkonfigurasi()) return { ok: false, error: 'belum_dikonfigurasi' };
  const hasil = await panggilRpc('admin_ambil_periode', { p_periode: periode ?? '' });
  if (!hasil.ok && hasil.error === 'http_404') {
    return { ok: false, error: 'migrasi_belum_ada' };
  }
  return hasil;
}

// simpanDataPeriode(data, baseRevision) — simpan state kerja admin per periode
// via RPC admin_simpan_periode. Fallback ke admin_simpan_data bila migrasi Fase 5
// belum dijalankan di server.
export async function simpanDataPeriode(data, baseRevision) {
  if (!supabaseTerkonfigurasi()) return { ok: false, error: 'belum_dikonfigurasi' };
  const hasil = await panggilRpc('admin_simpan_periode', {
    payload: data,
    base_revision: baseRevision,
  });
  if (!hasil.ok && hasil.error === 'http_404') {
    return simpanDataAdmin(data, baseRevision);
  }
  return hasil;
}
