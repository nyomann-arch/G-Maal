// passcode.js — passcode admin sisi klien (docs/01-agent-rules.md §4.1,
// docs/04-roadmap-supabase.md Fase 3 #11).
// TIDAK ada fallback hardcoded: bila VITE_ADMIN_PASSCODE kosong, return null.
// Akibatnya login mustahil dan RPC publish/arsip menolak passcode null —
// fail-closed, bukan fallback ke kredensial yang bisa ditebak.
// Catatan: passcode tetap di-bake ke bundle (publik) — hanya dipakai mode
// fallback non-Supabase. Penutup penuh sudah ada: Supabase Auth (Fase 4).

export function passcodeAdmin() {
  const p = import.meta.env.VITE_ADMIN_PASSCODE;
  return p && p.length > 0 ? p : null;
}
