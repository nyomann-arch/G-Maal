import { useMemo, useState } from 'react';
import * as Popover from '@radix-ui/react-popover';
import { formatTanggalPendek, tanggalHariIni } from '../lib/financeEngine';

const BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];
const HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

function toIsoDate(year, monthIndex, day) {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function parseIsoDate(value) {
  const m = typeof value === 'string' ? value.match(/^(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/) : null;
  if (!m) return null;
  return {
    year: Number(m[1]),
    month: Number(m[2]) - 1,
    day: Number(m[3]),
  };
}

// CustomDatePicker — pemilih tanggal harian berbasis Radix Popover,
// selaras dengan desain CustomMonthPicker & sistem desain G-Maal.
export default function CustomDatePicker({
  value,
  onChange,
  className = '',
  ariaLabel = 'Pilih tanggal',
}) {
  const [open, setOpen] = useState(false);
  const parsed = parseIsoDate(value);
  const today = useMemo(() => parseIsoDate(tanggalHariIni()), []);

  const [viewYear, setViewYear] = useState(() => parsed?.year ?? today.year);
  const [viewMonth, setViewMonth] = useState(() => parsed?.month ?? today.month);

  const cells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysInPrev = new Date(viewYear, viewMonth, 0).getDate();

    const list = [];
    // Tanggal sisa bulan sebelumnya
    for (let i = firstDay - 1; i >= 0; i -= 1) {
      const d = daysInPrev - i;
      const prevM = viewMonth === 0 ? 11 : viewMonth - 1;
      const prevY = viewMonth === 0 ? viewYear - 1 : viewYear;
      list.push({ day: d, iso: toIsoDate(prevY, prevM, d), inMonth: false });
    }
    // Tanggal bulan aktif
    for (let d = 1; d <= daysInMonth; d += 1) {
      list.push({ day: d, iso: toIsoDate(viewYear, viewMonth, d), inMonth: true });
    }
    // Tanggal awal bulan berikutnya hingga kelipatan 7
    const remaining = (7 - (list.length % 7)) % 7;
    for (let d = 1; d <= remaining; d += 1) {
      const nextM = viewMonth === 11 ? 0 : viewMonth + 1;
      const nextY = viewMonth === 11 ? viewYear + 1 : viewYear;
      list.push({ day: d, iso: toIsoDate(nextY, nextM, d), inMonth: false });
    }
    return list;
  }, [viewYear, viewMonth]);

  function handleOpenChange(akanBuka) {
    if (akanBuka) {
      const base = parseIsoDate(value) ?? parseIsoDate(tanggalHariIni());
      setViewYear(base.year);
      setViewMonth(base.month);
    }
    setOpen(akanBuka);
  }

  function handlePrevMonth() {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function handleNextMonth() {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  function handleSelect(iso) {
    onChange(iso);
    setOpen(false);
  }

  function handleToday() {
    onChange(tanggalHariIni());
    setOpen(false);
  }

  const displayValue = formatTanggalPendek(value) || 'Pilih tanggal';
  const todayIso = toIsoDate(today.year, today.month, today.day);

  return (
    <Popover.Root open={open} onOpenChange={handleOpenChange}>
      <Popover.Trigger asChild>
        <button
          type="button"
          className={`group inline-flex items-center gap-2 rounded-full border border-outline-variant bg-surface-container-low px-4 py-1.5 font-label text-label-lg text-on-surface outline-none transition duration-150 hover:bg-surface-container-high active:scale-95 ${className}`}
          aria-label={ariaLabel}
        >
          <span className="material-symbols-outlined text-[18px] text-ghifari-green" aria-hidden="true">
            calendar_today
          </span>
          <span className={value ? 'text-on-surface' : 'text-on-surface-variant'}>
            {displayValue}
          </span>
          <span
            className="material-symbols-outlined text-[16px] text-on-surface-variant transition-transform duration-200 group-data-[state=open]:rotate-180"
            aria-hidden="true"
          >
            expand_more
          </span>
        </button>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Content
          className="animate-pop z-[9999] w-72 max-w-[calc(100vw-2rem)] rounded-lg border border-outline-variant bg-surface-container-lowest shadow-lg"
          sideOffset={6}
          align="end"
        >
          {/* Header bulan & tahun */}
          <div className="flex items-center justify-between border-b border-outline-variant px-4 py-3">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="rounded-md p-1 text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface"
              aria-label="Bulan sebelumnya"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                chevron_left
              </span>
            </button>
            <span className="font-display text-title-md text-on-surface">
              {BULAN[viewMonth]} {viewYear}
            </span>
            <button
              type="button"
              onClick={handleNextMonth}
              className="rounded-md p-1 text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface"
              aria-label="Bulan berikutnya"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                chevron_right
              </span>
            </button>
          </div>

          {/* Nama hari */}
          <div className="grid grid-cols-7 gap-1 px-2 pt-2 text-center">
            {HARI.map((h) => (
              <span key={h} className="font-label text-label-sm text-on-surface-variant">
                {h}
              </span>
            ))}
          </div>

          {/* Grid tanggal */}
          <div className="grid grid-cols-7 gap-1 p-2">
            {cells.map((cell) => {
              const isSelected = value === cell.iso;
              const isToday = todayIso === cell.iso;
              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => handleSelect(cell.iso)}
                  aria-pressed={isSelected}
                  className={`flex h-8 w-full items-center justify-center rounded-md font-mono text-mono-sm tabular-nums transition duration-150 active:scale-95 ${
                    isSelected
                      ? 'bg-ghifari-green font-semibold text-on-ghifari-green'
                      : isToday
                        ? 'border border-ghifari-green/40 bg-primary-soft text-on-primary-soft hover:bg-surface-container'
                        : cell.inMonth
                          ? 'text-on-surface hover:bg-surface-container'
                          : 'text-on-surface-variant/45 hover:bg-surface-container'
                  }`}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          {/* Footer */}
          <div className="flex justify-end border-t border-outline-variant px-4 py-2">
            <button
              type="button"
              onClick={handleToday}
              className="text-label-lg text-ghifari-green transition-colors hover:text-primary"
            >
              Hari ini
            </button>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
