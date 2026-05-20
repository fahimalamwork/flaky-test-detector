# flaky-test-detector

A tiny CLI that ingests **JUnit XML** and **Playwright JSON** reports across multiple runs, ranks tests by a confidence-weighted flake score, and prints a report you can act on.

```
$ flaky run-*.xml
Detected 3 flaky tests:

SCORE     FLAKE         P / F      HISTORY       AVG MS     TEST
--------------------------------------------------------------------------------
0.89      ███████░░░    2/1        .F.           1900       checkout.place-order
0.89      ███████░░░    2/1        F.F           980        login.locked-user
0.89      ███████░░░    1/2        FF.           846        checkout.apply-coupon
```

## Why this exists

Flakiness is the silent productivity killer in a mature test suite. Most teams I've worked with either retry tests blindly (hiding the signal) or stare at CI dashboards trying to remember which tests "feel" unreliable. This is the small tool I wanted: feed it the last N runs of CI artifacts, and get back a sorted list of suspects.

## What it does differently

A naive flake metric is `failure rate`. But a test that fails 10/10 times isn't flaky — it's broken. Conflating the two leads teams to chase ghosts instead of fixing real bugs.

The score this tool uses is:

```
flakeScore = 4 · p · (1 − p)        where p = passes / (passes + failures)
```

This is the classic binomial-variance curve. It peaks at 1.0 when a test fails exactly half the time (the textbook flake) and collapses to 0 at either extreme (always-passing or always-failing). The result: a list ranked by *uncertainty*, not by raw failures.

## Install / run

```bash
npm install
npm run build
node dist/cli.js tests/fixtures/junit-run-*.xml
```

Or run straight from source:

```bash
npm start -- tests/fixtures/junit-run-*.xml
```

## Output formats

```bash
flaky runs/*.xml                          # default — colorized table
flaky runs/*.json --format markdown        # PR-comment-ready Markdown
flaky runs/*.xml  --format json            # machine-readable
flaky runs/*.xml  --threshold 0.5          # only show very flaky tests
flaky runs/*.xml  --min-runs 5             # ignore tests with too little history
```

Exit code is **non-zero when any flakes are detected**, so you can wire this into CI as a hard gate.

## Supported inputs

| Format | Extension | Notes |
|---|---|---|
| JUnit XML | `.xml` | Standard Maven/Surefire/Cucumber output — including nested `<testsuites>` |
| Playwright JSON | `.json` | The `--reporter=json` output Playwright already produces |

Adding a new parser is one file in `src/parsers/` that returns `TestResult[]`.

## As a library

```ts
import { parseJUnit, parsePlaywright, analyze, formatReport } from 'flaky-test-detector';

const results = [
  ...parseJUnit('runs/run-1.xml'),
  ...parseJUnit('runs/run-2.xml'),
  ...parsePlaywright('runs/run-3.json'),
];

const rows = analyze(results, { minRuns: 3, threshold: 0.25 });
console.log(formatReport(rows, 'markdown'));
```

## What I'd add next

- GitHub Actions composite action wrapping the CLI + posting the Markdown to the PR
- SQLite-backed history so it can run *across* runs of itself (multi-week trends)
- Per-suite breakdowns (which Page Object / API endpoint flakes most)
- Quarantine output: a `playwright.config` snippet that grep-skips quarantined IDs

---

Built by [Fahim Alam](https://github.com/fahimalamwork) — Senior QA / SDET, NYC.
