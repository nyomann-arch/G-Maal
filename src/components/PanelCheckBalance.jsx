import { useState } from 'react';
import {
  formatNominalInput,
  formatRupiah,
  formatRupiahTanda,
  parseRupiahInput,
  fromCents,
  toCents,
} from '../lib/financeEngine';
import { showToast } from '../lib/toast';

const inputClass =
  'w-full rounded border border-outline-variant bg-surface-container-lowest py-2 pl-10 pr-4 text-right font-mono text-mono-md tabular-nums text-on-surface outline-none transition-colors duration-100 focus:border-primary focus:ring-1 focus:ring-primary';
const labelClass = 'flex flex-col gap-1';
const labelTextClass = 'font-label text-label-lg text-on-surface';

// formatTanpaRp — formatRupiah menghasilkan "Rp1.000"/"-Rp1.000";
// karena input sudah punya prefix "Rp", awalan tersebut dibuang di sini.
function formatTanpaRp(cents) {
  return formatRupiah(cents).replace(/^(-?)Rp/, '$1');
}

function InputRupiah({ label, value, onCommit, placeholder = '0' }) {
  const [teks, setTeks] = useState('');
  const [fokus, setFokus] = useState(false);

  const tampil = fokus ? teks : value ? formatTanpaRp(toCents(value) ?? 0) : '';

  function commit() {
    const cents = parseRupiahInput(teks);
    const lama = toCents(value) ?? 0;
    if (cents !== null) {
      // Hanya commit + toast bila nilai benar-benar berubah — blur tanpa
      // edit tidak boleh memunculkan "berhasil disimpan".
      if (cents !== lama) {
        onCommit(fromCents(cents));
        showToast.success('Rekonsiliasi berhasil disimpan');
      }
    } else if (teks.trim() !== '') {
      showToast.error('Nominal tidak valid — perubahan dibatalkan');
    }
    setTeks('');
    setFokus(false);
  }

  return (
    <label className={labelClass}>
      <span className={labelTextClass}>{label}</span>
      <div className="relative flex items-center">
        <span
          aria-hidden="true"
          className="absolute left-4 font-mono text-mono-md text-on-surface-variant"
        >
          Rp
        </span>
        <input
          type="text"
          inputMode="numeric"
          value={tampil}
          placeholder={placeholder}
          onFocus={() => {
            setFokus(true);
            setTeks(value ? formatTanpaRp(toCents(value) ?? 0) : '');
          }}
          onChange={(e) => setTeks(formatNominalInput(e.target.value))}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              commit();
            }
          }}
          className={inputClass}
        />
      </div>
    </label>
  );
}

// CatatanMutasi — teks bebas yang di-commit ke context hanya saat blur/Enter,
// bukan per ketikan. Mencegah recompute laporan & tulis localStorage tiap huruf.
function CatatanMutasi({ value, onCommit }) {
  const [teks, setTeks] = useState(value ?? '');
  const [fokus, setFokus] = useState(false);

  function commit() {
    const baru = teks.trim();
    if (baru !== (value ?? '')) onCommit(baru);
    setFokus(false);
  }

  return (
    <label className={labelClass}>
      <span className={labelTextClass}>Catatan Mutasi</span>
      <input
        type="text"
        value={fokus ? teks : (value ?? '')}
        onFocus={() => {
          setFokus(true);
          setTeks(value ?? '');
        }}
        onChange={(e) => setTeks(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            commit();
          }
        }}
        placeholder="cth: 30-06-2026 15:57 · BSI 7780778088"
        className="w-full rounded border border-outline-variant bg-surface-container-lowest px-4 py-2 font-body text-body-md text-on-surface outline-none transition-colors duration-100 focus:border-primary focus:ring-1 focus:ring-primary"
      />
    </label>
  );
}

function BarisPorsi({ label, nilai, highlight = false }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1.5">
      <span
        className={`font-body text-body-md ${
          highlight ? 'font-semibold text-on-surface' : 'text-on-surface-variant'
        }`}
      >
        {label}
      </span>
      <span
        className={`shrink-0 font-mono text-mono-md tabular-nums ${
          highlight ? 'font-semibold text-on-surface' : 'text-on-surface'
        }`}
      >
        {formatRupiah(nilai)}
      </span>
    </div>
  );
}

// PanelCheckBalance — rekonsiliasi riil kas fisik & rekening BSI terhadap
// Saldo Total Laporan, termasuk pemecahan porsi On/Off Balance Sheet
// dan aksi Tutup Buku (sesuai desain g_maal_admin_laporan_rekonsiliasi.html).
export default function PanelCheckBalance({
  l,
  rekonsiliasi,
  onUpdate,
  onTutupBukuClick,
  periodeBerikutnya,
}) {
  const { porsi, totalRiilLDPS, selisih, status } = l.rekonsiliasi;
  const klir = status === 'KLIR';

  return (
    <section className="flex flex-col gap-6 rounded-md border border-outline-variant bg-surface-container-lowest p-6">
      <div className="border-b border-outline-variant pb-4">
        <h2 className="font-headline text-headline-lg text-on-surface">
          Panel Check &amp; Balance
        </h2>
        <p className="font-body text-body-md text-on-surface-variant">
          Cocokkan saldo laporan dengan kas fisik dan mutasi rekening BSI.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <InputRupiah
          label="Kas Kecil Fisik (Tunai)"
          value={rekonsiliasi.kasKecilFisik}
          onCommit={(v) => onUpdate({ kasKecilFisik: v })}
        />
        <InputRupiah
          label={`Saldo Rekening BSI${l.labelPeriode ? ` (${l.labelPeriode})` : ''}`}
          value={rekonsiliasi.saldoRekeningBSI}
          onCommit={(v) => onUpdate({ saldoRekeningBSI: v })}
        />
      </div>

      <CatatanMutasi
        value={rekonsiliasi.catatanMutasi ?? ''}
        onCommit={(v) => onUpdate({ catatanMutasi: v })}
      />

      {/* Pemecahan porsi On/Off Balance Sheet */}
      <div>
        <p className="mb-1 font-label text-label-sm uppercase text-on-surface-variant">
          Rincian Saldo Riil
        </p>
        <BarisPorsi label="Off Balance Fisik (I'tikaf + Kajian + Zakat Fisik)" nilai={porsi.offBalanceFisik} />
        <BarisPorsi label="On Balance Fisik (Kas Kecil)" nilai={porsi.onBalanceFisik} />
        <BarisPorsi label="Off Balance BSI (Zakat Rekening)" nilai={porsi.offBalanceBSI} />
        <BarisPorsi label="On Balance BSI (Saldo BSI − Zakat Rek.)" nilai={porsi.onBalanceBSI} />
      </div>

      {/* Strip Total Riil LDPS */}
      <div className="flex items-center justify-between gap-4 rounded border border-outline-variant bg-surface-container-low px-4 py-2">
        <span className="font-body text-body-md text-on-surface-variant">Total Riil LDPS</span>
        <span className="shrink-0 font-mono text-mono-md tabular-nums text-on-surface">
          {formatRupiah(totalRiilLDPS)}
        </span>
      </div>

      {/* Banner status KLIR / PERLU CEK + selisih — pop halus saat status berubah */}
      <div
        key={status}
        role="status"
        className={`animate-pop flex w-full flex-wrap items-center justify-between gap-2 rounded-md border px-6 py-4 ${
          klir
            ? 'border-ghifari-green/40 bg-primary-soft text-on-primary-soft'
            : 'border-error/40 bg-error-container text-on-error-container'
        }`}
      >
        <div className="flex items-center gap-3">
          <span
            className={`material-symbols-outlined text-headline-md ${
              klir ? 'text-ghifari-green' : 'text-secondary'
            }`}
            aria-hidden="true"
          >
            {klir ? 'check_circle' : 'error'}
          </span>
          <div className="flex flex-wrap items-baseline gap-1">
            <span className="font-label text-label-lg">
              {klir ? 'KLIR / COCOK' : 'PERLU CEK'}
            </span>
            <span className="font-body text-body-md opacity-80">
              · Selisih (Riil − Laporan)
            </span>
          </div>
        </div>
        <span
          className={`shrink-0 font-mono text-mono-lg tabular-nums ${
            klir ? 'text-ghifari-green' : 'text-secondary'
          }`}
        >
          {formatRupiahTanda(selisih)}
        </span>
      </div>

      {/* Footer — aksi Tutup Buku */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-outline-variant pt-4">
        <span className="font-body text-body-md text-on-surface-variant">
          Pindahkan saldo akhir ke {periodeBerikutnya}.
        </span>
        <button
          type="button"
          onClick={onTutupBukuClick}
          className="inline-flex cursor-pointer items-center justify-center gap-2 rounded bg-secondary px-6 py-2.5 font-label text-label-lg text-on-secondary transition duration-150 hover:bg-error active:scale-[0.98]"
        >
          <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
            menu_book
          </span>
          Tutup Buku Bulan Ini
        </button>
      </div>
    </section>
  );
}
