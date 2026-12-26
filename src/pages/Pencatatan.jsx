import { useCallback, useMemo, useState } from 'react';
import { useData } from '../context/useData';
import {
  toCents,
  computeLaporan,
  formatRupiah,
  formatRupiahTanda,
  formatTanggalPendek,
  tanggalHariIni,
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
  const [tanggalFilter, setTanggalFilter] = useState(() => tanggalHariIni());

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

  const saldoOperasionalPeriode = useMemo(
    () => computeLaporan(data).onBalanceSheet.saldoOperasional,
    [data],
  );

  const saldoHarian = useMemo(() => {
    let masuk = 0;
    let keluar = 0;
    let jumlah = 0;
    for (const t of transaksi) {
      if (t.tanggal !== tanggalFilter) continue;
      const cents = toCents(t.nominal) ?? 0;
      if (cents === 0) continue;
      jumlah += 1;
      if (t.tipe === 'masuk') masuk += cents;
      else keluar += cents;
    }
    return { masuk, keluar, selisih: masuk - keluar, jumlah };
  }, [transaksi, tanggalFilter]);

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
          {/* Ringkasan saldo per hari untuk cek kesesuaian fisik & nominal */}
          <div className="rounded-md border border-outline-variant bg-surface-container-lowest p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant pb-3">
              <div>
                <h2 className="font-headline text-title-md text-on-surface">
                  Saldo Harian
                </h2>
                <p className="font-body text-label-sm text-on-surface-variant">
                  {formatTanggalPendek(tanggalFilter) || 'Pilih tanggal'} · {saldoHarian.jumlah} transaksi
                </p>
              </div>
              <input
                type="date"
                value={tanggalFilter}
                onChange={(e) => setTanggalFilter(e.target.value)}
                aria-label="Pilih tanggal saldo harian"
                className="rounded border border-outline-variant bg-surface-container-low px-3 py-1.5 font-mono text-mono-sm text-on-surface outline-none transition-colors focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </div>

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded bg-surface-container-low px-3.5 py-2.5">
                <span className="block font-label text-label-sm text-on-surface-variant">
                  Masuk Hari Ini
                </span>
                <span className="mt-0.5 block font-mono text-mono-md font-semibold tabular-nums text-ghifari-green">
                  {formatRupiah(saldoHarian.masuk)}
                </span>
              </div>
              <div className="rounded bg-surface-container-low px-3.5 py-2.5">
                <span className="block font-label text-label-sm text-on-surface-variant">
                  Keluar Hari Ini
                </span>
                <span className="mt-0.5 block font-mono text-mono-md font-semibold tabular-nums text-secondary">
                  {formatRupiah(saldoHarian.keluar)}
                </span>
              </div>
              <div className="rounded bg-surface-container-low px-3.5 py-2.5">
                <span className="block font-label text-label-sm text-on-surface-variant">
                  Selisih Harian
                </span>
                <span
                  className={`mt-0.5 block font-mono text-mono-md font-semibold tabular-nums ${
                    saldoHarian.selisih >= 0 ? 'text-ghifari-green' : 'text-secondary'
                  }`}
                >
                  {formatRupiahTanda(saldoHarian.selisih)}
                </span>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2 border-t border-outline-variant/70 pt-2.5 text-label-sm">
              <span className="text-on-surface-variant">
                Saldo Operasional Periode ({periodeLabel})
              </span>
              <span className="font-mono text-mono-md font-semibold tabular-nums text-on-surface">
                {formatRupiah(saldoOperasionalPeriode)}
              </span>
            </div>
          </div>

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
