import { useMemo, useState } from 'react';
import { useData } from '../context/DataContext';
import { toCents, formatRupiah } from '../lib/financeEngine';
import TransaksiForm from '../components/TransaksiForm';
import DaftarTransaksi from '../components/DaftarTransaksi';
import PasteMassalModal from '../components/PasteMassalModal';

export default function Pencatatan() {
  const { data, addTransaksi, addTransaksiMassal, hapusTransaksi, setPeriode } = useData();
  const [pasteOpen, setPasteOpen] = useState(false);

  const transaksi = data.transaksi;
  const ringkasan = useMemo(() => {
    let masuk = 0;
    let keluar = 0;
    for (const t of transaksi) {
      const cents = toCents(t.nominal) ?? 0;
      if (t.tipe === 'masuk') masuk += cents;
      else keluar += cents;
    }
    return { masuk, keluar };
  }, [transaksi]);

  return (
    <div>
      {/* Kop halaman + periode */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-mono-sm uppercase tracking-widest text-ghifari-green">
            Fitur 1 · Pencatatan 1 Pintu
          </p>
          <h1 className="mt-1 font-display text-display-md-mobile">Pencatatan Harian</h1>
          <p className="mt-1 text-body-md text-on-surface-variant">
            Seluruh transaksi — operasional, renovasi, dan dana amanah — dicatat di sini.
          </p>
        </div>
        <label className="flex flex-col gap-1">
          <span className="text-label-sm uppercase tracking-widest text-on-surface-variant">
            Periode Aktif
          </span>
          <input
            type="month"
            value={data.periode}
            onChange={(e) => setPeriode(e.target.value)}
            className="rounded-md border border-outline-variant bg-surface-container-lowest px-3 py-2 text-body-md text-on-surface outline-none focus:border-ghifari-green"
          />
        </label>
      </div>

      {/* Ringkasan subtotal live */}
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-4">
          <p className="text-label-sm uppercase tracking-widest text-on-surface-variant">Pemasukan</p>
          <p className="mt-1 font-mono text-mono-lg tabular-nums text-primary">
            {formatRupiah(ringkasan.masuk)}
          </p>
        </div>
        <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-4">
          <p className="text-label-sm uppercase tracking-widest text-on-surface-variant">Pengeluaran</p>
          <p className="mt-1 font-mono text-mono-lg tabular-nums text-error">
            {formatRupiah(ringkasan.keluar)}
          </p>
        </div>
        <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-4">
          <p className="text-label-sm uppercase tracking-widest text-on-surface-variant">Transaksi</p>
          <p className="mt-1 font-mono text-mono-lg tabular-nums">{transaksi.length} entri</p>
        </div>
      </div>

      {/* Layout asimetris 5:7 */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <TransaksiForm onAdd={addTransaksi} onPasteMassal={() => setPasteOpen(true)} />
        </div>
        <div className="lg:col-span-7">
          <DaftarTransaksi transaksi={transaksi} onHapus={hapusTransaksi} />
        </div>
      </div>

      <PasteMassalModal
        open={pasteOpen}
        onClose={() => setPasteOpen(false)}
        onAddMassal={addTransaksiMassal}
      />
    </div>
  );
}
