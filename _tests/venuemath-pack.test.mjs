import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {payhipCheckout,productKey} from '../free-tools/venuemath/pack.js';

test('VenueMath checkout requires a Payhip product key and uses a fixed checkout domain',()=>{
  for (const key of ['',null,undefined,'//example.com','a&coupon=b','a?redirect=b','a#b','a/b']) {
    assert.equal(payhipCheckout(key),null);
  }
  assert.equal(payhipCheckout('Ab1a2'),'https://payhip.com/buy?link=Ab1a2');
  assert.equal(payhipCheckout(productKey),'https://payhip.com/buy?link=IubNX');
});

test('the separate product panel links to a public PDF sample and keeps the free quote editor',()=>{
  const read = name=>readFileSync(new URL('../free-tools/venuemath/'+name,import.meta.url));
  const page=read('index.html').toString();
  for(const part of ['id="decision-pack"','id="editor"','id="guests"','href="sample.pdf"','id="pack-buy"','£9.99 one-off']) {
    assert.ok(page.includes(part));
  }
  assert.doesNotMatch(page,/href="[^"]*\.zip/i);
  assert.ok(page.includes('href="https://payhip.com/b/'+productKey+'"'));
  assert.equal(read('sample.pdf').subarray(0,4).toString(),'%PDF');
  assert.equal(read('decision-pack.png').subarray(1,4).toString(),'PNG');
});
