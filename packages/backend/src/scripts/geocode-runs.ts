// pnpm nx run backend:geocode -- <runId> [<runId> …]
// Puts the forecasts of saved runs on the map (fills `places`), e.g. runs
// made before the locate step existed. Forecasts and verdicts stay as they are.
import '../config/env.js';
import { locatePlaces } from '../pipeline/run.js';
import { loadReport, saveReport } from '../pipeline/store.js';

const ids = process.argv.slice(2);
if (!ids.length) throw new Error('Usage: geocode <runId> [<runId> …]');
for (const id of ids) {
  const report = await loadReport(id);
  if (!report) throw new Error(`No run ${id}`);
  await locatePlaces(report, {
    place: (p) =>
      console.log(
        `${id} ${p.forecastId} ${p.precision} "${p.query}" → ${p.label}`,
      ),
  });
  await saveReport(report);
  console.log(
    `${id}: ${report.places.length} of ${report.forecasts.length} located`,
  );
}
