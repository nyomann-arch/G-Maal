import { useCallback, useMemo, useState } from 'react';
import { useData } from '../context/useData';
import {
  toCents,
  formatRupiah,
  cariKategori,
  daftarKategori,
} from '../lib/financeEngine';
import TransaksiForm from '../components/TransaksiForm';
import DaftarTransaksi from '../components/DaftarTransaksi';
import PasteMassalModal from '../components/PasteMassalModal';
import SaldoAwalModal from '../components/SaldoAwalModal';
import CustomMonthPicker from '../components/CustomMonthPicker';
import { showToast } from '../lib/toast';

// RingkasKolom — rincian subtotal per kategori untuk satu arah (masuk/keluar),
// mengikuti section "Ringkas Pemasukan / Pengeluaran" pada desain HTML.
function RingkasKolom({ tipe, judul, totals, accent }) {
  const urutan = [
    ...daftarKategori(tipe).map((k) => k.kode),
    ...Object.keys(totals).filter((kode) => !cariKategori(tipe, kode)),
  ];
  const rows = urutan
    .map((kode) => ({
      kode,
      nama: cariKategori(tipe, kode)?.nama ?? kode,
      cents: totals[kode] ?? 0,
    }))
    .filter((r) => r.cents !== 0);
  const grand = rows.reduce((s, r) => s + r.cents, 0);

  return (
    <div className="flex flex-col gap-2">
      <h3 className={`font-headline text-headline-md ${accent}`}>{judul}</h3>
      {rows.length === 0 ? (
        <p className="py-2 text-body-md text-on-surface-variant">
          Belum ada transaksi tercatat.
        </p>
      ) : (
        <dl className="divide-y divide-outline-variant text-body-md">
          {rows.map((r) => (
            <div key={r.kode} className="flex justify-between gap-4 py-1">
              <dt className="text-on-surface-variant">{r.nama}</dt>
              <dd className="shrink-0 text-right font-mono text-mono-md tabular-nums text-on-surface">
                {formatRupiah(r.cents)}
              </dd>
            </div>
          ))}
          <div className="flex justify-between gap-4 py-1">
            <dt className="font-semibold text-on-surface">Total</dt>
            <dd className="shrink-0 text-right font-mono text-mono-md font-semibold tabular-nums text-on-surface">
              {formatRupiah(grand)}
            </dd>
          </div>
        </dl>
      )}
    </div>
  );
}

export default function Pencatatan() {
  const {
    data,
    addTransaksi,
    addTransaksiMassal,
    editTransaksi,
    hapusTransaksi,
    setPeriode,
    updateSaldoAwal,
  } = useData();
  const [pasteOpen, setPasteOpen] = useState(false);
  const [saldoAwalOpen, setSaldoAwalOpen] = useState(false);

  const handleHapusTransaksi = useCallback((id) => {
    hapusTransaksi(id);
    showToast.transaksiDihapus();
  }, [hapusTransaksi]);

  const handleEditTransaksi = useCallback((id, patch) => {
    editTransaksi(id, patch);
    showToast.success('Transaksi berhasil diperbarui');
  }, [editTransaksi]);

  const handleOpenPaste = useCallback(() => {
    setPasteOpen(true);
  }, []);

  const handlePasteMassal = useCallback((transaksiList) => {
    addTransaksiMassal(transaksiList);
    showToast.pasteMassalBerhasil(transaksiList.length);
    setPasteOpen(false);
  }, [addTransaksiMassal]);

  const transaksi = data.transaksi;
  const periodeLabel = data.labelPeriode || 'periode berjalan';

  const ringkasan = useMemo(() => {
    const masuk = {};
    const keluar = {};
    for (const t of transaksi) {
      const cents = toCents(t.nominal) ?? 0;
      if (cents === 0) continue;
      const bucket = t.tipe === 'masuk' ? masuk : keluar;
      bucket[t.kategori] = (bucket[t.kategori] ?? 0) + cents;
    }
    return { masuk, keluar };
  }, [transaksi]);

  return (
    <div>
      {/* Hero editorial: judul 7 kolom, periode 5 kolom */}
      <section className="animate-fade-up mb-8 grid grid-cols-1 items-end gap-5 border-b border-outline-variant pb-6 lg:mb-12 lg:grid-cols-12 lg:gap-8 lg:pb-8">
        <div className="flex flex-col gap-2 lg:col-span-7">
          <h1 className="font-display text-display-lg-mobile text-on-surface text-balance lg:text-display-lg">
            Pencatatan Harian
          </h1>
          <p className="max-w-prose font-body text-body-lg text-on-surface-variant text-pretty">
            Catat pemasukan dan pengeluaran rutin maupun renovasi untuk {periodeLabel}.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 lg:col-span-5 lg:justify-end">
          <button
            type="button"
            onClick={() => setSaldoAwalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-outline-variant bg-surface-container-lowest px-4 py-1.5 font-label text-label-lg text-on-surface transition duration-150 hover:bg-surface-container active:scale-95"
          >
            <span className="material-symbols-outlined text-[18px] text-ghifari-green" aria-hidden="true">
              account_balance_wallet
            </span>
            <span>Atur Saldo Awal</span>
          </button>
          <CustomMonthPicker
            value={data.periode}
            onChange={setPeriode}
            className="w-full justify-between sm:w-auto sm:justify-start"
          />
        </div>
      </section>

      {/* Workspace asimetris 5:7 — rail input kiri, ledger kanan */}
      <section className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <div className="animate-fade-up lg:col-span-5" style={{ animationDelay: '80ms' }}>
          <TransaksiForm onAdd={addTransaksi} onPasteMassal={handleOpenPaste} />
        </div>
        <div
          className="animate-fade-up flex flex-col gap-6 lg:col-span-7"
          style={{ animationDelay: '160ms' }}
        >
          <DaftarTransaksi
            transaksi={transaksi}
            onHapus={handleHapusTransaksi}
            onEdit={handleEditTransaksi}
          />

          {/* Ringkasan subtotal per kategori */}
          <section className="grid grid-cols-1 gap-8 border-t border-outline-variant pt-8 md:grid-cols-2">
            <RingkasKolom
              tipe="masuk"
              judul={`Ringkas Pemasukan (${periodeLabel})`}
              totals={ringkasan.masuk}
              accent="text-ghifari-green"
            />
            <RingkasKolom
              tipe="keluar"
              judul={`Ringkas Pengeluaran (${periodeLabel})`}
              totals={ringkasan.keluar}
              accent="text-secondary"
            />
          </section>
        </div>
      </section>

      <PasteMassalModal
        open={pasteOpen}
        onClose={() => setPasteOpen(false)}
        onAddMassal={handlePasteMassal}
      />
      {saldoAwalOpen && (
        <SaldoAwalModal
          onClose={() => setSaldoAwalOpen(false)}
          saldoAwal={data.saldoAwal}
          labelPeriode={periodeLabel}
          onSave={updateSaldoAwal}
        />
      )}
    </div>
  );
}
