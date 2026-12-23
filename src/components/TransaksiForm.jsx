import { useMemo, useState } from 'react';
import {
  cariKategori,
  daftarKategori,
  parseRupiahInput,
  buatTransaksi,
} from '../lib/financeEngine';
import CustomSelect from './CustomSelect';
import { showToast } from '../lib/toast';
import { transaksiSchema } from '../lib/validation';

const GRUP_ORDER = ['operasional', 'renovasi', 'amanah'];
const GRUP_LABEL = {
  operasional: 'Operasional Rutin',
  renovasi: 'Renovasi / Non-Rutin',
  amanah: 'Dana Amanah (Off Balance Sheet)',
};

const TIPE_LABEL = { masuk: 'Pemasukan', keluar: 'Pengeluaran' };
const TIPE_ICON = { masuk: 'south_west', keluar: 'north_east' };

const inputClass =
  'w-full rounded border border-outline-variant bg-surface-container-lowest px-4 py-2 font-body text-body-md text-on-surface outline-none transition-colors duration-100 focus:border-primary focus:ring-1 focus:ring-primary';
const labelClass = 'flex flex-col gap-1';
const labelTextClass = 'font-label text-label-lg text-on-surface';

// TransaksiForm — satu-satunya pintu pencatatan (Pencatatan 1 Pintu).
// Panel Input Cepat (khusus Pemasukan) menambah nominal Infaq Umum langsung.
export default function TransaksiForm({ onAdd, onPasteMassal }) {
  const [tipe, setTipe] = useState('masuk');
  const [kategori, setKategori] = useState('');
  const [nominal, setNominal] = useState('');
  const [quickNominal, setQuickNominal] = useState('');
  const [keterangan, setKeterangan] = useState('');
  const [nama, setNama] = useState('');
  const [error, setError] = useState('');

  const meta = kategori ? cariKategori(tipe, kategori) : null;
  const modeCepat = tipe === 'masuk' && kategori === 'infaq_umum';

  const selectOptions = useMemo(() => {
    const semuaKategori = daftarKategori(tipe);
    return GRUP_ORDER.filter((g) => semuaKategori.some((k) => k.grup === g)).map((g) => ({
      label: GRUP_LABEL[g],
      items: semuaKategori
        .filter((k) => k.grup === g)
        .map((k) => ({ value: k.kode, label: k.nama })),
    }));
  }, [tipe]);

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

  function tambahCepat(e) {
    e?.preventDefault();
    const cents = parseRupiahInput(quickNominal);
    if (cents === null || cents <= 0) {
      setError('Nominal tidak valid. Contoh: 5000 atau Rp5.000');
      return;
    }
    try {
      onAdd(
        buatTransaksi({
          tipe: 'masuk',
          kategori: 'infaq_umum',
          nominal: cents / 100,
        }),
      );
      setQuickNominal('');
      setError('');
      showToast.transaksiDitambahkan();
    } catch (err) {
      setError(err.message);
      showToast.error(err.message);
    }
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
      // Validate dengan zod schema
      const validationResult = transaksiSchema.safeParse({
        tipe,
        kategori,
        nominal: nominal.toString(),
        keterangan,
        nama,
      });

      if (!validationResult.success) {
        const firstError = validationResult.error.issues[0];
        setError(firstError.message);
        showToast.error(firstError.message);
        return;
      }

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
      showToast.transaksiDitambahkan();
    } catch (err) {
      setError(err.message);
      showToast.error(err.message);
    }
  }

  return (
    <form
      onSubmit={submit}
      className="flex flex-col gap-6 rounded-md border border-outline-variant bg-surface-container-lowest p-6"
    >
      {/* Toggle Pemasukan / Pengeluaran */}
      <div
        className="grid grid-cols-2 gap-2 rounded-lg bg-surface-container-low p-1"
        role="tablist"
        aria-label="Jenis Transaksi"
      >
        {['masuk', 'keluar'].map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tipe === t}
            onClick={() => gantiTipe(t)}
            className={`flex items-center justify-center gap-1 rounded px-4 py-2 font-label text-label-lg transition duration-150 active:scale-[0.97] ${
              tipe === t
                ? t === 'masuk'
                  ? 'bg-ghifari-green text-on-ghifari-green'
                  : 'bg-secondary text-on-secondary'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
              {TIPE_ICON[t]}
            </span>
            {TIPE_LABEL[t]}
          </button>
        ))}
      </div>

      {/* Panel Input Cepat Infaq Umum — hanya saat Pemasukan */}
      {tipe === 'masuk' && (
        <div className="animate-pop flex flex-col gap-2 rounded-lg border border-dashed border-ghifari-green bg-primary-soft p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <span className="material-symbols-outlined text-body-lg text-ghifari-green" aria-hidden="true">
                bolt
              </span>
              <span className="font-label text-label-lg text-on-primary-soft">
                Input Cepat Infaq Umum
              </span>
            </div>
            {onPasteMassal && (
              <button
                type="button"
                onClick={onPasteMassal}
                className="cursor-pointer font-label text-label-sm text-ghifari-green transition-colors duration-150 hover:text-primary"
              >
                Paste Massal
              </button>
            )}
          </div>

          <label htmlFor="quick-infaq-input" className={labelClass}>
            <span className="font-body text-body-md text-on-primary-soft">
              Ketik nominal lalu tekan Enter untuk langsung menambah baris.
            </span>
            <div className="relative flex items-center">
              <span aria-hidden="true" className="absolute left-4 font-mono text-mono-md text-on-surface-variant">
                Rp
              </span>
              <input
                id="quick-infaq-input"
                type="text"
                inputMode="numeric"
                value={quickNominal}
                onChange={(e) => setQuickNominal(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') tambahCepat(e);
                }}
                placeholder="5.000"
                className={`${inputClass} py-2 pl-10 pr-4 font-mono text-mono-md tabular-nums`}
              />
            </div>
          </label>
        </div>
      )}

      {/* Form transaksi standar */}
      <div className="flex flex-col gap-4">
        <label className={labelClass}>
          <span className={labelTextClass}>Kategori Pos</span>
          <CustomSelect
            value={kategori}
            onChange={gantiKategori}
            options={selectOptions}
            placeholder="— Pilih kategori —"
          />
        </label>

        <label className={labelClass}>
          <span className={labelTextClass}>Nominal (Rupiah)</span>
          <div className="relative flex items-center">
            <span aria-hidden="true" className="absolute left-4 font-mono text-mono-md text-on-surface-variant">
              Rp
            </span>
            <input
              type="text"
              inputMode="decimal"
              value={nominal}
              onChange={(e) => setNominal(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && modeCepat) submit(e);
              }}
              autoFocus={modeCepat}
              placeholder="1.500.000"
              className={`${inputClass} py-2 pl-10 pr-4 font-mono text-mono-md tabular-nums`}
            />
          </div>
        </label>

        <label className={labelClass}>
          <span className={labelTextClass}>
            Keterangan{meta?.keterangan === 'wajib' ? ' *' : ' (Opsional)'}
          </span>
          <input
            type="text"
            value={keterangan}
            onChange={(e) => setKeterangan(e.target.value)}
            placeholder="Contoh: Kotak infaq pekan ke-4"
            className={inputClass}
          />
        </label>

        {meta?.butuhNama && (
          <label className={`${labelClass} animate-fade-in`}>
            <span className={labelTextClass}>Nama Petugas Kafalah (Khusus Admin)</span>
            <input
              type="text"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Nama petugas / marbot (tidak masuk Link Publik)"
              className={inputClass}
            />
          </label>
        )}

        {error && (
          <p className="animate-fade-in flex items-center gap-1.5 text-label-lg text-error" role="alert">
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              error
            </span>
            {error}
          </p>
        )}

        <button
          type="submit"
          className={`inline-flex w-full items-center justify-center gap-2 rounded px-6 py-2.5 font-label text-label-lg transition duration-150 active:scale-[0.98] ${
            tipe === 'masuk'
              ? 'bg-ghifari-green text-on-ghifari-green hover:bg-primary'
              : 'bg-secondary text-on-secondary hover:bg-error'
          }`}
        >
          Catat {TIPE_LABEL[tipe]}
        </button>
      </div>
    </form>
  );
}
