import { Check, ChevronsUpDown, Plus, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { TruncatedText } from '@/components/truncated-text';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';

export interface Option {
  value: string;
  label: string;
  /** Small text on the right, e.g. a count. */
  hint?: string;
  group: string;
}

interface MultiSelectProps {
  id: string;
  options: Option[];
  value: string[];
  onChange: (value: string[]) => void;
  placeholder: string;
  searchPlaceholder: string;
  emptyText: string;
  /** Shows the selected value on its chip (defaults to the option label). */
  chipLabel?: (value: string) => string;
  /** Turns a search into a custom value, or null if it is not a valid one. */
  toCustom?: (search: string) => string | null;
  /** Called as the search changes, to load options from a server. */
  onSearchChange?: (search: string) => void;
  /** False when `options` already match the search (a server filtered them). */
  shouldFilter?: boolean;
  /**
   * One value at most: it shows on the button instead of chips, and picking
   * it again clears it.
   */
  single?: boolean;
  disabled?: boolean;
  invalid?: boolean;
}

/** What cmdk matches a search against and keeps as the highlighted item. */
const itemValue = (option: Option) => `${option.value} ${option.label}`;

/**
 * Searchable select (shadcn Popover + Command). Several values show as chips
 * below it; with `single`, the one value shows on the button.
 */
export function MultiSelect({
  id,
  options,
  value,
  onChange,
  placeholder,
  searchPlaceholder,
  emptyText,
  chipLabel,
  toCustom,
  onSearchChange,
  shouldFilter = true,
  single = false,
  disabled,
  invalid,
}: MultiSelectProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearchState] = useState('');
  const setSearch = (next: string) => {
    setSearchState(next);
    onSearchChange?.(next);
  };

  const toggle = (v: string) => {
    if (single) {
      onChange(value.includes(v) ? [] : [v]);
      setOpen(false);
      return;
    }
    onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
  };
  const labelOf = (v: string) =>
    chipLabel?.(v) ?? options.find((o) => o.value === v)?.label ?? v;

  const custom = toCustom?.(search.trim()) ?? null;
  const showCustom =
    custom !== null &&
    !value.includes(custom) &&
    !options.some((o) => o.value === custom);
  const groups = [...new Set(options.map((o) => o.group))];

  // The highlighted item, which Enter picks. cmdk moves it to the first item
  // only when the search changes, so options that a server sends later would
  // leave nothing highlighted; move it here instead.
  const [active, setActive] = useState('');
  const first = options[0] ? itemValue(options[0]) : showCustom ? custom : '';
  useEffect(() => {
    if (!shouldFilter) setActive(first ?? '');
  }, [first, shouldFilter]);

  return (
    <div className="flex flex-col gap-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            aria-invalid={invalid || undefined}
            disabled={disabled}
            className={cn(
              'w-full justify-between bg-input/60 font-normal',
              invalid && 'border-destructive',
            )}
          >
            {value.length === 0 ? (
              <span className="text-muted-foreground">{placeholder}</span>
            ) : single ? (
              <TruncatedText text={labelOf(value[0])} />
            ) : (
              <span>{value.length} selected</span>
            )}
            <ChevronsUpDown className="opacity-60" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="w-[var(--radix-popover-trigger-width)] p-0"
          align="start"
        >
          <Command
            shouldFilter={shouldFilter}
            value={active}
            onValueChange={setActive}
          >
            <CommandInput
              placeholder={searchPlaceholder}
              value={search}
              onValueChange={setSearch}
            />
            <CommandList>
              <CommandEmpty>{emptyText}</CommandEmpty>
              {groups.map((group) => (
                <CommandGroup key={group} heading={group}>
                  {options
                    .filter((o) => o.group === group)
                    .map((option) => {
                      const selected = value.includes(option.value);
                      return (
                        <CommandItem
                          key={option.value}
                          value={itemValue(option)}
                          onSelect={() => toggle(option.value)}
                        >
                          <Check
                            className={cn(
                              'text-current',
                              !selected && 'opacity-0',
                            )}
                          />
                          <TruncatedText text={option.label} />
                          {option.hint && (
                            <span className="ml-auto font-mono text-xs opacity-60">
                              {option.hint}
                            </span>
                          )}
                        </CommandItem>
                      );
                    })}
                </CommandGroup>
              ))}
              {/* Last, so Enter picks the top match; when the list is
                  filtered here, an exact custom match is sorted first. */}
              {showCustom && custom && (
                <CommandGroup heading="Custom">
                  <CommandItem
                    value={custom}
                    onSelect={() => {
                      toggle(custom);
                      setSearch('');
                    }}
                  >
                    <Plus />
                    Use “{custom}”
                  </CommandItem>
                </CommandGroup>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {!single && value.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Selected">
          {value.map((v) => (
            <li key={v} className="max-w-full">
              <Badge className="max-w-full gap-1 py-0.5 pr-1">
                <TruncatedText text={labelOf(v)} />
                <button
                  type="button"
                  className="shrink-0 rounded-full p-0.5 hover:bg-primary/30 disabled:opacity-50"
                  onClick={() => toggle(v)}
                  disabled={disabled}
                  aria-label={`Remove ${labelOf(v)}`}
                >
                  <X className="size-3" />
                </button>
              </Badge>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
