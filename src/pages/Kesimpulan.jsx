import { formatRupiah } from '../lib/financeEngine';

const GRUP_LABEL = {
  operasional: 'Operasional Rutin',
  renovasi: 'Renovasi',
};

function GrupRincian({ judul, items, tipe }) {
  const grupTerisi = [...new Set(items.map((i) => i.grup))];
  return (
    <section className="rounded-lg border border-outline-variant bg-surface-container-lowest">
      <header className="border-b border-outline-variant px-5 py-4">
        <h2 className="font-display text-headline-md">{judul}</h2>
        <p className="text-body-md text-on-surface-variant">
          Rincian per kategori {tipe} periode berjalan
        </p>
      </header>
      <div className="px-5 py-2">
        {grupTerisi.map((grup) => (
          <div key={grup} className="py-3 first:pt-4 last:pb-4">
            <p className="mb-1 text-label-sm uppercase tracking-widest text-on-surface-variant">
              {GRUP_LABEL[grup] ?? grup}
            </p>
            <ul className="divide-y divide-outline-variant/50">
              {items
                .filter((i) => i.grup === grup)
                .map((item) => (
                  <li key={item.kode} className="flex items-baseline justify-between gap-4 py-2">
                    <span className="text-body-md text-on-surface">{item.nama}</span>
                    <span
                      className={`font-mono text-mono-md tabular-nums ${
                        tipe === 'masuk' ? 'text-primary' : 'text-error'
                      }`}
                    >
                      {tipe === 'keluar' ? '−' : ''}
                      {formatRupiah(item.nominal)}
                    </span>
                  </li>
                ))}
            </ul>
          </div>
        ))}
        {items.length === 0 && (
          <p className="py-6 text-center text-body-md text-on-surface-variant">
            Belum ada transaksi {tipe}.
          </p>
        )}
      </div>
    </section>
  );
}

function BarisAmanah({ label, nilai, tebal = false }) {
  return (
    <div className={`flex items-baseline justify-between gap-4 ${tebal ? 'border-t border-outline-variant pt-3' : 'py-1.5'}`}>
      <span className={`${tebal ? 'text-label-lg' : 'text-body-md'} text-on-surface`}>{label}</span>
      <span className={`font-mono ${tebal ? 'text-mono-lg' : 'text-mono-md'} tabular-nums text-info`}>
        {formatRupiah(nilai)}
      </span>
    </div>
  );
}

// Kesimpulan — halaman ringkasan read-only untuk publik & preview admin.
// Menerima `paket` hasil buatPaketPublik() (sudah tersanitasi).
export default function Kesimpulan({ paket, previewAdmin = false }) {
  if (!paket) {
    return (
      <div className="mx-auto flex min-h-[60svh] max-w-publik flex-col items-center justify-center px-4 text-center">
        <span className="material-symbols-outlined text-[40px] text-outline" aria-hidden="true">
          receipt_long
        </span>
        <h1 className="mt-4 font-display text-headline-lg">Belum ada data laporan</h1>
        <p className="mt-2 max-w-md text-body-md text-on-surface-variant">
          Laporan kesimpulan periode ini belum tersedia. Silakan kembali lagi
          setelah bendahara menyelesaikan pencatatan.
        </p>
      </div>
    );
  }

  const { kpi, rincian, danaAmanah, kebutuhanTalanganRenovasi, labelPeriode } = paket;

  return (
    <div className="mx-auto max-w-publik px-4 py-10 sm:px-8">
      {/* Kop laporan */}
      <header className="border-b-2 border-ghifari-green pb-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-mono-sm uppercase tracking-widest text-ghifari-green">
              Ghifari Financial App
            </p>
            <h1 className="mt-1 font-display text-display-md-mobile sm:text-display-md">
              Laporan Kesimpulan
            </h1>
            <p className="mt-1 text-body-md text-on-surface-variant">
              {labelPeriode || 'Periode berjalan'}
              {previewAdmin && ' · Mode Pratinjau Admin'}
            </p>
          </div>
          <span className="rounded-full bg-primary-soft px-4 py-1.5 text-label-lg text-on-primary-soft">
            Transparansi Keuangan
          </span>
        </div>
      </header>

      {/* 3 KPI utama */}
      <section className="mt-8 grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-5 sm:col-span-1">
          <p className="text-label-sm uppercase tracking-widest text-on-surface-variant">
            Saldo Operasional Akhir
          </p>
          <p className="mt-2 font-display text-display-md-mobile tabular-nums text-primary">
            {formatRupiah(kpi.saldoOperasional)}
          </p>
        </div>
        <div className="rounded-lg border border-outline-variant bg-surface-container-low p-5">
          <p className="text-label-sm uppercase tracking-widest text-on-surface-variant">
            Total Pemasukan
          </p>
          <p className="mt-2 font-mono text-mono-lg tabular-nums text-primary">
            {formatRupiah(kpi.totalPemasukan)}
          </p>
        </div>
        <div className="rounded-lg border border-outline-variant bg-surface-container-low p-5">
          <p className="text-label-sm uppercase tracking-widest text-on-surface-variant">
            Total Pengeluaran
          </p>
          <p className="mt-2 font-mono text-mono-lg tabular-nums text-error">
            {formatRupiah(kpi.totalPengeluaran)}
          </p>
        </div>
      </section>

      {/* Rincian per kategori — tata letak asimetris 7:5 */}
      <section className="mt-8 grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <GrupRincian judul="Rincian Pemasukan" items={rincian.pemasukan} tipe="masuk" />
        </div>
        <div className="lg:col-span-5">
          <GrupRincian judul="Rincian Pengeluaran" items={rincian.pengeluaran} tipe="keluar" />
        </div>
      </section>

      {/* Dana Amanah + Talangan */}
      <section className="mt-8 grid gap-6 lg:grid-cols-12">
        <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-5 lg:col-span-5">
          <h2 className="font-display text-headline-md">Dana Amanah</h2>
          <p className="mb-3 text-body-md text-on-surface-variant">
            Saldo akhir di luar neraca operasional
          </p>
          <BarisAmanah label="Zakat Maal" nilai={danaAmanah.zakatMaal} />
          <BarisAmanah label="— Zakat Kas Fisik" nilai={danaAmanah.zakatFisik} />
          <BarisAmanah label="— Zakat Rekening" nilai={danaAmanah.zakatRekening} />
          <BarisAmanah label="Dana I'tikaf" nilai={danaAmanah.itikaf} />
          <BarisAmanah label="Kajian Spesial" nilai={danaAmanah.kajianSpesial} />
          <BarisAmanah label="Total Dana Amanah" nilai={danaAmanah.total} tebal />
        </div>

        <div className="rounded-lg border border-warning/40 bg-warning-container/40 p-5 lg:col-span-4 lg:col-start-9">
          <h2 className="font-display text-headline-md text-on-warning-container">
            Kebutuhan Talangan Renovasi
          </h2>
          <p className="mt-3 font-mono text-mono-lg tabular-nums text-on-warning-container">
            {formatRupiah(kebutuhanTalanganRenovasi)}
          </p>
          <p className="mt-2 text-body-md text-on-warning-container">
            Sisa kebutuhan pendanaan pembangunan dan renovasi sampai periode ini.
          </p>
        </div>
      </section>

      <footer className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant pt-5">
        <p className="text-label-sm text-on-surface-variant">
          Dicatat dengan amanah melalui G-Maal — Ghifari Financial App
        </p>
        {!previewAdmin && (
          <a
            href="/login"
            className="text-label-sm text-on-surface-variant underline-offset-4 hover:underline"
          >
            Masuk Admin
          </a>
        )}
      </footer>
    </div>
  );
}
