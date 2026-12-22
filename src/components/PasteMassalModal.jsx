import { useCallback, useMemo, useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { parseRupiahInput, fromCents, buatTransaksi } from '../lib/financeEngine';

// PasteMassalModal — drawer untuk menempelkan banyak nominal Infaq Umum sekaligus.
// Membersihkan 'Rp', titik ribuan, dan baris kosong; baris tak valid dilewati.
export default function PasteMassalModal({ open, onClose, onAddMassal }) {
  const [teks, setTeks] = useState('');
  const [hasil, setHasil] = useState(null);

  // Lock body scroll saat modal terbuka
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
      document.body.style.paddingRight = `${window.innerWidth - document.body.clientWidth}px`;
    } else {
      document.body.style.overflow = '';
      document.body.style.paddingRight = '';
    }
    return () => {
      document.body.style.overflow = '';
      document.body.style.paddingRight = '';
    };
  }, [open]);

  const baris = useMemo(() => {
    if (!teks.trim()) return { valid: [], invalid: 0 };
    const valid = [];
    let invalid = 0;
    for (const raw of teks.split(/\r?\n/)) {
      const line = raw.trim();
      if (!line) continue;
      const cents = parseRupiahInput(line);
      if (cents !== null && cents > 0) valid.push(cents);
      else invalid += 1;
    }
    return { valid, invalid };
  }, [teks]);

  const handleTutup = useCallback(() => {
    setTeks('');
    setHasil(null);
    onClose();
  }, [onClose]);

  // Tutup dengan Escape — konsisten dengan ConfirmDialog & LinkPublikModal
  useEffect(() => {
    if (!open) return;
    function onKeyDown(e) {
      if (e.key === 'Escape') handleTutup();
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, handleTutup]);

  if (!open) return null;

  function handleTambah() {
    const items = [];
    for (const cents of baris.valid) {
      try {
        items.push(
          buatTransaksi({
            tipe: 'masuk',
            kategori: 'infaq_umum',
            nominal: fromCents(cents),
          }),
        );
      } catch {
        // seharusnya tidak terjadi — parse sudah tervalidasi
      }
    }
    onAddMassal(items);
    setHasil({ ditambahkan: items.length, dilewati: baris.invalid });
    setTeks('');
  }

  return createPortal(
    <div
      className="animate-fade-in flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-6"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: '100vw',
        height: '100vh',
        zIndex: 9999,
        transform: 'none',
        willChange: 'auto',
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Paste Massal Infaq Umum"
      onClick={handleTutup}
    >
      <div
        className="animate-pop flex max-h-[85svh] w-full max-w-lg flex-col rounded-t-xl border border-outline-variant bg-surface-container-lowest sm:rounded-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-center justify-between border-b border-outline-variant px-5 py-4">
          <div>
            <h2 className="font-display text-headline-md">Paste Massal — Infaq Umum</h2>
            <p className="text-body-md text-on-surface-variant">
              Satu nominal per baris. Simbol Rp dan titik ribuan otomatis dibersihkan.
            </p>
          </div>
          <button
            type="button"
            onClick={handleTutup}
            className="rounded-md p-2 text-on-surface-variant hover:bg-surface-container"
            aria-label="Tutup"
          >
            <span className="material-symbols-outlined" aria-hidden="true">close</span>
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          <textarea
            value={teks}
            onChange={(e) => {
              setTeks(e.target.value);
              setHasil(null);
            }}
            rows={10}
            placeholder={'50000\nRp25.000\n1.000\n\n75000'}
            className="w-full rounded-md border border-outline-variant bg-surface px-3 py-2.5 font-mono text-mono-md tabular-nums text-on-surface outline-none transition-colors duration-100 focus:border-ghifari-green focus:ring-2 focus:ring-ghifari-green/20"
          />
          <p className="mt-2 text-label-sm text-on-surface-variant">
            {baris.valid.length} baris valid
            {baris.invalid > 0 && ` · ${baris.invalid} baris dilewati (tidak valid)`}
          </p>
          {hasil && (
            <p className="mt-2 flex items-center gap-1.5 text-label-lg text-primary" role="status">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                check_circle
              </span>
              {hasil.ditambahkan} transaksi ditambahkan
              {hasil.dilewati > 0 && `, ${hasil.dilewati} baris dilewati`}
            </p>
          )}
        </div>

        <footer className="flex justify-end gap-2 border-t border-outline-variant px-5 py-4">
          <button
            type="button"
            onClick={handleTutup}
            className="rounded-md px-4 py-2.5 text-label-lg text-on-surface-variant transition duration-150 hover:bg-surface-container active:scale-[0.97]"
          >
            Tutup
          </button>
          <button
            type="button"
            onClick={handleTambah}
            disabled={baris.valid.length === 0}
            className="rounded-md bg-ghifari-green px-4 py-2.5 text-label-lg text-on-ghifari-green transition duration-150 hover:bg-primary active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Tambahkan {baris.valid.length > 0 ? `${baris.valid.length} ` : ''}Transaksi
          </button>
        </footer>
      </div>
    </div>,
    document.body
  );
}
