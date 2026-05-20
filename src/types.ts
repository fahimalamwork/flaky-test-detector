export type RunOutcome = 'passed' | 'failed' | 'skipped';

export interface TestResult {
  /** Unique identifier — typically `<suite>.<name>`. */
  id: string;
  suite: string;
  name: string;
  outcome: RunOutcome;
  /** Duration in milliseconds. */
  durationMs: number;
  /** Stable across runs, used for grouping. */
  runId: string;
}

export interface FlakeRow {
  id: string;
  suite: string;
  name: string;
  runs: number;
  passes: number;
  failures: number;
  skips: number;
  /** failures / (passes + failures). 0 = always green, 1 = always red. */
  failureRate: number;
  /** Confidence that this test is genuinely flaky (vs. consistently failing). */
  flakeScore: number;
  /** Mean duration across all observed runs. */
  meanDurationMs: number;
  /** Most recent runs first, capped at 10 chars for display. */
  history: string;
}

export interface AnalyzeOptions {
  /** Minimum runs required before scoring a test. */
  minRuns?: number;
  /** Tests with flakeScore < this are filtered out. */
  threshold?: number;
}
