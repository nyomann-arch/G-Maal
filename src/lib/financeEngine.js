// financeEngine.js — modul murni untuk seluruh logika hitung G-Maal.
// Semua nominal uang direpresentasikan sebagai integer sen (1/100 Rupiah)
// untuk menghindari error floating-point JavaScript.
// Sumber kebenaran aturan: docs/02-prd-gmaal.md §4 dan docs/01-agent-rules.md §5.

import { labelDariPeriode, periodeBerikutnya } from './periode.js';

export const AMANAH_KEYS = ['zakatFisik', 'zakatRekening', 'itikaf', 'kajianSpesial'];

export const AMANAH_KATEGORI = {
  zakat_fisik: 'zakatFisik',
  zakat_rekening: 'zakatRekening',
  itikaf: 'itikaf',
  kajian_spesial: 'kajianSpesial',
};

// Kategori dikelompokkan per tipe transaksi. `grup` menentukan perlakuan neraca:
// - 'operasional' → On Balance Sheet (memengaruhi Saldo Operasional)
// - 'renovasi'    → On Balance Sheet, diperlakukan sebagai Beban Renovasi Bersih
// - 'amanah'      → Off Balance Sheet (tidak memengaruhi Saldo Operasional)
// `keterangan`: 'tidak' | 'opsional' | 'wajib'. `butuhNama`: kolom nama penerima.
export const KATEGORI = {
  masuk: {
    infaq_jumat: { kode: 'infaq_jumat', nama: 'Infaq Jumat', grup: 'operasional', keterangan: 'opsional' },
    infaq_umum: { kode: 'infaq_umum', nama: 'Infaq Umum', grup: 'operasional', keterangan: 'opsional', inputCepat: true },
    infaq_gift: { kode: 'infaq_gift', nama: 'Infaq GIFT', grup: 'operasional', keterangan: 'opsional' },
    sewa_ruangan: { kode: 'sewa_ruangan', nama: 'Sewa Ruangan & Lahan', grup: 'operasional', keterangan: 'opsional' },
    infaq_tpq: { kode: 'infaq_tpq', nama: 'Infaq TPQ Jundulah', grup: 'operasional', keterangan: 'opsional' },
    infaq_pesma: { kode: 'infaq_pesma', nama: 'Infaq PESMA + Reg Santri Baru', grup: 'operasional', keterangan: 'opsional' },
    pemasukan_lain: { kode: 'pemasukan_lain', nama: 'Lain-lain', grup: 'operasional', keterangan: 'wajib' },
    donatur_renovasi: { kode: 'donatur_renovasi', nama: 'Pengembalian / Donatur Renovasi (Aghniya)', grup: 'renovasi', keterangan: 'opsional' },
    zakat_fisik: { kode: 'zakat_fisik', nama: "Zakat Maal — Kas Fisik", grup: 'amanah', keterangan: 'opsional' },
    zakat_rekening: { kode: 'zakat_rekening', nama: 'Zakat Maal — Rekening BSI', grup: 'amanah', keterangan: 'opsional' },
    itikaf: { kode: 'itikaf', nama: "Dana I'tikaf", grup: 'amanah', keterangan: 'opsional' },
    kajian_spesial: { kode: 'kajian_spesial', nama: 'Kajian Spesial', grup: 'amanah', keterangan: 'opsional' },
  },
  keluar: {
    kafalah_petugas: { kode: 'kafalah_petugas', nama: 'Kafalah Petugas LDPS', grup: 'operasional', keterangan: 'wajib', butuhNama: true },
    kafalah_ustadz: { kode: 'kafalah_ustadz', nama: 'Kafalah Ustadz', grup: 'operasional', keterangan: 'opsional' },
    utilitas: { kode: 'utilitas', nama: 'Air, Listrik, Telp & Internet', grup: 'operasional', keterangan: 'opsional' },
    puasa_senin_kamis: { kode: 'puasa_senin_kamis', nama: 'Puasa Senin-Kamis (GIFT)', grup: 'operasional', keterangan: 'opsional' },
    biaya_muamalah: { kode: 'biaya_muamalah', nama: 'Biaya Muamalah', grup: 'operasional', keterangan: 'opsional' },
    kerumahtanggaan: { kode: 'kerumahtanggaan', nama: 'Kerumahtanggaan', grup: 'operasional', keterangan: 'wajib' },
    biaya_lain: { kode: 'biaya_lain', nama: 'Biaya Lain', grup: 'operasional', keterangan: 'wajib' },
    pembangunan: { kode: 'pembangunan', nama: 'Pembangunan PESMA & Masjid (Renovasi)', grup: 'renovasi', keterangan: 'opsional' },
    zakat_fisik: { kode: 'zakat_fisik', nama: 'Penyaluran Zakat Maal — Kas Fisik', grup: 'amanah', keterangan: 'opsional' },
    zakat_rekening: { kode: 'zakat_rekening', nama: 'Penyaluran Zakat Maal — Rekening BSI', grup: 'amanah', keterangan: 'opsional' },
    itikaf: { kode: 'itikaf', nama: "Pengeluaran I'tikaf", grup: 'amanah', keterangan: 'opsional' },
    kajian_spesial: { kode: 'kajian_spesial', nama: 'Pengeluaran Kajian Spesial (Mukafaah dll.)', grup: 'amanah', keterangan: 'opsional' },
  },
};

export function cariKategori(tipe, kode) {
  return KATEGORI[tipe]?.[kode] ?? null;
}

export function daftarKategori(tipe) {
  return Object.values(KATEGORI[tipe] ?? {});
}

// --- Presisi nominal (integer sen) -----------------------------------------

// Mengubah nominal Rupiah (number atau string numerik) menjadi integer sen.
// Mengembalikan null bila input tidak valid.
export function toCents(value) {
  const num = typeof value === 'string' ? Number(value.replace(',', '.')) : Number(value);
  if (!Number.isFinite(num)) return null;
  const cents = Math.round(num * 100);
  return Number.isSafeInteger(cents) ? cents : null;
}

export function fromCents(cents) {
  return cents / 100;
}

// Format integer sen → "Rp51.750.925,87" / "-Rp7.136.749" (tanpa desimal bila sen = 0).
export function formatRupiah(cents) {
  if (cents === null || cents === undefined || !Number.isFinite(cents)) return '—';
  const neg = cents < 0;
  const abs = Math.abs(Math.round(cents));
  const rupiah = Math.floor(abs / 100);
  const sen = abs % 100;
  const ribuan = String(rupiah).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const senStr = sen !== 0 ? `,${String(sen).padStart(2, '0')}` : '';
  return `${neg ? '-' : ''}Rp${ribuan}${senStr}`;
}

// formatRupiahTanda — formatRupiah dengan tanda + eksplisit untuk nilai > 0
// (dipakai baris mutasi/selisih di Laporan & PanelCheckBalance).
export function formatRupiahTanda(cents) {
  if (cents > 0) return `+${formatRupiah(cents)}`;
  return formatRupiah(cents);
}

// Format input nominal secara langsung saat user mengetik:
// "1000000" → "1.000.000", "12345,5" → "12.345,5", "-5000000" → "-5.000.000".
export function formatNominalInput(input, { allowNegative = false } = {}) {
  if (input === null || input === undefined) return '';
  let str = String(input).replace(/rp/gi, '').replace(/\s/g, '');
  if (str === '') return '';

  const neg = allowNegative && str.startsWith('-');
  str = str.replace(/-/g, '');

  const hasComma = str.includes(',');
  let intPart = str;
  let decPart = '';
  if (hasComma) {
    const idx = str.indexOf(',');
    intPart = str.slice(0, idx);
    decPart = str.slice(idx + 1).replace(/\D/g, '').slice(0, 2);
  }

  intPart = intPart.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  if (!formattedInt && !hasComma) return neg ? '-' : '';
  return `${neg ? '-' : ''}${formattedInt || '0'}${hasComma ? `,${decPart}` : ''}`;
}

// Tanggal lokal hari ini dalam format 'YYYY-MM-DD' (aman dari geser timezone UTC).
export function tanggalHariIni() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const HARI_PER_BULAN = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export function tanggalValid(tanggal) {
  const m = typeof tanggal === 'string'
    ? tanggal.match(/^(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/)
    : null;
  if (!m) return false;
  const tahun = Number(m[1]);
  const bulan = Number(m[2]);
  const hari = Number(m[3]);
  const kabisat = tahun % 4 === 0 && (tahun % 100 !== 0 || tahun % 400 === 0);
  const batasHari = bulan === 2 && kabisat ? 29 : HARI_PER_BULAN[bulan - 1];
  return hari <= batasHari;
}

export function hitungSaldoHarian(transaksi, tanggal) {
  let masuk = 0;
  let keluar = 0;
  let jumlah = 0;
  for (const tx of Array.isArray(transaksi) ? transaksi : []) {
    if (tx?.tanggal !== tanggal) continue;
    const cents = toCents(tx.nominal) ?? 0;
    if (cents === 0) continue;
    jumlah += 1;
    if (tx.tipe === 'masuk') masuk += cents;
    else if (tx.tipe === 'keluar') keluar += cents;
  }
  return { masuk, keluar, selisih: masuk - keluar, jumlah };
}

const BULAN_SINGKAT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
];

// Format 'YYYY-MM-DD' → '26 Des 2026'.
export function formatTanggalPendek(tanggal) {
  const m = typeof tanggal === 'string' ? tanggal.match(/^(\d{4})-(\d{2})-(\d{2})$/) : null;
  if (!m) return '';
  const bulan = BULAN_SINGKAT[Number(m[2]) - 1];
  return bulan ? `${Number(m[3])} ${bulan} ${m[1]}` : '';
}

// Parser input manual format Indonesia: "Rp1.234.567,89", "1.500", "5000".
// Mengembalikan integer sen, atau null bila kosong/tidak valid/negatif.
export function parseRupiahInput(input) {
  if (input === null || input === undefined) return null;
  let str = String(input).trim();
  if (str === '') return null;
  str = str.replace(/rp/gi, '').replace(/\s/g, '');
  if (str === '') return null;
  if (str.includes(',')) {
    str = str.replace(/\./g, '').replace(',', '.');
  } else {
    str = str.replace(/\./g, '');
  }
  if (!/^\d+(?:\.\d{1,2})?$/.test(str)) return null;
  const num = Number(str);
  if (!Number.isFinite(num) || num < 0) return null;
  const cents = Math.round(num * 100);
  return Number.isSafeInteger(cents) ? cents : null;
}

// --- Data ------------------------------------------------------------------

export function createInitialData() {
  return {
    version: '2.1',
    periode: '',
    labelPeriode: '',
    saldoAwal: {
      operasional: 0,
      talanganRenovasi: 0,
      zakatFisik: 0,
      zakatRekening: 0,
      itikaf: 0,
      kajianSpesial: 0,
    },
    transaksi: [],
    rekonsiliasi: {
      kasKecilFisik: 0,
      saldoRekeningBSI: 0,
      catatanMutasi: '',
    },
  };
}

let txCounter = 0;
export function buatTransaksi({ tipe, kategori, nominal, keterangan = '', nama = '', tanggal }) {
  const meta = cariKategori(tipe, kategori);
  if (!meta) throw new Error(`Kategori tidak dikenal: ${tipe}/${kategori}`);
  const cents = toCents(nominal);
  if (cents === null || cents <= 0) throw new Error('Nominal tidak valid');
  if (meta.keterangan === 'wajib' && !String(keterangan).trim()) {
    throw new Error(`Keterangan wajib untuk ${meta.nama}`);
  }
  if (meta.butuhNama && !String(nama).trim()) {
    throw new Error(`Nama penerima wajib untuk ${meta.nama}`);
  }
  if (tanggal !== undefined && !tanggalValid(tanggal)) {
    throw new Error('Tanggal transaksi tidak valid');
  }
  txCounter += 1;
  const tgl = tanggal ?? tanggalHariIni();
  return {
    id: `tx_${Date.now().toString(36)}_${txCounter}`,
    tipe,
    grup: meta.grup,
    kategori,
    nominal: fromCents(cents),
    keterangan: String(keterangan).trim(),
    nama: String(nama).trim(),
    tanggal: tgl,
  };
}

// --- Perhitungan laporan ----------------------------------------------------
// Seluruh nilai uang dalam hasil berupa integer sen.

export const TOLERANSI_SELISIH_CENTS = 10000; // Rp100,00

export function computeLaporan(data) {
  const saldoAwal = data?.saldoAwal ?? {};
  const transaksi = Array.isArray(data?.transaksi) ? data.transaksi : [];
  const rekonsiliasi = data?.rekonsiliasi ?? {};

  const sen = (v) => toCents(v) ?? 0;

  const awalOperasional = sen(saldoAwal.operasional);
  const awalTalangan = sen(saldoAwal.talanganRenovasi);
  const amanahAwal = {};
  for (const key of AMANAH_KEYS) amanahAwal[key] = sen(saldoAwal[key]);

  const amanahMasuk = Object.fromEntries(AMANAH_KEYS.map((k) => [k, 0]));
  const amanahKeluar = Object.fromEntries(AMANAH_KEYS.map((k) => [k, 0]));

  let sumMasukOperasional = 0;
  let sumKeluarOperasional = 0;
  let sumMasukRenovasi = 0;
  let sumKeluarRenovasi = 0;
  let tidakTerkategori = 0;

  // Rincian per kategori (On Balance Sheet) untuk kebutuhan laporan & publik.
  const rincianMasuk = {};
  const rincianKeluar = {};

  for (const tx of transaksi) {
    const cents = sen(tx?.nominal);
    if (cents === 0) continue;
    const meta = cariKategori(tx?.tipe, tx?.kategori);
    if (!meta) {
      tidakTerkategori += cents;
      continue;
    }

    if (meta.grup === 'amanah') {
      const bucket = AMANAH_KATEGORI[meta.kode];
      if (tx.tipe === 'masuk') amanahMasuk[bucket] += cents;
      else amanahKeluar[bucket] += cents;
      continue;
    }

    const rincian = tx.tipe === 'masuk' ? rincianMasuk : rincianKeluar;
    const kunci = `${tx.tipe}:${meta.kode}`;
    if (!rincian[kunci]) {
      rincian[kunci] = { tipe: tx.tipe, kode: meta.kode, nama: meta.nama, grup: meta.grup, nominal: 0 };
    }
    rincian[kunci].nominal += cents;

    if (meta.grup === 'renovasi') {
      if (tx.tipe === 'masuk') sumMasukRenovasi += cents;
      else sumKeluarRenovasi += cents;
    } else {
      if (tx.tipe === 'masuk') sumMasukOperasional += cents;
      else sumKeluarOperasional += cents;
    }
  }

  // 1. Total Pemasukan = Σ Pemasukan Rutin; Saldo Awal tetap terpisah.
  const totalPemasukan = sumMasukOperasional;
  // 2. Beban Renovasi Bersih = Pengeluaran Pembangunan − Pemasukan Donatur Renovasi
  const bebanRenovasiBersih = sumKeluarRenovasi - sumMasukRenovasi;
  // 3. Total Pengeluaran = Σ Pengeluaran Rutin + Beban Renovasi Bersih
  const totalPengeluaran = sumKeluarOperasional + bebanRenovasiBersih;
  // 4. Saldo Operasional Akhir (On Balance Sheet)
  const saldoOperasional = awalOperasional + totalPemasukan - totalPengeluaran;

  // 5. Dana Amanah (Off Balance Sheet)
  const amanah = {};
  let totalAmanah = 0;
  for (const key of AMANAH_KEYS) {
    amanah[key] = amanahAwal[key] + amanahMasuk[key] - amanahKeluar[key];
    totalAmanah += amanah[key];
  }
  amanah.total = totalAmanah;
  amanah.zakatMaal = amanah.zakatFisik + amanah.zakatRekening;

  // 6. Saldo Total Laporan
  const saldoTotalLaporan = saldoOperasional + totalAmanah;

  // 7. Sisa Talangan Renovasi
  const sisaTalangan = awalTalangan + sumMasukRenovasi - sumKeluarRenovasi;

  // 8. Check & Balance
  const kasKecilFisik = sen(rekonsiliasi.kasKecilFisik);
  const saldoRekeningBSI = sen(rekonsiliasi.saldoRekeningBSI);
  const offBalanceFisik = amanah.itikaf + amanah.kajianSpesial + amanah.zakatFisik;
  const onBalanceFisik = kasKecilFisik;
  const offBalanceBSI = amanah.zakatRekening;
  const onBalanceBSI = saldoRekeningBSI - amanah.zakatRekening;
  const totalRiilLDPS = saldoRekeningBSI + offBalanceFisik + kasKecilFisik;
  const selisih = totalRiilLDPS - saldoTotalLaporan;
  const status = Math.abs(selisih) <= TOLERANSI_SELISIH_CENTS ? 'KLIR' : 'PERLU_CEK';

  return {
    periode: data?.periode ?? '',
    labelPeriode: data?.labelPeriode ?? '',
    onBalanceSheet: {
      saldoAwalOperasional: awalOperasional,
      pemasukanRutin: sumMasukOperasional,
      pengeluaranRutin: sumKeluarOperasional,
      donaturRenovasi: sumMasukRenovasi,
      pembangunan: sumKeluarRenovasi,
      totalPemasukan,
      bebanRenovasiBersih,
      totalPengeluaran,
      saldoOperasional,
    },
    offBalanceSheet: amanah,
    sisaTalangan,
    saldoTotalLaporan,
    rincian: {
      pemasukan: Object.values(rincianMasuk),
      pengeluaran: Object.values(rincianKeluar),
    },
    rekonsiliasi: {
      kasKecilFisik,
      saldoRekeningBSI,
      catatanMutasi: rekonsiliasi.catatanMutasi ?? '',
      porsi: { offBalanceFisik, onBalanceFisik, offBalanceBSI, onBalanceBSI },
      totalRiilLDPS,
      selisih,
      status,
    },
    tidakTerkategori,
  };
}

// --- Tutup Buku --------------------------------------------------------------
// Memindahkan seluruh saldo akhir bulan berjalan (On & Off Balance Sheet)
// menjadi saldoAwal bulan berikutnya, lalu mengosongkan daftar transaksi.
// Mengembalikan objek data baru (immutable).

export function terapkanTutupBuku(data) {
  const l = computeLaporan(data);
  const periode = periodeBerikutnya(data?.periode);
  return {
    ...data,
    saldoAwal: {
      operasional: fromCents(l.onBalanceSheet.saldoOperasional),
      talanganRenovasi: fromCents(l.sisaTalangan),
      zakatFisik: fromCents(l.offBalanceSheet.zakatFisik),
      zakatRekening: fromCents(l.offBalanceSheet.zakatRekening),
      itikaf: fromCents(l.offBalanceSheet.itikaf),
      kajianSpesial: fromCents(l.offBalanceSheet.kajianSpesial),
    },
    transaksi: [],
    periode,
    labelPeriode: labelDariPeriode(periode),
  };
}

// --- Paket Publik (sanitizer — aturan mutlak, docs/01-agent-rules.md §4.2) ----
// HANYA whitelist field yang aman untuk jamaah/donatur. Dilarang keras
// menyertakan: transaksi mentah, nama penerima kafalah, kas kecil fisik,
// saldo rekening BSI, catatan mutasi bank, dan selisih Check & Balance.

export function buatPaketPublik(data) {
  const l = computeLaporan(data);
  return {
    app: 'g-maal',
    versi: data?.version ?? '2.1',
    periode: l.periode,
    labelPeriode: l.labelPeriode,
    kpi: {
      saldoOperasional: l.onBalanceSheet.saldoOperasional,
      saldoAwalOperasional: l.onBalanceSheet.saldoAwalOperasional,
      totalPemasukan: l.onBalanceSheet.totalPemasukan,
      totalPengeluaran: l.onBalanceSheet.totalPengeluaran,
    },
    rincian: {
      pemasukan: l.rincian.pemasukan.map(({ kode, nama, grup, nominal }) => ({ kode, nama, grup, nominal })),
      pengeluaran: l.rincian.pengeluaran.map(({ kode, nama, grup, nominal }) => ({ kode, nama, grup, nominal })),
    },
    danaAmanah: {
      zakatMaal: l.offBalanceSheet.zakatMaal,
      zakatFisik: l.offBalanceSheet.zakatFisik,
      zakatRekening: l.offBalanceSheet.zakatRekening,
      itikaf: l.offBalanceSheet.itikaf,
      kajianSpesial: l.offBalanceSheet.kajianSpesial,
      total: l.offBalanceSheet.total,
    },
    kebutuhanTalanganRenovasi: l.sisaTalangan,
  };
}
