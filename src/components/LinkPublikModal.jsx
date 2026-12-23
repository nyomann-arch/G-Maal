import { useMemo, useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useData } from '../context/useData';
import { buatPaketPublik } from '../lib/financeEngine';
import { encodePaketParam } from '../lib/publicLink';
import { publikasikanLaporan, pesanErrorSupabase, supabaseTerkonfigurasi } from '../lib/supabase';
import { showToast } from '../lib/toast';

// LinkPublikModal — publikasi laporan ke halaman Kesimpulan.
// Fase 1 Supabase: paket tersanitasi (buatPaketPublik) dikirim ke RPC
// publish_laporan → tampil otomatis di homepage /. Link ?p=... tetap ada
// sebagai fallback/share manual (docs/04-roadmap-supabase.md).
export default function LinkPublikModal({ open, onClose }) {
  const { data } = useData();
  const [tersalin, setTersalin] = useState(false);
  const [arsipTersalin, setArsipTersalin] = useState(false);
  const [publishState, setPublishState] = useState('idle'); // idle | loading | ok | error
  const [publishError, setPublishError] = useState('');
  const supabaseSiap = supabaseTerkonfigurasi();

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

  // Tutup dengan Escape — konsisten dengan ConfirmDialog
  useEffect(() => {
    if (!open) return;
    function onKeyDown(e) {
      if (e.key === 'Escape') {
        setPublishState('idle');
        setPublishError('');
        setTersalin(false);
        setArsipTersalin(false);
        onClose();
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  // Reset status publish & salin setiap modal ditutup
  function handleTutup() {
    setPublishState('idle');
    setPublishError('');
    setTersalin(false);
    setArsipTersalin(false);
    onClose();
  }

  const url = useMemo(() => {
    if (!open) return '';
    const paket = buatPaketPublik(data);
    return `${window.location.origin}/?p=${encodePaketParam(paket)}`;
  }, [open, data]);

  // Fase 2: link arsip periode /p/<periode> — ringkas & stabil, diambil dari
  // riwayat_laporan (atau laporan_terbit untuk periode berjalan).
  const urlArsip = useMemo(() => {
    if (!open || !supabaseSiap || !/^\d{4}-\d{2}$/.test(data.periode ?? '')) return '';
    return `${window.location.origin}/p/${data.periode}`;
  }, [open, supabaseSiap, data.periode]);

  if (!open) return null;

  async function handlePublikasikan() {
    setPublishState('loading');
    setPublishError('');
    const hasil = await publikasikanLaporan(buatPaketPublik(data));
    if (hasil.ok) {
      setPublishState('ok');
      showToast.success('Laporan berhasil dipublikasikan');
    } else {
      setPublishState('error');
      const pesan = pesanErrorSupabase(hasil.error);
      setPublishError(pesan);
      showToast.error(pesan);
    }
  }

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

  async function handleSalinArsip() {
    try {
      await navigator.clipboard.writeText(urlArsip);
      setArsipTersalin(true);
      showToast.linkDisalin();
      setTimeout(() => setArsipTersalin(false), 2000);
    } catch {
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
      aria-label="Publikasikan Laporan"
      onClick={handleTutup}
    >
      <div
        className="animate-pop flex max-h-[90svh] w-full max-w-lg flex-col gap-4 overflow-y-auto rounded-lg border border-outline-variant bg-surface-container-lowest p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-headline-md">Publikasikan Laporan</h2>
            <p className="mt-1 text-body-md text-on-surface-variant">
              Laporan tampil di halaman utama untuk jamaah &amp; donatur.
              Data internal bendahara tidak ikut terbawa.
            </p>
          </div>
          <button
            type="button"
            onClick={handleTutup}
            className="rounded-md p-2 text-on-surface-variant transition duration-150 hover:bg-surface-container active:scale-90"
            aria-label="Tutup"
          >
            <span className="material-symbols-outlined" aria-hidden="true">close</span>
          </button>
        </div>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={handlePublikasikan}
            disabled={!supabaseSiap || publishState === 'loading' || publishState === 'ok'}
            className="inline-flex items-center justify-center gap-2 rounded bg-ghifari-green px-6 py-2.5 font-label text-label-lg text-on-ghifari-green transition duration-150 hover:bg-primary active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span
              key={publishState}
              className={`material-symbols-outlined text-[18px] ${publishState === 'loading' ? 'animate-spin' : 'animate-pop'}`}
              aria-hidden="true"
            >
              {publishState === 'loading'
                ? 'progress_activity'
                : publishState === 'ok'
                  ? 'check'
                  : 'cloud_upload'}
            </span>
            {publishState === 'loading'
              ? 'Mempublikasikan…'
              : publishState === 'ok'
                ? 'Terverifikasi di Situs'
                : 'Publikasikan ke Situs'}
          </button>
          {!supabaseSiap && (
            <p className="animate-fade-in text-label-sm text-on-surface-variant">
              Supabase belum dikonfigurasi — isi VITE_SUPABASE_URL dan
              VITE_SUPABASE_ANON_KEY untuk mengaktifkan publikasi online.
            </p>
          )}
          {publishState === 'error' && (
            <p className="animate-fade-in text-label-sm text-error">
              {publishError || 'Publikasi gagal. Periksa koneksi atau konfigurasi server.'}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-2 border-t border-outline-variant pt-4">
          <span className="font-label text-label-sm uppercase text-on-surface-variant">
            Link langsung (fallback)
          </span>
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
              className="inline-flex shrink-0 items-center gap-1.5 rounded border border-outline-variant bg-surface-container-lowest px-6 py-2.5 font-label text-label-lg text-on-surface transition duration-150 hover:bg-surface-container active:scale-[0.98]"
            >
              <span
                key={String(tersalin)}
                className="material-symbols-outlined animate-pop text-[18px]"
                aria-hidden="true"
              >
                {tersalin ? 'check' : 'content_copy'}
              </span>
              {tersalin ? 'Tersalin' : 'Salin'}
            </button>
          </div>
        </div>

        {urlArsip && (
          <div
            className="animate-fade-up flex flex-col gap-2"
            style={{ animationDelay: '120ms' }}
          >
            <span className="font-label text-label-sm uppercase text-on-surface-variant">
              Link arsip periode (stabil, per bulan)
            </span>
            <div className="flex gap-2">
              <input
                type="text"
                readOnly
                value={urlArsip}
                onFocus={(e) => e.target.select()}
                className="min-w-0 flex-1 rounded border border-outline-variant bg-surface-container-low px-4 py-2 font-mono text-mono-sm text-on-surface outline-none transition-colors duration-100 focus:border-primary focus:ring-1 focus:ring-primary"
              />
              <button
                type="button"
                onClick={handleSalinArsip}
                className="inline-flex shrink-0 items-center gap-1.5 rounded border border-outline-variant bg-surface-container-lowest px-6 py-2.5 font-label text-label-lg text-on-surface transition duration-150 hover:bg-surface-container active:scale-[0.98]"
              >
                <span
                  key={String(arsipTersalin)}
                  className="material-symbols-outlined animate-pop text-[18px]"
                  aria-hidden="true"
                >
                  {arsipTersalin ? 'check' : 'content_copy'}
                </span>
                {arsipTersalin ? 'Tersalin' : 'Salin'}
              </button>
            </div>
            <p className="text-label-sm text-on-surface-variant">
              Selalu menampilkan laporan periode {data.labelPeriode || data.periode} —
              diisi otomatis saat periode diterbitkan atau ditutup buku.
            </p>
          </div>
        )}

        <p className="mt-1 text-label-sm text-on-surface-variant">
          Buka di jendela anonim untuk memverifikasi tampilan publik sebelum dibagikan.
        </p>
      </div>
    </div>,
    document.body
  );
}
