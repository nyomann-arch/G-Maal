import { useMemo } from 'react';
import { muatData } from '../lib/storage';
import { computeLaporan, formatRupiah } from '../lib/financeEngine';

// Laporan & Rekonsiliasi — fitur lengkap dibangun pada Milestone 5.
// Halaman ini menampilkan ringkasan hasil hitung saat ini.
export default function Laporan() {
  const data = useMemo(() => muatData(), []);
  const l = useMemo(() => computeLaporan(data ?? {}), [data]);

  return (
    <div>
      <p className="font-mono text-mono-sm uppercase tracking-widest text-ghifari-green">
        Fitur 2
      </p>
      <h1 className="mt-1 font-display text-display-md-mobile">Laporan & Rekonsiliasi</h1>
      <p className="mt-2 max-w-2xl text-body-md text-on-surface-variant">
        Perhitungan otomatis neraca operasional, dana amanah, talangan renovasi,
        dan rekonsiliasi kas.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-5">
          <p className="text-label-sm uppercase tracking-widest text-on-surface-variant">
            Saldo Operasional
          </p>
          <p className="mt-2 font-mono text-mono-lg tabular-nums text-primary">
            {formatRupiah(l.onBalanceSheet.saldoOperasional)}
          </p>
        </div>
        <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-5">
          <p className="text-label-sm uppercase tracking-widest text-on-surface-variant">
            Total Dana Amanah
          </p>
          <p className="mt-2 font-mono text-mono-lg tabular-nums text-info">
            {formatRupiah(l.offBalanceSheet.total)}
          </p>
        </div>
        <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-5">
          <p className="text-label-sm uppercase tracking-widest text-on-surface-variant">
            Sisa Talangan Renovasi
          </p>
          <p className="mt-2 font-mono text-mono-lg tabular-nums text-warning">
            {formatRupiah(l.sisaTalangan)}
          </p>
        </div>
        <div
          className={`rounded-lg border p-5 ${
            l.rekonsiliasi.status === 'KLIR'
              ? 'border-primary/40 bg-primary-soft'
              : 'border-error/40 bg-error-container/40'
          }`}
        >
          <p className="text-label-sm uppercase tracking-widest text-on-surface-variant">
            Check & Balance
          </p>
          <p
            className={`mt-2 font-display text-headline-md ${
              l.rekonsiliasi.status === 'KLIR' ? 'text-on-primary-soft' : 'text-on-error-container'
            }`}
          >
            {l.rekonsiliasi.status}
          </p>
          <p
            className={`font-mono text-mono-sm tabular-nums ${
              l.rekonsiliasi.status === 'KLIR'
                ? 'text-on-primary-soft'
                : 'text-on-error-container'
            }`}
          >
            Selisih {formatRupiah(l.rekonsiliasi.selisih)}
          </p>
        </div>
      </div>
    </div>
  );
}
