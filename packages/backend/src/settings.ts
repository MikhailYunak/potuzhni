import { join } from 'node:path';
import { config } from 'dotenv';
import { workspaceRoot } from './signals/service.js';

// Load settings before routes read dataset paths or provider settings.
config({
  path: [
    join(workspaceRoot(), 'packages/backend/.env'),
    join(workspaceRoot(), '.env'),
  ],
  quiet: true,
});
