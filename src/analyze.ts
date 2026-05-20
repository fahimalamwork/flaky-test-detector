import type { AnalyzeOptions, FlakeRow, TestResult } from './types';

/**
 * Compute the flake score for each test across the given runs.
 *
 * `flakeScore` rewards tests that fail *some of the time* (true flakes) and
 * penalises tests that always fail (deterministic bugs, not flakes):
 *
 *     flakeScore = 4 * p * (1 - p)         where p = passes / (passes + failures)
 *
 * The 4·p·(1-p) curve peaks at p=0.5 (perfectly 50/50 flaky) and falls to 0
 * at p=0 (always failing) or p=1 (always passing). Results are sorted from
 * most-flaky to least.
 */
export function analyze(results: TestResult[], opts: AnalyzeOptions = {}): FlakeRow[] {
  const { minRuns = 2, threshold = 0 } = opts;
  const groups = new Map<string, TestResult[]>();

  for (const r of results) {
    const arr = groups.get(r.id) ?? [];
    arr.push(r);
    groups.set(r.id, arr);
  }

  const rows: FlakeRow[] = [];

  for (const [id, runs] of groups) {
    if (runs.length < minRuns) continue;

    const passes = runs.filter((r) => r.outcome === 'passed').length;
    const failures = runs.filter((r) => r.outcome === 'failed').length;
    const skips = runs.filter((r) => r.outcome === 'skipped').length;
    const observed = passes + failures;
    const failureRate = observed === 0 ? 0 : failures / observed;
    const p = observed === 0 ? 0 : passes / observed;
    const flakeScore = +(4 * p * (1 - p)).toFixed(3);

    if (flakeScore < threshold) continue;

    const meanDurationMs = Math.round(runs.reduce((s, r) => s + r.durationMs, 0) / runs.length);

    // Sort runs newest first if runId looks like a timestamp/sequence, else preserve order.
    const sortedRuns = [...runs].sort((a, b) => b.runId.localeCompare(a.runId));
    const history = sortedRuns
      .slice(0, 10)
      .map((r) => (r.outcome === 'passed' ? '.' : r.outcome === 'failed' ? 'F' : 's'))
      .join('');

    rows.push({
      id,
      suite: runs[0]!.suite,
      name: runs[0]!.name,
      runs: runs.length,
      passes,
      failures,
      skips,
      failureRate: +failureRate.toFixed(3),
      flakeScore,
      meanDurationMs,
      history,
    });
  }

  rows.sort((a, b) => b.flakeScore - a.flakeScore || b.failures - a.failures);
  return rows;
}
