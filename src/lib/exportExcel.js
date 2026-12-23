// exportExcel.js — generate file .xlsx laporan Laporan & Rekonsiliasi (data admin lengkap).
// Menggunakan ExcelJS untuk styling yang lebih profesional.

import ExcelJS from 'exceljs';
import { computeLaporan, cariKategori, toCents } from './financeEngine.js';

// formatRupiah lokal — input integer SEN, output "Rp1.234.567".
// Catatan: data `transaksi[].nominal` disimpan dalam Rupiah (bukan sen),
// jadi selalu konversi dulu dengan toCents() sebelum memanggil ini.
const formatRupiah = (cents) => {
  const num = (cents ?? 0) / 100;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(num);
};

// Styling constants
const WARNA_HITAM_TUA = '0F0F0F';
const WARNA_HITAM = '1A1A1A';
const WARNA_ABU = '666666';
const WARNA_GARIS = 'E5E7EB';

async function buatSheetRingkasan(wb, l) {
  const sheet = wb.addWorksheet('Ringkasan');
  const obs = l.onBalanceSheet;
  const amanah = l.offBalanceSheet;
  const rek = l.rekonsiliasi;

  // Title
  sheet.mergeCells('A1:B1');
  const titleCell = sheet.getCell('A1');
  titleCell.value = 'Al-Ghifari — Laporan Keuangan';
  titleCell.font = { name: 'Calibri', size: 16, bold: true, color: { argb: `FF${WARNA_HITAM_TUA}` } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'center' };
  sheet.getRow(1).height = 30;

  // Periode
  sheet.getCell('A2').value = 'Periode';
  sheet.getCell('A2').font = { name: 'Calibri', size: 10, italic: true, color: { argb: `FF${WARNA_ABU}` } };
  sheet.getCell('B2').value = l.labelPeriode || l.periode || '-';
  sheet.getCell('B2').font = { name: 'Calibri', size: 10 };

  let currentRow = 4;

  // Section helper
  function tambahSection(judul, data) {
    sheet.getCell(`A${currentRow}`).value = judul;
    sheet.getCell(`A${currentRow}`).font = { name: 'Calibri', size: 12, bold: true, color: { argb: `FF${WARNA_HITAM}` } };
    sheet.getCell(`A${currentRow}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF5F5F5' } };
    sheet.mergeCells(`A${currentRow}:B${currentRow}`);
    currentRow++;

    data.forEach(([label, value]) => {
      sheet.getCell(`A${currentRow}`).value = label;
      sheet.getCell(`A${currentRow}`).font = { name: 'Calibri', size: 11 };
      sheet.getCell(`B${currentRow}`).value = typeof value === 'number' ? formatRupiah(value) : value;
      sheet.getCell(`B${currentRow}`).font = { name: 'Calibri', size: 11, color: { argb: `FF${WARNA_HITAM_TUA}` } };
      sheet.getCell(`B${currentRow}`).alignment = { horizontal: 'right' };
      currentRow++;
    });
    currentRow++;
  }

  tambahSection('IKHTISAR ON BALANCE SHEET', [
    ['Saldo Awal Operasional', obs.saldoAwalOperasional],
    ['Total Pemasukan Rutin', obs.pemasukanRutin],
    ['Total Pengeluaran Rutin', obs.pengeluaranRutin],
    ['Pemasukan Donatur Renovasi', obs.donaturRenovasi],
    ['Pengeluaran Pembangunan', obs.pembangunan],
    ['Beban Renovasi Bersih', obs.bebanRenovasiBersih],
    ['Total Pemasukan', obs.totalPemasukan],
    ['Total Pengeluaran', obs.totalPengeluaran],
    ['Saldo Operasional Akhir', obs.saldoOperasional],
  ]);

  tambahSection("DANA AMANAH (OFF BALANCE SHEET)", [
    ["Zakat Maal — Kas Fisik", amanah.zakatFisik],
    ["Zakat Maal — Rekening BSI", amanah.zakatRekening],
    ["Dana I'tikaf", amanah.itikaf],
    ['Kajian Spesial', amanah.kajianSpesial],
    ['Total Dana Amanah', amanah.total],
    ['Zakat Maal (Fisik + Rekening)', amanah.zakatMaal],
  ]);

  tambahSection('SALDO TOTAL', [
    ['Sisa Talangan Renovasi', l.sisaTalangan],
    ['Saldo Total Laporan (On + Off)', l.saldoTotalLaporan],
  ]);

  tambahSection('CHECK & BALANCE', [
    ['Kas Kecil Fisik', rek.kasKecilFisik],
    ['Saldo Rekening BSI', rek.saldoRekeningBSI],
    ['Off Balance Fisik', rek.porsi.offBalanceFisik],
    ['On Balance Fisik (Kas Kecil)', rek.porsi.onBalanceFisik],
    ['Off Balance BSI (Zakat Rekening)', rek.porsi.offBalanceBSI],
    ['On Balance BSI', rek.porsi.onBalanceBSI],
    ['Total Riil LDPS', rek.totalRiilLDPS],
    ['Selisih (Riil − Laporan)', rek.selisih],
    ['Status', rek.status],
  ]);

  // Catatan Mutasi
  sheet.getCell(`A${currentRow}`).value = 'Catatan Mutasi';
  sheet.getCell(`A${currentRow}`).font = { name: 'Calibri', size: 11, bold: true };
  sheet.mergeCells(`B${currentRow}:B${currentRow + 2}`);
  sheet.getCell(`B${currentRow}`).value = rek.catatanMutasi || '-';
  sheet.getCell(`B${currentRow}`).alignment = { wrapText: true, vertical: 'top' };

  // Column widths
  sheet.getColumn('A').width = 35;
  sheet.getColumn('B').width = 20;

  // Borders
  sheet.eachRow((row) => {
    row.eachCell((cell) => {
      cell.border = {
        top: { style: 'thin', color: { argb: `FF${WARNA_GARIS}` } },
        left: { style: 'thin', color: { argb: `FF${WARNA_GARIS}` } },
        bottom: { style: 'thin', color: { argb: `FF${WARNA_GARIS}` } },
        right: { style: 'thin', color: { argb: `FF${WARNA_GARIS}` } },
      };
    });
  });
}

async function buatSheetRincian(wb, judul, items) {
  const sheet = wb.addWorksheet(judul);
  
  // Header
  const headers = ['Kode', 'Kategori', 'Grup', 'Nominal (Rp)'];
  const headerRow = sheet.getRow(1);
  headerRow.values = headers;
  headerRow.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${WARNA_HITAM}` } };
  headerRow.alignment = { vertical: 'middle', horizontal: 'center' };
  headerRow.height = 20;

  // Data rows
  const sortedItems = items
    .filter(i => i.nominal !== 0)
    .sort((a, b) => b.nominal - a.nominal);

  sortedItems.forEach((item, index) => {
    const row = sheet.getRow(index + 2);
    row.values = [
      item.kode,
      item.nama,
      item.grup,
      formatRupiah(item.nominal),
    ];
    row.font = { name: 'Calibri', size: 11 };
    row.alignment = { vertical: 'middle' };
    
    // Right align nominal
    row.getCell(4).alignment = { horizontal: 'right' };
    row.getCell(4).font = { name: 'Calibri', size: 11, color: { argb: `FF${WARNA_HITAM_TUA}` } };
  });

  // Total row
  const totalRow = sheet.getRow(sortedItems.length + 2);
  const total = sortedItems.reduce((sum, i) => sum + i.nominal, 0);
  totalRow.values = ['TOTAL', '', '', formatRupiah(total)];
  totalRow.font = { name: 'Calibri', size: 11, bold: true, color: { argb: `FF${WARNA_HITAM_TUA}` } };
  totalRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF5F7F5' } };
  totalRow.getCell(4).alignment = { horizontal: 'right' };

  // Column widths
  sheet.getColumn(1).width = 15;
  sheet.getColumn(2).width = 35;
  sheet.getColumn(3).width = 20;
  sheet.getColumn(4).width = 20;

  // Borders
  sheet.eachRow((row) => {
    row.eachCell((cell) => {
      cell.border = {
        top: { style: 'thin', color: { argb: `FF${WARNA_GARIS}` } },
        left: { style: 'thin', color: { argb: `FF${WARNA_GARIS}` } },
        bottom: { style: 'thin', color: { argb: `FF${WARNA_GARIS}` } },
        right: { style: 'thin', color: { argb: `FF${WARNA_GARIS}` } },
      };
    });
  });
}

async function buatSheetTransaksi(wb, transaksi) {
  const sheet = wb.addWorksheet('Transaksi');
  
  // Header — transaksi tidak menyimpan tanggal, jadi kolom Tanggal dihilangkan
  const headers = ['ID', 'Tipe', 'Kategori', 'Nominal (Rp)', 'Keterangan', 'Nama'];
  const headerRow = sheet.getRow(1);
  headerRow.values = headers;
  headerRow.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${WARNA_HITAM}` } };
  headerRow.alignment = { vertical: 'middle', horizontal: 'center' };
  headerRow.height = 20;

  // Data rows
  transaksi.forEach((t, index) => {
    const meta = cariKategori(t.tipe, t.kategori);
    const row = sheet.getRow(index + 2);
    row.values = [
      t.id,
      t.tipe === 'masuk' ? 'Pemasukan' : 'Pengeluaran',
      meta?.nama ?? t.kategori,
      formatRupiah(toCents(t.nominal) ?? 0),
      t.keterangan ?? '',
      t.nama ?? '',
    ];
    row.font = { name: 'Calibri', size: 11 };
    row.alignment = { vertical: 'middle' };
    
    // Right align nominal (kolom ke-4)
    row.getCell(4).alignment = { horizontal: 'right' };
    row.getCell(4).font = { name: 'Calibri', size: 11, color: { argb: `FF${WARNA_HITAM_TUA}` } };
  });

  // Column widths
  sheet.getColumn(1).width = 20;
  sheet.getColumn(2).width = 12;
  sheet.getColumn(3).width = 25;
  sheet.getColumn(4).width = 20;
  sheet.getColumn(5).width = 30;
  sheet.getColumn(6).width = 20;

  // Borders
  sheet.eachRow((row) => {
    row.eachCell((cell) => {
      cell.border = {
        top: { style: 'thin', color: { argb: `FF${WARNA_GARIS}` } },
        left: { style: 'thin', color: { argb: `FF${WARNA_GARIS}` } },
        bottom: { style: 'thin', color: { argb: `FF${WARNA_GARIS}` } },
        right: { style: 'thin', color: { argb: `FF${WARNA_GARIS}` } },
      };
    });
  });
}

// exportLaporanExcel(data) — unduh .xlsx berisi seluruh laporan periode berjalan.
export async function exportLaporanExcel(data) {
  const l = computeLaporan(data);

  const wb = new ExcelJS.Workbook();
  wb.creator = 'G-Maal';
  wb.lastModifiedBy = 'G-Maal';
  wb.created = new Date();
  wb.modified = new Date();

  await buatSheetRingkasan(wb, l);
  await buatSheetRincian(wb, 'Rincian Pemasukan', l.rincian.pemasukan);
  await buatSheetRincian(wb, 'Rincian Pengeluaran', l.rincian.pengeluaran);
  await buatSheetTransaksi(wb, data?.transaksi ?? []);

  const periode = l.periode || 'periode';
  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `g-maal-laporan-${periode}.xlsx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
