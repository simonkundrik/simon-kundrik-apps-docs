import { test } from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read = p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const base = 'free-tools/sendsafe/';
const page = read(base+'index.html');

test('SendSafe keeps its free workflow and Pro preview while pack sales are paused',()=>{
  for(const fragment of ['id="form"','id="download"','id="check"','id="early-access"','href="#early-access"','id="campaign-check-pack"']){
    assert.ok(page.includes(fragment),fragment);
  }
  assert.ok(read('index.html').includes('href="'+base+'#campaign-check-pack"'));
  assert.doesNotMatch(page,/href="[^"]*\.zip/i);
  const cover = readFileSync(new URL('../'+base+'cover.png',import.meta.url));
  assert.equal(cover.subarray(1,4).toString(),'PNG');
  assert.equal(cover.readUInt32BE(16),1400);
});
test('Public SendSafe sample explains a send-day review without the paid code',()=>{
  const sample=read(base+'sample.html');
  for(const part of ['£35.00','£48.00','£60.00','Updated creative','Needs review','./#campaign-check-pack']) assert.ok(sample.includes(part));
  assert.doesNotMatch(sample,/<script|\bhref="[^"]*\.zip|<form/i);
});