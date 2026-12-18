import {parseLedger, compare, estimate, reportCsv} from './compare.js?v=11';

const get = id => document.getElementById(id);
function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

const examples = {
  billed: 'issueKey,author,date,hours\nWEB-21,Alex,2026-11-03,4\nWEB-23,Sam,2026-11-04,3\nWEB-25,Jo,2026-11-05,3\nWEB-26,Alex,2026-11-06,2',
  current: 'issueKey,author,date,hours\nWEB-21,Alex,2026-11-03,5\nWEB-23,Sam,2026-11-04,3\nWEB-25,Jo,2026-11-05,2\nWEB-26,Alex,2026-11-06,2\nWEB-27,Sam,2026-11-06,3'
};
const slots = Object.keys(examples);
const ledgers = {};
let demo = false, report, rate, currency, money, shown;

function clearReport() {
  report = null;
  get('error').hidden = get('results').hidden = true;
  document.querySelector('tbody').replaceChildren();
  for (const id of ['context','summary','totals','warning']) get(id).replaceChildren();
}
function error(message) {
  get('error').hidden = false;
  get('error').textContent = message;
}
function showFile(id, name) {
  const box = get(id).parentElement;
  const ledger = ledgers[id];
  box.classList.toggle('ready', !!ledger);
  box.querySelector('strong').textContent = ledger ? name : 'Choose ' + id + ' file';
  box.querySelector('span').textContent = ledger
    ? ledger.count + (ledger.count === 1 ? ' row' : ' rows') + ' · ' + duration(ledger.total) + ' · Replace file'
    : 'or drop a CSV here';
}
function duration(s, signed = false) {
  const n = Math.abs(s);
  return (s < 0 ? '−' : signed && s > 0 ? '+' : '') +
    [n >= 3600 || !n ? Math.floor(n / 3600) + 'h' : '', n % 3600 >= 60 ? Math.floor(n % 3600 / 60) + 'm' : '', n % 60 ? n % 60 + 's' : ''].filter(Boolean).join(' ');
}

const versions = {billed: 0, current: 0};
get('checker').onreset = () => {
  clearReport();
  demo = false;
  for (const id of slots) {
    versions[id]++;
    delete ledgers[id];
    showFile(id);
  }
};
get('sample').onclick = () => {
  get('checker').reset();
  demo = true;
  for (const id of slots) {
    ledgers[id] = parseLedger(examples[id]);
    showFile(id, 'Sample ' + id + '.csv');
  }
  get('rate').value = '85';
  get('checker').requestSubmit();
};
for (const id of slots) {
  document.querySelector('[download="' + id + '.csv"]').href =
    URL.createObjectURL(new Blob([examples[id]], {type:'text/csv;charset=utf-8'}));
  const input = get(id);
  const box = input.parentElement;
  async function load(files) {
    if (!files.length) return;
    const file = files[0], count = files.length;
    if (demo) get('checker').reset();
    clearReport();
    const version = ++versions[id];
    input.value = '';
    delete ledgers[id];
    showFile(id);
    try {
      if (count !== 1) throw Error('Choose just one file for this slot.');
      if (file.size > 10000000) throw Error('Choose a file no larger than 10 MB.');
      const source = await file.text();
      if (versions[id] !== version) return;
      ledgers[id] = parseLedger(source);
      showFile(id, file.name);
    } catch (e) {
      if (versions[id] === version) error((id === 'billed' ? 'Billed' : 'Current') + ' CSV — ' + e.message);
    }
  }
  input.onchange = () => load(input.files);
  box.ondragover = e => { e.preventDefault(); box.classList.add('over'); };
  box.ondragleave = () => box.classList.remove('over');
  box.ondrop = e => {
    e.preventDefault();
    box.classList.remove('over');
    load(e.dataTransfer.files);
  };
}

function showRows() {
  const body = document.querySelector('tbody');
  for (const row of report.changes.slice(shown, shown + 100)) {
    const tr = document.createElement('tr');
    const cells = [row.labels.map(x => x || '—').join(' / '), duration(row.before), duration(row.after), duration(row.delta, true)];
    if (rate) cells.push(money.format(estimate(row.delta, rate)));
    tr.append(...cells.map(value => element('td', value)));
    body.append(tr);
    shown++;
  }
  get('more').hidden = shown >= report.changes.length;
}
get('more').onclick = showRows;
get('download').onclick = () => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([reportCsv(report, rate, currency)], {type:'text/csv;charset=utf-8'}));
  link.download = demo ? 'invoice-drift-sample.csv' : 'invoice-drift.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
};

function render() {
  rate = Math.round(Number(get('rate').value) * 100);
  currency = get('currency').value;
  money = new Intl.NumberFormat('en-GB', {style:'currency', currency, signDisplay:'exceptZero'});
  get('title').textContent = demo ? 'Sample comparison' : 'Comparison';
  get('context').textContent = 'Billed ' + duration(ledgers.billed.total) + ' → Current ' + duration(ledgers.current.total) +
    ' · Grouped by ' + report.fields.join(' / ');
  get('warning').hidden = !!report.shared;
  get('warning').textContent = 'No groups matched. Check your date range, names and filters before using these figures.';
  for (const [label, seconds] of [['Added',report.added],['Reduced',-report.reduced],['Net change',report.net]]) {
    const card = element('div', '');
    card.append(element('span',label), element('strong',duration(seconds, true)));
    if (rate) card.append(element('b',money.format(estimate(seconds, rate))));
    get('totals').append(card);
  }
  const count = report.changes.length;
  get('summary').textContent = count ? count + (count === 1 ? ' group changed' : ' groups changed') + ' · Largest differences first' :
    'All grouped hours match. No time differences found.';
  get('download').hidden = document.querySelector('.scroll').hidden = !count;
  const header = document.createElement('tr');
  const columns = ['Group', 'Billed', 'Current', 'Change'];
  if (rate) columns.push('Estimate');
  header.append(...columns.map(label => element('th', label)));
  document.querySelector('thead').replaceChildren(header);
  shown = 0;
  showRows();
  get('results').hidden = false;
}
get('checker').onsubmit = e => {
  e.preventDefault();
  clearReport();
  if (!ledgers.billed || !ledgers.current) return error('Choose both CSV files or try the sample data.');
  try {
    report = compare(ledgers.billed, ledgers.current);
    render();
    get('title').focus({preventScroll:true});
    get('results').scrollIntoView({block:'start'});
  } catch (e) { error(e.message); }
};
for (const id of ['rate', 'currency']) get(id).oninput = () => {
  if (report && get('rate').validity.valid) {
    document.querySelector('tbody').replaceChildren();
    get('totals').replaceChildren();
    render();
  } else clearReport();
};
