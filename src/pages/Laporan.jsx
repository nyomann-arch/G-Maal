import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useData } from '../context/useData';
import {
  AMANAH_KATEGORI,
  buatPaketPublik,
  cariKategori,
  computeLaporan,
  formatRupiah,
  formatRupiahTanda,
  formatTanggalPendek,
  hitungSaldoHarian,
  tanggalHariIni,
  toCents,
} from '../lib/financeEngine';
import { arsipkanPeriode, pesanErrorSupabase, supabaseTerkonfigurasi } from '../lib/supabase';
import { labelDariPeriode, periodeBerikutnya } from '../lib/periode';
import PanelCheckBalance from '../components/PanelCheckBalance';
import LinkPublikModal from '../components/LinkPublikModal';
import ConfirmDialog from '../components/ConfirmDialog';
import CustomMonthPicker from '../components/CustomMonthPicker';
import CustomDatePicker from '../components/CustomDatePicker';
import { showToast } from '../lib/toast';

const AMANAH_ROWS = [
  { key: 'zakatFisik', label: 'Zakat Maal — Kas Fisik' },
  { key: 'zakatRekening', label: 'Zakat Maal — Rekening BSI' },
  { key: 'itikaf', label: "Dana I'tikaf" },
  { key: 'kajianSpesial', label: 'Kajian Spesial' },
];

// IkhtisarNeraca — tabel "Ikhtisar On Balance Sheet" sesuai desain HTML.
function IkhtisarNeraca({ obs }) {
  // Baris beban menampilkan posisi net renovasi (donatur − pembangunan),
  // senada dengan formula "(Pembangunan − Donatur)" pada desain.
  const bebanTampil = -obs.bebanRenovasiBersih;

  const rows = [
    { label: 'Saldo Awal Operasional', cents: obs.saldoAwalOperasional, tone: 'netral' },
    { label: 'Total Pemasukan Rutin', cents: obs.pemasukanRutin, tone: 'masuk' },
    { label: 'Total Pengeluaran Rutin', cents: -obs.pengeluaranRutin, tone: 'keluar' },
    {
      label: `Beban Renovasi Bersih (${formatRupiah(obs.pembangunan)} − ${formatRupiah(obs.donaturRenovasi)})`,
      cents: bebanTampil,
      tone: bebanTampil >= 0 ? 'masuk' : 'keluar',
      tanda: true,
    },
  ];

  const toneClass = {
    netral: 'text-on-surface',
    masuk: 'text-ghifari-green',
    keluar: 'text-secondary',
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="font-headline text-headline-lg text-on-surface">
          Ikhtisar On Balance Sheet
        </h2>
        <span className="font-label text-label-sm uppercase text-on-surface-variant">
          Kas Operasional
        </span>
      </div>

      <div className="w-full overflow-x-auto rounded-md border border-outline-variant bg-surface-container-lowest">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-outline-variant bg-surface-container-low">
              <th scope="col" className="px-6 py-2">
                <span className="font-label text-label-sm uppercase text-on-surface-variant">
                  Komponen Neraca
                </span>
              </th>
              <th scope="col" className="px-6 py-2 text-right">
                <span className="font-label text-label-sm uppercase text-on-surface-variant">
                  Nominal (Rp)
                </span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant">
            {rows.map((r) => (
              <tr key={r.label}>
                <td className="px-6 py-2 font-body text-body-md text-on-surface">{r.label}</td>
                <td
                  className={`px-6 py-2 text-right font-mono text-mono-md tabular-nums ${toneClass[r.tone]}`}
                >
                  {r.tanda ? formatRupiahTanda(r.cents) : formatRupiah(r.cents)}
                </td>
              </tr>
            ))}
            <tr className="bg-surface-container-low">
              <td className="px-6 py-2 font-label text-label-lg text-on-surface">
                Saldo Operasional Akhir
              </td>
              <td className="px-6 py-2 text-right font-mono text-mono-md tabular-nums text-ghifari-green">
                {formatRupiah(obs.saldoOperasional)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

// KartuSaldo — kartu monumental Saldo Operasional Akhir (rail kanan).
function KartuSaldo({ nilai }) {
  return (
    <div className="flex flex-col gap-1 rounded-md border border-outline-variant bg-surface-container-lowest p-6">
      <span className="font-label text-label-sm uppercase text-on-surface-variant">
        Saldo Operasional Akhir
      </span>
      <span className="font-display text-display-md-mobile tabular-nums text-ghifari-green lg:text-display-md">
        {formatRupiah(nilai)}
      </span>
      <p className="mt-1 font-body text-body-md text-on-surface-variant text-pretty">
        Kas operasional bersih yang tersedia untuk kegiatan rutin masjid.
      </p>
    </div>
  );
}

// KartuTalangan — kartu Sisa Talangan Renovasi (rail kanan).
function KartuTalangan({ sisaTalangan, saldoAwalTalangan }) {
  return (
    <div className="flex flex-col gap-4 rounded-md border border-outline-variant bg-surface-container-low p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-label text-label-sm uppercase text-warning">Talangan Renovasi</span>
        <span className="text-right font-mono text-mono-sm tabular-nums text-on-surface-variant">
          Saldo lalu: {formatRupiah(toCents(saldoAwalTalangan) ?? 0)}
        </span>
      </div>
      <div>
        <span className="block font-label text-label-lg text-on-surface-variant">
          Sisa Talangan (Kebutuhan Muhsinin)
        </span>
        <span className="mt-1 block font-display text-display-md-mobile tabular-nums text-warning lg:text-display-md">
          {formatRupiah(sisaTalangan)}
        </span>
      </div>
      <p className="font-body text-body-md text-on-surface-variant text-pretty">
        Kekurangan dana pembangunan yang sementara ditalangi oleh kas operasional masjid.
      </p>
    </div>
  );
}

// KartuAmanah — kartu Dana Amanah Off Balance Sheet (rail kanan).
function KartuAmanah({ amanah, saldoAwal, mutasi, saldoTotalLaporan, labelPeriode }) {
  return (
    <div className="flex flex-col overflow-hidden rounded-md border border-outline-variant bg-surface-container-lowest">
      <div className="flex flex-col gap-1 border-b border-outline-variant p-6">
        <span className="font-label text-label-sm uppercase text-info">
          Dana Amanah (Off Balance Sheet)
        </span>
        <h2 className="font-headline text-headline-md text-on-surface">
          Titipan Zakat, I'tikaf &amp; Kajian
        </h2>
      </div>

      <div className="divide-y divide-outline-variant">
        {AMANAH_ROWS.map(({ key, label }) => (
          <div
            key={key}
            className="flex items-center justify-between gap-2 px-6 py-4"
          >
            <div>
              <span className="block font-label text-label-lg text-on-surface">{label}</span>
              <span className="font-body text-body-md text-on-surface-variant">
                Awal {formatRupiah(toCents(saldoAwal?.[key]) ?? 0)} · Masuk{' '}
                {formatRupiah(mutasi[key]?.masuk ?? 0)} · Keluar{' '}
                {formatRupiah(mutasi[key]?.keluar ?? 0)}
              </span>
            </div>
            <span className="shrink-0 text-right font-mono text-mono-md tabular-nums text-info">
              {formatRupiah(amanah[key])}
            </span>
          </div>
        ))}
      </div>

      <div className="flex flex-col items-center gap-1 border-t border-outline-variant bg-surface-container-low p-6 text-center">
        <span className="font-label text-label-sm text-on-surface-variant">
          Total Off Balance Sheet
        </span>
        <span className="font-mono text-mono-lg tabular-nums text-info">
          {formatRupiah(amanah.total)}
        </span>
        <span className="mt-4 font-label text-label-sm text-on-surface-variant">
          Saldo Total Laporan (On + Off) · {labelPeriode}
        </span>
        <span className="font-mono text-mono-lg tabular-nums text-on-surface">
          {formatRupiah(saldoTotalLaporan)}
        </span>
      </div>
    </div>
  );
}

function RingkasanSaldoHarian({ transaksi }) {
  const [tanggal, setTanggal] = useState(() => tanggalHariIni());
  const ringkasan = useMemo(
    () => hitungSaldoHarian(transaksi, tanggal),
    [transaksi, tanggal],
  );
  const items = [
    { label: 'Pemasukan', nilai: ringkasan.masuk, tone: 'text-ghifari-green' },
    { label: 'Pengeluaran', nilai: ringkasan.keluar, tone: 'text-secondary' },
    {
      label: 'Selisih Harian',
      nilai: ringkasan.selisih,
      tone: ringkasan.selisih >= 0 ? 'text-ghifari-green' : 'text-secondary',
      tanda: true,
    },
  ];

  return (
    <section
      className="animate-fade-up mb-8 rounded-md border border-outline-variant bg-surface-container-lowest p-4 sm:p-5"
      aria-labelledby="saldo-harian-title"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant pb-3">
        <div>
          <h2 id="saldo-harian-title" className="font-headline text-title-md text-on-surface">
            Saldo Harian
          </h2>
          <p className="font-body text-label-sm text-on-surface-variant">
            {formatTanggalPendek(tanggal)} · {ringkasan.jumlah} transaksi
          </p>
        </div>
        <CustomDatePicker
          value={tanggal}
          onChange={setTanggal}
          ariaLabel="Pilih tanggal ringkasan saldo harian"
        />
      </div>

      <dl className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {items.map(({ label, nilai, tone, tanda }) => (
          <div key={label} className="rounded bg-surface-container-low px-3.5 py-2.5">
            <dt className="font-label text-label-sm text-on-surface-variant">{label}</dt>
            <dd className={`mt-0.5 font-mono text-mono-md font-semibold tabular-nums ${tone}`}>
              {tanda ? formatRupiahTanda(nilai) : formatRupiah(nilai)}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default function Laporan() {
  const { data, setPeriode, updateRekonsiliasi, tutupBuku } = useData();
  const navigate = useNavigate();
  const [linkOpen, setLinkOpen] = useState(false);
  const [tutupBukuOpen, setTutupBukuOpen] = useState(false);
  const [sedangTutup, setSedangTutup] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);

  async function handleEksporExcel() {
    setExporting(true);
    try {
      const { exportLaporanExcel } = await import('../lib/exportExcel');
      await exportLaporanExcel(data);
      showToast.success('Laporan Excel berhasil diunduh');
    } catch (err) {
      console.error('Excel export error:', err);
      showToast.error('Gagal membuat file Excel: ' + (err?.message || err));
    } finally {
      setExporting(false);
    }
  }

  async function handleEksporPdf() {
    setExportingPdf(true);
    try {
      const { exportPdfLaporan } = await import('../lib/exportPdf');
      exportPdfLaporan(data);
      showToast.success('Laporan PDF berhasil diunduh');
    } catch (err) {
      console.error('PDF export error:', err);
      showToast.error('Gagal membuat file PDF: ' + (err?.message || err));
    } finally {
      setExportingPdf(false);
    }
  }

  const l = useMemo(() => computeLaporan(data), [data]);
  const obs = l.onBalanceSheet;
  const amanah = l.offBalanceSheet;
  const periodeLabel = data.labelPeriode || 'periode berjalan';
  const periodeBerikutnyaLabel =
    labelDariPeriode(periodeBerikutnya(data.periode)) || 'bulan berikutnya';

  // Mutasi per bucket amanah untuk sub-teks "Awal · Masuk · Keluar".
  const amanahMutasi = useMemo(() => {
    const buckets = {};
    for (const key of ['zakatFisik', 'zakatRekening', 'itikaf', 'kajianSpesial']) {
      buckets[key] = { masuk: 0, keluar: 0 };
    }
    for (const t of data.transaksi) {
      const meta = cariKategori(t.tipe, t.kategori);
      const bucket = meta ? AMANAH_KATEGORI[meta.kode] : null;
      if (!bucket || !buckets[bucket]) continue;
      const cents = toCents(t.nominal) ?? 0;
      if (t.tipe === 'masuk') buckets[bucket].masuk += cents;
      else buckets[bucket].keluar += cents;
    }
    return buckets;
  }, [data.transaksi]);

  // Fase 2 Supabase: sebelum data direset, snapshot paket publik (sudah
  // tersanitasi buatPaketPublik) diarsip ke riwayat_laporan per periode.
  // Kegagalan arsip TIDAK membatalkan tutup buku — localStorage tetap
  // source of truth (docs/04-roadmap-supabase.md §Fase 2).
  async function handleTutupBukuConfirm() {
    if (sedangTutup) return;
    setSedangTutup(true);
    try {
      if (supabaseTerkonfigurasi() && /^\d{4}-\d{2}$/.test(data.periode ?? '')) {
        const hasil = await arsipkanPeriode(buatPaketPublik(data));
        if (hasil.ok) {
          showToast.success(`Periode ${data.periode} diarsipkan ke cloud`);
        } else {
          const pesan = pesanErrorSupabase(hasil.error);
          showToast.error(
            hasil.error === 'passcode_salah'
              ? `${pesan} — arsip dilewati`
              : `${pesan} Tutup buku tetap dilanjutkan.`,
          );
        }
      }
      tutupBuku();
      showToast.success('Tutup buku berhasil!');
    } catch (e) {
      console.error('Tutup buku gagal:', e);
      showToast.error('Tutup buku gagal — coba lagi.');
    } finally {
      setSedangTutup(false);
      setTutupBukuOpen(false);
    }
  }

  function handleTutupBukuClick() {
    setTutupBukuOpen(true);
  }

  return (
    <div>
      {/* Hero editorial 7:5 — judul & periode kiri, aksi Link Publik & ekspor kanan */}
      <section className="animate-fade-up mb-8 grid grid-cols-1 items-end gap-6 border-b border-outline-variant pb-6 lg:mb-12 lg:grid-cols-12 lg:gap-8 lg:pb-8">
        <div className="flex flex-col gap-3 lg:col-span-7">
          <div className="flex flex-col gap-1">
            <h1 className="font-display text-display-lg-mobile text-on-surface text-balance lg:text-display-lg">
              Laporan &amp; Rekonsiliasi
            </h1>
            <p className="max-w-prose font-body text-body-lg text-on-surface-variant text-pretty">
              Neraca operasional, dana amanah, dan rekonsiliasi kas.
            </p>
          </div>
          <div className="flex">
            <CustomMonthPicker
              value={data.periode}
              onChange={setPeriode}
              className="w-full justify-between sm:w-auto sm:justify-start"
            />
          </div>
        </div>
        <div className="flex flex-col gap-2 lg:col-span-5 lg:items-end">
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap lg:justify-end">
            <button
              type="button"
              onClick={() => setLinkOpen(true)}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded bg-ghifari-green px-3.5 py-2 font-label text-label-md text-on-ghifari-green transition duration-150 hover:bg-primary active:scale-[0.98] sm:px-4 sm:text-label-lg"
            >
              <span className="material-symbols-outlined text-[18px] sm:text-headline-md" aria-hidden="true">
                cloud_upload
              </span>
              Publikasikan
            </button>
            <button
              type="button"
              onClick={handleEksporExcel}
              disabled={exporting}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2 font-label text-label-md text-on-surface transition duration-150 hover:bg-surface-container active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 sm:px-4 sm:text-label-lg"
            >
              <span
                className={`material-symbols-outlined text-[18px] sm:text-headline-md ${exporting ? 'animate-spin' : ''}`}
                aria-hidden="true"
              >
                {exporting ? 'progress_activity' : 'download'}
              </span>
              {exporting ? 'Menyiapkan…' : 'Ekspor Excel'}
            </button>
            <button
              type="button"
              onClick={handleEksporPdf}
              disabled={exportingPdf}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2 font-label text-label-md text-on-surface transition duration-150 hover:bg-surface-container active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 sm:px-4 sm:text-label-lg"
            >
              <span
                className={`material-symbols-outlined text-[18px] sm:text-headline-md ${exportingPdf ? 'animate-spin' : ''}`}
                aria-hidden="true"
              >
                {exportingPdf ? 'progress_activity' : 'picture_as_pdf'}
              </span>
              {exportingPdf ? 'Menyiapkan…' : 'Ekspor PDF'}
            </button>
            <button
              type="button"
              onClick={() => navigate('/admin/kesimpulan')}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2 font-label text-label-md text-on-surface transition duration-150 hover:bg-surface-container active:scale-[0.98] sm:px-4 sm:text-label-lg"
            >
              <span className="material-symbols-outlined text-[18px] sm:text-headline-md" aria-hidden="true">
                visibility
              </span>
              Pratinjau Publik
            </button>
          </div>
          <span className="font-body text-body-md text-on-surface-variant lg:text-right">
            Otomatis menyaring data sensitif internal
          </span>
        </div>
      </section>

      <RingkasanSaldoHarian transaksi={data.transaksi} />

      {/* Workbench asimetris 7:5 */}
      <section className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* Kolom kiri (7): ikhtisar neraca + check & balance */}
        <div className="flex flex-col gap-12 lg:col-span-7">
          <div className="animate-fade-up" style={{ animationDelay: '200ms' }}>
            <IkhtisarNeraca obs={obs} />
          </div>
          <div className="animate-fade-up" style={{ animationDelay: '280ms' }}>
            <PanelCheckBalance
              l={l}
              rekonsiliasi={data.rekonsiliasi ?? {}}
              onUpdate={updateRekonsiliasi}
              onTutupBukuClick={handleTutupBukuClick}
              periodeBerikutnya={periodeBerikutnyaLabel}
            />
          </div>
        </div>

        {/* Kolom kanan (5): rail saldo, talangan & amanah */}
        <div className="flex flex-col gap-8 lg:col-span-5">
          <div className="animate-fade-up" style={{ animationDelay: '240ms' }}>
            <KartuSaldo nilai={obs.saldoOperasional} />
          </div>
          <div className="animate-fade-up" style={{ animationDelay: '320ms' }}>
            <KartuTalangan
              sisaTalangan={l.sisaTalangan}
              saldoAwalTalangan={data.saldoAwal?.talanganRenovasi}
            />
          </div>
          <div className="animate-fade-up" style={{ animationDelay: '400ms' }}>
            <KartuAmanah
              amanah={amanah}
              saldoAwal={data.saldoAwal}
              mutasi={amanahMutasi}
              saldoTotalLaporan={l.saldoTotalLaporan}
              labelPeriode={periodeLabel}
            />
          </div>
        </div>
      </section>

      <LinkPublikModal open={linkOpen} onClose={() => setLinkOpen(false)} />
      <ConfirmDialog
        open={tutupBukuOpen}
        title="Tutup Buku Bulan Ini"
        message={`Tutup buku periode ${data.labelPeriode || data.periode}?\n\nSeluruh saldo akhir akan dipindahkan sebagai saldo awal bulan berikutnya dan daftar transaksi akan dikosongkan. Lanjutkan?`}
        confirmText={sedangTutup ? 'Menyimpan…' : 'Tutup Buku'}
        cancelText="Batal"
        variant="danger"
        busy={sedangTutup}
        onConfirm={handleTutupBukuConfirm}
        onCancel={() => setTutupBukuOpen(false)}
      />
    </div>
  );
}
