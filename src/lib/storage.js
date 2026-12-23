// storage.js — akses localStorage/sessionStorage yang aman (selalu try/catch).

const DATA_KEY = 'gmaal:data:v1';
const PERIODES_KEY = 'gmaal:periodes:v1';

// Cache in-memory agar simpanSnapshotPeriode tidak melakukan JSON.parse
// berulang kali ke localStorage pada setiap transaksi.
let periodesCache = null;

function kunciPeriode(periode) {
  return typeof periode === 'string' && periode ? periode : '__unset__';
}

function muatMapPeriode() {
  if (periodesCache) return periodesCache;
  try {
    const raw = localStorage.getItem(PERIODES_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    periodesCache = parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    periodesCache = {};
  }
  return periodesCache;
}

export function muatData() {
  try {
    const raw = localStorage.getItem(DATA_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export function simpanData(data) {
  try {
    localStorage.setItem(DATA_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function muatSnapshotPeriode(periode) {
  const map = muatMapPeriode();
  const snap = map[kunciPeriode(periode)];
  return snap && typeof snap === 'object' ? snap : null;
}

export function simpanSnapshotPeriode(data) {
  if (!data || typeof data !== 'object') return false;
  try {
    const map = muatMapPeriode();
    map[kunciPeriode(data.periode)] = {
      saldoAwal: data.saldoAwal,
      transaksi: Array.isArray(data.transaksi) ? data.transaksi : [],
      rekonsiliasi: data.rekonsiliasi,
    };
    localStorage.setItem(PERIODES_KEY, JSON.stringify(map));
    return true;
  } catch {
    return false;
  }
}
