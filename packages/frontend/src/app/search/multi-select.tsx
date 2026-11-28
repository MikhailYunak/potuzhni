import { Check, ChevronsUpDown, Plus, X } from 'lucide-react';
import { useState } from 'react';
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
  disabled?: boolean;
  invalid?: boolean;
}

/** Searchable multi-select (shadcn Popover + Command); chips sit below it. */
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
  disabled,
  invalid,
}: MultiSelectProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const toggle = (v: string) =>
    onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
  const labelOf = (v: string) =>
    chipLabel?.(v) ?? options.find((o) => o.value === v)?.label ?? v;

  const custom = toCustom?.(search.trim()) ?? null;
  const showCustom =
    custom !== null &&
    !value.includes(custom) &&
    !options.some((o) => o.value === custom);
  const groups = [...new Set(options.map((o) => o.group))];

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
            <span className={cn(value.length === 0 && 'text-muted-foreground')}>
              {value.length === 0 ? placeholder : `${value.length} selected`}
            </span>
            <ChevronsUpDown className="opacity-60" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="w-[var(--radix-popover-trigger-width)] p-0"
          align="start"
        >
          <Command>
            <CommandInput
              placeholder={searchPlaceholder}
              value={search}
              onValueChange={setSearch}
            />
            <CommandList>
              <CommandEmpty>{emptyText}</CommandEmpty>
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
              {groups.map((group) => (
                <CommandGroup key={group} heading={group}>
                  {options
                    .filter((o) => o.group === group)
                    .map((option) => {
                      const selected = value.includes(option.value);
                      return (
                        <CommandItem
                          key={option.value}
                          value={`${option.value} ${option.label}`}
                          onSelect={() => toggle(option.value)}
                        >
                          <Check
                            className={cn(
                              'text-current',
                              !selected && 'opacity-0',
                            )}
                          />
                          <span className="truncate">{option.label}</span>
                          {option.hint && (
                            <span className="ml-auto font-mono text-xs text-muted-foreground">
                              {option.hint}
                            </span>
                          )}
                        </CommandItem>
                      );
                    })}
                </CommandGroup>
              ))}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {value.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Selected">
          {value.map((v) => (
            <li key={v}>
              <Badge className="gap-1 py-0.5 pr-1">
                {labelOf(v)}
                <button
                  type="button"
                  className="rounded-full p-0.5 hover:bg-primary/30 disabled:opacity-50"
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
