// exportPdf.js — generate file PDF laporan publik (data tersanitasi).
// Lazy-load via dynamic import agar jsPDF tidak masuk bundle awal.

import jsPDF from 'jspdf';
import 'jspdf-autotable'; // side effect: menambahkan doc.autoTable() ke prototype jsPDF
import { buatPaketPublik, formatRupiah } from './financeEngine.js';

const HITAM_TUA = [15, 15, 15];
const HITAM_AKSI = [26, 26, 26];
const ABU_MUDA_BG = [245, 245, 245];
const ABU = [102, 102, 102];
const ABU_MUDA = [107, 114, 128];
const GARIS = [229, 231, 235];
const PUTIH = [255, 255, 255];
const HITAM = [17, 24, 39];

function tambahSectionHeader(doc, startY, judul, subjudul) {
  // Background hijau muda untuk section
  doc.setFillColor(...ABU_MUDA_BG);
  doc.rect(14, startY - 2, doc.internal.pageSize.getWidth() - 28, 18, 'F');
  
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(...HITAM_TUA);
  doc.text(judul, 18, startY + 4);
  
  if (subjudul) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...ABU);
    doc.text(subjudul, 18, startY + 9);
  }
  
  return startY + 22;
}

function tambahInfoCard(doc, x, y, width, height, label, value, warnaValue = HITAM_TUA) {
  // Card background
  doc.setFillColor(249, 250, 251);
  doc.roundedRect(x, y, width, height, 2, 2, 'F');
  
  // Border
  doc.setDrawColor(...GARIS);
  doc.setLineWidth(0.5);
  doc.roundedRect(x, y, width, height, 2, 2, 'S');
  
  // Label
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...ABU_MUDA);
  doc.text(label.toUpperCase(), x + 4, y + 8);
  
  // Value
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(...warnaValue);
  doc.text(value, x + 4, y + 18);
}

function tabelRincian(doc, startY, judul, subjudul, items, total, labelTotal) {
  const newY = tambahSectionHeader(doc, startY, judul, subjudul);

  const rows = items
    .filter((i) => i.nominal !== 0)
    .sort((a, b) => b.nominal - a.nominal)
    .map((i) => [i.nama, formatRupiah(i.nominal)]);

  if (rows.length === 0) {
    rows.push(['Belum ada data pada periode ini', '-']);
  }

  // Tabel dengan styling yang lebih baik
  doc.autoTable({
    startY: newY + 2,
    head: [['Pos', 'Jumlah (Rp)']],
    body: rows,
    foot: [[labelTotal, formatRupiah(total)]],
    theme: 'striped',
    styles: {
      fontSize: 10,
      cellPadding: 3,
      textColor: HITAM,
      lineColor: GARIS,
      lineWidth: 0.1,
    },
    headStyles: {
      fillColor: HITAM_AKSI,
      textColor: PUTIH,
      fontStyle: 'bold',
      fontSize: 10,
    },
    footStyles: {
      fillColor: ABU_MUDA_BG,
      textColor: HITAM_TUA,
      fontStyle: 'bold',
      fontSize: 11,
    },
    alternateRowStyles: {
      fillColor: [249, 250, 251],
    },
    columnStyles: {
      0: { cellWidth: 'auto' },
      1: { halign: 'right', cellWidth: 50 },
    },
    margin: { left: 14, right: 14 },
  });

  return doc.lastAutoTable.finalY + 10;
}

function tabelAmanah(doc, startY, amanah) {
  const newY = tambahSectionHeader(doc, startY, 'Dana Amanah (Off-Balance Sheet)', 'Titipan jamaah di luar neraca operasional.');

  const amanahRows = [
    ['Zakat Maal', formatRupiah(amanah.zakatMaal ?? 0)],
    ["Dana I'tikaf", formatRupiah(amanah.itikaf ?? 0)],
    ['Kajian Spesial', formatRupiah(amanah.kajianSpesial ?? 0)],
  ];

  const totalRows = [
    ['Total Dana Amanah', formatRupiah(amanah.total ?? 0)],
  ];

  doc.autoTable({
    startY: newY + 2,
    body: amanahRows,
    theme: 'striped',
    styles: {
      fontSize: 10,
      cellPadding: 3,
      textColor: HITAM,
      lineColor: GARIS,
      lineWidth: 0.1,
    },
    alternateRowStyles: {
      fillColor: [249, 250, 251],
    },
    columnStyles: {
      1: { halign: 'right', cellWidth: 50 },
    },
    margin: { left: 14, right: 14 },
  });

  // Tabel total terpisah
  doc.autoTable({
    startY: doc.lastAutoTable.finalY + 5,
    body: totalRows,
    theme: 'grid',
    styles: {
      fontSize: 11,
      cellPadding: 4,
      textColor: HITAM_TUA,
      lineColor: HITAM_AKSI,
      lineWidth: 0.5,
    },
    columnStyles: {
      0: { cellWidth: 'auto' },
      1: { halign: 'right', cellWidth: 50 },
    },
    didParseCell: function(data) {
      data.cell.styles.fontStyle = 'bold';
      data.cell.styles.fillColor = ABU_MUDA_BG;
    },
    margin: { left: 14, right: 14 },
  });

  return doc.lastAutoTable.finalY + 10;
}

function tambahFooter(doc) {
  const pageH = doc.internal.pageSize.getHeight();
  const pageW = doc.internal.pageSize.getWidth();
  
  // Garis footer
  doc.setDrawColor(...GARIS);
  doc.setLineWidth(0.5);
  doc.line(14, pageH - 25, pageW - 14, pageH - 25);
  
  // Teks footer
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...ABU);
  
  const footerText = 'Disusun dari pembukuan resmi bendahara dan telah melalui verifikasi kas fisik serta mutasi rekening lembaga. Diterbitkan melalui G-Maal — Masjid Abu Dzar Al-Ghifari Malang.';
  const lines = doc.splitTextToSize(footerText, pageW - 28);
  doc.text(lines, 14, pageH - 20);
  
  // Nomor halaman
  doc.text(`Halaman ${doc.internal.getCurrentPageInfo().pageNumber}`, pageW - 14, pageH - 10, { align: 'right' });
}

// exportPdfLaporan(data) — unduh PDF versi publik (sudah melalui sanitizer).
export function exportPdfLaporan(data) {
  const paket = buatPaketPublik(data);
  
  const doc = new jsPDF({
    unit: 'mm',
    format: 'a4',
    orientation: 'portrait',
    compress: true,
  });
  
  const pageW = doc.internal.pageSize.getWidth();

  // ===== HEADER UTAMA =====
  // Background hitam
  doc.setFillColor(...HITAM_TUA);
  doc.rect(0, 0, pageW, 50, 'F');

  // Logo/Title area
  doc.setTextColor(...PUTIH);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text('Laporan Keuangan Al-Ghifari', 14, 20);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(200, 200, 200);
  doc.text('Masjid Abu Dzar Al-Ghifari Malang • Transparansi Publik', 14, 28);

  // Badge periode
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(14, 33, 60, 10, 2, 2, 'F');
  doc.setTextColor(...HITAM_TUA);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text(`Periode: ${paket.labelPeriode || 'Periode berjalan'}`, 19, 40);

  // ===== HERO SECTION =====
  let y = 60;

  // Info cards untuk KPI utama
  const cardWidth = (pageW - 28 - 8) / 3;
  const cardHeight = 25;
  const cardGap = 4;

  tambahInfoCard(doc, 14, y, cardWidth, cardHeight, 'Saldo Operasional', formatRupiah(paket.kpi?.saldoOperasional ?? 0));
  tambahInfoCard(doc, 14 + cardWidth + cardGap, y, cardWidth, cardHeight, 'Total Pemasukan', formatRupiah(paket.kpi?.totalPemasukan ?? 0));
  tambahInfoCard(doc, 14 + (cardWidth + cardGap) * 2, y, cardWidth, cardHeight, 'Total Pengeluaran', formatRupiah(paket.kpi?.totalPengeluaran ?? 0), [185, 28, 28]);

  y += cardHeight + 15;

  // Cashflow ratio
  const totalArus = (paket.kpi?.totalPemasukan ?? 0) + (paket.kpi?.totalPengeluaran ?? 0);
  if (totalArus > 0 || (paket.kpi?.saldoAwalOperasional ?? 0) !== 0) {
    const pMasuk = totalArus > 0 ? ((paket.kpi?.totalPemasukan ?? 0) / totalArus) * 100 : 0;
    const pKeluar = totalArus > 0 ? ((paket.kpi?.totalPengeluaran ?? 0) / totalArus) * 100 : 0;
    
    // Background card
    doc.setFillColor(249, 250, 251);
    doc.roundedRect(14, y, pageW - 28, 25, 2, 2, 'F');
    doc.setDrawColor(...GARIS);
    doc.setLineWidth(0.5);
    doc.roundedRect(14, y, pageW - 28, 25, 2, 2, 'S');
    
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...HITAM);
    doc.text('Arus Kas Bulan Berjalan', 18, y + 8);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...ABU);
    doc.text(`Saldo Awal: ${formatRupiah(paket.kpi?.saldoAwalOperasional ?? 0)}`, pageW - 18, y + 8, { align: 'right' });
    
    // Progress bar
    const barWidth = pageW - 60;
    const barX = 18;
    const barY = y + 14;
    
    // Background bar
    doc.setFillColor(229, 231, 235);
    doc.roundedRect(barX, barY, barWidth, 4, 1, 1, 'F');
    
    // Pemasukan bar
    doc.setFillColor(...HITAM_AKSI);
    doc.roundedRect(barX, barY, (pMasuk / 100) * barWidth, 4, 1, 1, 'F');
    
    // Label
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...ABU);
    doc.text(`${pMasuk.toFixed(1).replace('.', ',')}% Pemasukan (${formatRupiah(paket.kpi?.totalPemasukan ?? 0)})`, barX, barY + 8);
    doc.text(`${pKeluar.toFixed(1).replace('.', ',')}% Pengeluaran (${formatRupiah(paket.kpi?.totalPengeluaran ?? 0)})`, barX + barWidth, barY + 8, { align: 'right' });
    
    y += 35;
  }

  // Kebutuhan renovasi card
  if (paket.kebutuhanTalanganRenovasi) {
    doc.setFillColor(254, 242, 242);
    doc.roundedRect(14, y, pageW - 28, 18, 2, 2, 'F');
    doc.setDrawColor(252, 165, 165);
    doc.setLineWidth(0.5);
    doc.roundedRect(14, y, pageW - 28, 18, 2, 2, 'S');
    
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(153, 27, 27);
    doc.text('Kebutuhan Renovasi (Talangan Terbuka)', 18, y + 7);
    
    doc.setFontSize(12);
    doc.setTextColor(185, 28, 28);
    const nilaiTalangan = paket.kebutuhanTalanganRenovasi > 0 ? '-' : '';
    doc.text(`${nilaiTalangan}${formatRupiah(Math.abs(paket.kebutuhanTalanganRenovasi))}`, pageW - 18, y + 7, { align: 'right' });
    
    y += 25;
  }

  // ===== TABEL RINCIAN =====
  // Pemasukan
  y = tabelRincian(
    doc,
    y,
    'Sumber Pemasukan',
    'Dukungan rutin jamaah dan donatur renovasi.',
    paket.rincian?.pemasukan ?? [],
    paket.kpi?.totalPemasukan ?? 0,
    'Total Pemasukan',
  );

  // Pengeluaran
  y = tabelRincian(
    doc,
    y,
    'Alokasi Pengeluaran',
    'Penyaluran kafalah, utilitas masjid, kegiatan dakwah, dan pembangunan.',
    paket.rincian?.pengeluaran ?? [],
    paket.kpi?.totalPengeluaran ?? 0,
    'Total Pengeluaran',
  );

  // Dana Amanah
  const amanah = paket.danaAmanah ?? {};
  y = tabelAmanah(doc, y, amanah);

  // ===== FOOTER =====
  tambahFooter(doc);

  // Simpan PDF
  const filename = `g-maal-laporan-${paket.periode || 'periode'}.pdf`;
  doc.save(filename);
}
