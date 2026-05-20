import { describe, expect, it } from 'vitest';
import { analyze } from '../src/analyze';
import { parseJUnit } from '../src/parsers/junit';
import path from 'node:path';

const fixtures = path.join(__dirname, 'fixtures');

describe('parseJUnit', () => {
  it('parses cases, durations, and failure status', () => {
    const results = parseJUnit(path.join(fixtures, 'junit-run-1.xml'));
    expect(results).toHaveLength(5);
    const coupon = results.find((r) => r.name === 'apply-coupon');
    expect(coupon?.outcome).toBe('failed');
    expect(coupon?.durationMs).toBe(840);
  });
});

describe('three-run scenario', () => {
  it('flags the consistently-failing coupon test and the intermittent place-order/locked-user tests', () => {
    const results = [
      ...parseJUnit(path.join(fixtures, 'junit-run-1.xml'), 'run-1'),
      ...parseJUnit(path.join(fixtures, 'junit-run-2.xml'), 'run-2'),
      ...parseJUnit(path.join(fixtures, 'junit-run-3.xml'), 'run-3'),
    ];
    const rows = analyze(results, { threshold: 0 });
    // place-order: 2 pass, 1 fail → flaky
    const placeOrder = rows.find((r) => r.name === 'place-order');
    expect(placeOrder?.failures).toBe(1);
    expect(placeOrder?.flakeScore).toBeGreaterThan(0);
    // apply-coupon: 1 pass, 2 fail → flaky but more failures than passes
    const coupon = rows.find((r) => r.name === 'apply-coupon');
    expect(coupon?.failures).toBe(2);
    // locked-user: 2 pass, 1 fail → flaky
    const locked = rows.find((r) => r.name === 'locked-user');
    expect(locked?.failures).toBe(1);
  });
});
