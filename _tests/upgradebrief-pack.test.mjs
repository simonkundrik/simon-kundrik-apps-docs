import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {plans} from '../free-tools/plans.js';
const read = path=>readFileSync(new URL('../'+path,import.meta.url));
const base='free-tools/upgradebrief/';
const page=read(base+'index.html').toString();

test('UpgradeBrief offers the £15 download separately from free checks and monthly Pro',()=>{
  assert.ok(read('index.html').toString().includes('href="'+base+'#client-report-pack"'));
  for (const token of ['id="checker"','id="download"','id="early-access"','id="client-report-pack"','£15 one-off','href="sample.html"','href="pack.css"','src="cover.png"']) assert.ok(page.includes(token));
  assert.equal(plans.upgradebrief.period,'per month');
  assert.ok(page.includes('href="https://payhip.com/buy?link=26wHZ" target="_blank" rel="noopener noreferrer"'));
  assert.doesNotMatch(page,/href="[^"]*\.zip/i);
});
test('UpgradeBrief preview is static and separated from the paid app',()=>{
  const sample=read(base+'sample.html').toString();
  assert.match(sample,/Saltwood Studio/);
  assert.match(sample,/Action plan/);
  assert.doesNotMatch(sample,/<script|Fern Workshop|legacy test flag|APP-52/i);
  const cover=read(base+'cover.png');
  assert.equal(cover.subarray(1,4).toString(),'PNG');
  assert.equal(cover.readUInt32BE(16),1400);
  assert.equal(cover.readUInt32BE(20),1400);
});
