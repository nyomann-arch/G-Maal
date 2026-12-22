// exportExcel.js — generate file .xlsx laporan Laporan & Rekonsiliasi (data admin lengkap).
// Modul ini di-lazy-load via dynamic import agar SheetJS tidak masuk bundle awal.

import * as XLSX from 'xlsx';
import { computeLaporan, cariKategori } from './financeEngine.js';

const rupiah = (cents) => (cents ?? 0) / 100;

function sheetDariAoa(nama, aoa) {
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws['!cols'] = aoa.reduce((cols, row) => {
    row.forEach((cell, j) => {
      const len = String(cell ?? '').length;
      cols[j] = Math.max(cols[j] ?? 8, Math.min(len + 2, 48));
    });
    return cols;
  }, []);
  return ws;
}

// Ringkasan — cermin angka Laporan & Rekonsiliasi (On + Off Balance Sheet + Check & Balance)
function bangunSheetRingkasan(l) {
  const obs = l.onBalanceSheet;
  const amanah = l.offBalanceSheet;
  const rek = l.rekonsiliasi;

  return [
    ['G-Maal — Laporan Keuangan'],
    [`Periode`, l.labelPeriode || l.periode || '-'],
    [],
    ['IKHTISAR ON BALANCE SHEET'],
    ['Saldo Awal Operasional', rupiah(obs.saldoAwalOperasional)],
    ['Total Pemasukan Rutin', rupiah(obs.pemasukanRutin)],
    ['Total Pengeluaran Rutin', rupiah(obs.pengeluaranRutin)],
    ['Pemasukan Donatur Renovasi', rupiah(obs.donaturRenovasi)],
    ['Pengeluaran Pembangunan', rupiah(obs.pembangunan)],
    ['Beban Renovasi Bersih', rupiah(obs.bebanRenovasiBersih)],
    ['Total Pemasukan', rupiah(obs.totalPemasukan)],
    ['Total Pengeluaran', rupiah(obs.totalPengeluaran)],
    ['Saldo Operasional Akhir', rupiah(obs.saldoOperasional)],
    [],
    ["DANA AMANAH (OFF BALANCE SHEET)"],
    ["Zakat Maal — Kas Fisik", rupiah(amanah.zakatFisik)],
    ["Zakat Maal — Rekening BSI", rupiah(amanah.zakatRekening)],
    ["Dana I'tikaf", rupiah(amanah.itikaf)],
    ['Kajian Spesial', rupiah(amanah.kajianSpesial)],
    ['Total Dana Amanah', rupiah(amanah.total)],
    ['Zakat Maal (Fisik + Rekening)', rupiah(amanah.zakatMaal)],
    [],
    ['Sisa Talangan Renovasi', rupiah(l.sisaTalangan)],
    ['Saldo Total Laporan (On + Off)', rupiah(l.saldoTotalLaporan)],
    [],
    ['CHECK & BALANCE'],
    ['Kas Kecil Fisik', rupiah(rek.kasKecilFisik)],
    ['Saldo Rekening BSI', rupiah(rek.saldoRekeningBSI)],
    ['Off Balance Fisik', rupiah(rek.porsi.offBalanceFisik)],
    ['On Balance Fisik (Kas Kecil)', rupiah(rek.porsi.onBalanceFisik)],
    ['Off Balance BSI (Zakat Rekening)', rupiah(rek.porsi.offBalanceBSI)],
    ['On Balance BSI', rupiah(rek.porsi.onBalanceBSI)],
    ['Total Riil LDPS', rupiah(rek.totalRiilLDPS)],
    ['Selisih (Riil − Laporan)', rupiah(rek.selisih)],
    ['Status', rek.status],
    [],
    ['Catatan Mutasi', rek.catatanMutasi || '-'],
  ];
}

function bangunSheetRincian(items) {
  const aoa = [
    ['Kode', 'Kategori', 'Grup', 'Nominal (Rp)'],
    ...items
      .slice()
      .sort((a, b) => b.nominal - a.nominal)
      .map((i) => [i.kode, i.nama, i.grup, rupiah(i.nominal)]),
    [],
    ['TOTAL', '', '', rupiah(items.reduce((s, i) => s + i.nominal, 0))],
  ];
  return aoa;
}

function bangunSheetTransaksi(transaksi) {
  return [
    ['ID', 'Tipe', 'Grup', 'Kategori', 'Nominal (Rp)', 'Keterangan', 'Nama'],
    ...transaksi.map((t) => {
      const meta = cariKategori(t.tipe, t.kategori);
      return [
        t.id,
        t.tipe === 'masuk' ? 'Pemasukan' : 'Pengeluaran',
        t.grup ?? meta?.grup ?? '',
        meta?.nama ?? t.kategori,
        rupiah(t.nominal),
        t.keterangan ?? '',
        t.nama ?? '',
      ];
    }),
  ];
}

// exportLaporanExcel(data) — unduh .xlsx berisi seluruh laporan periode berjalan.
export function exportLaporanExcel(data) {
  const l = computeLaporan(data);
  const wb = XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(wb, sheetDariAoa('Ringkasan', bangunSheetRingkasan(l)), 'Ringkasan');
  XLSX.utils.book_append_sheet(
    wb,
    sheetDariAoa('Rincian Pemasukan', bangunSheetRincian(l.rincian.pemasukan)),
    'Rincian Pemasukan',
  );
  XLSX.utils.book_append_sheet(
    wb,
    sheetDariAoa('Rincian Pengeluaran', bangunSheetRincian(l.rincian.pengeluaran)),
    'Rincian Pengeluaran',
  );
  XLSX.utils.book_append_sheet(
    wb,
    sheetDariAoa('Transaksi', bangunSheetTransaksi(data?.transaksi ?? [])),
    'Transaksi',
  );

  const periode = l.periode || 'periode';
  XLSX.writeFile(wb, `g-maal-laporan-${periode}.xlsx`);
}
