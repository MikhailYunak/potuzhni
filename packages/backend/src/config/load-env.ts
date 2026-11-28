// Side-effect module: loads `packages/backend/.env` into process.env (the same file
// `nx serve backend` always used). Import it first in every entry point (main.ts,
// scripts), before anything that reads process.env at import time.
// Variables already set in the environment win over the file.
import { fileURLToPath } from 'node:url';
import { config as loadDotenv } from 'dotenv';

/** packages/backend/.env, found from this file so it works from any working directory. */
export const envFile = fileURLToPath(new URL('../../.env', import.meta.url));

loadDotenv({ path: envFile, quiet: true });
