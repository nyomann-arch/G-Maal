import { useState } from 'react';
import {
  cariKategori,
  daftarKategori,
  parseRupiahInput,
  buatTransaksi,
} from '../lib/financeEngine';

const GRUP_ORDER = ['operasional', 'renovasi', 'amanah'];
const GRUP_LABEL = {
  operasional: 'Operasional Rutin',
  renovasi: 'Renovasi / Non-Rutin',
  amanah: 'Dana Amanah (Off Balance Sheet)',
};

const TIPE_LABEL = { masuk: 'Pemasukan', keluar: 'Pengeluaran' };

// TransaksiForm — satu-satunya pintu pencatatan (Pencatatan 1 Pintu).
// Mode Input Cepat aktif untuk Pemasukan + Infaq Umum: ketik nominal, Enter = tambah.
export default function TransaksiForm({ onAdd, onPasteMassal }) {
  const [tipe, setTipe] = useState('masuk');
  const [kategori, setKategori] = useState('');
  const [nominal, setNominal] = useState('');
  const [keterangan, setKeterangan] = useState('');
  const [nama, setNama] = useState('');
  const [error, setError] = useState('');

  const meta = kategori ? cariKategori(tipe, kategori) : null;
  const modeCepat = tipe === 'masuk' && kategori === 'infaq_umum';

  const grupTerisi = GRUP_ORDER.filter((g) =>
    daftarKategori(tipe).some((k) => k.grup === g),
  );

  function gantiTipe(nilai) {
    setTipe(nilai);
    setKategori('');
    setKeterangan('');
    setNama('');
    setError('');
  }

  function gantiKategori(kode) {
    setKategori(kode);
    setKeterangan('');
    setNama('');
    setError('');
  }

  function submit(e) {
    e?.preventDefault();
    if (!meta) {
      setError('Pilih kategori terlebih dahulu.');
      return;
    }
    const cents = parseRupiahInput(nominal);
    if (cents === null || cents <= 0) {
      setError('Nominal tidak valid. Contoh: 150000 atau Rp150.000');
      return;
    }
    try {
      const tx = buatTransaksi({
        tipe,
        kategori,
        nominal: cents / 100,
        keterangan,
        nama,
      });
      onAdd(tx);
      setNominal('');
      setKeterangan('');
      setNama('');
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form
      onSubmit={submit}
      className="rounded-lg border border-outline-variant bg-surface-container-lowest p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-headline-md">Catat Transaksi</h2>
        {modeCepat && (
          <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-3 py-1 text-label-sm text-on-primary-soft">
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
              bolt
            </span>
            Input Cepat
          </span>
        )}
      </div>

      {/* Toggle Pemasukan / Pengeluaran */}
      <div className="mt-4 grid grid-cols-2 gap-1 rounded-lg bg-surface-container p-1" role="tablist" aria-label="Tipe transaksi">
        {['masuk', 'keluar'].map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tipe === t}
            onClick={() => gantiTipe(t)}
            className={`rounded-md py-2 text-label-lg transition-colors duration-100 ${
              tipe === t
                ? t === 'masuk'
                  ? 'bg-ghifari-green text-on-ghifari-green'
                  : 'bg-error text-on-error'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            {TIPE_LABEL[t]}
          </button>
        ))}
      </div>

      {/* Kategori dengan optgroup */}
      <label className="mt-4 flex flex-col gap-1.5">
        <span className="text-label-lg text-on-surface">Kategori</span>
        <select
          value={kategori}
          onChange={(e) => gantiKategori(e.target.value)}
          className="rounded-md border border-outline-variant bg-surface px-3 py-2.5 text-body-md text-on-surface outline-none focus:border-ghifari-green"
        >
          <option value="">— Pilih kategori —</option>
          {grupTerisi.map((grup) => (
            <optgroup key={grup} label={GRUP_LABEL[grup]}>
              {daftarKategori(tipe)
                .filter((k) => k.grup === grup)
                .map((k) => (
                  <option key={k.kode} value={k.kode}>
                    {k.nama}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </label>

      {/* Nominal */}
      <label className="mt-4 flex flex-col gap-1.5">
        <span className="text-label-lg text-on-surface">Nominal (Rp)</span>
        <input
          type="text"
          inputMode="numeric"
          value={nominal}
          onChange={(e) => setNominal(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && modeCepat) submit(e);
          }}
          autoFocus={modeCepat}
          placeholder={modeCepat ? 'Ketik nominal lalu Enter…' : 'cth: 150000 atau 150.000'}
          className="rounded-md border border-outline-variant bg-surface px-3 py-2.5 font-mono text-mono-md tabular-nums text-on-surface outline-none focus:border-ghifari-green"
        />
      </label>

      {/* Keterangan (bila kategori memerlukan/mengizinkan) */}
      {meta && meta.keterangan !== 'tidak' && (
        <label className="mt-4 flex flex-col gap-1.5">
          <span className="text-label-lg text-on-surface">
            Keterangan{meta.keterangan === 'wajib' ? ' *' : ' (opsional)'}
          </span>
          <input
            type="text"
            value={keterangan}
            onChange={(e) => setKeterangan(e.target.value)}
            placeholder="cth: Rekap pekan ini"
            className="rounded-md border border-outline-variant bg-surface px-3 py-2.5 text-body-md text-on-surface outline-none focus:border-ghifari-green"
          />
        </label>
      )}

      {/* Nama penerima (khusus Kafalah Petugas) */}
      {meta?.butuhNama && (
        <label className="mt-4 flex flex-col gap-1.5">
          <span className="text-label-lg text-on-surface">Nama Petugas *</span>
          <input
            type="text"
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            placeholder="Nama penerima kafalah"
            className="rounded-md border border-outline-variant bg-surface px-3 py-2.5 text-body-md text-on-surface outline-none focus:border-ghifari-green"
          />
        </label>
      )}

      {error && (
        <p className="mt-3 flex items-center gap-1.5 text-label-lg text-error" role="alert">
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            error
          </span>
          {error}
        </p>
      )}

      <div className="mt-5 flex gap-2">
        <button
          type="submit"
          className={`flex-1 rounded-md px-4 py-2.5 text-label-lg transition-colors duration-100 ${
            tipe === 'masuk'
              ? 'bg-ghifari-green text-on-ghifari-green hover:bg-primary'
              : 'bg-error text-on-error hover:bg-secondary'
          }`}
        >
          {modeCepat ? 'Tambahkan ke Infaq Umum' : `Catat ${TIPE_LABEL[tipe]}`}
        </button>
        {modeCepat && onPasteMassal && (
          <button
            type="button"
            onClick={onPasteMassal}
            className="inline-flex items-center gap-1.5 rounded-md border border-outline-variant px-3 py-2.5 text-label-lg text-on-surface-variant transition-colors duration-100 hover:bg-surface-container hover:text-on-surface"
            title="Tempel banyak nominal sekaligus"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              content_paste
            </span>
            Paste Massal
          </button>
        )}
      </div>
    </form>
  );
}
