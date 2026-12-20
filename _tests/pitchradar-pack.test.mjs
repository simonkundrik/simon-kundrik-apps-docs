import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {plans} from '../free-tools/plans.js';

const read = path => readFileSync(new URL('../' + path, import.meta.url));
const base = 'free-tools/pitchradar/';
const page = read(base + 'index.html').toString();

test('PitchRadar keeps free tools and proposed Pro separate from the one-off pack', () => {
  const home = read('index.html').toString();
  for (const anchor of ['early-access']) {
    assert.ok(home.includes('href="' + base + '#' + anchor + '"'));
    assert.ok(page.includes('href="#' + anchor + '"'));
    assert.ok(page.includes('id="' + anchor + '"'));
  }
  for (const id of ['directory', 'saved', 'export', 'calculator']) {
    assert.ok(page.includes('id="' + id + '"'));
  }
  assert.equal(plans.pitchradar.price, '£4.99');
  assert.equal(plans.pitchradar.period, 'per month');
  assert.match(page, /href="\.\.\/\.\.\/legal\/site-privacy\.html#billing-refunds"/);
  assert.match(read('legal/site-privacy.html').toString(), /PitchRadar Market Trader Pack/);
});

test('PitchRadar keeps the old bookmark for order help without offering a checkout', () => {
  assert.match(page, /id="market-trader-pack"/);
  assert.doesNotMatch(page, /payhip[.]com|pack-buy|[.]zip/i);
});

test('the PitchRadar cover and sample files are preserved', () => {
  assert.equal(read(base + 'sample.pdf').subarray(0, 5).toString(), '%PDF-');
  const cover = read(base + 'market-trader-pack.png');
  assert.equal(cover.subarray(1, 4).toString(), 'PNG');
  assert.equal(cover.readUInt32BE(16), 1400);
  assert.equal(cover.readUInt32BE(20), 1400);
});
