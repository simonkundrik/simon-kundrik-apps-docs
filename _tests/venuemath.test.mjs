import test from 'node:test';
import assert from 'node:assert/strict';
import {examples, quoteAt, compare, ranges, money} from '../free-tools/venuemath/math.js';

test('example prices and gap at 80 guests', () => {
  const {results, saving, winners} = compare(examples,80);
  assert.deepEqual(results.map(r=>r.total),[914000,790000,840000]);
  assert.deepEqual(winners,[1]);
  assert.equal(saving,50000);
  assert.equal(money(results[1].perHead),'£98.75');
});

test('cheapest ranges preserve exact ties and guest count boundaries', () => {
  assert.deepEqual(ranges(examples,250),[
    {start:1,end:60,winners:[0]},
    {start:61,end:69,winners:[2]},
    {start:70,end:70,winners:[1,2]},
    {start:71,end:94,winners:[1]},
    {start:95,end:250,winners:[2]}
  ]);
  assert.equal(compare(examples,70).saving,0);
});

test('minimum spend adds only the shortfall, before service', () => {
  const quote={base:150000,food:5000,minimum:400000,service:1000};
  assert.equal(quoteAt(quote,70).breakdown['Minimum spend top-up'],50000);
  assert.equal(quoteAt(quote,70).total,590000);
  assert.equal(quoteAt(quote,80).total,590000);
  assert.equal(quoteAt(quote,91).total,650500);
});

test('included guests and minimum billing do not double-count meals', () => {
  const q={base:200000,food:3300,drinks:700,included:40,minGuests:50};
  assert.equal(quoteAt(q,25).total,240000);
  assert.equal(quoteAt(q,25).perHead,9600);
  assert.equal(quoteAt(q,60).paidGuests,20);
  assert.equal(quoteAt({...q,included:60},30).paidGuests,0);
});

test('a threshold fee is added once, strictly above the stated guest count', () => {
  const q={base:550000,food:9500,included:75,threshold:85,surcharge:30000};
  assert.equal(quoteAt(q,85).total,645000);
  assert.equal(quoteAt(q,86).total,684500);
  assert.equal(quoteAt(q,91).total,732000);
});

test('round service and optional VAT to pennies, then sum the breakdown', () => {
  const q={base:100000,food:1004,service:1250,vat:2000,extras:13000,accommodation:75000};
  const result=quoteAt(q,1);
  assert.equal(result.breakdown['Service charge'],126);
  assert.equal(result.breakdown['VAT added'],37826);
  assert.equal(result.total,226956);
  assert.equal(Object.values(result.breakdown).reduce((a,b)=>a+b,0),result.total);
});

test('venues above capacity are excluded even if cheaper', () => {
  const q=[{base:100,capacity:50},{base:200,capacity:60}];
  assert.deepEqual(compare(q,50).winners,[0]);
  assert.deepEqual(compare(q,51).winners,[1]);
  assert.deepEqual(compare(q,61).winners,[]);
  assert.deepEqual(ranges(q,100).at(-1),{start:61,end:100,winners:[]});
  assert.deepEqual(compare([],50).winners,[]);
});

test('guest counts must be whole numbers between 1 and 1000', () => {
  for (const n of [-1,0,2.5,NaN,1001]) assert.throws(()=>quoteAt({},n),RangeError);
  assert.equal(quoteAt({food:1234},1000).total,1234000);
});

test('package quotes require an extra rate beyond the included count, including minimum billing', () => {
  const q={base:495000,included:50,capacity:100};
  assert.equal(quoteAt(q,50).available,true);
  assert.equal(quoteAt(q,51).missingRate,true);
  assert.equal(quoteAt({...q,minGuests:51},48).missingRate,true);
  assert.equal(quoteAt({...q,freeExtras:true},80).available,true);
  assert.equal(quoteAt({...q,freeExtras:true},80).total,495000);
  assert.equal(quoteAt({...q,freeExtras:'yes'},80).available,false);
  assert.equal(quoteAt({...q,food:8000},80).total,735000);
  assert.equal(quoteAt({...q,drinks:2000},80).available,true);
  assert.equal(quoteAt(q,101).missingRate,false);
  assert.equal(quoteAt(q,101).available,false);
});

test('missing rates never win, contribute savings or mask capacity boundaries', () => {
  const packageQuote={base:495000,included:50,capacity:150};
  const quotes=[packageQuote,{base:729485,capacity:120}];
  assert.deepEqual(compare(quotes,80).winners,[1]);
  assert.equal(compare(quotes,80).saving,0);
  assert.deepEqual(ranges(quotes,160),[
    {start:1,end:50,winners:[0]},
    {start:51,end:120,winners:[1],incomplete:true},
    {start:121,end:150,winners:[],incomplete:true},
    {start:151,end:160,winners:[]}
  ]);
});
