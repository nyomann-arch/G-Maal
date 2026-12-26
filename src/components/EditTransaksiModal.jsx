import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  cariKategori,
  formatNominalInput,
  formatRupiah,
  fromCents,
  parseRupiahInput,
  tanggalHariIni,
  toCents,
} from '../lib/financeEngine';
import CustomDatePicker from './CustomDatePicker';

const inputClass =
  'w-full rounded border border-outline-variant bg-surface-container-lowest px-4 py-2 font-body text-body-md text-on-surface outline-none transition-colors duration-100 focus:border-primary focus:ring-1 focus:ring-primary';

// EditTransaksiModal — modal edit cepat transaksi tanpa menghapus transaksi.
export default function EditTransaksiModal({ tx, onClose, onSave }) {
  const meta = cariKategori(tx.tipe, tx.kategori);
  const [nominal, setNominal] = useState(() => {
    const cents = toCents(tx.nominal) ?? 0;
    return cents > 0 ? formatRupiah(cents).replace(/^(-?)Rp/, '$1') : '';
  });
  const [tanggal, setTanggal] = useState(tx.tanggal ?? tanggalHariIni());
  const [keterangan, setKeterangan] = useState(tx.keterangan ?? '');
  const [nama, setNama] = useState(tx.nama ?? '');
  const [error, setError] = useState('');

  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  function handleSubmit(e) {
    e.preventDefault();
    const cents = parseRupiahInput(nominal);
    if (cents === null || cents <= 0) {
      setError('Nominal tidak valid. Contoh: 150.000');
      return;
    }
    if (meta?.keterangan === 'wajib' && !keterangan.trim()) {
      setError(`Keterangan wajib untuk ${meta.nama}`);
      return;
    }
    if (meta?.butuhNama && !nama.trim()) {
      setError(`Nama penerima wajib untuk ${meta.nama}`);
      return;
    }
    onSave(tx.id, {
      nominal: fromCents(cents),
      tanggal,
      keterangan: keterangan.trim(),
      nama: nama.trim(),
    });
    onClose();
  }

  const masuk = tx.tipe === 'masuk';

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-tx-title"
      onClick={onClose}
    >
      <div
        className="animate-pop flex max-h-[90svh] w-full max-w-md flex-col overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-outline-variant px-6 py-4">
          <div>
            <h2 id="edit-tx-title" className="font-headline text-headline-md text-on-surface">
              Edit Transaksi
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-body-md text-on-surface-variant">
              <span
                className={`inline-flex items-center rounded-full px-2 py-0.5 font-label text-label-sm ${
                  masuk
                    ? 'bg-primary-soft text-on-primary-soft'
                    : 'bg-error-container text-on-error-container'
                }`}
              >
                {masuk ? 'Masuk' : 'Keluar'}
              </span>
              <span className="font-medium text-on-surface">{meta?.nama ?? tx.kategori}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-on-surface-variant transition hover:bg-surface-container hover:text-on-surface"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 overflow-y-auto px-6 py-5">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-lg text-on-surface">Tanggal Transaksi</span>
            <CustomDatePicker
              value={tanggal}
              onChange={setTanggal}
              ariaLabel="Pilih tanggal transaksi"
              className="w-full justify-between"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-lg text-on-surface">Nominal (Rupiah)</span>
            <div className="relative flex items-center">
              <span
                aria-hidden="true"
                className="absolute left-3.5 font-mono text-mono-md text-on-surface-variant"
              >
                Rp
              </span>
              <input
                type="text"
                inputMode="decimal"
                autoFocus
                value={nominal}
                onChange={(e) => {
                  setError('');
                  setNominal(formatNominalInput(e.target.value));
                }}
                placeholder="0"
                className={`${inputClass} pl-10 pr-4 font-mono text-mono-md tabular-nums`}
              />
            </div>
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-lg text-on-surface">
              Keterangan{meta?.keterangan === 'wajib' ? ' *' : ' (Opsional)'}
            </span>
            <input
              type="text"
              value={keterangan}
              onChange={(e) => {
                setError('');
                setKeterangan(e.target.value);
              }}
              placeholder="Catatan transaksi"
              className={inputClass}
            />
          </label>

          {meta?.butuhNama && (
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-lg text-on-surface">
                Nama Petugas Kafalah
              </span>
              <input
                type="text"
                value={nama}
                onChange={(e) => {
                  setError('');
                  setNama(e.target.value);
                }}
                placeholder="Nama petugas / marbot"
                className={inputClass}
              />
            </label>
          )}

          {error && (
            <p className="flex items-center gap-1.5 text-label-lg text-error" role="alert">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                error
              </span>
              {error}
            </p>
          )}

          <div className="mt-2 flex items-center justify-end gap-2 border-t border-outline-variant pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded border border-outline-variant px-4 py-2 font-label text-label-lg text-on-surface-variant transition hover:bg-surface-container hover:text-on-surface"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded bg-ghifari-green px-5 py-2 font-label text-label-lg text-on-ghifari-green transition hover:bg-primary active:scale-[0.98]"
            >
              Simpan Perubahan
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
