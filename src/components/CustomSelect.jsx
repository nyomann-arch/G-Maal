import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';

export default function CustomSelect({ value, onChange, options, placeholder, className = '' }) {
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const containerRef = useRef(null);

  // Flatten options for keyboard navigation
  const flatOptions = options.flatMap((group) =>
    group.items.map((item) => ({ ...item, groupLabel: group.label }))
  );

  const selectedOption = flatOptions.find((opt) => opt.value === value);
  const displayValue = selectedOption ? selectedOption.label : placeholder;

  // Hitung posisi untuk portal positioning
  const [dropdownRect, setDropdownRect] = useState(null);
  useEffect(() => {
    if (isOpen && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const windowWidth = window.innerWidth;
      const dropdownWidth = rect.width;
      setDropdownRect({
        rect,
        alignRight: rect.right + dropdownWidth > windowWidth,
      });
    } else {
      setDropdownRect(null);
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

  // Handle keyboard navigation
  function handleKeyDown(e) {
    if (!isOpen) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
        e.preventDefault();
        setIsOpen(true);
        setHighlightedIndex(0);
      }
      return;
    }

    switch (e.key) {
      case 'Escape':
        e.preventDefault();
        setIsOpen(false);
        setHighlightedIndex(-1);
        break;
      case 'ArrowDown':
        e.preventDefault();
        setHighlightedIndex((prev) => (prev + 1) % flatOptions.length);
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlightedIndex((prev) => (prev - 1 + flatOptions.length) % flatOptions.length);
        break;
      case 'Enter':
        e.preventDefault();
        if (highlightedIndex >= 0) {
          selectOption(flatOptions[highlightedIndex].value);
        }
        break;
    }
  }

  function selectOption(newValue) {
    onChange(newValue);
    setIsOpen(false);
    setHighlightedIndex(-1);
  }

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {/* Trigger button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        onKeyDown={handleKeyDown}
        className="w-full flex items-center justify-between rounded border border-outline-variant bg-surface-container-lowest px-4 py-2 font-body text-body-md text-on-surface outline-none transition duration-150 focus:border-primary focus:ring-1 focus:ring-primary active:scale-[0.99]"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <span className={value ? 'text-on-surface' : 'text-on-surface-variant'}>{displayValue}</span>
        <span
          className={`material-symbols-outlined text-[20px] text-on-surface-variant transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        >
          expand_more
        </span>
      </button>

      {/* Dropdown menu — rendered via portal ke document.body */}
      {isOpen && dropdownRect &&
        createPortal(
          <div
            className="animate-pop fixed z-[10000] w-full max-w-[calc(100vw-2rem)] max-h-80 overflow-y-auto rounded-lg border border-outline-variant bg-surface-container-lowest shadow-lg"
            style={{
              top: `${dropdownRect.rect.bottom + 4}px`,
              left: dropdownRect.alignRight
                ? `${dropdownRect.rect.right - dropdownRect.rect.width}px`
                : `${dropdownRect.rect.left}px`,
              width: `${dropdownRect.rect.width}px`,
            }}
            role="listbox"
          >
          {options.map((group) => (
            <div key={group.label}>
              {/* Group header */}
              <div className="sticky top-0 z-10 bg-surface-container px-3 py-2 text-label-sm font-semibold uppercase tracking-widest text-on-surface-variant">
                {group.label}
              </div>
              {/* Group options */}
              {group.items.map((item) => {
                const index = flatOptions.findIndex((opt) => opt.value === item.value);
                const isHighlighted = index === highlightedIndex;
                const isSelected = item.value === value;

                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => selectOption(item.value)}
                    onMouseEnter={() => setHighlightedIndex(index)}
                    className={`w-full px-3 py-2.5 text-left text-body-md transition-colors duration-100 ${
                      isSelected
                        ? 'bg-primary-soft text-on-primary-soft font-semibold'
                        : isHighlighted
                          ? 'bg-surface-container text-on-surface'
                          : 'text-on-surface hover:bg-surface-container'
                    }`}
                    role="option"
                    aria-selected={isSelected}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          ))}
        </div>,
        document.body
      )}
    </div>
  );
}
