import test from 'node:test';
import assert from 'node:assert/strict';
import {parseLedger, compare, estimate, reportCsv} from '../free-tools/invoice-drift/compare.js';

test('Kundrik ledger uses seconds and ignores comment and optional amount', () => {
  const header = 'date,author,projectKey,issueKey,issueType,status,epicKey,issueSummary,hours,duration,timeSpentSeconds,billableAmount,comment';
  const data = '2026-12-03,"Jo, P",APP,APP-1,Task,Done,,Update,0.33,20m,1200,28.33,"First ""line""\r\nsecond"';
  const billed = parseLedger('\uFEFF' + header + '\r\n' + data + '\r\n' + data);
  const current = parseLedger(header.replace(',billableAmount','') + '\n' + data.replace(',28.33','').replace('1200','2400'));
  assert.equal(billed.total, 2400);
  assert.deepEqual(billed.fields, ['Project','Issue','Author','Date']);
  assert.deepEqual(compare(billed,current).changes, []);
});

test('Opposite changes are preserved when net time is unchanged', () => {
  const billed = parseLedger('Client;Hours\nA;1,5\nB;2\nC;1');
  const current = parseLedger('hours\tclient\n2\tA\n0.5\tD\n2\tB');
  const result = compare(billed,current);
  assert.deepEqual([result.added,result.reduced,result.net,result.shared],[3600,3600,0,2]);
  assert.equal(result.changes.length,3);
  assert.equal(result.changes[0].delta,-3600);
});

test('The same issue for separate people or dates stays separate', () => {
  const a = parseLedger('issue,author,date,hours\nK-1,A,2026-01-02,4');
  const b = parseLedger('author,issue,date,hours\nB,K-1,2026-01-02,2\nA,K-1,2026-01-03,2');
  const result = compare(a,b);
  assert.equal(result.shared,0);
  assert.equal(result.changes.length,3);
});

test('Reject invalid data and mismatched groupings', () => {
  for (const csv of ['','client,hours','client,hours\nA,','client,hours\n,3','author,hours\nA,-2',
    'client,hours\nA,1:30','issue,seconds\nx,1.2','client,hours\nA,1,2','client,hours\n"A,3',
    'author,hours,hours\nA,2,4','hours,comment\n3,abc','date,amount\n5,3']) {
    assert.throws(() => parseLedger(csv), Error, csv);
  }
  assert.throws(() => compare(parseLedger('client,hours\nA,2'),parseLedger('issue,hours\nA,2')), /grouping columns/);
});

test('Report quotes names safely and preserves negative amounts as numbers', () => {
  const result = compare(parseLedger('client,hours\n"=x, ""test""",2'), parseLedger('client,hours\n"=x, ""test""",1.5'));
  const csv = reportCsv(result, 8550, 'GBP');
  assert.ok(csv.endsWith('"\u0027=x, ""test""",7200,5400,-1800,-0.5,85.5,-42.75'));
  assert.ok(!reportCsv(result, 0, 'GBP').includes('GBP'));
  assert.equal(estimate(-1800, 1), -0.01);
  assert.equal(estimate(10800, 8500),255);
});
