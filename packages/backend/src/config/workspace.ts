import { existsSync } from 'node:fs';
import path from 'node:path';

/** Walks up from the current directory to the folder holding pnpm-workspace.yaml. */
export function findWorkspaceRoot(start = process.cwd()): string {
  let dir = path.resolve(start);
  while (true) {
    if (existsSync(path.join(dir, 'pnpm-workspace.yaml'))) {
      return dir;
    }
    const parent = path.dirname(dir);
    if (parent === dir) {
      return path.resolve(start);
    }
    dir = parent;
  }
}

/** The repo root: `data/` and `obsidian/` live here. */
export const workspaceRoot = findWorkspaceRoot();
