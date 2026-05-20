import { XMLParser } from 'fast-xml-parser';
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import type { TestResult } from '../types';

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '',
  isArray: (name) => ['testsuite', 'testcase'].includes(name),
});

interface RawCase {
  classname?: string;
  name?: string;
  time?: string;
  failure?: unknown;
  error?: unknown;
  skipped?: unknown;
}

interface RawSuite {
  name?: string;
  testcase?: RawCase[];
  testsuite?: RawSuite[];
}

function flattenSuites(suite: RawSuite): RawSuite[] {
  const flat: RawSuite[] = [suite];
  for (const child of suite.testsuite ?? []) flat.push(...flattenSuites(child));
  return flat;
}

/** Parse a JUnit XML file into normalized {@link TestResult} records. */
export function parseJUnit(path: string, runId?: string): TestResult[] {
  const xml = readFileSync(path, 'utf8');
  const parsed = parser.parse(xml);
  const root: RawSuite | undefined = parsed.testsuites ?? parsed.testsuite;
  if (!root) return [];

  const id = runId ?? basename(path, '.xml');
  const suites = Array.isArray(parsed.testsuites?.testsuite)
    ? (parsed.testsuites.testsuite as RawSuite[]).flatMap(flattenSuites)
    : flattenSuites(root);

  const results: TestResult[] = [];

  for (const suite of suites) {
    const suiteName = suite.name ?? 'unknown';
    for (const tc of suite.testcase ?? []) {
      const outcome =
        tc.failure !== undefined || tc.error !== undefined
          ? 'failed'
          : tc.skipped !== undefined
            ? 'skipped'
            : 'passed';

      const className = tc.classname ?? suiteName;
      const name = tc.name ?? 'unknown';
      const durationMs = Math.round(parseFloat(tc.time ?? '0') * 1000);

      results.push({
        id: `${className}.${name}`,
        suite: className,
        name,
        outcome,
        durationMs,
        runId: id,
      });
    }
  }

  return results;
}
