// periode.js — helper periode bulan (format 'YYYY-MM' ↔ label Indonesia).

const BULAN_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

export function labelDariPeriode(periode) {
  const m = periode?.match(/^(\d{4})-(\d{2})$/);
  if (!m) return '';
  const bulan = BULAN_ID[Number(m[2]) - 1];
  return bulan ? `${bulan} ${m[1]}` : '';
}

export function periodeBerikutnya(periode) {
  const m = periode?.match(/^(\d{4})-(\d{2})$/);
  if (!m) return periode ?? '';
  let tahun = Number(m[1]);
  let bulan = Number(m[2]) + 1;
  if (bulan > 12) {
    bulan = 1;
    tahun += 1;
  }
  return `${tahun}-${String(bulan).padStart(2, '0')}`;
}
