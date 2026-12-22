// passcode.js — passcode admin sisi klien (docs/01-agent-rules.md §4.1).
// Fallback lokal; sebaiknya selalu diisi via VITE_ADMIN_PASSCODE di .env.
// Dipakai AuthContext (verifikasi login) dan lib/supabase.js (RPC publish).

const DEFAULT_PASSCODE = 'gmaal-admin';

export function passcodeAdmin() {
  return import.meta.env.VITE_ADMIN_PASSCODE || DEFAULT_PASSCODE;
}
