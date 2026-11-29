import { CPV_DIVISIONS, type RunInput } from '@org/contracts';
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

// "Whole world" is an empty country list in the run input.
const WORLD = 'WORLD';
const WORLD_OPTION: Option = {
  value: WORLD,
  label: 'Whole world',
  group: 'Scope',
};

/** Whole world and countries exclude each other: the newest pick wins. */
function toCountries(before: string[], picked: string[]): string[] {
  const added = picked.filter(
    (c) => !before.includes(c) && !(before.length === 0 && c === WORLD),
  );
  if (added.includes(WORLD)) return [];
  return picked.filter((c) => c !== WORLD);
}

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
          Pick a sphere and a date C. Agents look for signals published before
          C, forecast the tenders they lead to, then check the real tenders
          after C.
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
            label="Countries"
            hint={
              value.countries.length
                ? undefined
                : 'Signals from anywhere; real tenders are checked in the EU/EEA, Switzerland and the UK (TED).'
            }
            error={errors.countries}
          >
            <MultiSelect
              id="countries"
              options={[WORLD_OPTION, ...countryOptions]}
              value={value.countries.length ? value.countries : [WORLD]}
              onChange={(picked) =>
                set({ countries: toCountries(value.countries, picked) })
              }
              placeholder="Choose countries"
              searchPlaceholder="Whole world, Finland or FI…"
              emptyText="No country match."
              chipLabel={(code) =>
                code === WORLD ? 'Whole world' : countryName(code)
              }
              disabled={busy}
              invalid={Boolean(errors.countries)}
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
