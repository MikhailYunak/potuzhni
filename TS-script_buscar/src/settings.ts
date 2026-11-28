import { config } from 'dotenv';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

export function loadSettings(
  root: string,
  envFile?: string,
): NodeJS.ProcessEnv {
  if (envFile && !existsSync(envFile))
    throw new Error('Environment file not found');
  const result = config({
    path: envFile ? [envFile] : [join(root, '.env'), join(root, '..', '.env')],
    quiet: true,
    override: false,
  });
  if (envFile && result.error) throw new Error('Cannot read environment file');
  // Parsing is literal. No expansion or command execution is used.
  return process.env;
}
