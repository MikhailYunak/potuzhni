import {
  CPV_DIVISIONS,
  onlyCountries,
  REGION_LABELS,
  type Region,
  RegionSchema,
  type RunInput,
} from '@org/contracts';
import { Loader2, Play, Square } from 'lucide-react';
import { type FormEvent, type ReactNode, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useBusinessProfile } from '@/lib/analysis-api';
import { countryName } from '@/lib/countries';
import { useProductSearch } from '@/lib/products-api';
import { MultiSelect, type Option } from './multi-select';

export type FormErrors = Partial<Record<keyof RunInput, string>>;

const today = () => new Date().toISOString().slice(0, 10);
const isDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v);

export function validateRunInput(input: RunInput): FormErrors {
  const errors: FormErrors = {};
  if (!/^\d{2,8}$/.test(input.cpvPrefix)) {
    errors.cpvPrefix = 'Pick the sphere to search in.';
  }
  if (!isDate(input.asOf)) errors.asOf = 'Set the as-of date C.';
  else if (input.asOf > today()) errors.asOf = 'C cannot be in the future.';
  return errors;
}

// Every CPV division; any prefix of 2–8 digits can be typed in as well.
const SPHERE_OPTIONS: Option[] = Object.entries(CPV_DIVISIONS)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([code, name]) => ({
    value: code,
    label: `${code} · ${name}`,
    group: 'CPV divisions',
  }));

const sphereLabel = (code: string) =>
  CPV_DIVISIONS[code] ? `${code} · ${CPV_DIVISIONS[code]}` : `CPV ${code}`;

// The area field holds three kinds of values: "Whole world" (no countries
// and no regions in the run input), regions ("region:EUROPE") and countries.
const WORLD = 'WORLD';
const REGION_PREFIX = 'region:';
const AREA_SCOPE: Option[] = [
  { value: WORLD, label: 'Whole world', group: 'Scope' },
  ...RegionSchema.options.map((region) => ({
    value: `${REGION_PREFIX}${region}`,
    label: REGION_LABELS[region],
    group: 'Regions',
  })),
];

const areaValues = (input: RunInput): string[] => {
  const values = [
    ...input.regions.map((r) => `${REGION_PREFIX}${r}`),
    ...input.countries,
  ];
  return values.length ? values : [WORLD];
};

/** Whole world excludes regions and countries: the newest pick wins. */
function toArea(
  input: RunInput,
  picked: string[],
): Pick<RunInput, 'countries' | 'regions'> {
  const before = areaValues(input);
  const added = picked.filter((v) => !before.includes(v));
  if (added.includes(WORLD)) return { countries: [], regions: [] };
  const rest = picked.filter((v) => v !== WORLD);
  return {
    regions: rest
      .filter((v) => v.startsWith(REGION_PREFIX))
      .map((v) => v.slice(REGION_PREFIX.length))
      .filter((v): v is Region => RegionSchema.safeParse(v).success),
    countries: rest.filter((v) => !v.startsWith(REGION_PREFIX)),
  };
}

const areaLabel = (value: string) =>
  value === WORLD
    ? 'Whole world'
    : value.startsWith(REGION_PREFIX)
      ? (REGION_LABELS[value.slice(REGION_PREFIX.length) as Region] ?? value)
      : countryName(value);

const cpvFromSearch = (search: string) =>
  /^\d{2,8}$/.test(search) ? search : null;

// Any domain the user types, as long as it has a letter.
const domainFromSearch = (search: string) =>
  search.length <= 200 && /\p{L}/u.test(search) ? search : null;

interface FieldProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}

function Field({ id, label, hint, error, children }: FieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? (
        <p className="text-xs text-destructive">{error}</p>
      ) : (
        hint && <p className="text-xs text-muted-foreground">{hint}</p>
      )}
    </div>
  );
}

interface RunFormProps {
  value: RunInput;
  onChange: (value: RunInput) => void;
  onSubmit: () => void;
  onStop: () => void;
  /** True while a run is in progress. */
  busy: boolean;
  countryOptions: Option[];
}

export function RunForm({
  value,
  onChange,
  onSubmit,
  onStop,
  busy,
  countryOptions,
}: RunFormProps) {
  const [attempted, setAttempted] = useState(false);
  const [profile, setProfile] = useBusinessProfile();
  const [domainQuery, setDomainQuery] = useState('');
  const productSearch = useProductSearch(domainQuery);
  // Products of the chosen sphere first; a pick is kept by its name.
  const domainOptions: Option[] = productSearch.products
    .filter((p) => p.id.startsWith(value.cpvPrefix.slice(0, 2)))
    .slice(0, 20)
    .map((product) => ({
      value: product.name,
      label: product.name,
      group: 'Products in this sphere',
    }));
  const errors = attempted ? validateRunInput(value) : {};
  const set = (patch: Partial<RunInput>) => onChange({ ...value, ...patch });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setAttempted(true);
    if (Object.keys(validateRunInput(value)).length === 0) onSubmit();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Search</CardTitle>
        <CardDescription>
          Pick a sphere and an as-of date (C). Agents look for signals (X)
          published before it, forecast the tenders (Y′) they lead to, then
          check the actual tenders (Y) published after it.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form className="flex flex-col gap-5" onSubmit={submit} noValidate>
          <Field
            id="sphere"
            label="Sphere (CPV)"
            hint="The field to look for signals in. Type digits for a narrower CPV prefix."
            error={errors.cpvPrefix}
          >
            <MultiSelect
              id="sphere"
              single
              options={SPHERE_OPTIONS}
              value={value.cpvPrefix ? [value.cpvPrefix] : []}
              onChange={([cpvPrefix = '']) => set({ cpvPrefix })}
              placeholder="Choose a sphere"
              searchPlaceholder="45 or construction…"
              emptyText="No match. Type digits to use a CPV prefix."
              chipLabel={sphereLabel}
              toCustom={cpvFromSearch}
              disabled={busy}
              invalid={Boolean(errors.cpvPrefix)}
            />
          </Field>

          <Field
            id="domain"
            label="Domain (optional)"
            hint="Narrows the search inside the sphere, e.g. insulation or school buildings."
          >
            <MultiSelect
              id="domain"
              single
              options={domainOptions}
              value={value.domain ? [value.domain] : []}
              onChange={([domain = '']) => set({ domain })}
              onSearchChange={setDomainQuery}
              shouldFilter={false}
              placeholder="Whole sphere"
              searchPlaceholder="Type a domain…"
              emptyText={
                productSearch.loading
                  ? 'Searching…'
                  : 'Type your own domain and press Enter.'
              }
              toCustom={domainFromSearch}
              disabled={busy}
            />
          </Field>

          <Field
            id="countries"
            label="Countries and regions"
            hint={
              onlyCountries(value)
                ? undefined
                : 'Actual tenders (Y) can be checked where TED publishes them: the EU/EEA, Switzerland and the UK.'
            }
            error={errors.countries}
          >
            <MultiSelect
              id="countries"
              options={[...AREA_SCOPE, ...countryOptions]}
              value={areaValues(value)}
              onChange={(picked) => set(toArea(value, picked))}
              placeholder="Choose countries or regions"
              searchPlaceholder="Europe, Finland or FI…"
              emptyText="No country or region match."
              chipLabel={areaLabel}
              disabled={busy}
              invalid={Boolean(errors.countries)}
            />
          </Field>

          <Field
            id="city"
            label="City (optional)"
            hint="Official records (TED plans and contracts) are limited to buyers in this city."
          >
            <Input
              id="city"
              placeholder="e.g. Tampere"
              value={value.city}
              onChange={(e) => set({ city: e.target.value })}
              disabled={busy}
            />
          </Field>

          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              className="mt-1 accent-[var(--accent)]"
              checked={value.sources === 'official'}
              onChange={(e) =>
                set({ sources: e.target.checked ? 'official' : 'all' })
              }
              disabled={busy}
            />
            <span>
              Official records only
              <span className="block text-xs text-muted-foreground">
                Only TED plans and expiring contracts, read by a model. No web
                search.
              </span>
            </span>
          </label>

          <Field
            id="profile"
            label="About your business (optional)"
            hint="Used only for the deep analysis of a forecast, by a stronger model. Kept in this browser."
          >
            <Textarea
              id="profile"
              rows={3}
              placeholder="What you sell, capacity, regions, contract sizes and forms you take on…"
              value={profile}
              onChange={(e) => setProfile(e.target.value)}
              disabled={busy}
            />
          </Field>

          <Field
            id="as-of"
            label="As-of date (C)"
            hint="Signals (X) must be published before this date; actual tenders (Y) are checked after it."
            error={errors.asOf}
          >
            <Input
              id="as-of"
              type="date"
              className="[color-scheme:dark]"
              max={today()}
              value={value.asOf}
              onChange={(e) => set({ asOf: e.target.value })}
              aria-invalid={errors.asOf ? true : undefined}
              disabled={busy}
            />
          </Field>

          {busy ? (
            <Button type="button" size="lg" variant="outline" onClick={onStop}>
              <Loader2 className="animate-spin" />
              Running… Stop
              <Square />
            </Button>
          ) : (
            <Button type="submit" size="lg">
              <Play />
              Run search
            </Button>
          )}
        </form>
      </CardContent>
    </Card>
  );
}
