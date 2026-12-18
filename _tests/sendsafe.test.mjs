import test from 'node:test';
import assert from 'node:assert/strict';
import {productLink, extract, splitSizes, analyse, sharedSizes, csv, lookup} from '../free-tools/sendsafe/shopify.js';

const base = 'https://shop.example.com/products/shirt';
const link = productLink(base);
const pin = productLink(base + '?variant=2');
const offer = {country:'GB',currency:'GBP',price:'35',discount:'30',sizes:['S','M']};

function variant(id,colour,size,availableForSale,amount='35.00') {
  return {
    id:'gid://shopify/ProductVariant/' + id,title:colour + ' / ' + size,availableForSale,
    price:{amount,currencyCode:'GBP'},compareAtPrice:{amount:'50',currencyCode:'GBP'},
    selectedOptions:[{name:'Colour',value:colour},{name:'Size',value:size}]
  };
}
const shirt = {title:'Shirt',handle:'shirt',market:'GB',onlineStoreUrl:base,
  variants:[variant(1,'Blue','S',true),variant(2,'Blue','M',false),variant(3,'Red','M',true,'40')]};

test('direct URLs, email HTML, deduplication and removal of tracking parameters', () => {
  const html = '<a data-href="https://ignored.example.com/products/no" href="' + base +
    '?utm_source=email&amp;variant=2">Shirt</a><a href="/collections">Other</a><a href=' + pin.href + '>Again</a>';
  assert.deepEqual(extract(html),{links:[pin],skipped:1});
  assert.deepEqual(extract(base + '\n' + base + '?utm_id=abc').links,[link]);
  assert.equal(productLink('https://shop.example.com/en-gb/collections/sale/products/tee/').handle,'tee');
  assert.equal(extract(Array.from({length:6},(_,i)=>base+i).join('\n')).links.length,6);
});

test('commas inside tracking parameters keep the selected variant in plain text and HTML', () => {
  const tracked = base + '?utm_content=a,b&variant=2';
  for (const source of [tracked, '<a href="' + tracked.replace('&','&amp;') + '">Link</a>']) {
    assert.deepEqual(extract(source),{links:[pin],skipped:0});
  }
  assert.deepEqual(extract(tracked + ', ' + base),{links:[pin,link],skipped:0});
  assert.deepEqual(extract(base + ',' + tracked),{links:[link,pin],skipped:0});
  assert.deepEqual(extract(tracked + '<p>Text</p>'),{links:[pin],skipped:0});
  assert.deepEqual(extract(tracked + ',3'),{links:[],skipped:1});
  const ambiguous = base + '?utm_content=a,https://example.com/promo&variant=2';
  assert.deepEqual(extract(ambiguous),{links:[],skipped:1});
  assert.deepEqual(extract('<a href="' + ambiguous + '">Link</a>'),{links:[pin],skipped:0});
});

test('mixed links and quoted attributes preserve order and ignore unrelated HTML', () => {
  const html = base + '\n<A title="Save > 20%" HREF="' + pin.href + '">Shirt</A>' +
    '<a title=\'See href="' + base + 'x"\' href=' + base + 'y>Buy</a>' +
    '<!-- <a href="' + base + 'z"> --> <img src="' + base + 'z">' +
    '<style> ' + base + 'x </style><a href="/collections">Other</a>\n' + base + 'w';
  assert.deepEqual(extract(html),{links:[link,pin,productLink(base+'y'),productLink(base+'w')],skipped:1});
});

test('reject malformed, indirect, local, and non-HTTPS links', () => {
  for (const raw of ['http://shop.example.com/products/x','https://127.0.0.1/products/test','https://user@shop.example.com/products/secret',
    'https://shop.example.com/redirect?url='+base,base+'?variant=one',base+'?variant=1&variant=2',base+'%2Fextra']) {
    assert.throws(()=>productLink(raw));
  }
});

test('a deep link checks the exact price, variant and matching colour', () => {
  const result = analyse(pin,shirt,offer);
  assert.match(result.availability,/Linked variant sold out/);
  assert.deepEqual(result.stocked,['S']);
  assert.deepEqual(result.alternatives,['Blue / S']);
  assert.deepEqual(result.issues,['The linked variant is sold out.','Sizes unavailable or unlisted: M.']);
  const valid = analyse(productLink(base+'?variant=1'),shirt,{...offer,sizes:['S']});
  assert.deepEqual(valid.issues,[]);
});

test('all variants, discount threshold, market and currency discrepancies', () => {
  const result = analyse(link,shirt,offer);
  assert.equal(result.issues.length,3);
  assert.match(result.issues.join(' '),/1 of 3 variants sold out.*differs.*Cannot confirm 30%/);
  const different = analyse(link,shirt,{...offer,country:'US',currency:'USD'});
  assert.match(different.issues.join(' '),/market.*No conversion/);
});

test('missing variant or availability is unverified and unknown size data stays unknown', () => {
  assert.throws(()=>analyse(productLink(base+'?variant=99'),shirt,offer), /missing/);
  assert.throws(()=>analyse(link,{...shirt,variants:[variant(1,'Blue','S',null)]},offer),/incomplete/);
  const noSize = analyse(link,{...shirt,variants:[{...shirt.variants[0],selectedOptions:[],compareAtPrice:null}]},offer);
  assert.equal(noSize.stocked,null);
  assert.match(noSize.issues.join(' '),/No recognised size.*Cannot confirm/);
  assert.equal(sharedSizes([noSize,analyse(link,shirt,offer)]),null);
});

test('shared sizes, fully sold out and safe report cells', () => {
  assert.deepEqual(splitSizes(' S, m, S, ,L'),['S','M','L']);
  assert.deepEqual(sharedSizes([{stocked:['S','M']},{stocked:['M','L']}]),['M']);
  const gone = analyse(link,{...shirt,variants:[shirt.variants[1]]},offer);
  assert.deepEqual(gone.stocked,[]);
  assert.match(gone.issues[0],/Sold out/);
  assert.equal(csv([['=test','Jo, "J"']]),'\uFEFF"\'=test","Jo, ""J"""');
});

test('public catalogue request paginates without tracking data, cookies or offer details', async t => {
  const calls = [];
  t.mock.method(globalThis,'fetch',async (url,init) => {
    calls.push({url,init});
    const first = calls.length === 1;
    return {ok:true,json:async()=>({data:{product:{...shirt,variants:{
      nodes:first?shirt.variants.slice(0,1):shirt.variants.slice(1),pageInfo:{hasNextPage:first,endCursor:'abc'}
    }}},extensions:{context:{country:'GB'}}})};
  });
  const product = await lookup(productLink(base+'?variant=2&utm_id=private'),'GB');
  assert.deepEqual(product,shirt);
  assert.equal(calls.length,2);
  assert.deepEqual(JSON.parse(calls[1].init.body).variables,{handle:'shirt',country:'GB',after:'abc'});
  for (const {url,init} of calls) {
    assert.equal(init.credentials,'omit');
    assert.equal(init.referrerPolicy,'no-referrer');
    assert.equal(init.redirect,'error');
    assert.ok(!JSON.stringify([url,init]).includes('private'));
  }
});

test('absent products, rate limits and incomplete responses never become stock claims', async t => {
  const responses = [{ok:true,json:async()=>({data:{product:null}})},{status:429},{ok:true,json:async()=>({errors:[{}]})}];
  t.mock.method(globalThis,'fetch',async()=>responses.shift());
  await assert.rejects(lookup(link,'GB'),/not found/);
  await assert.rejects(lookup(link,'GB'),/busy/);
  await assert.rejects(lookup(link,'GB'),/complete result/);
});

test('variant data needs a boolean pagination flag even after a successful first page', async t => {
  let pageInfo;
  t.mock.method(globalThis,'fetch',async (_,init) => {
    const {after} = JSON.parse(init.body).variables;
    const variants = {nodes:shirt.variants.slice(after ? 1 : 0,after ? 3 : 1),
      pageInfo:after ? pageInfo : {hasNextPage:true,endCursor:'first'}};
    return {ok:true,json:async()=>({data:{product:{...shirt,variants}}})};
  });
  for (pageInfo of [undefined,{}, {hasNextPage:null}, {hasNextPage:0}, {hasNextPage:'false'}]) {
    await assert.rejects(lookup(link,'GB'),/Missing variant information/);
  }
});
