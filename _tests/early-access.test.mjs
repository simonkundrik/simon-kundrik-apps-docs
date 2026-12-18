import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {plans,registration,inbox} from '../free-tools/plans.js';

const read = path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const prices = {
  'invoice-drift':'£19', sendsafe:'£19', offhire:'£29',
  pitchradar:'£4.99', venuemath:'£9.99', upgradebrief:'£15'
};

test('each tool keeps a direct free link plus a separate offer link',()=>{
  const index = read('index.html');
  assert.deepEqual(Object.keys(plans).sort(),Object.keys(prices).sort());
  for (const slug of Object.keys(prices)) {
    const base = 'free-tools/'+slug+'/';
    assert.ok(index.includes('href="'+base+'"'));
    const anchor = slug==='venuemath' ? 'decision-pack' : 'early-access';
    assert.ok(index.includes('href="'+base+'#'+anchor+'"'));
    const doc = read(base+'index.html');
    if (slug==='venuemath') {
      assert.ok(doc.includes('href="#decision-pack"'));
      assert.ok(doc.includes('id="pack-buy"'));
      assert.ok(!doc.includes('data-plan="venuemath"'));
      continue;
    }
    assert.equal(doc.split('id="early-access"').length,2);
    assert.ok(doc.includes('data-plan="'+slug+'"'));
    assert.ok(doc.includes('href="#early-access"'));
    assert.ok(doc.includes('src="../early-access.js"'));
    assert.ok(doc.includes('href="../early-access.css"'));
    assert.ok(doc.includes('mailto:'+inbox+'?subject='+encodeURIComponent(registration(slug).subject)));
  }
  assert.ok(read('legal/site-privacy.html').includes('id="early-access"'));
});

test('a free feature summary and three distinct example previews accompany each proposed price',()=>{
  for (const [slug,plan] of Object.entries(plans)) {
    assert.equal(plan.price,prices[slug]);
    assert.equal(plan.period,slug==='venuemath'?'one-off':'per month');
    assert.ok(plan.free && plan.benefit);
    assert.equal(new Set(plan.previews.map(p=>p[0])).size,3);
    for (const preview of plan.previews) {
      assert.equal(preview.length,6);
      assert.ok(preview.every(value=>value.trim()));
    }
  }
});

test('registration goes to the approved inbox with a distinct product subject and optional feature',()=>{
  assert.equal(inbox,'support@kundrikapps.co.uk');
  const subjects = new Set();
  for (const [slug,plan] of Object.entries(plans)) {
    const plain = registration(slug);
    subjects.add(plain.subject);
    assert.equal(plain.subject,'[Early access] '+plan.name);
    assert.doesNotMatch(plain.body,/most interested/);
    for (const [feature] of plan.previews) {
      const request = registration(slug,feature);
      const url = new URL(request.href);
      assert.equal(url.protocol,'mailto:');
      assert.equal(url.pathname,inbox);
      assert.deepEqual([...url.searchParams.keys()],['subject','body']);
      assert.equal(url.searchParams.get('subject'),plain.subject);
      assert.equal(url.searchParams.get('body'),request.body);
      assert.ok(request.body.includes(feature));
      assert.ok(request.body.includes(plan.name));
    }
  }
  assert.equal(subjects.size,6);
});

test('unrecognised preferences and free tool contents cannot enter the request',()=>{
  for (const slug of Object.keys(plans)) {
    assert.deepEqual(registration(slug,'INV-001 customer@example.org\r\n&cc=someone@example.org'),registration(slug));
  }
});
