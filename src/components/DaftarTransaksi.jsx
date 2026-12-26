import { memo, useMemo, useState } from 'react';
import {
  cariKategori,
  formatRupiah,
  formatTanggalPendek,
  toCents,
} from '../lib/financeEngine';
import ConfirmDialog from './ConfirmDialog';
import EditTransaksiModal from './EditTransaksiModal';

// DaftarTransaksi — ledger "Daftar Transaksi Terbaru" dengan internal scroll
// (~7 baris), tanggal input otomatis, dan edit via ketuk 2× / ikon edit.
export default memo(function DaftarTransaksi({ transaksi, onHapus, onEdit }) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [txToDelete, setTxToDelete] = useState(null);
  const [txToEdit, setTxToEdit] = useState(null);

  const baris = useMemo(() => {
    return [...transaksi].reverse().map((tx) => {
      const meta = cariKategori(tx.tipe, tx.kategori);
      const catatan = [
        tx.keterangan,
        tx.nama ? `Petugas: ${tx.nama}` : '',
      ]
        .filter(Boolean)
        .join(' · ');
      const tanggalLabel = formatTanggalPendek(tx.tanggal);
      return { tx, meta, masuk: tx.tipe === 'masuk', catatan, tanggalLabel };
    });
  }, [transaksi]);

  function handleHapusClick(tx) {
    setTxToDelete(tx);
    setConfirmOpen(true);
  }

  function handleConfirmDelete() {
    if (txToDelete) {
      onHapus(txToDelete.id);
    }
    setConfirmOpen(false);
    setTxToDelete(null);
  }

  function handleCancelDelete() {
    setConfirmOpen(false);
    setTxToDelete(null);
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="font-headline text-headline-lg text-on-surface">
            Daftar Transaksi Terbaru
          </h2>
          <p className="font-body text-body-md text-on-surface-variant">
            Ketuk 2× baris atau ikon edit untuk mengubah transaksi tanpa mengubah tanggal.
          </p>
        </div>
        <span
          role="status"
          className="inline-flex items-center justify-center rounded-full bg-surface-container-high px-4 py-1 font-mono tabular-nums"
        >
          <span className="text-label-sm">{baris.length} entri</span>
        </span>
      </div>

      <div className="w-full max-h-[420px] overflow-x-auto overflow-y-auto rounded-md border border-outline-variant bg-surface-container-lowest">
        <table className="w-full border-collapse text-left">
          <thead className="sticky top-0 z-10 bg-surface-container-low">
            <tr className="border-b border-outline-variant">
              <th scope="col" className="px-3 py-2.5 sm:px-4">
                <span className="font-label text-label-sm uppercase text-on-surface-variant">
                  Kategori &amp; Catatan
                </span>
              </th>
              <th scope="col" className="hidden px-4 py-2.5 sm:table-cell">
                <span className="font-label text-label-sm uppercase text-on-surface-variant">
                  Aliran
                </span>
              </th>
              <th scope="col" className="px-3 py-2.5 text-right sm:px-4">
                <span className="font-label text-label-sm uppercase text-on-surface-variant">
                  Nominal
                </span>
              </th>
              <th scope="col" className="px-2 py-2.5 text-right sm:px-4">
                <span className="font-label text-label-sm uppercase text-on-surface-variant">
                  Aksi
                </span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant">
            {baris.map(({ tx, meta, masuk, catatan, tanggalLabel }, i) => {
              const namaKategori = meta?.nama ?? tx.kategori;
              return (
                <tr
                  key={tx.id}
                  onDoubleClick={() => setTxToEdit(tx)}
                  title="Ketuk 2× untuk mengedit transaksi"
                  className={`cursor-pointer transition-colors duration-100 hover:bg-surface-container-low ${i < 30 ? 'animate-fade-in' : ''}`}
                  style={i < 10 ? { animationDelay: `${i * 40}ms` } : undefined}
                >
                  <td className="px-3 py-2.5 sm:px-4 sm:py-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-label text-label-lg text-on-surface">
                        {namaKategori}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 font-label text-label-sm sm:hidden ${
                          masuk
                            ? 'bg-primary-soft text-on-primary-soft'
                            : 'bg-error-container text-on-error-container'
                        }`}
                      >
                        {masuk ? 'Masuk' : 'Keluar'}
                      </span>
                    </div>
                    {(tanggalLabel || catatan) && (
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-body text-body-md text-on-surface-variant">
                        {tanggalLabel && (
                          <span className="inline-flex shrink-0 items-center gap-1 font-mono text-mono-sm text-on-surface-variant">
                            <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                              calendar_today
                            </span>
                            {tanggalLabel}
                          </span>
                        )}
                        {catatan && <span>{catatan}</span>}
                      </div>
                    )}
                  </td>
                  <td className="hidden px-4 py-2 sm:table-cell">
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 font-label text-label-sm ${
                        masuk
                          ? 'bg-primary-soft text-on-primary-soft'
                          : 'bg-error-container text-on-error-container'
                      }`}
                    >
                      {masuk ? 'Masuk' : 'Keluar'}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-right sm:px-4 sm:py-2">
                    <span
                      className={`font-mono text-mono-md tabular-nums ${
                        masuk ? 'text-ghifari-green' : 'text-secondary'
                      }`}
                    >
                      {formatRupiah(toCents(tx.nominal) ?? 0)}
                    </span>
                  </td>
                  <td className="px-2 py-2.5 text-right sm:px-4 sm:py-2">
                    <div className="inline-flex items-center justify-end gap-0.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setTxToEdit(tx);
                        }}
                        aria-label={`Edit ${namaKategori}`}
                        title="Edit transaksi"
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded text-on-surface-variant transition duration-150 hover:bg-surface-container-high hover:text-on-surface active:scale-90"
                      >
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                          edit
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleHapusClick(tx);
                        }}
                        aria-label={`Hapus ${namaKategori}`}
                        title="Hapus transaksi"
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded text-on-surface-variant transition duration-150 hover:bg-error-container hover:text-on-error-container active:scale-90"
                      >
                        <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                          delete
                        </span>
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {baris.length === 0 && (
              <tr>
                <td
                  colSpan={4}
                  className="px-4 py-10 text-center text-body-md text-on-surface-variant"
                >
                  Belum ada transaksi. Mulai catat dari formulir di sebelah kiri.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {txToEdit && onEdit && (
        <EditTransaksiModal
          tx={txToEdit}
          onClose={() => setTxToEdit(null)}
          onSave={onEdit}
        />
      )}

      <ConfirmDialog
        open={confirmOpen}
        title="Hapus Transaksi"
        message={`Hapus ${txToDelete ? cariKategori(txToDelete.tipe, txToDelete.kategori)?.nama || 'transaksi ini' : 'transaksi ini'}?`}
        confirmText="Hapus"
        cancelText="Batal"
        variant="danger"
        onConfirm={handleConfirmDelete}
        onCancel={handleCancelDelete}
      />
    </section>
  );
});
