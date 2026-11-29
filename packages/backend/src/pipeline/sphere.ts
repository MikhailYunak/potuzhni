import { readFileSync } from 'node:fs';
import path from 'node:path';
import { cpvDivisionName } from '@org/contracts';

/** Official CPV 2008 names of the codes the dataset uses most. */
const cpvNames = (
  JSON.parse(
    readFileSync(
      path.resolve(import.meta.dirname, '../data/cpv-2008-en.json'),
      'utf8',
    ),
  ) as { codes: Record<string, string> }
).codes;

/** "44" → "Construction materials"; "441" → its official name when known. */
export function sphereName(prefix: string): string {
  const official = cpvNames[prefix.padEnd(8, '0')];
  const division = cpvDivisionName(prefix);
  if (official) return official;
  if (division) {
    return prefix.length > 2 ? `a group in ${division}` : division;
  }
  return `CPV ${prefix}`;
}
