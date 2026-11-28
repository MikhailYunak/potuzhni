import { join } from 'node:path';
import { config } from 'dotenv';
import { workspaceRoot } from './signals/service.js';

// Load root defaults after backend settings, before routes read settings.
config({
  path: join(workspaceRoot(), '.env'),
  quiet: true,
});
