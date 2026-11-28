// The search tool for route B: see README in ARCHITECTURE.md ("search-tool/").
export { checkEvidence, checkReport, EARLY_SIGNAL_TYPES } from './evidence.js';
export { exportObsidian } from './obsidian.js';
export {
  type Extraction,
  extractionSchema,
  runSearch,
  SEARCH_LIMITS,
  type SearchDeps,
  type SearchToolOptions,
} from './pipeline.js';
export { redactContacts } from './redact.js';
