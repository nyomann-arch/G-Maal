import { useState } from 'react';
import { createPortal } from 'react-dom';
import { formatNominalInput, formatRupiah, fromCents, toCents } from '../lib/financeEngine';
import { showToast } from '../lib/toast';

const FIELDS = [
  {
    key: 'operasional',
    label: 'Saldo Awal Operasional',
    hint: 'Kas operasional bersih dari bulan sebelumnya.',
  },
  {
    key: 'talanganRenovasi',
    label: 'Saldo Awal Talangan Renovasi',
    hint: 'Bisa bernilai negatif (mis. -5000000) bila masih ada kekurangan dana pembangunan.',
  },
  {
    key: 'zakatFisik',
    label: 'Zakat Maal — Kas Fisik',
    hint: 'Dana amanah zakat tunai.',
  },
  {
    key: 'zakatRekening',
    label: 'Zakat Maal — Rekening BSI',
    hint: 'Dana amanah zakat di rekening BSI.',
  },
  {
    key: 'itikaf',
    label: "Dana I'tikaf",
    hint: 'Dana amanah kegiatan i’tikaf.',
  },
  {
    key: 'kajianSpesial',
    label: 'Kajian Spesial',
    hint: 'Dana amanah kajian spesial.',
  },
];

// Parse input nominal saldo awal (mengizinkan angka negatif, mis. "-5.000.000").
function parseSaldoInput(input) {
  if (input === null || input === undefined) return 0;
  let str = String(input).trim();
  if (str === '') return 0;
  str = str.replace(/rp/gi, '').replace(/\s/g, '');
  if (str === '' || str === '-') return 0;
  if (str.includes(',')) {
    str = str.replace(/\./g, '').replace(',', '.');
  } else {
    str = str.replace(/\./g, '');
  }
  const num = Number(str);
  if (!Number.isFinite(num)) return null;
  return Math.round(num * 100);
}

function formatAwal(val) {
  const cents = toCents(val) ?? 0;
  if (cents === 0) return '';
  return formatRupiah(cents).replace(/^(-?)Rp/, '$1');
}

export default function SaldoAwalModal({ onClose, saldoAwal, labelPeriode, onSave }) {
  const [values, setValues] = useState(() => {
    const init = {};
    for (const f of FIELDS) {
      init[f.key] = formatAwal(saldoAwal?.[f.key]);
    }
    return init;
  });
  const [error, setError] = useState('');

  function handleSubmit(e) {
    e.preventDefault();
    const next = {};
    for (const f of FIELDS) {
      const cents = parseSaldoInput(values[f.key]);
      if (cents === null) {
        setError(`Nominal "${f.label}" tidak valid. Contoh: 1500000 atau -500000`);
        return;
      }
      next[f.key] = fromCents(cents);
    }
    onSave(next);
    showToast.success('Saldo awal berhasil disimpan');
    onClose();
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="saldo-awal-title"
    >
      <div className="animate-pop flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-outline-variant px-6 py-4">
          <div>
            <h2 id="saldo-awal-title" className="font-headline text-headline-md text-on-surface">
              Atur Saldo Awal
            </h2>
            <p className="mt-0.5 font-body text-body-md text-on-surface-variant">
              Total saldo bawaan bulan sebelumnya untuk {labelPeriode || 'periode aktif'}.
            </p>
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

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-y-auto px-6 py-4">
          <div className="space-y-4">
            {FIELDS.map((f) => (
              <label key={f.key} className="flex flex-col gap-1">
                <span className="font-label text-label-lg text-on-surface">{f.label}</span>
                <div className="relative flex items-center">
                  <span
                    aria-hidden="true"
                    className="absolute left-3.5 font-mono text-mono-md text-on-surface-variant"
                  >
                    Rp
                  </span>
                  <input
                    type="text"
                    inputMode="text"
                    value={values[f.key] ?? ''}
                    onChange={(e) => {
                      setError('');
                      const allowNeg = f.key === 'talanganRenovasi';
                      setValues((prev) => ({
                        ...prev,
                        [f.key]: formatNominalInput(e.target.value, { allowNegative: allowNeg }),
                      }));
                    }}
                    placeholder="0"
                    className="w-full rounded border border-outline-variant bg-surface-container-lowest py-2 pl-10 pr-4 text-right font-mono text-mono-md tabular-nums text-on-surface outline-none transition-colors focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </div>
                <span className="font-body text-label-sm text-on-surface-variant">{f.hint}</span>
              </label>
            ))}
          </div>

          {error && (
            <p className="mt-4 flex items-center gap-1.5 text-label-lg text-error" role="alert">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                error
              </span>
              {error}
            </p>
          )}

          <div className="mt-6 flex items-center justify-end gap-2 border-t border-outline-variant pt-4">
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
              Simpan Saldo Awal
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
