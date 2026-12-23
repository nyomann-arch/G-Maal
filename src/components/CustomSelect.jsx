import { useMemo } from 'react';
import * as Select from '@radix-ui/react-select';

export default function CustomSelect({ value, onChange, options, placeholder, className = '' }) {
  // Flatten options for Radix Select — di-memo agar tidak dihitung ulang
  // setiap render trigger.
  const flatOptions = useMemo(
    () => options.flatMap((group) =>
      group.items.map((item) => ({ ...item, groupLabel: group.label }))
    ),
    [options],
  );

  const selectedOption = flatOptions.find((opt) => opt.value === value);
  const displayValue = selectedOption ? selectedOption.label : placeholder;

  return (
    <Select.Root value={value || undefined} onValueChange={onChange}>
      <Select.Trigger
        className={`group w-full flex items-center justify-between rounded border border-outline-variant bg-surface-container-lowest px-4 py-2 font-body text-body-md text-on-surface outline-none transition duration-150 focus:border-primary focus:ring-1 focus:ring-primary active:scale-[0.99] ${className}`}
        aria-label={placeholder || 'Pilih kategori'}
      >
        <span className={value ? 'text-on-surface' : 'text-on-surface-variant'}>
          {displayValue}
        </span>
        <Select.Icon asChild>
          <span className="material-symbols-outlined text-[20px] text-on-surface-variant transition-transform duration-200 group-data-[state=open]:rotate-180">
            expand_more
          </span>
        </Select.Icon>
      </Select.Trigger>

      <Select.Portal>
        <Select.Content
          className="animate-pop z-[9999] max-h-80 overflow-y-auto rounded-lg border border-outline-variant bg-surface-container-lowest shadow-lg"
          position="popper"
          sideOffset={4}
        >
          <Select.Viewport>
            {options.map((group) => (
              <Select.Group key={group.label}>
                <Select.Label className="sticky top-0 z-10 bg-surface-container px-3 py-2 text-label-sm font-semibold uppercase tracking-widest text-on-surface-variant">
                  {group.label}
                </Select.Label>
                {group.items.map((item) => (
                  <Select.Item
                    key={item.value}
                    value={item.value}
                    className="w-full px-3 py-2.5 text-left text-body-md text-on-surface outline-none transition-colors duration-100 data-[highlighted]:bg-surface-container data-[highlighted]:text-on-surface data-[state=checked]:bg-primary-soft data-[state=checked]:text-on-primary-soft data-[state=checked]:font-semibold"
                  >
                    <Select.ItemText>{item.label}</Select.ItemText>
                  </Select.Item>
                ))}
              </Select.Group>
            ))}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}
