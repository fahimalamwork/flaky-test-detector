import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import type { RunOutcome, TestResult } from '../types';

interface PwSpec {
  title?: string;
  file?: string;
  tests?: PwTest[];
  suites?: PwSuite[];
}
interface PwSuite {
  title?: string;
  specs?: PwSpec[];
  suites?: PwSuite[];
}
interface PwTest {
  results?: PwResult[];
}
interface PwResult {
  status?: string;
  duration?: number;
}
interface PwReport {
  suites?: PwSuite[];
}

function* walk(suites: PwSuite[] | undefined, parents: string[] = []): Generator<{ spec: PwSpec; suite: string }> {
  for (const s of suites ?? []) {
    const trail = [...parents, s.title ?? 'suite'];
    for (const spec of s.specs ?? []) yield { spec, suite: trail.join(' > ') };
    yield* walk(s.suites, trail);
  }
}

function mapStatus(s: string | undefined): RunOutcome {
  switch (s) {
    case 'passed':
    case 'expected':
      return 'passed';
    case 'skipped':
      return 'skipped';
    default:
      return 'failed';
  }
}

/** Parse a Playwright JSON report into normalized {@link TestResult} records. */
export function parsePlaywright(path: string, runId?: string): TestResult[] {
  const raw = JSON.parse(readFileSync(path, 'utf8')) as PwReport;
  const id = runId ?? basename(path, '.json');
  const out: TestResult[] = [];

  for (const { spec, suite } of walk(raw.suites)) {
    const name = spec.title ?? 'unknown';
    const lastResult = spec.tests?.[0]?.results?.at(-1);
    out.push({
      id: `${suite} :: ${name}`,
      suite,
      name,
      outcome: mapStatus(lastResult?.status),
      durationMs: lastResult?.duration ?? 0,
      runId: id,
    });
  }

  return out;
}
