import assert from 'node:assert/strict';
import {
  toCents, fromCents, formatRupiah, parseRupiahInput, formatNominalInput,
  formatTanggalPendek, tanggalHariIni, tanggalValid, hitungSaldoHarian,
  KATEGORI, createInitialData, buatTransaksi, computeLaporan, buatPaketPublik,
  terapkanTutupBuku,
} from './src/lib/financeEngine.js';

// --- Presisi sen ---
assert.equal(toCents(100926931.82), 10092693182);
assert.equal(toCents('1234.5'), 123450);
assert.equal(toCents('abc'), null);
assert.equal(fromCents(5175092587), 51750925.87);
assert.equal(formatRupiah(5175092587), 'Rp51.750.925,87');
assert.equal(formatRupiah(-713674900), '-Rp7.136.749');
assert.equal(formatRupiah(0), 'Rp0');
assert.equal(formatRupiah(50), 'Rp0,50');
assert.equal(parseRupiahInput('Rp1.234.567,89'), 123456789);
assert.equal(parseRupiahInput('1.500'), 150000);
assert.equal(parseRupiahInput('5000'), 500000);
assert.equal(parseRupiahInput('1e3'), null);
assert.equal(parseRupiahInput('90071992547410'), null);
assert.equal(parseRupiahInput(''), null);
assert.equal(parseRupiahInput('-100'), null);
assert.equal(parseRupiahInput('abc'), null);
assert.equal(formatNominalInput('1000000'), '1.000.000');
assert.equal(formatNominalInput('12345,50'), '12.345,50');
assert.equal(formatNominalInput('-5000000', { allowNegative: true }), '-5.000.000');
assert.equal(formatNominalInput('-5000000'), '5.000.000');
assert.equal(formatNominalInput(''), '');
assert.equal(formatTanggalPendek('2026-12-26'), '26 Des 2026');
assert.match(tanggalHariIni(), /^\d{4}-\d{2}-\d{2}$/);
assert.equal(tanggalValid('2024-02-29'), true);
assert.equal(tanggalValid('2025-02-29'), false);
assert.equal(tanggalValid('2000-02-29'), true);
assert.equal(tanggalValid('1900-02-29'), false);
assert.equal(tanggalValid('2026-13-01'), false);
assert.throws(
  () => buatTransaksi({ tipe: 'masuk', kategori: 'infaq_umum', nominal: 1000, tanggal: '2025-02-29' }),
  /Tanggal transaksi tidak valid/,
);
assert.equal(toCents(Number.MAX_VALUE), null);

// --- Kategori: 12 masuk + 12 keluar ---
assert.equal(Object.keys(KATEGORI.masuk).length, 12);
assert.equal(Object.keys(KATEGORI.keluar).length, 12);
for (const tipe of ['masuk', 'keluar']) {
  for (const k of Object.values(KATEGORI[tipe])) {
    assert.ok(['operasional', 'renovasi', 'amanah'].includes(k.grup), `${tipe}/${k.kode} grup invalid`);
  }
}

// --- Skenario uji computeLaporan (semua nilai dalam Rupiah, ekspektasi manual) ---
const data = createInitialData();
data.periode = '2026-06';
data.labelPeriode = 'Juni 2026';
data.saldoAwal = {
  operasional: 1000000,
  talanganRenovasi: 0,
  zakatFisik: 0,
  zakatRekening: 0,
  itikaf: 0,
  kajianSpesial: 0,
};
const txs = [
  ['masuk', 'infaq_jumat', 100000],
  ['masuk', 'infaq_umum', 50000],
  ['masuk', 'donatur_renovasi', 30000],
  ['masuk', 'zakat_fisik', 20000],
  ['keluar', 'pembangunan', 80000],
  ['keluar', 'zakat_fisik', 5000],
  ['keluar', 'itikaf', 2000],
  ['keluar', 'kafalah_petugas', 10000, 'Budi'],
];
for (const [tipe, kategori, nominal, nama] of txs) {
  data.transaksi.push(buatTransaksi({ tipe, kategori, nominal, keterangan: 'uji', nama }));
}
data.rekonsiliasi = { kasKecilFisik: 500000, saldoRekeningBSI: 200000, catatanMutasi: 'uji' };

const l = computeLaporan(data);
const R = (rupiah) => Math.round(rupiah * 100);

// On Balance Sheet
assert.equal(l.onBalanceSheet.saldoAwalOperasional, R(1000000));
assert.equal(l.onBalanceSheet.totalPemasukan, R(150000));
assert.equal(l.onBalanceSheet.bebanRenovasiBersih, R(50000)); // 80rb - 30rb
assert.equal(l.onBalanceSheet.totalPengeluaran, R(60000));   // 10rb + 50rb
assert.equal(l.onBalanceSheet.saldoOperasional, R(1090000));

// Off Balance Sheet
assert.equal(l.offBalanceSheet.zakatFisik, R(15000));
assert.equal(l.offBalanceSheet.itikaf, R(-2000));
assert.equal(l.offBalanceSheet.zakatRekening, 0);
assert.equal(l.offBalanceSheet.kajianSpesial, 0);
assert.equal(l.offBalanceSheet.total, R(13000));
assert.equal(l.offBalanceSheet.zakatMaal, R(15000));

// Saldo total & talangan
assert.equal(l.saldoTotalLaporan, R(1103000));
assert.equal(l.sisaTalangan, R(-50000)); // 0 + 30rb - 80rb

// Check & Balance: TotalRiil = 200rb + 13rb + 500rb = 713rb; selisih = 713rb - 1103rb
assert.equal(l.rekonsiliasi.porsi.offBalanceFisik, R(13000)); // itikaf + kajian + zakatFisik
assert.equal(l.rekonsiliasi.porsi.onBalanceFisik, R(500000));
assert.equal(l.rekonsiliasi.porsi.offBalanceBSI, 0);
assert.equal(l.rekonsiliasi.porsi.onBalanceBSI, R(200000));   // BSI - zakatRekening
assert.equal(l.rekonsiliasi.totalRiilLDPS, R(713000));
assert.equal(l.rekonsiliasi.selisih, R(-390000));
assert.equal(l.rekonsiliasi.status, 'PERLU_CEK');

// Kasus KLIR: paksa selisih <= Rp100
const data2 = structuredClone(data);
data2.rekonsiliasi.saldoRekeningBSI = 590000; // Total riil = Rp1.103.000, sama dengan saldo laporan.
const l2 = computeLaporan(data2);
assert.equal(l2.rekonsiliasi.selisih, 0);
assert.equal(l2.rekonsiliasi.status, 'KLIR');
assert.equal(l2.rekonsiliasi.porsi.onBalanceBSI, R(590000)); // zakatRekening = 0

// Amanah tidak memengaruhi Saldo Operasional (regresi acceptance #2)
const data3 = createInitialData();
data3.transaksi.push(buatTransaksi({ tipe: 'masuk', kategori: 'zakat_rekening', nominal: 57000000 }));
data3.transaksi.push(buatTransaksi({ tipe: 'keluar', kategori: 'itikaf', nominal: 1000 }));
const l3 = computeLaporan(data3);
assert.equal(l3.onBalanceSheet.saldoOperasional, 0);
assert.equal(l3.offBalanceSheet.zakatRekening, 5700000000);
assert.equal(l3.offBalanceSheet.itikaf, -100000);

// --- Sanitizer paket publik ---
const p = buatPaketPublik(data);
const json = JSON.stringify(p);
for (const forbidden of ['transaksi', 'kasKecilFisik', 'saldoRekeningBSI', 'catatanMutasi', 'selisih', 'totalRiilLDPS', 'keterangan', 'penerima', 'tanggal']) {
  assert.ok(!json.includes(`"${forbidden}"`), `kebocoran field: ${forbidden}`);
}
assert.ok(!json.includes('Budi'), 'kebocoran nama penerima');
assert.equal(p.kpi.saldoOperasional, R(1090000));
assert.equal(p.kpi.saldoAwalOperasional, R(1000000));
assert.equal(p.kpi.totalPemasukan, R(150000));
assert.equal(p.danaAmanah.total, R(13000));
assert.equal(p.kebutuhanTalanganRenovasi, R(-50000));
assert.ok(Array.isArray(p.rincian.pemasukan) && p.rincian.pemasukan.length === 3); // jumat, umum, donatur
assert.ok(Array.isArray(p.rincian.pengeluaran) && p.rincian.pengeluaran.length === 2); // pembangunan, kafalah

// Presisi sen majemuk
const d4 = createInitialData();
d4.transaksi.push(buatTransaksi({ tipe: 'masuk', kategori: 'infaq_umum', nominal: 0.1 }));
d4.transaksi.push(buatTransaksi({ tipe: 'masuk', kategori: 'infaq_umum', nominal: 0.2 }));
assert.equal(computeLaporan(d4).onBalanceSheet.totalPemasukan, 30); // 10 + 20 sen, bukan 0.30000000000000004

// --- Ringkasan saldo harian memakai tanggal transaksi terpilih ---
const transaksiHarian = [
  buatTransaksi({ tipe: 'masuk', kategori: 'infaq_umum', nominal: 1000.25, tanggal: '2026-12-24' }),
  buatTransaksi({ tipe: 'keluar', kategori: 'utilitas', nominal: 250.50, tanggal: '2026-12-24' }),
  buatTransaksi({ tipe: 'masuk', kategori: 'infaq_umum', nominal: 500, tanggal: '2026-12-25' }),
];
assert.deepEqual(hitungSaldoHarian(transaksiHarian, '2026-12-24'), {
  masuk: 100025,
  keluar: 25050,
  selisih: 74975,
  jumlah: 2,
});

// --- Tutup Buku ---
const sesudah = terapkanTutupBuku(data);
assert.equal(sesudah.periode, '2026-07');
assert.equal(sesudah.labelPeriode, 'Juli 2026');
assert.equal(sesudah.transaksi.length, 0);
assert.equal(sesudah.saldoAwal.operasional, 1090000);
assert.equal(sesudah.saldoAwal.talanganRenovasi, -50000);
assert.equal(sesudah.saldoAwal.zakatFisik, 15000);
assert.equal(sesudah.saldoAwal.itikaf, -2000);
assert.equal(sesudah.saldoAwal.zakatRekening, 0);
assert.equal(sesudah.saldoAwal.kajianSpesial, 0);
// Saldo akhir bulan baru = saldo awal yang dipindah
const lBaru = computeLaporan(sesudah);
assert.equal(lBaru.onBalanceSheet.saldoOperasional, R(1090000));
assert.equal(lBaru.onBalanceSheet.saldoAwalOperasional, R(1090000));
assert.equal(lBaru.onBalanceSheet.totalPemasukan, 0);
assert.equal(lBaru.offBalanceSheet.total, R(13000));
// Periode Desember menggulir ke Januari tahun depan
const lDes = terapkanTutupBuku({ ...data, periode: '2026-12' });
assert.equal(lDes.periode, '2027-01');
assert.equal(lDes.labelPeriode, 'Januari 2027');

// --- Link Publik: roundtrip encode → decode ---
const { decodePaketParam, paketDariDataLokal } = await import('./src/lib/publicLink.js');
const LZString = (await import('lz-string')).default;
const encoded = LZString.compressToEncodedURIComponent(JSON.stringify(p));
const decoded = decodePaketParam(encoded);
assert.equal(decoded.status, 'ok');
assert.equal(decoded.paket.kpi.saldoOperasional, R(1090000));
assert.equal(decodePaketParam('param-gaje').status, 'invalid');
assert.equal(decodePaketParam(null).status, 'empty');
assert.equal(paketDariDataLokal().status, 'empty'); // tanpa localStorage di Node

console.log('Semua uji financeEngine LULUS.');
console.log('Contoh format:', formatRupiah(l.onBalanceSheet.saldoOperasional), '/', formatRupiah(l.rekonsiliasi.selisih));
