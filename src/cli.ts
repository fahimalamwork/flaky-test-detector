#!/usr/bin/env node
import { extname } from 'node:path';
import { analyze } from './analyze';
import { parseJUnit } from './parsers/junit';
import { parsePlaywright } from './parsers/playwright';
import { formatReport, type Format } from './report';
import type { TestResult } from './types';

const USAGE = `flaky — detect flaky tests across multiple CI runs

Usage:
  flaky <file> [<file>...] [--format table|json|markdown] [--threshold 0.0-1.0] [--min-runs N]

Examples:
  flaky run-*.xml
  flaky pw-*.json --format markdown > report.md
  flaky **/junit.xml --threshold 0.25 --min-runs 3`;

interface Args {
  files: string[];
  format: Format;
  threshold: number;
  minRuns: number;
}

function parseArgs(argv: string[]): Args {
  const args: Args = { files: [], format: 'table', threshold: 0, minRuns: 2 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--format' && argv[i + 1]) {
      args.format = argv[++i] as Format;
    } else if (a === '--threshold' && argv[i + 1]) {
      args.threshold = Number(argv[++i]);
    } else if (a === '--min-runs' && argv[i + 1]) {
      args.minRuns = Number(argv[++i]);
    } else if (a === '-h' || a === '--help') {
      console.log(USAGE);
      process.exit(0);
    } else if (a && !a.startsWith('--')) {
      args.files.push(a);
    }
  }
  return args;
}

function parseFile(path: string): TestResult[] {
  const ext = extname(path).toLowerCase();
  if (ext === '.xml') return parseJUnit(path);
  if (ext === '.json') return parsePlaywright(path);
  throw new Error(`unsupported file extension: ${path}`);
}

function main(): void {
  const args = parseArgs(process.argv.slice(2));
  if (args.files.length === 0) {
    console.error(USAGE);
    process.exit(2);
  }

  const all: TestResult[] = [];
  for (const f of args.files) {
    try {
      all.push(...parseFile(f));
    } catch (err) {
      console.error(`failed to parse ${f}: ${(err as Error).message}`);
      process.exit(1);
    }
  }

  const rows = analyze(all, { minRuns: args.minRuns, threshold: args.threshold });
  console.log(formatReport(rows, args.format));
  process.exit(rows.length > 0 ? 1 : 0); // non-zero so CI fails if flakes detected
}

main();
