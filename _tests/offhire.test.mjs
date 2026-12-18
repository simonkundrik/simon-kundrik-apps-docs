import test from 'node:test';
import assert from 'node:assert/strict';
import {checkLine,summarise,finding,draft,money} from '../free-tools/offhire/check.js';

const base = {
  name:'Mini digger',from:'2026-12-07',through:'2026-12-11',last:'2026-12-08',
  quantity:'1',plan:'daily',rate:'85.00',actual:'425.00',reference:'OH-238',collected:'2026-12-11'
};
const line = props=>checkLine({...base,...props});

test('agreed last day is inclusive and collection does not set the price',()=>{
  const digger = line();
  assert.equal(digger.agreed.days,2);
  assert.equal(digger.late,3);
  assert.equal(digger.dateEffect,25500);
  assert.equal(digger.difference,25500);
  assert.equal(digger.other,0);
  assert.equal(line({collected:''}).agreed.total,17000);
  assert.equal(line({collected:'2026-12-08'}).difference,25500);
  assert.equal(digger.dateEffect+digger.other,digger.difference);
});

test('periodic invoices are capped to the billed range even after off-hire',()=>{
  assert.equal(line({last:'2027-02-01'}).difference,0);
  const late = line({last:'2026-11-30'});
  assert.equal(late.late,5);
  assert.equal(late.agreed.total,0);
  assert.equal(late.difference,42500);
});

test('weekdays exclude weekends and keep a date flag even without an amount difference',()=>{
  const weekend = line({plan:'weekday',through:'2026-12-13',last:'2026-12-11'});
  assert.equal(weekend.late,2);
  assert.equal(weekend.dateEffect,0);
  assert.equal(weekend.difference,0);
  assert.equal(weekend.review,true);
  assert.match(finding(weekend),/Check the dates only/);
  const fortnight = line({plan:'weekday',through:'2026-12-20',last:'2026-12-20'});
  assert.equal(fortnight.agreed.days,10);
});

test('a corrected amount keeps a date flag without claiming an overcharge',()=>{
  const corrected = line({actual:'170'});
  assert.equal(corrected.review,true);
  assert.equal(summarise([corrected]).above,0);
  assert.doesNotMatch(finding(corrected),/£255/);
  assert.match(finding(corrected),/amount matches/);
});

test('pro-rata rounds once after multiplication and started weeks round time up',()=>{
  const prorata = line({quantity:'3',rate:'100',plan:'weekly'});
  assert.equal(prorata.agreed.total,8571);
  assert.equal(prorata.billed.total,21429);
  const full = line({plan:'started',through:'2026-12-14',last:'2026-12-13'});
  assert.equal(full.agreed.units,1);
  assert.equal(full.billed.units,2);
  assert.equal(full.dateEffect,8500);
  assert.equal(full.other,25500);
});

test('one-day hires, daylight saving changes and leap days use calendar dates',()=>{
  assert.equal(line({through:base.from}).agreed.days,1);
  assert.equal(line({from:'2026-03-28',through:'2026-03-30'}).agreed.days,3);
  assert.equal(line({from:'2024-02-28',through:'2024-03-01'}).agreed.days,3);
});

test('below-expected lines never reduce the amount above expected',()=>{
  const second = line({name:'Pump',last:base.through,actual:'400.00'});
  const totals = summarise([line(),second]);
  assert.equal(totals.above,25500);
  assert.equal(totals.below,2500);
  assert.equal(totals.actual,82500);
  assert.equal(totals.expected,59500);
  assert.equal(totals.flagged,2);
  assert.equal(totals.actual-totals.expected,totals.above-totals.below);
});

test('GBP amounts accept thousands separators and preserve pence',()=>{
  const entry = line({rate:'£1,234.56',quantity:'3',actual:'7,407.36'});
  assert.equal(money(entry.agreed.total),'£7,407.36');
  assert.equal(entry.difference,0);
  assert.equal(line({actual:'0'}).difference,-17000);
});

test('report rejects invalid dates, amounts, quantities and unsupported rates',()=>{
  for (const props of [{from:'2026-02-29'},{from:'2026-12-12'},{last:''},{collected:'31/02/2026'},
    {plan:'month'},{rate:'0'},{quantity:'1.2'},{quantity:'0'},{quantity:'1000'},{name:'  '},
    {actual:'-1'},{rate:'1,23'},{actual:'1.001'},{actual:'1e3'},{rate:'Infinity'}]) {
    assert.throws(()=>line(props),e=>e.field===Object.keys(props)[0] || e.field==='through');
  }
  assert.throws(()=>summarise([]));
  assert.throws(()=>summarise(Array(31).fill(line())));
});

test('supplier draft includes references, dates and differences only for flagged lines',()=>{
  const match = line({name:'Generator',last:base.through});
  assert.equal(draft(summarise([match]),'',''),'');
  const email = draft(summarise([line(),match]),'INV-1042','Example');
  for (const part of ['INV-1042','Example','OH-238','Mini digger','£255.00','8 Dec 2026','11 Dec 2026']) {
    assert.ok(email.includes(part));
  }
  assert.doesNotMatch(email,/Generator/);
});
