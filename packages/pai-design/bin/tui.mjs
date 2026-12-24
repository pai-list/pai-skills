#!/usr/bin/env node
/**
 * PAI Design TUI — Terminal UI entrypoint.
 */
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const CURRENT_DIR = dirname(fileURLToPath(import.meta.url));
const ENTRY_PATH = resolve(CURRENT_DIR, '../dist/tui/main.js');

if (!existsSync(ENTRY_PATH)) {
  console.error(`Error: Build artifact not found at ${ENTRY_PATH}. Run "pnpm build" in pai-design first.`);
  process.exit(1);
}

await import(ENTRY_PATH);
