import path from 'node:path';
import dotenv from 'dotenv';

// Import this module before anything that reads process.env (paths.ts reads
// it on import, so this file must not import it). It loads
// packages/backend/.env, then the repository root .env; a value already set
// (by the shell or the first file) is kept.
const workspaceRoot = path.resolve(import.meta.dirname, '../../../..');

dotenv.config({
  path: [
    path.join(workspaceRoot, 'packages/backend/.env'),
    path.join(workspaceRoot, '.env'),
  ],
  quiet: true,
});
