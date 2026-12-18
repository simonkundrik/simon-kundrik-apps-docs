import {examples, maxGuests, money, quoteAt, compare, ranges} from './math.js?v=3';

const get = id => document.getElementById(id);
const letters = ['A','B','C'];
const input = get('guests'), slider = get('slider'), budget = get('budget');
const dialog = get('editor'), form = get('quote');
const own = {quotes:[],guests:80,limit:250,budget:''};
const demo = {quotes:examples,guests:80,limit:250,budget:'9000'};
let state = demo, editing, bands = [];

function make(tag, text, cls) {
  const el = document.createElement(tag);
  el.textContent = text;
  if (cls) el.className = cls;
  return el;
}
function button(text, cls, click) {
  const b = make('button',text,cls);
  b.type = 'button';
  b.onclick = click;
  return b;
}
function names(ids) {
  return ids.map(i=>state.quotes[i].name).join(' & ');
}

function rebuildBands() {
  const region = get('bands'), scale = get('scale');
  region.replaceChildren();
  scale.replaceChildren();
  bands = state.quotes.length > 1 ? ranges(state.quotes,state.limit) : [];
  for (const {start,end,winners,incomplete} of bands) {
    const key = winners.length === 1 ? letters[winners[0]] : winners.length ? 'tie' : 'none';
    const segment = make('span','',key);
    segment.style.flex = String(end - start + 1);
    scale.append(segment);
    const count = start === end ? start : start + ' to ' + end;
    const choice = button('',key,()=>{
      input.value = start;
      updateGuests();
      get('message').scrollIntoView({block:'nearest'});
    });
    choice.append(make('span',count + (end === 1 ? ' guest' : ' guests')),
      make('strong',!winners.length ? (incomplete ? 'Rate needed' : 'Over capacity') :
        (winners.length > 1 ? 'Tie · ' : '') + names(winners) + (incomplete ? ' · incomplete quotes excluded' : '')));
    region.append(choice);
  }
  scale.append(make('i','','marker'));
}

function updateGuests() {
  if (input.validity.valid) {
    state.guests = input.valueAsNumber;
    if (state.guests > state.limit) {
      state.limit = Math.min(maxGuests,Math.ceil(state.guests/250)*250);
      slider.max = state.limit;
      get('limit').textContent = state.limit + ' guests';
      rebuildBands();
    }
    slider.value = state.guests;
  }
  render();
}
input.oninput = updateGuests;
slider.oninput = ()=>{
  input.value = slider.value;
  updateGuests();
};
budget.oninput = ()=>{
  if (budget.validity.valid) state.budget = budget.value;
  render();
};

function switchMode(next) {
  state = next;
  const sample = state === demo;
  get('heading').textContent = sample ? 'Example quotes' : 'Your quotes';
  get('mode-note').textContent = sample ? 'Fictional venues and prices. Try changing the guest count.' :
    'Choose up to three venues. Quotes clear when this page reloads.';
  get('switch').textContent = sample ? (own.quotes.length ? 'Back to my quotes →' : 'Enter my quotes →') : 'See examples';
  input.value = state.guests;
  slider.max = state.limit;
  slider.value = state.guests;
  get('limit').textContent = state.limit + ' guests';
  budget.value = state.budget;
  rebuildBands();
  render();
}
get('switch').onclick = ()=>{
  if (state === own) return switchMode(demo);
  if (!own.quotes.length && input.validity.valid) {
    own.guests = state.guests;
    own.limit = state.limit;
  }
  switchMode(own);
  if (!own.quotes.length) edit(0);
};

function status({eligible,winners,saving,incomplete}) {
  if (!state.quotes.length) return 'Add a quote to get started. You can change the guest count at any time.';
  if (incomplete) return (eligible ? 'Lowest complete quote · ' + names(winners) + '. ' : '') +
    'Edit incomplete packages to confirm the extra guest rate.';
  if (!eligible) return 'None of these venues can accommodate ' + state.guests + ' guests.';
  if (state.quotes.length === 1) return 'Add another venue to compare costs.';
  if (eligible === 1) return names(winners) + ' is the only venue within capacity.';
  if (winners.length > 1) return 'Lowest price shared by ' + names(winners) + '.';
  return names(winners) + ' costs ' + money(saving) + ' less than the next cheapest venue.';
}

function venueCard(q,index,result,winners) {
  const card = make('article','','venue panel ' + letters[index]);
  const top = make('div','','bar');
  top.append(make('b',letters[index],'key'));
  if (state === own) {
    const editButton = button('Edit quote','link',()=>edit(index));
    editButton.setAttribute('aria-label','Edit quote for ' + q.name);
    top.append(editButton);
  }
  card.append(top,make('h3',q.name));
  if (result) {
    if (result.missingRate) {
      card.append(make('strong','Rate needed','unavailable'),make('p','Enter the extra guest rate or confirm extra guests cost £0.','over'));
    } else if (!result.available) {
      card.append(make('strong','Over capacity','unavailable'),make('p','Maximum ' + q.capacity + ' guests.'));
    } else {
      card.append(make('strong',money(result.total),'total'),make('span',money(result.perHead) + ' per guest','hint'));
      if (state.budget !== '') {
        const gap = Math.round(Number(state.budget)*100) - result.total;
        card.append(make('p',gap === 0 ? 'On budget' : money(Math.abs(gap)) + (gap > 0 ? ' under budget' : ' over budget'),gap < 0 ? 'over' : ''));
      }
      if (winners.includes(index) && state.quotes.length > 1) {
        card.append(make('b',winners.length === 1 ? 'Lowest total' : 'Joint lowest','best'));
      }
    }
  }
  const terms = [q.included && q.included + ' included',q.minGuests && 'Min. billed ' + q.minGuests,
    q.capacity && 'Max. ' + q.capacity].filter(Boolean);
  if (terms.length) card.append(make('div',terms.join(' · '),'terms hint'));
  return card;
}

function breakdown(results) {
  const table = get('details').querySelector('table');
  function row(label,values,head=false) {
    const tr = make('tr','');
    const first = make('th',label);
    first.scope = head ? 'col' : 'row';
    tr.append(first);
    for (const value of values) tr.append(make(head ? 'th' : 'td',value));
    return tr;
  }
  table.tHead.replaceChildren(row('Cost',state.quotes.map(q=>q.name),true));
  const body = table.tBodies[0];
  body.replaceChildren();
  for (const key of Object.keys(results[0].breakdown)) {
    if (results.some(r=>r.available && r.breakdown[key])) {
      body.append(row(key,results.map(r=>r.available ? money(r.breakdown[key]) : '-')));
    }
  }
  table.tFoot.replaceChildren(row('Total',results.map(r=>r.available ? money(r.total) : r.missingRate ? 'Rate needed' : 'Over capacity')));
}

function render() {
  const {quotes,guests} = state;
  const valid = input.validity.valid && budget.validity.valid;
  const data = valid ? compare(quotes,guests) : null;
  get('message').textContent = !input.validity.valid ? 'Enter a whole number from 1 to 1,000 guests.' :
    !budget.validity.valid ? 'Enter a non-negative budget with up to two decimal places, or leave it blank.' : status(data);
  const cards = get('venues');
  cards.replaceChildren(...quotes.map((q,i)=>venueCard(q,i,data?.results[i],data?.winners)));
  if (state === own && quotes.length < 3) {
    cards.append(button('+ Add venue','add',()=>edit(quotes.length)));
  }
  get('crossings').hidden = !valid || !bands.length;
  get('details').hidden = !valid || !quotes.length;
  if (!valid) return;
  if (bands.length) {
    get('scale').lastElementChild.style.left = (guests - 0.5) / state.limit * 100 + '%';
    bands.forEach(({start,end},i)=>get('bands').children[i].setAttribute('aria-current',String(guests>=start && guests<=end)));
  }
  if (quotes.length) breakdown(data.results);
}

// Form inputs use decimal pounds or percentages. Convert once at the boundary.
const countFields = ['capacity','threshold','included','minGuests'];
const fields = [...form.querySelectorAll('input[type=number]')];
for (const f of fields) {
  const count = countFields.includes(f.name);
  f.min = f.name === 'capacity' ? 1 : 0;
  f.step = count ? 1 : 0.01;
  f.max = count ? maxGuests : ['vat','service'].includes(f.name) ? 100 : 100000;
  f.inputMode = count ? 'numeric' : 'decimal';
  if (!f.placeholder) f.placeholder = '0';
}
function edit(index) {
  editing = index;
  const q = own.quotes[index];
  form.reset();
  form.elements.freeExtras.checked = q?.freeExtras === true;
  form.elements.namedItem('name').value = q?.name || '';
  for (const field of fields) {
    const val = q?.[field.name];
    field.value = val ? val / (countFields.includes(field.name) ? 1 : 100) : '';
  }
  get('edit-title').textContent = q ? 'Edit venue' : 'Add venue';
  get('remove').hidden = !q;
  get('remove').textContent = 'Remove venue';
  get('error').hidden = true;
  preview();
  dialog.showModal();
  dialog.scrollTop = 0;
  form.elements.namedItem('name').focus({preventScroll:true});
}
function readQuote() {
  const q = {name:form.elements.namedItem('name').value.trim()};
  for (const field of fields) {
    q[field.name] = Math.round(Number(field.value)*(countFields.includes(field.name) ? 1 : 100));
  }
  q.freeExtras = form.elements.freeExtras.checked;
  return q;
}
function preview() {
  const q = readQuote();
  const showFree = q.included > 0 && !q.food && !q.drinks;
  get('free-extra-label').hidden = !showFree;
  if (!showFree) form.elements.freeExtras.checked = false;
  if (!get('guests').validity.valid) {
    get('preview').textContent = 'Enter a valid guest count to see an estimate.';
    return;
  }
  const result = quoteAt(q,state.guests);
  get('preview').textContent = fields.some(f=>!f.validity.valid) ? 'Check the highlighted amounts before saving.' :
    result.missingRate ? 'Rate needed. Add an extra guest rate or confirm £0 before comparing this package.' :
    result.available ? 'Estimate for ' + state.guests + ' guests · ' + money(result.total) : 'This group exceeds the venue capacity.';
}
form.oninput = e=>{
  if (['included','food','drinks'].includes(e.target.name)) form.elements.freeExtras.checked = false;
  get('error').hidden = true;
  get('remove').textContent = 'Remove venue';
  preview();
};
function done() {
  dialog.close();
  rebuildBands();
  render();
  get('message').scrollIntoView({block:'nearest'});
}
form.onsubmit = e=>{
  e.preventDefault();
  const q = readQuote();
  let error;
  if (!q.name) error = 'Enter a venue name.';
  else if (own.quotes.some((other,i)=>i!==editing && other.name.toLowerCase()===q.name.toLowerCase())) error = 'Use a different name for each quote.';
  else if (!!q.surcharge !== !!q.threshold) error = 'Enter both the guest threshold and its extra fee, or leave both blank.';
  else if (!(q.base || q.food || q.drinks || q.minimum || q.extras || q.accommodation)) error = 'Enter at least one cost to compare this quote.';
  if (error) {
    get('error').textContent = error;
    get('error').hidden = false;
    get('error').scrollIntoView({block:'nearest'});
    return;
  }
  own.quotes[editing] = q;
  done();
};
get('remove').onclick = ()=>{
  if (get('remove').textContent === 'Remove venue') {
    get('remove').textContent = 'Confirm removal';
    return;
  }
  own.quotes.splice(editing,1);
  done();
};
get('cancel').onclick = ()=>dialog.close();
switchMode(demo);
