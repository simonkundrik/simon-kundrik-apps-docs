import { test } from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read = p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const base = 'free-tools/sendsafe/';
const page = read(base+'index.html');

test('SendSafe keeps the checker, CSV report and Pro preview alongside a one-off desktop download',()=>{
  for(const fragment of ['id="form"','id="download"','id="check"','id="early-access"','href="#early-access"','href="#campaign-check-pack"','id="campaign-check-pack"','href="pack.css"','£19 one-off','href="sample.html"','src="cover.png"']){
    assert.ok(page.includes(fragment),fragment);
  }
  assert.ok(read('index.html').includes('href="'+base+'#campaign-check-pack"'));
  assert.ok(read('index.html').includes('href="'+base+'#early-access"'));
  assert.ok(page.includes('href="https://payhip.com/buy?link=PFtYe" target="_blank" rel="noopener noreferrer"'));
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