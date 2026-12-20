import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';

const BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

export default function CustomMonthPicker({ value, onChange, className = '' }) {
  const [isOpen, setIsOpen] = useState(false);
  const [dropdownPosition, setDropdownPosition] = useState('left');
  const containerRef = useRef(null);

  const [selectedYear, setSelectedYear] = useState(() => {
    if (value) {
      return parseInt(value.split('-')[0], 10);
    }
    return new Date().getFullYear();
  });

  const selectedMonth = value ? parseInt(value.split('-')[1], 10) - 1 : null;

  // Update selected year when value changes (derived from props)
  const yearFromValue = value ? parseInt(value.split('-')[0], 10) : null;
  if (yearFromValue !== null && yearFromValue !== selectedYear) {
    setSelectedYear(yearFromValue);
  }

  // Calculate dropdown position to avoid being cut off
  useEffect(() => {
    if (isOpen && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const windowWidth = window.innerWidth;
      const dropdownWidth = 288; // w-72 = 18rem = 288px

      // If dropdown would be cut off on the right, align to right edge
      if (rect.right + dropdownWidth > windowWidth) {
        setDropdownPosition('right');
      } else {
        setDropdownPosition('left');
      }
    }
  }, [isOpen]);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  function handleMonthClick(monthIndex) {
    const monthValue = String(monthIndex + 1).padStart(2, '0');
    onChange(`${selectedYear}-${monthValue}`);
    setIsOpen(false);
  }

  function handlePreviousYear() {
    setSelectedYear((prev) => prev - 1);
  }

  function handleNextYear() {
    setSelectedYear((prev) => prev + 1);
  }

  function handleClear() {
    onChange('');
    setIsOpen(false);
  }

  function handleThisMonth() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    onChange(`${year}-${month}`);
    setIsOpen(false);
  }

  const displayValue = value
    ? `${BULAN[selectedMonth]} ${selectedYear}`
    : 'Pilih periode';

  // Hitung posisi dan dimensi untuk portal positioning
  const [dropdownRect, setDropdownRect] = useState(null);
  useEffect(() => {
    if (isOpen && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      setDropdownRect(rect);
    } else {
      setDropdownRect(null);
    }
  }, [isOpen]);

  return (
    <div ref={containerRef} className={`relative inline-block ${className}`}>
      {/* Trigger button — pill periode sesuai header desain */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="inline-flex items-center gap-2 rounded-full border border-outline-variant bg-surface-container-low px-4 py-1.5 font-label text-label-lg text-on-surface outline-none transition duration-150 hover:bg-surface-container-high active:scale-95"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
      >
        <span className="material-symbols-outlined text-[18px] text-ghifari-green" aria-hidden="true">
          calendar_month
        </span>
        <span className={value ? 'text-on-surface' : 'text-on-surface-variant'}>{displayValue}</span>
        <span
          className={`material-symbols-outlined text-[16px] text-on-surface-variant transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        >
          expand_more
        </span>
      </button>

      {/* Month picker dropdown — rendered via portal ke document.body */}
      {isOpen && dropdownRect &&
        createPortal(
          <div
            className="animate-pop fixed z-[10000] w-72 max-w-[calc(100vw-2rem)] rounded-lg border border-outline-variant bg-surface-container-lowest shadow-lg"
            style={{
              top: `${dropdownRect.bottom + 4}px`,
              left: dropdownPosition === 'right'
                ? `${dropdownRect.right - 288}px`
                : `${dropdownRect.left}px`,
            }}
            role="dialog"
            aria-modal="true"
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
            <span className="font-display text-headline-md text-on-surface">{selectedYear}</span>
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
              const isSelected = selectedMonth === index;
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
        </div>,
        document.body
      )}
    </div>
  );
}
