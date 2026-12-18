import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLedger, compare, estimate } from '../free-tools/invoice-drift/compare.js';

test('detect the real separator after quoted header punctuation', () => {
  const billed = parseLedger('"Customer, ID";issue;hours\r\n25;AP-1;0,14125');
  const current = parseLedger('"Name; department",issue,seconds\n"Lee, Admin",AP-1,509');
  assert.equal(billed.total, 509);
  assert.deepEqual(compare(billed, current).changes, []);
});

test('round half-second ledger entries before grouping and estimating costs', () => {
  const ledger = parseLedger('issue\thours\nAP-1\t0.14125\nAP-1\t0.14124999');
  assert.equal(ledger.total, 509 + 508);
  assert.equal(estimate(509, 8735), 12.35);
  assert.equal(estimate(-509, 8735), -12.35);
});
