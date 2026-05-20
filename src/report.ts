import kleur from 'kleur';
import type { FlakeRow } from './types';

export type Format = 'table' | 'json' | 'markdown';

export function formatReport(rows: FlakeRow[], format: Format = 'table'): string {
  switch (format) {
    case 'json':
      return JSON.stringify(rows, null, 2);
    case 'markdown':
      return markdown(rows);
    default:
      return table(rows);
  }
}

function bar(score: number): string {
  const width = 10;
  const filled = Math.round(score * width);
  return '█'.repeat(filled) + '░'.repeat(width - filled);
}

function colorize(score: number, text: string): string {
  if (score >= 0.5) return kleur.red(text);
  if (score >= 0.25) return kleur.yellow(text);
  return kleur.green(text);
}

function table(rows: FlakeRow[]): string {
  if (rows.length === 0) return kleur.green('No flaky tests detected across the provided runs. ✓');

  const lines: string[] = [];
  lines.push(kleur.bold(`Detected ${rows.length} flaky test${rows.length === 1 ? '' : 's'}:`));
  lines.push('');
  lines.push(
    [
      pad('SCORE', 8),
      pad('FLAKE', 12),
      pad('P / F', 9),
      pad('HISTORY', 12),
      pad('AVG MS', 9),
      'TEST',
    ].join('  ')
  );
  lines.push('-'.repeat(80));

  for (const row of rows) {
    lines.push(
      [
        colorize(row.flakeScore, pad(row.flakeScore.toFixed(2), 8)),
        colorize(row.flakeScore, pad(bar(row.flakeScore), 12)),
        pad(`${row.passes}/${row.failures}`, 9),
        pad(row.history, 12),
        pad(String(row.meanDurationMs), 9),
        truncate(row.id, 60),
      ].join('  ')
    );
  }

  return lines.join('\n');
}

function markdown(rows: FlakeRow[]): string {
  if (rows.length === 0) return '> No flaky tests detected across the provided runs.';

  const lines: string[] = [];
  lines.push(`## Flaky test report (${rows.length} suspect${rows.length === 1 ? '' : 's'})`);
  lines.push('');
  lines.push('| Score | Pass / Fail | History | Avg ms | Test |');
  lines.push('|------:|------------:|:--------|-------:|:-----|');

  for (const row of rows) {
    lines.push(
      `| ${row.flakeScore.toFixed(2)} | ${row.passes}/${row.failures} | \`${row.history}\` | ${row.meanDurationMs} | ${row.id.replace(/\|/g, '\\|')} |`
    );
  }

  lines.push('');
  lines.push('_`.` = pass, `F` = fail, `s` = skip — newest run on the left._');
  return lines.join('\n');
}

function pad(s: string, n: number): string {
  return s.length >= n ? s : s + ' '.repeat(n - s.length);
}

function truncate(s: string, n: number): string {
  return s.length <= n ? s : s.slice(0, n - 1) + '…';
}
