// exportPdf.js — generate file PDF laporan publik (data tersanitasi).
// Lazy-load via dynamic import agar jsPDF tidak masuk bundle awal.

import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { buatPaketPublik, formatRupiah } from './financeEngine.js';

const HIJAU_TUA = [11, 36, 28];
const HIJAU = [14, 122, 82];
const ABU = [90, 96, 92];
const GARIS = [220, 224, 222];

function tabelRincian(doc, startY, judul, subjudul, items, total, labelTotal) {
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...HIJAU_TUA);
  doc.text(judul, 14, startY);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...ABU);
  doc.text(subjudul, 14, startY + 5);

  const rows = items
    .filter((i) => i.nominal !== 0)
    .sort((a, b) => b.nominal - a.nominal)
    .map((i) => [i.nama, formatRupiah(i.nominal)]);

  autoTable(doc, {
    startY: startY + 9,
    head: [['Pos', 'Jumlah (Rp)']],
    body: rows.length ? rows : [['Belum ada data', '-']],
    foot: [[labelTotal, formatRupiah(total)]],
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 2.5, textColor: [30, 34, 33] },
    headStyles: { fillColor: HIJAU, textColor: 255, fontStyle: 'bold' },
    footStyles: { fillColor: [245, 247, 245], textColor: HIJAU_TUA, fontStyle: 'bold' },
    columnStyles: { 1: { halign: 'right' } },
    margin: { left: 14, right: 14 },
  });

  return doc.lastAutoTable.finalY + 8;
}

// exportPdfLaporan(data) — unduh PDF versi publik (sudah melalui sanitizer).
export function exportPdfLaporan(data) {
  const paket = buatPaketPublik(data);
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();

  // Header
  doc.setFillColor(...HIJAU_TUA);
  doc.rect(0, 0, pageW, 42, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('Laporan Keuangan Ghifari', 14, 16);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(190, 215, 205);
  doc.text('Transparansi Publik Jamaah & Donatur', 14, 22);
  doc.text(`Periode: ${paket.labelPeriode || 'Periode berjalan'}`, 14, 33);

  // Hero figures
  let y = 52;
  doc.setTextColor(...ABU);
  doc.setFontSize(9);
  doc.text('SALDO OPERASIONAL AKHIR', 14, y);
  doc.setTextColor(...HIJAU_TUA);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text(formatRupiah(paket.kpi?.saldoOperasional ?? 0), 14, y + 9);

  const totalArus = (paket.kpi?.totalPemasukan ?? 0) + (paket.kpi?.totalPengeluaran ?? 0);
  if (totalArus > 0) {
    const pMasuk = (((paket.kpi?.totalPemasukan ?? 0) / totalArus) * 100).toFixed(1).replace('.', ',');
    const pKeluar = (((paket.kpi?.totalPengeluaran ?? 0) / totalArus) * 100).toFixed(1).replace('.', ',');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...ABU);
    doc.text(`Arus kas: Pemasukan ${pMasuk}% — Pengeluaran ${pKeluar}%`, 14, y + 18);
  }

  // Kebutuhan renovasi
  if (paket.kebutuhanTalanganRenovasi) {
    doc.setDrawColor(217, 119, 6);
    doc.setLineWidth(0.8);
    doc.line(14, y + 23, pageW - 14, y + 23);
    doc.setFontSize(9);
    doc.setTextColor(146, 64, 14);
    doc.text('Kebutuhan Renovasi (Talangan Terbuka)', 14, y + 28);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(
      `${paket.kebutuhanTalanganRenovasi > 0 ? '-' : ''}${formatRupiah(Math.abs(paket.kebutuhanTalanganRenovasi))}`,
      pageW - 14,
      y + 28,
      { align: 'right' },
    );
    y += 8;
  }

  // Tabel rincian
  y = tabelRincian(
    doc,
    y + (paket.kebutuhanTalanganRenovasi ? 8 : 4),
    'Sumber Pemasukan',
    'Dukungan rutin jamaah dan donatur renovasi.',
    paket.rincian?.pemasukan ?? [],
    paket.kpi?.totalPemasukan ?? 0,
    'Total Pemasukan',
  );

  y = tabelRincian(
    doc,
    y,
    'Alokasi Pengeluaran',
    'Penyaluran kafalah, utilitas masjid, kegiatan dakwah, dan pembangunan.',
    paket.rincian?.pengeluaran ?? [],
    paket.kpi?.totalPengeluaran ?? 0,
    'Total Pengeluaran',
  );

  // Dana amanah
  const amanah = paket.danaAmanah ?? {};
  const amanahRows = [
    ['Zakat Maal', formatRupiah(amanah.zakatMaal ?? 0)],
    ["Dana I'tikaf", formatRupiah(amanah.itikaf ?? 0)],
    ['Kajian Spesial', formatRupiah(amanah.kajianSpesial ?? 0)],
    ['Total Dana Amanah', formatRupiah(amanah.total ?? 0)],
  ];
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...HIJAU_TUA);
  doc.text('Dana Amanah (Off-Balance Sheet)', 14, y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...ABU);
  doc.text('Titipan jamaah di luar neraca operasional.', 14, y + 5);

  autoTable(doc, {
    startY: y + 9,
    body: amanahRows,
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 2.5, textColor: [30, 34, 33] },
    columnStyles: { 1: { halign: 'right' } },
    didParseCell: (data) => {
      if (data.row.index === amanahRows.length - 1) {
        data.cell.styles.fontStyle = 'bold';
        data.cell.styles.fillColor = [245, 247, 245];
      }
    },
    margin: { left: 14, right: 14 },
  });
  y = doc.lastAutoTable.finalY + 10;

  // Footer — pindah ke halaman baru bila tabel memenuhi halaman
  // (A4 tinggi 297mm; sisakan ruang footer ±12mm).
  if (y > 280) {
    doc.addPage();
    y = 20;
  }
  doc.setDrawColor(...GARIS);
  doc.line(14, y, pageW - 14, y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...ABU);
  doc.text(
    'Disusun dari pembukuan resmi bendahara dan telah melalui verifikasi kas fisik serta mutasi rekening lembaga. Diterbitkan melalui G-Maal.',
    14,
    y + 5,
    { maxWidth: pageW - 28 },
  );

  doc.save(`g-maal-laporan-${paket.periode || 'periode'}.pdf`);
}
