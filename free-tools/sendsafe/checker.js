import {extract, lookup, splitSizes, analyse, sharedSizes, csv} from './shopify.js?v=1.1.1';

const get = id => document.getElementById(id);
function el(tag, text, style) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (style) node.className = style;
  return node;
}
function message(id, text = '') {
  get(id).textContent = text;
  get(id).hidden = !text;
}
const labels = {ok:'No issues found', review:'Review', unknown:'Unverified'};
let items = [], skipped = 0, demo = false, session, report;

function clearResults() {
  session?.abort();
  session = null;
  get('check').disabled = false;
  get('results').hidden = true;
  get('rows').replaceChildren();
  get('counts').replaceChildren();
  message('status');
  message('checked');
  message('together');
  report = null;
}

function field(parent, label, index, type, value = '') {
  const container = el('label', label);
  const input = document.createElement('input');
  input.setAttribute('aria-label',label + ' for product ' + (index+1));
  input.type = 'number';
  input.inputMode = 'decimal';
  input.step = '0.01';
  input.min = type === 'price' ? '0' : '0.01';
  input.max = type === 'price' ? '999999999' : '100';
  input.placeholder = type === 'price' ? 'e.g. 35.00' : 'e.g. 20';
  input.value = value;
  container.append(input);
  parent.append(container);
  return input;
}

const offersByUrl = new Map();
function preview() {
  for (const {link,price,discount} of items) {
    if (price.value || discount.value) offersByUrl.set(link.href,{price:price.value,discount:discount.value});
    else offersByUrl.delete(link.href);
  }
  const parsed = extract(get('source').value);
  skipped = parsed.skipped;
  const count = parsed.links.length;
  get('products').replaceChildren();
  get('count').textContent = count + ' / 5';
  message('notice', count > 5 ? 'Keep up to five unique products per check. Remove ' + (count - 5) + ' to continue.' :
    skipped ? 'Skipped ' + skipped + (skipped === 1 ? ' unsupported link.' : ' unsupported links.') +
      (count ? ' Only the products below will be checked.' : ' Paste direct Shopify product links.') : '');
  get('preview').hidden = !count || count > 5;
  items = count > 5 ? [] : parsed.links.map((link,index) => {
    const row = el('div','','offer');
    const old = offersByUrl.get(link.href);
    row.append(el('strong',(index+1) + '. ' + link.href.slice(8)));
    const price = field(row,'Advertised price',index,'price',old?.price);
    const discount = field(row,'Minimum % off',index,'discount',old?.discount);
    get('products').append(row);
    return {link,price,discount};
  });
}
get('source').oninput = preview;
get('form').oninput = clearResults;
get('form').onreset = () => {
  clearResults();
  demo = false;
  get('source').readOnly = false;
  get('source').value = '';
  get('demo').hidden = true;
  get('check').textContent = 'Check products →';
  items = [];
  offersByUrl.clear();
  preview();
};

// Offline example uses the same assessment and export code as live checks.
const examples = [
  ['linen-shirt','Linen shirt',35,50,['S','M','L']],
  ['linen-shorts','Linen shorts',32,40,['S','L']],
  ['canvas-trainers','Canvas trainers',59,59,[]]
];
function sampleProduct(link) {
  const [handle,title,amount,was,stock] = examples.find(e => e[0] === link.handle);
  return {title,handle,market:'GB',onlineStoreUrl:link.href, variants:['S','M','L'].map((value,i) => ({
    title:value, id:'gid://shopify/ProductVariant/' + (i+1), availableForSale:stock.includes(value),
    price:{amount:String(amount),currencyCode:'GBP'}, compareAtPrice:{amount:String(was),currencyCode:'GBP'},
    selectedOptions:[{name:'Size',value}]
  }))};
}
get('sample').onclick = () => {
  get('form').reset();
  demo = true;
  get('demo').hidden = false;
  get('source').readOnly = true;
  get('source').value = examples.map(([handle]) => 'https://studio.example.com/products/' + handle).join('\n');
  preview();
  get('market').value = 'GB';
  get('sizes').value = 'S, M, L';
  items[0].price.value = '35';
  items[0].discount.value = '30';
  items[1].price.value = '29';
  get('check').textContent = 'Check sample →';
  get('form').requestSubmit();
};

async function checkOne(item, signal) {
  const {link,options} = item;
  const controller = new AbortController();
  const cancel = () => controller.abort();
  signal.addEventListener('abort',cancel);
  const timeout = setTimeout(cancel, 15000);
  try {
    const product = demo ? sampleProduct(link) : await lookup(link,options.country,controller.signal);
    const result = analyse(link,product,options);
    return {...item, ...result, state:result.issues.length ? 'review' : 'ok'};
  } catch (e) {
    const reason = controller.signal.aborted ? 'The request timed out. Try again.' :
      e.constructor === Error ? e.message : 'Could not read this shop. Check the domain and open the product manually.';
    return {...item, state:'unknown', issues:[reason]};
  } finally {
    signal.removeEventListener('abort',cancel);
    clearTimeout(timeout);
  }
}

function renderRow(r) {
  const row = el('article','','result');
  const bar = el('div','','bar');
  bar.append(el('span',labels[r.state],'badge ' + r.state));
  if (r.actual) bar.append(el('strong',r.actual,'price'));
  row.append(bar,el('h3',(r.title || r.link.handle) + (r.variant ? ' · ' + r.variant : '')));
  if (demo) row.append(el('span',r.link.href,'hint'));
  else {
    const a = el('a',r.link.href + ' ↗');
    a.href = r.link.href;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    row.append(a);
  }
  if (r.availability) row.append(el('p',[r.availability,r.market, r.stocked ? 'Sizes available: ' + (r.stocked.join(', ') || 'none') : ''].filter(Boolean).join(' · ')));
  if (r.issues.length) {
    const list = el('ul','');
    for (const issue of r.issues) list.append(el('li',issue));
    row.append(list);
  }
  if (r.alternatives?.length) row.append(el('p','Available alternatives: ' + r.alternatives.join(', ')));
  get('rows').append(row);
}

function render(results) {
  const now = new Date();
  get('report').textContent = demo ? 'Sample report' : 'Campaign report';
  message('checked',(demo ? 'Fictional data' : 'Checked ' + now.toLocaleString()) + ' · ' + results.length +
    (results.length === 1 ? ' product' : ' products') +
    (skipped ? ' · ' + skipped + (skipped === 1 ? ' link skipped' : ' links skipped') : ''));
  for (const [key,label] of Object.entries(labels)) {
    get('counts').append(el('b',results.filter(r => r.state === key).length + ' · ' + label,key));
  }
  let together = '';
  if (results.length > 1) {
    const shared = sharedSizes(results);
    if (shared) together = shared.length ? 'Sizes available across all products: ' + shared.join(', ') : 'No single size is available across all products.';
    else if (results.some(r => r.stocked)) together = 'Shared sizes could not be verified for every product.';
  }
  message('together',together);
  results.forEach(renderRow);
  report = [['Source','Checked UTC','Product URL','Title','Variant','Requested market','Returned market','Status','Availability',
    'Sizes available','Key sizes','Advertised price','Offer currency','Minimum % off','Store price','Findings','Available alternatives','Shared sizes check','Skipped links']];
  for (const r of results) {
    const o = r.options;
    report.push([demo?'Sample':'Live',now.toISOString(),r.link.href,r.title,r.variant,o.country || 'Default',r.market,
      labels[r.state],r.availability,r.stocked?.join(', '),o.sizes.join(', '),o.price,o.currency,o.discount,
      r.actual,r.issues.join(' '),r.alternatives?.join(', '),together,skipped]);
  }
  get('results').hidden = false;
  get('report').focus({preventScroll:true});
  get('results').scrollIntoView({block:'start'});
}

get('form').onsubmit = async event => {
  event.preventDefault();
  clearResults();
  if (!items.length) {
    if (get('notice').hidden) message('status','Enter one to five direct HTTPS Shopify product URLs or try the sample.');
    get('source').focus();
    return;
  }
  session = new AbortController();
  const {signal} = session;
  get('check').disabled = true;
  message('status','Checking products… Reset to cancel.');
  const common = {currency:get('currency').value,country:get('market').value,sizes:splitSizes(get('sizes').value)};
  const results = await Promise.all(items.map(({link,price,discount}) =>
    checkOne({link, options:{...common,price:price.value,discount:discount.value}},signal)));
  if (signal.aborted) return;
  get('check').disabled = false;
  message('status');
  render(results);
};
get('download').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv(report)], {type:'text/csv;charset=utf-8'}));
  a.download = demo ? 'sendsafe-sample.csv' : 'sendsafe-report.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href),30000);
};
