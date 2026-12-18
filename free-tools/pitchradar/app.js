import {markets, categories, reviewed} from './markets.js?v=11';
import {filterMarkets, schedule, days, money, estimate, csv, validBudget} from './core.js?v=11';

const get = id => document.getElementById(id);
function el(tag, text, cls) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
function action(text, cls, fn) {
  const button = el('button',text,cls);
  button.type = 'button';
  button.onclick = fn;
  return button;
}
function link(text, url) {
  const a = el('a',text + ' ↗');
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.href = url;
  return a;
}
const saved = new Set();
let results = [], view = 'browse', limit = 8, previous = 'browse', current = null, returnTo = null;
const date = new Date(reviewed + 'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
get('scope').textContent = 'Sources checked ' + date + ' · Typical trading days and guide prices. Confirm dates and vacancies with the organiser.';
for (const region of [...new Set(markets.map(m=>m.region))].sort()) get('region').add(new Option(region,region));
for (const [type,label] of Object.entries(categories)) get('type').add(new Option(label,type));
days.forEach((day,i)=>get('day').add(new Option(day,String(i+1))));

function savedCount() {
  get('saved').textContent = 'Shortlist (' + saved.size + ')';
}
function rateText(m,r) {
  return schedule(r) + ' · ' + (r.pence == null ? 'Ask for fee' : (m.from ? 'From ' : '') + money(r.pence));
}
function card(m) {
  const article = el('article','','market');
  const heading = el('div','','bar');
  const save = action('','save',()=>{
    if (saved.has(m.url + m.name)) saved.delete(m.url + m.name);
    else saved.add(m.url + m.name);
    savedCount();
    if (view === 'saved') {
      render();
      get('heading').focus({preventScroll:true});
    } else mark();
  });
  function mark() {
    const active = saved.has(m.url + m.name);
    save.textContent = active ? '★ All rates saved' : '☆ Save all rates';
    save.setAttribute('aria-label',(active ? 'All rates saved. Remove from shortlist, ' : 'Save all rates to shortlist, ') + m.name);
    save.setAttribute('aria-pressed',String(active));
  }
  mark();
  heading.append(el('span',m.town + (m.town === m.region ? '' : ' · ' + m.region),'town'),save);
  const rates = el('div','','rates');
  for (const rate of m.rates) rates.append(el('span',rateText(m,rate)));
  const links = el('div','','actions');
  links.append(link('Trader details',m.url));
  if (m.extra) links.append(link(m.town === 'Manchester' ? 'Fees' : 'Market info',m.extra));
  const calc = action('Calculate profit →','link',()=>{
    returnTo = calc;
    setPitch(m);
    switchView('calc');
    get('calc-title').focus({preventScroll:true});
    get('switcher').scrollIntoView();
  });
  links.append(calc);
  article.append(heading,el('h3',m.name),el('div',m.types.map(k=>categories[k]).join(' · '),'hint'),rates,el('p',m.note),links);
  return article;
}

function render() {
  const short = view === 'saved';
  const budget = get('budget');
  const invalid = !short && (!budget.validity.valid || !validBudget(budget.value));
  get('budget-error').hidden = !invalid;
  budget.setAttribute('aria-invalid',String(invalid));
  if (invalid) {
    results = [];
    get('heading').textContent = 'Check the fee limit';
    get('export').disabled = true;
    get('more').hidden = true;
    get('list').replaceChildren();
    return;
  }
  const filters = {sort:get('sort').value};
  if (!short) for (const id of ['query','type','region','budget','day']) filters[id] = get(id).value;
  results = filterMarkets(short ? markets.filter(m=>saved.has(m.url + m.name)) : markets,filters);
  const n = results.length;
  get('heading').textContent = n + (short ? ' saved' : '') + (n === 1 ? ' market' : ' markets');
  get('export').disabled = !n;
  get('more').hidden = n <= limit;
  if (n > limit) get('more').textContent = 'Show ' + Math.min(8,n-limit) + ' more ↓';
  get('list').replaceChildren(...results.slice(0,limit).map(card));
  if (!n) {
    const empty = el('div','','empty');
    empty.append(el('p',short ? 'Save markets to compare them here.' : 'No matches. Try another day, widen the area or remove your fee limit.'),
      action(short ? 'Find markets' : 'Clear filters','link',()=>short ? switchView('browse') : get('filters').reset()));
    get('list').append(empty);
  }
}
function switchView(next) {
  if (view !== 'calc') previous = view;
  view = next;
  for (const id of ['browse','saved','calc']) get(id).setAttribute('aria-pressed',String(id === view));
  get('directory').hidden = view === 'calc';
  get('filters').hidden = view !== 'browse';
  get('short-note').hidden = view !== 'saved';
  get('calculator').hidden = view !== 'calc';
  if (view !== 'calc') render();
}
for (const id of ['browse','saved','calc']) get(id).onclick = ()=>switchView(id);
get('filters').onsubmit = e=>e.preventDefault();
get('filters').oninput = ()=>{limit=8;render();};
// Native reset updates input values after dispatching the reset event.
get('filters').onreset = ()=>setTimeout(()=>{limit=8;render();},0);
get('sort').onchange = render;
get('more').onclick = ()=>{
  const first = limit;
  limit += 8;
  render();
  get('list').children[first]?.querySelector('button').focus({preventScroll:true});
};
get('export').onclick = ()=>{
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv(results)],{type:'text/csv;charset=utf-8'}));
  a.download = 'pitchradar-' + (view === 'saved' ? 'shortlist' : 'markets') + '.csv';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
};

function setPitch(m) {
  current = m;
  get('pitch').textContent = m ? m.name + ' · ' + m.town + ' — ' + m.note : 'Enter your figures for one day, or choose Calculate profit on a market listing.';
  get('rate').replaceChildren();
  get('rate-label').hidden = !m;
  if (m) m.rates.forEach((r,i)=>get('rate').add(new Option(rateText(m,r),i)));
  selectRate();
}
function selectRate() {
  const pence = current?.rates[get('rate').selectedIndex]?.pence;
  get('fee').value = pence == null ? '' : (pence/100).toFixed(2);
  calculate();
}
function calculate() {
  const box = get('summary');
  const values = {};
  for (const id of ['fee','travel','other','price','cost','units']) {
    const input = get(id);
    if (!input.validity.valid && id !== 'units') {
      box.replaceChildren(el('h3','Break-even point'), el('p',!input.value && !input.validity.badInput ?
        'Enter ' + input.parentElement.firstChild.textContent.toLowerCase() + ' to calculate your sales target.' :
        'Check your figures. Use positive sale prices and non-negative costs, with up to two decimal places.'));
      return;
    }
    values[id] = id === 'units' ? input.valueAsNumber : Math.round(input.valueAsNumber*100);
  }
  const {fixed,margin,sales,revenue,profit} = estimate(values);
  box.replaceChildren(el('h3','Break-even point'));
  if (sales == null) {
    box.append(el('p',margin < 0 ? 'Each sale loses money. Raise your price or reduce your costs.' :
      'Each sale contributes £0 towards your fixed costs. There is no profit at this price.'));
  } else {
    box.append(el('strong',sales.toLocaleString('en-GB') + (sales === 1 ? ' sale' : ' sales'),'big'),
      el('p',money(sales * values.price) + ' in revenue to cover your costs.'));
  }
  function line(label,value) {
    const row = el('div','','bar metric');
    row.append(el('span',label),el('strong',money(value)));
    box.append(row);
  }
  line('Fixed costs',fixed);
  line('Left per sale',margin);
  if (get('units').validity.valid) {
    line('Expected revenue',revenue);
    line(profit < 0 ? 'Estimated loss' : 'Estimated profit',profit);
  } else box.append(el('p','Enter a whole number of expected sales to estimate profit.'));
}
get('rate').onchange = selectRate;
get('costs').oninput = calculate;
get('costs').onsubmit = e=>e.preventDefault();
get('costs').onreset = ()=>setTimeout(()=>setPitch(null),0);
get('example').onclick = ()=>{
  if (!current || !get('fee').value) {
    setPitch(null);
    get('fee').value = 35;
  }
  get('travel').value=15;
  get('other').value=5;
  get('price').value=12;
  get('cost').value=4;
  get('units').value=20;
  calculate();
};
get('back').onclick = ()=>{
  const target = returnTo?.closest('article')?.querySelector('h3')?.textContent;
  switchView(previous);
  const row = [...get('list').children].find(c=>c.querySelector('h3')?.textContent === target);
  (row || get('switcher')).scrollIntoView({block:'center'});
  (row?.querySelector('.link') || get(previous)).focus({preventScroll:true});
};
setPitch(null);
render();
