import { useMemo, useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useData } from '../context/DataContext';
import { buatPaketPublik } from '../lib/financeEngine';
import { encodePaketParam } from '../lib/publicLink';
import { showToast } from './Toast';

// LinkPublikModal — generate Link Publik terkompresi (?p=...) untuk halaman Kesimpulan.
// Paket sudah tersanitasi oleh buatPaketPublik (tanpa data internal/admin).
export default function LinkPublikModal({ open, onClose }) {
  const { data } = useData();
  const [tersalin, setTersalin] = useState(false);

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

  const url = useMemo(() => {
    if (!open) return '';
    const paket = buatPaketPublik(data);
    // Dengan HashRouter, parameter query perlu di-encode dalam hash
    return `${window.location.origin}/#/?p=${encodePaketParam(paket)}`;
  }, [open, data]);

  if (!open) return null;

  async function handleSalin() {
    try {
      await navigator.clipboard.writeText(url);
      setTersalin(true);
      showToast.linkDisalin();
      setTimeout(() => setTersalin(false), 2000);
    } catch {
      // clipboard tidak tersedia — user bisa menyalin manual dari kolom
      showToast.linkDisalinGagal();
    }
  }

  return createPortal(
    <div
      className="animate-fade-in flex items-center justify-center bg-black/70 p-4"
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
      aria-label="Buat Link Publik"
      onClick={onClose}
    >
      <div
        className="animate-pop flex w-full max-w-lg flex-col gap-4 rounded-lg border border-outline-variant bg-surface-container-lowest p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-headline-md">Buat Link Publik</h2>
            <p className="mt-1 text-body-md text-on-surface-variant">
              Tautan ini menampilkan halaman Kesimpulan read-only. Data internal
              bendahara tidak ikut terbawa.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-2 text-on-surface-variant transition duration-150 hover:bg-surface-container active:scale-90"
            aria-label="Tutup"
          >
            <span className="material-symbols-outlined" aria-hidden="true">close</span>
          </button>
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            readOnly
            value={url}
            onFocus={(e) => e.target.select()}
            className="min-w-0 flex-1 rounded border border-outline-variant bg-surface-container-low px-4 py-2 font-mono text-mono-sm text-on-surface outline-none transition-colors duration-100 focus:border-primary focus:ring-1 focus:ring-primary"
          />
          <button
            type="button"
            onClick={handleSalin}
            className="inline-flex shrink-0 items-center gap-1.5 rounded bg-ghifari-green px-6 py-2.5 text-label-lg text-on-ghifari-green transition duration-150 hover:bg-primary active:scale-[0.98]"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {tersalin ? 'check' : 'content_copy'}
            </span>
            {tersalin ? 'Tersalin' : 'Salin'}
          </button>
        </div>

        <p className="mt-3 text-label-sm text-on-surface-variant">
          Buka di jendela anonim untuk memverifikasi tampilan publik sebelum dibagikan.
        </p>
      </div>
    </div>,
    document.body
  );
}
