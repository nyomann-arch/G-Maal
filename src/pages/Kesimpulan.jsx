import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatRupiah } from '../lib/financeEngine';

const fmtPct = (n) => `${n.toFixed(1).replace('.', ',')}%`;

// Baris tabel publik: nama + mikro-bar proporsi + nominal.
function BarisRincian({ item, total, warnaBar = 'bg-publik-dark' }) {
  const porsi = total > 0 ? (item.nominal / total) * 100 : 0;
  return (
    <div className="flex items-center justify-between gap-4 px-1 -mx-1 rounded py-4 transition-colors hover:bg-surface-container-low">
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-1">
          <span className="font-body text-body-md text-publik-ink">{item.nama}</span>
          <span className="shrink-0 font-mono text-mono-sm tabular-nums text-publik-muted">
            {fmtPct(porsi)}
          </span>
        </div>
        <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-publik-line-soft">
          <div
            className={`animate-bar h-full ${warnaBar}`}
            style={{ width: `${porsi}%` }}
          />
        </div>
      </div>
      <span className="shrink-0 text-right font-mono text-mono-md tabular-nums text-publik-ink">
        {formatRupiah(item.nominal)}
      </span>
    </div>
  );
}

function TabelRincian({ judul, subjudul, items, total, posLabel, warnaBar, totalLabel }) {
  const terisi = items.filter((i) => i.nominal !== 0).sort((a, b) => b.nominal - a.nominal);
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="font-headline text-headline-lg text-publik-dark">{judul}</h2>
        <p className="mt-1 font-body text-body-md text-publik-muted">{subjudul}</p>
      </div>

      <div className="w-full">
        <div className="flex items-center justify-between gap-2 border-b border-publik-line pb-2">
          <span className="font-label text-label-sm uppercase text-publik-muted">
            {posLabel}
          </span>
          <span className="text-right font-label text-label-sm uppercase text-publik-muted">
            Jumlah (Rp)
          </span>
        </div>

        <div className="divide-y divide-publik-line-soft">
          {terisi.map((item) => (
            <BarisRincian key={item.kode} item={item} total={total} warnaBar={warnaBar} />
          ))}
          {terisi.length === 0 && (
            <p className="py-4 text-center font-body text-body-md text-publik-muted">
              Belum ada data pada periode ini.
            </p>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 border-t-2 border-publik-ink pt-4">
          <span className="font-label text-label-lg font-semibold text-publik-ink">
            {totalLabel}
          </span>
          <span className="shrink-0 text-right font-mono text-mono-md font-semibold tabular-nums text-publik-ink">
            {formatRupiah(total)}
          </span>
        </div>
      </div>
    </div>
  );
}

// Kesimpulan — halaman publik read-only sesuai desain g_maal_publik.html.
// Menerima `paket` hasil buatPaketPublik() (sudah tersanitasi).
export default function Kesimpulan({ paket, previewAdmin = false }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const {
    kpi = {},
    rincian = {},
    danaAmanah = {},
    kebutuhanTalanganRenovasi = 0,
    labelPeriode = '',
  } = paket ?? {};
  const rincianMasuk = rincian.pemasukan ?? [];
  const rincianKeluar = rincian.pengeluaran ?? [];
  const pemasukanOperasionalLama = rincianMasuk
    .filter((item) => item.grup === 'operasional')
    .reduce((total, item) => total + item.nominal, 0);
  const paketLama = kpi.saldoAwalOperasional === undefined;
  const saldoAwalOperasional =
    kpi.saldoAwalOperasional ??
    (kpi.totalPemasukan ?? 0) - pemasukanOperasionalLama;
  const kpiN = {
    saldoOperasional: kpi.saldoOperasional ?? 0,
    saldoAwalOperasional,
    totalPemasukan: paketLama
      ? pemasukanOperasionalLama
      : kpi.totalPemasukan ?? 0,
    totalPengeluaran: kpi.totalPengeluaran ?? 0,
  };
  const amanah = {
    zakatMaal: danaAmanah.zakatMaal ?? 0,
    itikaf: danaAmanah.itikaf ?? 0,
    kajianSpesial: danaAmanah.kajianSpesial ?? 0,
    total: danaAmanah.total ?? 0,
  };
  const totalArus = kpiN.totalPemasukan + kpiN.totalPengeluaran;
  const porsiMasuk = totalArus > 0 ? (kpiN.totalPemasukan / totalArus) * 100 : 0;
  const porsiKeluar = totalArus > 0 ? (kpiN.totalPengeluaran / totalArus) * 100 : 0;

  const amanahTerisi = [
    { label: 'Zakat Maal', nilai: amanah.zakatMaal },
    { label: "Dana I'tikaf", nilai: amanah.itikaf },
    { label: 'Kajian Spesial', nilai: amanah.kajianSpesial },
  ].filter((a) => a.nilai !== 0);

  return (
    <div className="flex min-h-svh flex-col bg-publik-bg font-body text-publik-ink antialiased">
      {/* Deep Forest Dark Hero */}
      <section className="animate-fade-up w-full bg-publik-dark text-white">
        <div className="mx-auto flex max-w-screen-2xl flex-col gap-8 px-4 pb-12 pt-6 lg:px-8 lg:pb-[4.5rem] lg:pt-6">
          {/* Header */}
          <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
            <div className="flex items-center gap-4">
              <img
                src="/logo-ghifari-resmi.png"
                alt="Logo resmi Masjid Abu Dzar Al-Ghifari"
                width="658"
                height="256"
                className="h-auto w-28 shrink-0 object-contain sm:w-36"
                loading="eager"
                decoding="async"
              />
              <div className="hidden sm:block">
                <span className="block font-display text-title-md font-semibold text-white">
                  Laporan Keuangan Al-Ghifari
                </span>
                <span className="block font-body text-body-md text-publik-mist">
                  Transparansi Publik Jamaah &amp; Donatur
                </span>
              </div>
            </div>

            {/* Desktop / Tablet inline actions */}
            <div className="hidden sm:flex sm:flex-wrap sm:items-center sm:gap-2">
              <span className="rounded-full border border-white/15 bg-white/10 px-4 py-1 font-mono text-mono-sm text-publik-mist-bright">
                Periode: {labelPeriode || 'Periode berjalan'}
              </span>
              {previewAdmin && (
                <span className="rounded-full border border-publik-mint/40 bg-publik-mint/15 px-4 py-1 font-label text-label-sm text-publik-mint-soft">
                  Mode Pratinjau Admin
                </span>
              )}
              {!previewAdmin && (
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-4 py-1 font-label text-label-sm text-publik-mist-bright transition duration-150 hover:bg-white/10 active:scale-95 print:hidden"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    admin_panel_settings
                  </span>
                  Masuk Admin
                </Link>
              )}
            </div>

            {/* Mobile hamburger button */}
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-white/20 text-white transition duration-200 hover:bg-white/10 active:scale-90 sm:hidden print:hidden"
            >
              <span
                className={`material-symbols-outlined text-[22px] transition-transform duration-200 ease-out ${
                  menuOpen ? 'rotate-90' : 'rotate-0'
                }`}
                aria-hidden="true"
              >
                {menuOpen ? 'close' : 'menu'}
              </span>
            </button>

            {/* Mobile dropdown menu (smooth slide-down + fade) */}
            <div
              className={`grid w-full transition-all duration-300 ease-out sm:hidden print:hidden ${
                menuOpen
                  ? 'grid-rows-[1fr] opacity-100'
                  : 'pointer-events-none grid-rows-[0fr] opacity-0'
              }`}
              aria-hidden={!menuOpen}
            >
              <div className="overflow-hidden">
                <div className="flex flex-col gap-2 border-t border-white/10 pt-4">
                  <span
                    className={`inline-flex w-fit items-center rounded-full border border-white/15 bg-white/10 px-4 py-1.5 font-mono text-mono-sm text-publik-mist-bright transition-all duration-300 ease-out ${
                      menuOpen ? 'translate-y-0 opacity-100' : '-translate-y-2 opacity-0'
                    }`}
                  >
                    Periode: {labelPeriode || 'Periode berjalan'}
                  </span>
                  {previewAdmin && (
                    <span
                      className={`inline-flex w-fit items-center rounded-full border border-publik-mint/40 bg-publik-mint/15 px-4 py-1.5 font-label text-label-sm text-publik-mint-soft transition-all delay-75 duration-300 ease-out ${
                        menuOpen ? 'translate-y-0 opacity-100' : '-translate-y-2 opacity-0'
                      }`}
                    >
                      Mode Pratinjau Admin
                    </span>
                  )}
                  {!previewAdmin && (
                    <Link
                      to="/login"
                      tabIndex={menuOpen ? 0 : -1}
                      onClick={() => setMenuOpen(false)}
                      className={`inline-flex w-fit items-center gap-1.5 rounded-full border border-white/20 px-4 py-1.5 font-label text-label-sm text-publik-mist-bright transition-all delay-75 duration-300 ease-out hover:bg-white/10 active:scale-95 ${
                        menuOpen ? 'translate-y-0 opacity-100' : '-translate-y-2 opacity-0'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        admin_panel_settings
                      </span>
                      Masuk Admin
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </header>

          {/* Hero content */}
          <div className="grid grid-cols-1 items-end gap-8 pt-2 lg:grid-cols-12 lg:items-center">
            <div className="flex flex-col items-start gap-5 lg:col-span-7 lg:justify-center">
              <div className="flex flex-col items-start gap-5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-publik-mint/30 bg-publik-mint/10 px-4 py-1 font-label text-label-sm text-publik-mint-soft">
                  <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                    verified
                  </span>
                  <span>Terverifikasi Kas Fisik &amp; Mutasi Bank</span>
                </span>

                <div className="flex flex-col gap-2">
                  <span className="font-label text-label-sm uppercase tracking-wider text-publik-mist">
                    Saldo Operasional Akhir
                  </span>
                  <h1 className="whitespace-nowrap font-display text-[clamp(1.75rem,10.5vw,2.75rem)] leading-[1.15] tabular-nums tracking-tight text-white sm:text-[clamp(2.75rem,6.4vw,4.25rem)] lg:text-[clamp(4rem,6vw,5.75rem)] lg:leading-[1.125]">
                    {formatRupiah(kpiN.saldoOperasional)}
                  </h1>
                </div>
              </div>

              <p className="max-w-[56ch] font-body text-body-lg text-pretty text-publik-fog">
                Alhamdulillah, kas operasional masjid berada dalam kondisi amanah
                dan tercatat secara transparan untuk jamaah dan donatur.
              </p>
            </div>

            <div className="flex flex-col gap-6 border-publik-mist/15 pt-6 lg:col-span-5 lg:border-l lg:pl-8 lg:pt-0">
              {/* Cashflow ratio bar */}
              {(totalArus > 0 || kpiN.saldoAwalOperasional !== 0) && (
                <div className="flex flex-col gap-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-sm uppercase tracking-wider text-publik-mist">
                      Arus Kas Bulan Berjalan
                    </span>
                    {totalArus > 0 && (
                      <span className="font-mono text-mono-sm tabular-nums text-publik-mist-bright">
                        {fmtPct(porsiMasuk)} / {fmtPct(porsiKeluar)}
                      </span>
                    )}
                  </div>

                  {totalArus > 0 && (
                    <svg
                      viewBox="0 0 400 10"
                      className="h-2.5 w-full overflow-hidden rounded-full"
                      role="img"
                      aria-label={`Rasio Pemasukan ${fmtPct(porsiMasuk)} dan Pengeluaran ${fmtPct(porsiKeluar)}`}
                    >
                      <rect x="0" y="0" width={porsiMasuk * 4} height="10" fill="#8A8A8A" />
                      <rect
                        x={porsiMasuk * 4 + 4}
                        y="0"
                        width={Math.max(0, 400 - porsiMasuk * 4 - 4)}
                        height="10"
                        fill="rgba(255, 255, 255, 0.25)"
                      />
                    </svg>
                  )}

                  <div className="flex flex-col gap-2 pt-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-publik-mist/60" />
                        <span className="font-body text-body-md text-publik-fog">
                          Saldo Awal
                        </span>
                      </div>
                      <span className="font-mono text-mono-md font-semibold tabular-nums text-white">
                        {formatRupiah(kpiN.saldoAwalOperasional)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-publik-mint" />
                        <span className="font-body text-body-md text-publik-mist-bright">
                          Pemasukan ({fmtPct(porsiMasuk)})
                        </span>
                      </div>
                      <span className="font-mono text-mono-md font-semibold tabular-nums text-white">
                        {formatRupiah(kpiN.totalPemasukan)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-white/40" />
                        <span className="font-body text-body-md text-publik-fog">
                          Pengeluaran ({fmtPct(porsiKeluar)})
                        </span>
                      </div>
                      <span className="font-mono text-mono-md font-semibold tabular-nums text-white">
                        {formatRupiah(kpiN.totalPengeluaran)}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <section
                className="rounded-md border border-white/15 bg-white/5 p-3 sm:p-4"
                aria-labelledby="qris-heading"
              >
                <div className="flex items-center gap-3 sm:gap-5">
                  <a
                    href="/qris-ghifari.png"
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Buka gambar QRIS ukuran penuh di tab baru"
                    className="shrink-0 rounded-sm bg-white p-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    <img
                      src="/qris-ghifari.webp"
                      alt="Kode QRIS Masjid Abu Dzar Al-Ghifari untuk menyalurkan infaq"
                      width="720"
                      height="744"
                      className="h-auto w-32 sm:w-44 lg:w-32 xl:w-44"
                      loading="lazy"
                      decoding="async"
                    />
                  </a>
                  <div className="flex min-w-0 flex-col items-start gap-3">
                    <h2 id="qris-heading" className="font-headline text-title-md text-white">
                      Infaq via QRIS
                    </h2>
                    <p className="font-body text-body-md text-publik-fog">
                      LDPS Abu Dzar Al-Ghifari
                    </p>
                    <a
                      href="/qris-ghifari.png"
                      download="qris-ghifari.png"
                      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-white/25 px-4 py-2 font-label text-label-sm text-white transition-colors hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        download
                      </span>
                      Unduh QRIS
                    </a>
                  </div>
                </div>
              </section>
            </div>
          </div>
        </div>
      </section>

      {/* Bright Off-White Editorial Ledger */}
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-14 px-4 py-8 lg:px-8 lg:py-12">
        {/* Coral strip — Kebutuhan Renovasi */}
        <section className="animate-fade-up flex flex-wrap items-baseline justify-between gap-4 rounded-r-lg border-l-[3px] border-publik-coral bg-publik-coral-bg py-4 pl-6 pr-4"
          style={{ animationDelay: '100ms' }}
        >
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="font-label text-label-sm uppercase tracking-wider text-publik-coral-label">
              Kebutuhan Renovasi
            </span>
            <span className="font-body text-body-md text-[#5C4947]">
              Talangan pembangunan terbuka bagi partisipasi muhsinin.
            </span>
          </div>
          <span className="shrink-0 font-mono text-mono-lg font-semibold tabular-nums text-publik-coral-amount">
            {kebutuhanTalanganRenovasi > 0 ? '-' : ''}
            {formatRupiah(Math.abs(kebutuhanTalanganRenovasi))}
          </span>
        </section>

        {/* Dua tabel berdampingan */}
        <section
          className="animate-fade-up grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-12"
          style={{ animationDelay: '180ms' }}
        >
          <div className="lg:col-span-6">
            <TabelRincian
              judul="Sumber Pemasukan"
              subjudul="Dukungan rutin jamaah dan donatur renovasi."
              items={rincianMasuk}
              total={kpiN.totalPemasukan}
              posLabel="Pos Pemasukan"
              totalLabel="Total Pemasukan"
            />
          </div>
          <div className="lg:col-span-6">
            <TabelRincian
              judul="Alokasi Pengeluaran"
              subjudul="Penyaluran kafalah, utilitas masjid, kegiatan dakwah, dan pembangunan."
              items={rincianKeluar}
              total={kpiN.totalPengeluaran}
              posLabel="Pos Pengeluaran"
              warnaBar="bg-publik-sage"
              totalLabel="Total Pengeluaran"
            />
          </div>
        </section>

        {/* Footer: Dana Amanah + verifikasi */}
        <section
          className="animate-fade-up flex flex-col gap-8 border-t border-publik-line pt-8"
          style={{ animationDelay: '260ms' }}
        >
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="flex flex-col gap-1">
              <span className="font-label text-label-sm uppercase tracking-wider text-publik-muted">
                Off-Balance Sheet
              </span>
              <h2 className="font-headline text-headline-md text-publik-dark">
                Dana Amanah (Titipan Jamaah)
              </h2>
            </div>

            <div className="grid grid-cols-2 items-center gap-4 sm:grid-cols-4 lg:gap-8">
              {amanahTerisi.map((a, i) => (
                <div
                  key={a.label}
                  className={`flex flex-col ${i > 0 ? 'sm:border-l sm:border-publik-line sm:pl-6' : ''}`}
                >
                  <span className="font-body text-body-md text-publik-muted">{a.label}</span>
                  <span className="font-mono text-mono-md font-semibold tabular-nums text-publik-ink">
                    {formatRupiah(a.nilai)}
                  </span>
                </div>
              ))}
              <div className="flex flex-col sm:border-l sm:border-publik-line sm:pl-6">
                <span className="font-label text-label-sm uppercase text-publik-dark">
                  Total Dana Amanah
                </span>
                <span className="font-mono text-mono-lg font-semibold tabular-nums text-publik-dark">
                  {formatRupiah(amanah.total)}
                </span>
              </div>
            </div>
          </div>

          <footer className="flex flex-col justify-between gap-2 border-t border-publik-line-soft pt-6 sm:flex-row sm:items-center">
            <p className="max-w-[66ch] font-body text-body-md text-pretty text-publik-muted">
              Seluruh laporan ini disusun dari pembukuan resmi bendahara dan telah
              melalui verifikasi kas fisik serta mutasi rekening lembaga.
            </p>
          </footer>
        </section>
      </main>
    </div>
  );
}
