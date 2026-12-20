import { useState } from 'react';
import * as Popover from '@radix-ui/react-popover';

const BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

export default function CustomMonthPicker({ value, onChange, className = '' }) {
  const [open, setOpen] = useState(false);

  const selectedMonth = value ? parseInt(value.split('-')[1], 10) - 1 : null;
  const tempYearFromValue = value ? parseInt(value.split('-')[0], 10) : null;
  const [tempYear, setTempYear] = useState(() => tempYearFromValue ?? new Date().getFullYear());
  const [baseYear] = useState(() => tempYearFromValue ?? new Date().getFullYear());

  const displayValue = value
    ? `${BULAN[selectedMonth]} ${parseInt(value.split('-')[0], 10)}`
    : 'Pilih periode';

  function handleMonthClick(monthIndex) {
    const monthValue = String(monthIndex + 1).padStart(2, '0');
    onChange(`${tempYear}-${monthValue}`);
    setOpen(false);
  }

  function handlePreviousYear() {
    setTempYear(prev => prev - 1);
  }

  function handleNextYear() {
    setTempYear(prev => prev + 1);
  }

  function handleClear() {
    onChange('');
    setOpen(false);
  }

  function handleThisMonth() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    onChange(`${year}-${month}`);
    setOpen(false);
  }

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button
          type="button"
          className={`inline-flex items-center gap-2 rounded-full border border-outline-variant bg-surface-container-low px-4 py-1.5 font-label text-label-lg text-on-surface outline-none transition duration-150 hover:bg-surface-container-high active:scale-95 ${className}`}
          aria-label="Pilih periode"
        >
          <span className="material-symbols-outlined text-[18px] text-ghifari-green" aria-hidden="true">
            calendar_month
          </span>
          <span className={value ? 'text-on-surface' : 'text-on-surface-variant'}>{displayValue}</span>
          <span className="material-symbols-outlined text-[16px] text-on-surface-variant transition-transform duration-200">
            expand_more
          </span>
        </button>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Content
          className="animate-pop z-[9999] w-72 max-w-[calc(100vw-2rem)] rounded-lg border border-outline-variant bg-surface-container-lowest shadow-lg"
          sideOffset={4}
          align="start"
        >
          {/* Year header */}
          <div className="flex items-center justify-between border-b border-outline-variant px-4 py-3">
            <button
              type="button"
              onClick={handlePreviousYear}
              className="rounded-md p-1 text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors"
              aria-label="Tahun sebelumnya"
            >
              <span className="material-symbols-outlined text-[20px]">chevron_left</span>
            </button>
            <span className="font-display text-headline-md text-on-surface">{tempYear}</span>
            <button
              type="button"
              onClick={handleNextYear}
              className="rounded-md p-1 text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors"
              aria-label="Tahun berikutnya"
            >
              <span className="material-symbols-outlined text-[20px]">chevron_right</span>
            </button>
          </div>

          {/* Month grid */}
          <div className="grid grid-cols-3 gap-1 p-2">
            {BULAN.map((bulan, index) => {
              const isSelected = selectedMonth === index && tempYear === baseYear;
              return (
                <button
                  key={bulan}
                  type="button"
                  onClick={() => handleMonthClick(index)}
                  className={`rounded-md py-2 text-label-lg transition duration-150 active:scale-95 ${
                    isSelected
                      ? 'bg-ghifari-green text-on-ghifari-green font-semibold'
                      : 'text-on-surface hover:bg-surface-container'
                  }`}
                  aria-pressed={isSelected}
                >
                  {bulan.substring(0, 3)}
                </button>
              );
            })}
          </div>

          {/* Footer actions */}
          <div className="flex justify-between border-t border-outline-variant px-4 py-2">
            <button
              type="button"
              onClick={handleClear}
              className="text-label-lg text-on-surface-variant hover:text-error transition-colors"
            >
              Hapus
            </button>
            <button
              type="button"
              onClick={handleThisMonth}
              className="text-label-lg text-ghifari-green hover:text-primary transition-colors"
            >
              Bulan ini
            </button>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
