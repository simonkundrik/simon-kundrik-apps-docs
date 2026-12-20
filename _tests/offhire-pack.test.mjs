import { test } from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read = p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const base = 'free-tools/offhire/';
const page = read(base+'index.html');

test('OffHire keeps its free workflow and Pro preview while pack sales are paused',()=>{
  for(const fragment of ['id="checker"','id="download"','id="draft"','id="early-access"','href="#early-access"','id="credit-tracker-pack"']){
    assert.ok(page.includes(fragment),fragment);
  }
  assert.ok(read('index.html').includes('href="'+base+'#credit-tracker-pack"'));
  assert.doesNotMatch(page,/href="[^"]*\.zip/i);
  const cover = readFileSync(new URL('../'+base+'cover.png',import.meta.url));
  assert.equal(cover.subarray(1,4).toString(),'PNG');
  assert.equal(cover.readUInt32BE(16),1400);
});
test('Public OffHire sample explains a partial credit without the tracker code',()=>{
  const sample=read(base+'sample.html');
  for(const part of ['£255.00','£170.00','£85.00','OH-238','CN-21','./#credit-tracker-pack']) assert.ok(sample.includes(part));
  assert.doesNotMatch(sample,/<script|\bhref="[^"]*\.zip|<form/i);
});