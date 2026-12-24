#!/usr/bin/env node
/**
 * PAI Design CLI — Endpoint schema validator, generator, and designer harness.
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Command } from 'commander';
import yaml from 'yaml';

const CURRENT_DIR = dirname(fileURLToPath(import.meta.url));
const DIST_DIR = resolve(CURRENT_DIR, '../dist');
const PKG_PATH = resolve(CURRENT_DIR, '../package.json');

const pkg = JSON.parse(readFileSync(PKG_PATH, 'utf-8'));

async function loadModule(relPath) {
  const fullPath = resolve(DIST_DIR, relPath);
  if (!existsSync(fullPath)) {
    console.error(`Error: Build artifact not found at ${fullPath}. Run "pnpm build" in pai-design first.`);
    process.exit(1);
  }
  return import(fullPath);
}

const program = new Command();

program
  .name('pai-design')
  .description('PAI Design Skill — Endpoint schema validator, code generator, and designer harness')
  .version(pkg.version);

program
  .command('validate <schemaPath>')
  .description('Validate a single endpoint schema YAML file')
  .action(async (schemaPath) => {
    const { validateSchema, formatResult } = await loadModule('validator/index.js');
    const result = validateSchema(resolve(schemaPath));
    console.log(formatResult(result));
    if (!result.valid) process.exit(1);
  });

program
  .command('validate-code <dirPath>')
  .description('Validate generated TypeScript/TSX code for security and quality issues')
  .action(async (dirPath) => {
    const { validateGeneratedCode, formatResult } = await loadModule('validator/index.js');
    const result = validateGeneratedCode(resolve(dirPath));
    console.log(formatResult(result));
    if (!result.valid) process.exit(1);
  });

program
  .command('validate-project <schemaDir> [genDir]')
  .description('Validate all endpoint schemas in a directory and optional generated code directory')
  .action(async (schemaDir, genDir) => {
    const { validateProject, formatResult } = await loadModule('validator/index.js');
    const result = validateProject(resolve(schemaDir), genDir ? resolve(genDir) : undefined);
    console.log(formatResult(result));
    if (!result.valid) process.exit(1);
  });

program
  .command('generate <schemaPath> <outputDir>')
  .description('Generate endpoint Next.js pages from a YAML schema')
  .option('-f, --force', 'Overwrite existing files', false)
  .action(async (schemaPath, outputDir, options) => {
    const { generateEndpoint } = await loadModule('generator/index.js');
    const { formatResult } = await loadModule('validator/index.js');
    const raw = readFileSync(resolve(schemaPath), 'utf-8');
    const schema = yaml.parse(raw);
    const result = generateEndpoint(schema, resolve(outputDir), Boolean(options.force));
    console.log(formatResult(result));
    if (!result.valid) process.exit(1);
  });

program
  .command('templates')
  .description('List available endpoint generator templates')
  .action(async () => {
    const { listTemplates } = await loadModule('generator/index.js');
    const templates = listTemplates();
    for (const name of templates) {
      console.log(name);
    }
  });

program
  .command('design <genDir>')
  .description('Run the designer harness (visual duplicates, physics hooks, a11y)')
  .action(async (genDir) => {
    const { runDesignerHarness, formatDesignerReport } = await loadModule('designer/index.js');
    const report = runDesignerHarness(resolve(genDir));
    console.log(formatDesignerReport(report));
    if (report.summary.failed > 0) process.exit(1);
  });

program.parseAsync(process.argv).catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
