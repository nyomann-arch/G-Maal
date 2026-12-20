import LZString from 'lz-string';
import { buatPaketPublik } from './financeEngine.js';
import { muatData } from './storage.js';

// publicLink.js — decode paket Link Publik (?p=...) dan paket preview admin.
// Mengembalikan { status: 'ok', paket } | { status: 'invalid' } | { status: 'empty' }

export function decodePaketParam(p) {
  if (!p) return { status: 'empty' };
  try {
    const json = LZString.decompressFromEncodedURIComponent(p);
    if (!json) return { status: 'invalid' };
    const paket = JSON.parse(json);
    if (!paket || paket.app !== 'g-maal' || !paket.kpi || !paket.rincian) {
      return { status: 'invalid' };
    }
    return { status: 'ok', paket };
  } catch {
    return { status: 'invalid' };
  }
}

// Encode paket publik → string untuk parameter ?p= (sisi pembuat link, M5).
export function encodePaketParam(paket) {
  return LZString.compressToEncodedURIComponent(JSON.stringify(paket));
}

export function paketDariDataLokal() {
  const data = muatData();
  if (!data || !Array.isArray(data.transaksi)) return { status: 'empty' };
  return { status: 'ok', paket: buatPaketPublik(data) };
}
