import type { RunInput, RunRoute } from '@org/contracts';
import { Loader2, Play } from 'lucide-react';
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
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { countryName } from '@/lib/countries';
import { ROUTE_HINTS, ROUTE_LABELS } from '@/lib/runs/steps';
import { CPV_DIVISIONS } from '../map/format';
import { MultiSelect, type Option } from './multi-select';

export type FormErrors = Partial<Record<keyof RunInput, string>>;

const today = () => new Date().toISOString().slice(0, 10);
const isDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v);

/** Products typed one per line, without blanks. */
export function catalogItems(input: RunInput): string[] {
  return input.catalog.map((line) => line.trim()).filter(Boolean);
}

export function validateRunInput(input: RunInput): FormErrors {
  const errors: FormErrors = {};
  if (input.route === 'B' && !input.supplier.trim()) {
    errors.supplier = 'Route B needs the supplier.';
  }
  if (input.route === 'B' && catalogItems(input).length === 0) {
    errors.catalog = 'Route B needs at least one product.';
  }
  if (input.cpvPrefixes.length === 0) {
    errors.cpvPrefixes = 'Pick at least one CPV prefix.';
  }
  if (input.countries.length === 0) {
    errors.countries = 'Pick at least one country.';
  }
  if (!isDate(input.asOf)) errors.asOf = 'Set the forecast date.';
  if (!isDate(input.evaluationThrough)) {
    errors.evaluationThrough = 'Set the evaluation cutoff.';
  } else if (input.evaluationThrough > today()) {
    errors.evaluationThrough = 'The cutoff cannot be in the future.';
  } else if (isDate(input.asOf) && input.asOf >= input.evaluationThrough) {
    errors.evaluationThrough = 'The cutoff must come after the forecast date.';
  }
  return errors;
}

// Demo scope from the brief, then every CPV division. Any prefix of 2–8 digits
// can be typed in as well.
const DEMO_GROUPS = ['331', '336', '339'];
const CPV_OPTIONS: Option[] = [
  ...DEMO_GROUPS.map((code) => ({
    value: code,
    label: `${code} · group in ${CPV_DIVISIONS['33']}`,
    group: 'Demo scope',
  })),
  // Sorted by code: object keys like '03' would otherwise come after '98'.
  ...Object.entries(CPV_DIVISIONS)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([code, name]) => ({
      value: code,
      label: `${code} · ${name}`,
      group: 'Divisions',
    })),
];

const cpvFromSearch = (search: string) =>
  /^\d{2,8}$/.test(search) ? search : null;

interface FieldProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  /** For a control that is not an input (a button group): label it by id. */
  group?: boolean;
  children: ReactNode;
}

function Field({ id, label, hint, error, group, children }: FieldProps) {
  return (
    <div className="flex flex-col gap-2">
      {group ? (
        <span id={`${id}-label`} className="text-sm leading-none font-medium">
          {label}
        </span>
      ) : (
        <Label htmlFor={id}>{label}</Label>
      )}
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
  /** True while a run is starting or in progress. */
  locked: boolean;
  starting: boolean;
  countryOptions: Option[];
}

export function RunForm({
  value,
  onChange,
  onSubmit,
  locked,
  starting,
  countryOptions,
}: RunFormProps) {
  const [attempted, setAttempted] = useState(false);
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
          Pick a route and the scope. The run may only use what was public by
          the forecast date.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form className="flex flex-col gap-5" onSubmit={submit} noValidate>
          <Field id="route" label="Route" hint={ROUTE_HINTS[value.route]} group>
            <ToggleGroup
              aria-labelledby="route-label"
              type="single"
              variant="outline"
              className="w-full"
              value={value.route}
              onValueChange={(route) => {
                if (route) set({ route: route as RunRoute });
              }}
              disabled={locked}
            >
              {(['A', 'B'] as const).map((route) => (
                <ToggleGroupItem
                  key={route}
                  value={route}
                  className="h-auto flex-1 flex-col items-start gap-0.5 px-3 py-2 text-left whitespace-normal"
                >
                  <span className="font-mono text-xs">Route {route}</span>
                  <span className="text-xs font-normal">
                    {ROUTE_LABELS[route]}
                  </span>
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </Field>

          <Field
            id="supplier"
            label={value.route === 'B' ? 'Supplier' : 'Supplier (optional)'}
            hint="The company we look for tenders for."
            error={errors.supplier}
          >
            <Input
              id="supplier"
              placeholder="e.g. Getinge"
              value={value.supplier}
              onChange={(e) => set({ supplier: e.target.value })}
              aria-invalid={errors.supplier ? true : undefined}
              disabled={locked}
            />
          </Field>

          <Field
            id="catalog"
            label={value.route === 'B' ? 'Products' : 'Products (optional)'}
            hint="One product per line, as the supplier actually sells it."
            error={errors.catalog}
          >
            <Textarea
              id="catalog"
              className="min-h-20"
              placeholder={'Operating tables\nSterilizers'}
              value={value.catalog.join('\n')}
              onChange={(e) => set({ catalog: e.target.value.split('\n') })}
              aria-invalid={errors.catalog ? true : undefined}
              disabled={locked}
            />
          </Field>

          <Field
            id="cpv"
            label="CPV prefixes"
            hint="Search by code or name, or type any prefix of 2–8 digits."
            error={errors.cpvPrefixes}
          >
            <MultiSelect
              id="cpv"
              options={CPV_OPTIONS}
              value={value.cpvPrefixes}
              onChange={(cpvPrefixes) => set({ cpvPrefixes })}
              placeholder="Choose CPV prefixes"
              searchPlaceholder="331 or medical…"
              emptyText="No CPV match. Type digits to use a prefix."
              chipLabel={(code) => `CPV ${code}`}
              toCustom={cpvFromSearch}
              disabled={locked}
              invalid={Boolean(errors.cpvPrefixes)}
            />
          </Field>

          <Field id="countries" label="Countries" error={errors.countries}>
            <MultiSelect
              id="countries"
              options={countryOptions}
              value={value.countries}
              onChange={(countries) => set({ countries })}
              placeholder="Choose countries"
              searchPlaceholder="Finland or FI…"
              emptyText="No country match."
              chipLabel={countryName}
              disabled={locked}
              invalid={Boolean(errors.countries)}
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field id="as-of" label="Forecast date (a)" error={errors.asOf}>
              <Input
                id="as-of"
                type="date"
                className="[color-scheme:dark]"
                value={value.asOf}
                onChange={(e) => set({ asOf: e.target.value })}
                aria-invalid={errors.asOf ? true : undefined}
                disabled={locked}
              />
            </Field>
            <Field
              id="evaluation-through"
              label="Check through (C)"
              error={errors.evaluationThrough}
            >
              <Input
                id="evaluation-through"
                type="date"
                className="[color-scheme:dark]"
                max={today()}
                value={value.evaluationThrough}
                onChange={(e) => set({ evaluationThrough: e.target.value })}
                aria-invalid={errors.evaluationThrough ? true : undefined}
                disabled={locked}
              />
            </Field>
          </div>

          <Button type="submit" size="lg" disabled={locked}>
            {starting ? <Loader2 className="animate-spin" /> : <Play />}
            {starting ? 'Starting…' : 'Run search'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
