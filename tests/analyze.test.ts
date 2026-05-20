import { describe, expect, it } from 'vitest';
import { analyze } from '../src/analyze';
import type { TestResult } from '../src/types';

function r(id: string, runId: string, outcome: TestResult['outcome'], duration = 100): TestResult {
  const [suite, name] = id.includes('.') ? id.split('.') : ['default', id];
  return { id, suite: suite!, name: name!, outcome, durationMs: duration, runId };
}

describe('analyze', () => {
  it('returns empty when fewer than minRuns', () => {
    expect(analyze([r('a', 'run-1', 'passed')], { minRuns: 2 })).toEqual([]);
  });

  it('scores 50/50 tests as maximally flaky', () => {
    const results = [
      r('flake', 'run-1', 'passed'),
      r('flake', 'run-2', 'failed'),
      r('flake', 'run-3', 'passed'),
      r('flake', 'run-4', 'failed'),
    ];
    const rows = analyze(results);
    expect(rows).toHaveLength(1);
    expect(rows[0]!.flakeScore).toBe(1);
  });

  it('scores always-failing tests as not flaky', () => {
    const results = [
      r('broken', 'run-1', 'failed'),
      r('broken', 'run-2', 'failed'),
      r('broken', 'run-3', 'failed'),
    ];
    const rows = analyze(results, { threshold: 0 });
    expect(rows[0]!.flakeScore).toBe(0);
    expect(rows[0]!.failures).toBe(3);
  });

  it('respects the threshold and filters consistent results out', () => {
    const results = [
      r('stable', 'run-1', 'passed'),
      r('stable', 'run-2', 'passed'),
      r('stable', 'run-3', 'passed'),
      r('flake', 'run-1', 'passed'),
      r('flake', 'run-2', 'failed'),
      r('flake', 'run-3', 'passed'),
    ];
    const rows = analyze(results, { threshold: 0.5 });
    expect(rows.map((r) => r.id)).toEqual(['flake']);
  });

  it('sorts by flake score descending then by failure count', () => {
    const results = [
      r('low', 'run-1', 'passed'),
      r('low', 'run-2', 'passed'),
      r('low', 'run-3', 'failed'),
      r('high', 'run-1', 'passed'),
      r('high', 'run-2', 'failed'),
    ];
    const rows = analyze(results);
    expect(rows[0]!.id).toBe('high');
  });
});
