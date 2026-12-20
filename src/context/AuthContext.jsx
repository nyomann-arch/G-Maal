import { createContext, useCallback, useContext, useMemo, useState } from 'react';

// AuthContext — gerbang autentikasi sederhana sisi klien (docs/01-agent-rules.md §4).
// Sesi disimpan di sessionStorage key 'gmaal:auth:v1' dan hilang saat tab ditutup.

const AuthContext = createContext(null);
const SESSION_KEY = 'gmaal:auth:v1';

// Fallback lokal; sebaiknya selalu diisi via VITE_ADMIN_PASSCODE di .env
const DEFAULT_PASSCODE = 'gmaal-admin';

function passcodeAdmin() {
  return import.meta.env.VITE_ADMIN_PASSCODE || DEFAULT_PASSCODE;
}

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
  const [sesi, setSesi] = useState(bacaSesi);

  const login = useCallback((passcode) => {
    if (passcode !== passcodeAdmin()) return false;
    const baru = { v: 1, loginAt: new Date().toISOString() };
    tulisSesi(baru);
    setSesi(baru);
    return true;
  }, []);

  const logout = useCallback(() => {
    hapusSesi();
    setSesi(null);
  }, []);

  const value = useMemo(
    () => ({ isAdmin: sesi !== null, login, logout }),
    [sesi, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus dipakai di dalam AuthProvider');
  return ctx;
}
