// Smoke test for the TED client and tools against the live API.
//   pnpm nx run backend:ted-try --outputStyle=stream
import {
  buildTedQuery,
  checkTedQuery,
  getTedNotice,
  getTedProcedure,
  iterateTedNotices,
  searchTedNotices,
} from '../clients/ted/index.js';
import { tedExpertSearch, tedSearchNotices } from '../tools/ted.js';

const show = (label: string, value: unknown) =>
  console.log(
    `\n=== ${label}\n${JSON.stringify(value, null, 2).slice(0, 1500)}`,
  );

const toolOptions = { toolCallId: 'smoke', messages: [] };

const filters = {
  countries: ['FI'],
  stages: ['competition' as const],
  publishedLastDays: 7,
};
show('buildTedQuery', await buildTedQuery(filters));
show(
  'buildTedQuery, countries outside Europe + EU aliases',
  await buildTedQuery({ countries: ['US', 'jp', 'BRA', 'EL', 'UK'] }),
);

const open = await searchTedNotices(filters, { limit: 3 });
show(`open FI calls, last 7 days (total ${open.totalCount})`, open.notices);

const planning = await searchTedNotices(
  { stages: ['planning'], cpv: ['48'], publishedLastDays: 14 },
  { limit: 2 },
);
show(
  `software PINs, last 14 days (total ${planning.totalCount})`,
  planning.notices,
);

const expiring = await searchTedNotices(
  {
    stages: ['award'],
    countries: ['FI'],
    contractEndFrom: '2027-01-01',
    contractEndTo: '2027-03-31',
  },
  { limit: 2 },
);
show(
  `FI awards ending Q1 2027 (total ${expiring.totalCount})`,
  expiring.notices,
);

const first = open.notices[0];
if (first) {
  show('getTedNotice', await getTedNotice(first.publicationNumber));
  if (first.procedureId) {
    const procedure = await getTedProcedure(first.procedureId);
    show(
      'getTedProcedure',
      procedure.map((n) => [
        n.publicationDate,
        n.noticeType,
        n.publicationNumber,
      ]),
    );
  }
}

show('checkTedQuery (bad)', await checkTedQuery('publication-date>=('));

let pulled = 0;
for await (const page of iterateTedNotices(
  { countries: ['NO'], publishedLastDays: 30 },
  300,
)) {
  pulled += page.length;
}
show('iterateTedNotices NO, last 30 days (max 300)', { pulled });

show(
  'tool tedSearchNotices',
  await tedSearchNotices.execute?.(
    {
      countries: ['DE'],
      text: 'cloud',
      publishedLastDays: 7,
      onlyOpen: false,
      withDescription: false,
      limit: 2,
      page: 1,
    },
    toolOptions,
  ),
);
show(
  'tool tedExpertSearch (bad field -> error for the model)',
  await tedExpertSearch.execute?.(
    { query: 'foo-bar=1', withDescription: false, limit: 1, page: 1 },
    toolOptions,
  ),
);
