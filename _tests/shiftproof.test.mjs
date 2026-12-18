import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {check,reconcile,reportCsv} from '../free-tools/shiftproof/check.js';

const row = (changes={})=>({ref:'A',sheet:'8',billed:'8',signed:'Yes',...changes});
const sheets='ref,hours,signed\nA,8,Yes\nB,8,Yes\nC,8,Yes\nD,8,Yes';
const bills='ref,hours\nA,8\nB,8\nB,8\nD,8';

test('equal totals still expose both sides and repeated invoice rows',()=>{
  const rows=reconcile(sheets,bills);
  const r=check(rows,'25');
  assert.equal(r.sheet,3200);
  assert.equal(r.billed,3200);
  assert.equal(r.review,2);
  assert.equal(r.over,20000);
  assert.equal(r.short,20000);
  assert.match(r.results[1].flags.join(),/duplicates/);
  assert.match(r.results[2].flags.join(),/Missing invoice/);
  rows[1].reviewed=true;
  assert.equal(check(rows).review,2);
  rows[1].billed='8';
  rows[2].billed='8';
  assert.equal(check(rows).review,0);
});

test('references match across order, casing and quoting, true gaps retain both records',()=>{
  const rows=reconcile('\uFEFFref;worker;hours;date;signed\r\nX;"Alex, A";7,5;2026-12-09;No\r\nB;Jo;2;;Yes',
    'ref\thours\nb\t2\n x \t7.5\nD\t6');
  assert.deepEqual(rows.map(r=>r.billed),['7.5','2','6']);
  const r=check(rows);
  assert.equal(r.over,null);
  assert.equal(r.review,2);
  assert.equal(r.results[0].worker,'Alex, A');
  assert.ok(r.results[0].flags.includes('Unsigned sheet'));
  assert.ok(r.results[2].flags.includes('Missing timesheet'));
});

test('duplicate references and conflicting metadata cannot silently merge',()=>{
  assert.throws(()=>check([row(),row({ref:' a '})]),/Same reference/);
  assert.throws(()=>reconcile(sheets+'\na,8,No',bills),/Repeated timesheet/);
  for (const [field,x,y] of [['worker','Ann','Joe'],['site','A','B'],['date','2026-03-12','2026-03-13']]) {
    assert.throws(()=>reconcile('ref,hours,'+field+'\nA,8,'+x,'ref,hours,'+field+'\nA,8,'+y),/Conflicting/);
  }
});

test('free limit covers the union, without truncation',()=>{
  assert.equal(reconcile(sheets,bills+'\nE,1').length,5);
  assert.throws(()=>reconcile(sheets,bills+'\nE,1\nF,1'),/five/);
  assert.throws(()=>check(Array(6).fill(row())),/five/);
});

test('rates round per side and incomplete rates never show partial money totals',()=>{
  const entries=[row({sheet:'1.50',billed:'1',rate:'10.01'}),row({ref:'B',billed:'8.25'})];
  assert.equal(check(entries).short,null);
  const r=check(entries,'20');
  assert.equal(r.short,501);
  assert.equal(r.over,500);
  assert.equal(r.results[0].diff,-501);
  assert.equal(check([row({billed:'16'})]).review,1);
  assert.equal(check([row({signed:'Unchecked'})]).review,1);
});

test('invalid data blocks the report',()=>{
  for(const sheet of ['-1','24.1','0.001','','1e3','NaN','1:30']) assert.throws(()=>check([row({sheet})]));
  assert.throws(()=>check([row({signed:'Missing'})]));
  assert.throws(()=>check([row()],'-2'));
  assert.throws(()=>reconcile('ref,hours,date\nA,8,2026-02-29',bills),/valid/);
  assert.throws(()=>reconcile('ref,hours\nA,8','hours\n8'),/ref/);
  assert.throws(()=>reconcile('ref,hours\nA,8','ref,hours\nA,8,9'),/column/);
  assert.throws(()=>reconcile(sheets,'ref,hours\nA,100\nA,100'),/120/);
});

test('CSV protects spreadsheet cells, preserves quoted names and omits image content',()=>{
  const report=check([row({note:'=A1',worker:'Jo "J"',photo:'secret-image',billed:'7.5'})],'25');
  const csv=reportCsv(report,'@job');
  assert.ok(csv.includes('"\'=A1"') && csv.includes('"\'@job"') && csv.includes('"Jo ""J"""'));
  assert.ok(csv.includes('"-12.5"') && !csv.includes('secret-image'));
});

test('published paths and browser-only policy are linked',()=>{
  const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
  assert.ok(read('index.html').includes('href="free-tools/shiftproof/"'));
  assert.ok(read('sitemap.xml').includes('https://kundrikapps.co.uk/free-tools/shiftproof/'));
  assert.ok(read('free-tools/shiftproof/index.html').includes("connect-src 'none'"));
});
