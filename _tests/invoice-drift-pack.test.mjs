import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const path='free-tools/invoice-drift/';
test('Invoice Drift has a one-off checkout with separate free checker and Pro registration',()=>{
  const home=read('index.html');
  const page=read(path+'index.html');
  for(const token of ['id="checker"','id="billed"','id="current"','id="download"','id="billing-review-pack"','href="#billing-review-pack"','£19 one-off','href="https://payhip.com/buy?link=1oIfH"','href="sample.html"','src="cover.png"','data-plan="invoice-drift"','href="#early-access"']) assert.ok(page.includes(token),token);
  for(const suffix of ['','#billing-review-pack','#early-access'])assert.ok(home.includes('href="'+path+suffix+'"'));
  assert.doesNotMatch(page,/href="[^"]*\.zip/i);
  const sample=read(path+'sample.html');
  assert.match(sample,/GBP 85\.00/);
  assert.doesNotMatch(sample,/<script|<form|\.zip/i);
  assert.equal(readFileSync(new URL('../'+path+'cover.png',import.meta.url)).subarray(1,4).toString(),'PNG');
});
