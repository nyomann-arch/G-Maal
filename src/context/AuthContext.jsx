import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { passcodeAdmin } from '../lib/passcode';
import { supabaseTerkonfigurasi } from '../lib/supabase';
import {
  authSignIn,
  authSignOut,
  bacaSesiAuth,
  getAccessToken,
  sesiAuthAda,
  statusRefreshTerakhir,
} from '../lib/supabaseAuth';

// AuthContext — gerbang autentikasi (docs/01-agent-rules.md §4,
// docs/04-roadmap-supabase.md §Fase 4.5).
//
// Dua mode, dipilih otomatis oleh konfigurasi env:
//  - Mode Supabase Auth (VITE_SUPABASE_* terisi): login email/password via
//    GoTrue; sesi JWT di localStorage 'gmaal:sb-auth:v1'.
//  - Mode passcode (env kosong): passcode client-side vs VITE_ADMIN_PASSCODE;
//    sesi di sessionStorage 'gmaal:auth:v1' (perilaku lama, fallback penuh).

const AuthContext = createContext(null);
const SESSION_KEY = 'gmaal:auth:v1';

// Mode Auth dievaluasi sekali — env Vite di-bake saat build.
const MODE_AUTH = supabaseTerkonfigurasi();

function bacaSesi() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.v === 1 ? parsed : null;
  } catch {
    return null;
  }
}

function tulisSesi(sesi) {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(sesi));
  } catch {
    // sessionStorage tidak tersedia — login tetap berlaku untuk sesi ini
  }
}

function hapusSesi() {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // abaikan
  }
}

export function AuthProvider({ children }) {
  const [sesiPasscode, setSesiPasscode] = useState(bacaSesi);
  const [sesiJwt, setSesiJwt] = useState(() => (MODE_AUTH ? bacaSesiAuth() : null));

  // Mode Auth: validasi sesi JWT sekali saat mount — refresh token yang sudah
  // dicabut membuat getAccessToken() null → paksa logout. KECUALI bila gagal
  // karena jaringan sesaat (statusRefreshTerakhir 'jaringan') — sesi valid
  // dipertahankan agar tidak logout sia-sia saat koneksi putus.
  useEffect(() => {
    if (!MODE_AUTH || !sesiJwt) return;
    let batal = false;
    getAccessToken().then((token) => {
      if (batal || token) return;
      const sesiHilang = !sesiAuthAda();
      const ditolak = statusRefreshTerakhir() === 'ditolak';
      if (sesiHilang || ditolak) setSesiJwt(null);
    });
    return () => {
      batal = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sesiJwt]);

  // Mode Auth: sesi JWT disimpan di localStorage — perubahan dari tab lain
  // (login/logout di tab berbeda) memicu event 'storage'. Tanpa ini, tab ini
  // tetap menganggap admin login setelah logout di tab lain. Listener di
  // supabaseAuth.js sudah menginvalidasi cache lebih dulu (terdaftar saat
  // modul diimpor), jadi bacaSesiAuth() di sini membaca nilai terbaru.
  useEffect(() => {
    if (!MODE_AUTH) return;
    function onStorage(e) {
      if (e.key === 'gmaal:sb-auth:v1' || e.key === null) {
        setSesiJwt(bacaSesiAuth());
      }
    }
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // login(kredensial, password) — mode Auth: kredensial=email;
  // mode passcode: kredensial=passcode (password diabaikan).
  // Mengembalikan Promise<boolean> + errorCode opsional via objek.
  const login = useCallback(
    async (kredensial, password) => {
      if (MODE_AUTH) {
        const hasil = await authSignIn(kredensial, password);
        if (!hasil.ok) return { ok: false, error: hasil.error };
        setSesiJwt(bacaSesiAuth());
        return { ok: true };
      }
      if (kredensial !== passcodeAdmin()) return { ok: false, error: 'passcode_salah' };
      const baru = { v: 1, loginAt: new Date().toISOString() };
      tulisSesi(baru);
      setSesiPasscode(baru);
      return { ok: true };
    },
    [],
  );

  const logout = useCallback(() => {
    if (MODE_AUTH) {
      authSignOut();
      setSesiJwt(null);
    } else {
      hapusSesi();
      setSesiPasscode(null);
    }
  }, []);

  const isAdmin = MODE_AUTH ? sesiJwt !== null : sesiPasscode !== null;

  const value = useMemo(
    () => ({ isAdmin, login, logout, modeAuth: MODE_AUTH }),
    [isAdmin, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus dipakai di dalam AuthProvider');
  return ctx;
}
