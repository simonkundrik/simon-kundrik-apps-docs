import test from 'node:test';
import assert from 'node:assert/strict';
import {markets, categories} from '../free-tools/pitchradar/markets.js';
import {filterMarkets, schedule, estimate, money, csv, validBudget} from '../free-tools/pitchradar/core.js';

test('invalid maximum fees cannot round up into a matching result', () => {
  for (const budget of ['34.119', '-1', '3e2', 'NaN', '34.120']) {
    assert.equal(validBudget(budget), false);
    assert.deepEqual(filterMarkets(markets, {budget}), []);
  }
  for (const budget of ['', '0', '.50', '1.5', '34.12']) assert.equal(validBudget(budget), true);
});

test('all markets have trader sources, unique identifiers, and valid rate bands', () => {
  assert.equal(new Set(markets.map(m=>m.name + m.url)).size,markets.length);
  for (const market of markets) {
    assert.equal(new URL(market.url).protocol,'https:');
    assert.ok(market.rates.length);
    for (const rate of market.rates) {
      assert.match(rate.days,/^[1-7]*$/);
      assert.ok(rate.types.every(t=>categories[t]));
      assert.ok(rate.pence===null || (Number.isInteger(rate.pence) && rate.pence>0));
    }
  }
});

test('fee and day must apply to the same pitch', () => {
  const q = {query:'bristol indies',day:'6',budget:'34.11'};
  assert.equal(filterMarkets(markets,q).length,0);
  const [result] = filterMarkets(markets,{...q,budget:'34.12'});
  assert.equal(result.rates.length,1);
  assert.equal(schedule(result.rates[0]),'Sat');
  assert.equal(result.rates[0].pence,3412);
  assert.equal(filterMarkets(markets,{query:'BRISTOL Indies’'}).at(0).rates.length,2);
});

test('category and day combinations respect the organiser’s restrictions', () => {
  const q = {query:'portobello',type:'craft',region:'London'};
  assert.equal(filterMarkets(markets,{...q,day:'5'}).length,0);
  assert.equal(filterMarkets(markets,{...q,day:'67'})[0].rates[0].pence,5000);
  assert.equal(filterMarkets(markets,{...q,day:'5',type:'vintage'})[0].rates[0].pence,3000);
});

test('unconfirmed days and prices never masquerade as known', () => {
  assert.equal(filterMarkets(markets,{query:'Leicester',day:'12345'}).length,0);
  assert.equal(filterMarkets(markets,{query:'Edinburgh',budget:'1000'}).length,0);
  assert.equal(filterMarkets(markets,{sort:'price'}).at(-1).rates[0].pence,null);
  assert.equal(filterMarkets(markets,{budget:'0'}).length,0);
});

test('a CSV has one line per matching fee, including organisers', () => {
  const result = csv(filterMarkets(markets,{query:'Longsight',day:'67'}));
  assert.equal(result.split('\r\n').length,2);
  assert.match(result,/"Sat","43.74"/);
  assert.ok(result.includes('manchester.gov.uk'));
});

test('break-even rounds up to whole sales and profit uses the exact pitch fee', () => {
  const result = estimate({fee:3412,travel:1500,other:500,price:1200,cost:400,units:20});
  assert.deepEqual(result,{fixed:5412,margin:800,sales:7,revenue:24000,profit:10588});
  assert.equal(money(result.profit),'£105.88');
});

test('fixed costs cannot be recovered on a loss-making sale', () => {
  const inputs = {fee:1500,travel:0,other:0,price:300,cost:300,units:10};
  assert.equal(estimate(inputs).sales,null);
  const loss = estimate({...inputs,cost:350});
  assert.equal(loss.sales,null);
  assert.equal(money(loss.profit),'−£20');
  assert.equal(estimate({...inputs,fee:0,cost:250}).sales,0);
});
