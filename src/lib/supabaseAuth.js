// supabaseAuth.js — klien Supabase Auth (GoTrue) via fetch langsung,
// TANPA @supabase/supabase-js (docs/04-roadmap-supabase.md §Fase 4.3).
// SPA tetap statis: semua request HTTP ke {VITE_SUPABASE_URL}/auth/v1/*.
//
// Env (sama dengan supabase.js):
//   VITE_SUPABASE_URL      — https://<project>.supabase.co
//   VITE_SUPABASE_ANON_KEY — anon public key
//
// Sesi JWT disimpan di localStorage 'gmaal:sb-auth:v1' (access + refresh
// token). Access token JWT kedaluwarsa ~1 jam; getAccessToken() me-refresh
// otomatis tepat sebelum expiry dan me-refresh ulang sekali saat server
// menjawab 401 (dipakai ulang oleh supabase.js).

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/+$/, '');
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const SESSION_KEY = 'gmaal:sb-auth:v1';
const TIMEOUT_MS = 12000;
// Refresh lebih awal 60 detik dari expiry untuk menghindari request yang
// terkirim dengan token yang baru saja kedaluwarsa di server.
const SKEW_MS = 60000;

export function authTerkonfigurasi() {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

// Cache sesi di memori — bacaSesi() dipanggil pada SETIAP request API
// (getAccessToken → headers di supabase.js); localStorage.getItem +
// JSON.parse per request tidak perlu. localStorage tetap source of truth
// lintas reload halaman; event 'storage' menyegarkan cache bila sesi
// diubah dari tab lain.
let sesiCache = null;
let cacheValid = false;

function muatSesiKeCache() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) {
      sesiCache = null;
      return;
    }
    const parsed = JSON.parse(raw);
    sesiCache = parsed && parsed.access_token && parsed.refresh_token ? parsed : null;
  } catch {
    sesiCache = null;
  }
}

function bacaSesi() {
  if (!cacheValid) {
    cacheValid = true;
    muatSesiKeCache();
  }
  return sesiCache;
}

function simpanSesi(sesi) {
  sesiCache = sesi;
  cacheValid = true;
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(sesi));
  } catch {
    // localStorage tidak tersedia — sesi hanya berlaku di memori
  }
}

function hapusSesi() {
  sesiCache = null;
  cacheValid = true;
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // abaikan
  }
}

// Tab lain mengubah/menghapus sesi → buang cache agar request berikutnya
// membaca ulang dari localStorage (storage event tidak terpicu di tab
// yang menulis, jadi aman dari loop).
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === SESSION_KEY || e.key === null) {
      cacheValid = false;
    }
  });
}

function keSesi(data) {
  return {
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: Date.now() + (data.expires_in ?? 3600) * 1000,
    user: data.user ?? null,
  };
}

async function authRequest(path, body, token) {
  const res = await fetch(`${SUPABASE_URL}/auth/v1${path}`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${token ?? SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  return res;
}

// authSignIn(email, password) — POST /token?grant_type=password.
// Mengembalikan { ok:true } atau { ok:false, error:'auth_gagal'|'jaringan'|'timeout' }.
export async function authSignIn(email, password) {
  if (!authTerkonfigurasi()) return { ok: false, error: 'belum_dikonfigurasi' };
  try {
    const res = await authRequest('/token?grant_type=password', { email, password });
    if (!res.ok) return { ok: false, error: 'auth_gagal' };
    const data = await res.json();
    if (!data?.access_token) return { ok: false, error: 'auth_gagal' };
    simpanSesi(keSesi(data));
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e?.name === 'TimeoutError' || e?.name === 'AbortError' ? 'timeout' : 'jaringan' };
  }
}

// Status refresh terakhir: 'ok' | 'ditolak' (server menolak → sesi dihapus)
// | 'jaringan' (gagal koneksi sementara — sesi DIPERTAHANKAN) | 'tidak_ada'.
// Dipakai AuthContext/supabase.js agar gangguan jaringan sesaat tidak
// diperlakukan sama dengan sesi yang benar-benar dicabut.
let refreshTerakhir = 'tidak_ada';
export function statusRefreshTerakhir() {
  return refreshTerakhir;
}

// authRefresh() — perbarui access token via refresh_token.
// Return: 'ok' | 'ditolak' | 'jaringan' | 'tidak_ada'.
export async function authRefresh() {
  const sesi = bacaSesi();
  if (!sesi) {
    refreshTerakhir = 'tidak_ada';
    return 'tidak_ada';
  }
  try {
    const res = await authRequest('/token?grant_type=refresh_token', {
      refresh_token: sesi.refresh_token,
    });
    if (!res.ok) {
      hapusSesi();
      refreshTerakhir = 'ditolak';
      return 'ditolak';
    }
    const data = await res.json();
    if (!data?.access_token) {
      hapusSesi();
      refreshTerakhir = 'ditolak';
      return 'ditolak';
    }
    simpanSesi(keSesi(data));
    refreshTerakhir = 'ok';
    return 'ok';
  } catch {
    // Gangguan jaringan SEMENTARA tidak boleh menghapus sesi — biarkan token
    // lama terpakai; request berikutnya akan mencoba refresh lagi.
    refreshTerakhir = 'jaringan';
    return 'jaringan';
  }
}

// Dedupe: banyak request paralel yang sama-sama butuh token tidak boleh
// memicu banyak refresh sekaligus.
let refreshPromise = null;
function refreshSekali() {
  refreshPromise ??= authRefresh().finally(() => {
    refreshPromise = null;
  });
  return refreshPromise;
}

// getAccessToken() — JWT valid untuk header Authorization, atau null.
// Me-refresh otomatis bila token mau kedaluwarsa.
export async function getAccessToken() {
  const sesi = bacaSesi();
  if (!sesi) return null;
  if (sesi.expires_at - SKEW_MS > Date.now()) return sesi.access_token;
  const status = await refreshSekali();
  if (status !== 'ok') return null;
  return bacaSesi()?.access_token ?? null;
}

// paksaRefreshToken() — dipanggil supabase.js saat server menjawab 401:
// refresh lalu kembalikan token baru (atau null bila gagal).
export async function paksaRefreshToken() {
  const status = await refreshSekali();
  return status === 'ok' ? (bacaSesi()?.access_token ?? null) : null;
}

// sesiAuthAda() — apakah masih ada sesi JWT tersimpan (tanpa refresh).
export function sesiAuthAda() {
  return bacaSesi() !== null;
}

// authSignOut() — cabut sesi di server (best-effort) + hapus lokal.
export async function authSignOut() {
  const sesi = bacaSesi();
  if (sesi?.access_token) {
    try {
      await authRequest('/logout?scope=local', {}, sesi.access_token);
    } catch {
      // abaikan — sesi lokal tetap dihapus
    }
  }
  hapusSesi();
}

// bacaSesiAuth() — snapshot sesi mentah untuk AuthContext (tanpa refresh).
export function bacaSesiAuth() {
  return bacaSesi();
}
