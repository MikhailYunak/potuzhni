import { Loader2 } from 'lucide-react';
import type { ReactNode } from 'react';
import type { MapFilterOptions, MapFilters, NoticeType } from '@/lib/map-api';
import { cn } from '@/lib/utils';
import { CPV_DIVISIONS, STAGE_LABELS } from './format';

const ENDS_WITHIN = [
  { days: 90, label: 'Within 3 months' },
  { days: 180, label: 'Within 6 months' },
  { days: 365, label: 'Within 12 months' },
];

const countryNames = new Intl.DisplayNames(['en'], { type: 'region' });
function countryName(code: string): string {
  try {
    return countryNames.of(code) ?? code;
  } catch {
    return code;
  }
}

interface FilterBarProps {
  options: MapFilterOptions | null;
  filters: MapFilters;
  onChange: (filters: MapFilters) => void;
  shown: number;
  total: number | null;
  loading: boolean;
}

function Field({
  id,
  label,
  children,
}: {
  id: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label
        htmlFor={id}
        className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground"
      >
        {label}
      </label>
      {children}
    </div>
  );
}

const selectClass =
  'h-9 rounded-md border border-border bg-input px-2.5 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

export function FilterBar({
  options,
  filters,
  onChange,
  shown,
  total,
  loading,
}: FilterBarProps) {
  const set = (patch: Partial<MapFilters>) =>
    onChange({ ...filters, ...patch });

  return (
    <div className="pointer-events-auto flex flex-wrap items-end gap-3 rounded-lg border border-border bg-card/90 px-4 py-3 shadow-lg backdrop-blur">
      <div className="mr-2 flex flex-col">
        <span className="font-mono text-[10px] uppercase tracking-widest text-accent">
          POTUZHNI
        </span>
        <span className="text-base font-semibold text-foreground">
          Tender map
        </span>
      </div>

      <Field id="filter-country" label="Country">
        <select
          id="filter-country"
          className={selectClass}
          value={filters.country ?? ''}
          onChange={(e) => set({ country: e.target.value || undefined })}
        >
          <option value="">All countries</option>
          {options?.countries.map(({ key, count }) => (
            <option key={key} value={key}>
              {countryName(key)} ({count.toLocaleString('en')})
            </option>
          ))}
        </select>
      </Field>

      <Field id="filter-stage" label="Stage">
        <select
          id="filter-stage"
          className={selectClass}
          value={filters.stage ?? ''}
          onChange={(e) =>
            set({ stage: (e.target.value || undefined) as NoticeType })
          }
        >
          <option value="">Any stage</option>
          {options?.stages.map(({ key, count }) => (
            <option key={key} value={key}>
              {STAGE_LABELS[key as NoticeType] ?? key} (
              {count.toLocaleString('en')})
            </option>
          ))}
        </select>
      </Field>

      <Field id="filter-sector" label="Sector">
        <select
          id="filter-sector"
          className={cn(selectClass, 'max-w-56')}
          value={filters.cpv ?? ''}
          onChange={(e) => set({ cpv: e.target.value || undefined })}
        >
          <option value="">All sectors</option>
          {options?.cpvDivisions.map(({ key, count }) => (
            <option key={key} value={key}>
              {CPV_DIVISIONS[key] ?? `CPV ${key}`} ({count.toLocaleString('en')}
              )
            </option>
          ))}
        </select>
      </Field>

      <Field id="filter-ends" label="Contract ends">
        <select
          id="filter-ends"
          className={selectClass}
          value={filters.endsWithinDays ?? ''}
          onChange={(e) =>
            set({
              endsWithinDays: e.target.value
                ? Number(e.target.value)
                : undefined,
            })
          }
        >
          <option value="">Any time</option>
          {ENDS_WITHIN.map(({ days, label }) => (
            <option key={days} value={days}>
              {label}
            </option>
          ))}
        </select>
      </Field>

      <label className="flex h-9 cursor-pointer items-center gap-2 rounded-md border border-border bg-input px-3 text-sm text-foreground">
        <input
          type="checkbox"
          className="accent-primary"
          checked={filters.singleBid}
          onChange={(e) => set({ singleBid: e.target.checked })}
        />
        Single bid only
      </label>

      <div className="ml-auto flex h-9 items-center gap-2 text-sm text-muted-foreground">
        {loading && <Loader2 className="size-4 animate-spin" />}
        {total !== null && (
          <span>
            Showing{' '}
            <strong className="font-semibold text-foreground">
              {shown.toLocaleString('en')}
            </strong>{' '}
            of {total.toLocaleString('en')} tenders in view
          </span>
        )}
      </div>
    </div>
  );
}
