import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

// Builds src/data/cpv-2008-en.json, the CPV 2008 code → English name map, from
// the official XML of the Common Procurement Vocabulary.
//
// Source: https://ted.europa.eu/en/simap/cpv ("CPV 2008", XML). The download is
// a zip compressed with deflate64, which Node cannot open, so unzip it first:
//   unzip cpv_2008_xml.zip -d cpv
//   pnpm nx run backend:cpv-vocabulary -- /absolute/path/cpv/cpv_2008.xml

const OUTPUT = path.resolve(import.meta.dirname, '../data/cpv-2008-en.json');

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
};

const decode = (text: string) =>
  text.replace(/&(amp|lt|gt|quot|apos);/g, (_, name: string) => ENTITIES[name]);

async function main(): Promise<void> {
  const source = process.argv[2];
  if (!source) {
    throw new Error('Usage: build-cpv-vocabulary /absolute/path/cpv_2008.xml');
  }
  const xml = await readFile(source, 'utf8');

  // <CPV CODE="03000000-1"> … <TEXT LANG="EN">name</TEXT> … </CPV>
  // The dataset writes codes without the check digit, so the key drops it.
  const codes: Record<string, string> = {};
  for (const match of xml.matchAll(
    /<CPV CODE="(\d{8})-\d">([\s\S]*?)<\/CPV>/g,
  )) {
    const english = /<TEXT LANG="EN">([^<]*)<\/TEXT>/.exec(match[2]);
    if (english) codes[match[1]] = decode(english[1].trim());
  }
  const count = Object.keys(codes).length;
  if (count < 9000) {
    throw new Error(`Expected about 9,454 CPV codes, found ${count}.`);
  }

  await writeFile(
    OUTPUT,
    `${JSON.stringify(
      {
        source:
          'Common Procurement Vocabulary 2008, Commission Regulation (EC) No 213/2008, https://ted.europa.eu/en/simap/cpv',
        codes,
      },
      null,
      2,
    )}\n`,
  );
  console.log(`Wrote ${count} CPV codes to ${OUTPUT}`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
