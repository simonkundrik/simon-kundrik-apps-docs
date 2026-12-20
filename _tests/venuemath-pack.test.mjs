import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {payhipCheckout,productKey} from '../free-tools/venuemath/pack.js';

test('VenueMath legacy checkout has no active key and rejects invalid keys',()=>{
  for (const key of ['',null,undefined,'//example.com','a&coupon=b','a?redirect=b','a#b','a/b']) {
    assert.equal(payhipCheckout(key),null);
  }
  assert.equal(payhipCheckout('Ab1a2'),'https://payhip.com/buy?link=Ab1a2');
  assert.equal(payhipCheckout(productKey),null);
});

test('VenueMath keeps the free quote editor and sample files without loading checkout',()=>{
  const read = name=>readFileSync(new URL('../free-tools/venuemath/'+name,import.meta.url));
  const page=read('index.html').toString();
  for(const part of ['id="decision-pack"','id="editor"','id="guests"']) {
    assert.ok(page.includes(part));
  }
  assert.doesNotMatch(page,/href="[^"]*\.zip/i);
  assert.doesNotMatch(page,/payhip[.]com|pack[.]js|pack-buy/i);
  assert.equal(read('sample.pdf').subarray(0,4).toString(),'%PDF');
  assert.equal(read('decision-pack.png').subarray(1,4).toString(),'PNG');
});
