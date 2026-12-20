import { useMemo } from 'react';
import { muatData } from '../lib/storage';
import { formatRupiah, toCents } from '../lib/financeEngine';

// Pencatatan Harian — fitur lengkap dibangun pada Milestone 4.
// Halaman ini menampilkan ringkasan data kerja saat ini.
export default function Pencatatan() {
  const data = useMemo(() => muatData(), []);
  const transaksi = data?.transaksi ?? [];
  const totalMasuk = transaksi
    .filter((t) => t.tipe === 'masuk')
    .reduce((acc, t) => acc + (toCents(t.nominal) ?? 0), 0);
  const totalKeluar = transaksi
    .filter((t) => t.tipe === 'keluar')
    .reduce((acc, t) => acc + (toCents(t.nominal) ?? 0), 0);

  return (
    <div>
      <p className="font-mono text-mono-sm uppercase tracking-widest text-ghifari-green">
        Fitur 1
      </p>
      <h1 className="mt-1 font-display text-display-md-mobile">Pencatatan Harian</h1>
      <p className="mt-2 max-w-2xl text-body-md text-on-surface-variant">
        Satu pintu untuk seluruh transaksi bulan berjalan — operasional, renovasi,
        maupun dana amanah.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-5">
          <p className="text-label-sm uppercase tracking-widest text-on-surface-variant">
            Periode Aktif
          </p>
          <p className="mt-2 font-display text-headline-md">
            {data?.labelPeriode || 'Belum diatur'}
          </p>
        </div>
        <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-5">
          <p className="text-label-sm uppercase tracking-widest text-on-surface-variant">
            Total Transaksi
          </p>
          <p className="mt-2 font-mono text-mono-lg tabular-nums">{transaksi.length}</p>
        </div>
        <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-5">
          <p className="text-label-sm uppercase tracking-widest text-on-surface-variant">
            Mutasi Bulan Ini
          </p>
          <p className="mt-2 font-mono text-mono-md tabular-nums">
            <span className="text-primary">{formatRupiah(totalMasuk)}</span>
            {' / '}
            <span className="text-error">{formatRupiah(totalKeluar)}</span>
          </p>
          <p className="text-label-sm text-on-surface-variant">masuk / keluar</p>
        </div>
      </div>
    </div>
  );
}
