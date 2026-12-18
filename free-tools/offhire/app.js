import {checkLine, dateLabel, draft, finding, maxLines, money, period, plans, summarise} from './check.js?v=11';

const get = id => document.getElementById(id);
const rows = () => [...get('lines').children];
const fields = row => [...row.querySelectorAll('input,select')];
const values = row => Object.fromEntries(fields(row).map(field=>[field.name,field.value.trim()]));
const invoice = () => get('invoice').value.trim();
const supplier = () => get('supplier').value.trim();
const element = (tag,text,cls='') => {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = cls;
  return node;
};
let sample = false;
let reportText = '';

function addRow(data={}) {
  const row = get('row').content.firstElementChild.cloneNode(true);
  const select = row.querySelector('select');
  for (const [value,label] of Object.entries(plans)) select.add(new Option(label,value));
  for (const field of fields(row)) {
    if (Object.hasOwn(data,field.name)) field.value = data[field.name];
  }
  row.querySelector('.remove').onclick = ()=>{
    row.remove();
    update();
    get('add').focus();
  };
  get('lines').append(row);
  return row;
}

function resultLabel(line) {
  if (line.difference) return money(Math.abs(line.difference))+(line.difference>0?' above expected':' below expected');
  return line.late ? 'Check dates · Amount matches' : 'Matches';
}

function update(showErrors=false) {
  get('results').hidden = true;
  get('feedback').textContent = '';
  get('draft').value = '';
  get('choices').replaceChildren();
  get('breakdown').replaceChildren();
  get('overview').textContent = '';
  reportText = '';
  const all = rows();
  const valid = [];
  const tooLong = supplier().length > 120;
  get('supplier-error').hidden = !tooLong;
  get('supplier').setAttribute('aria-invalid',String(tooLong));
  let firstError = tooLong && showErrors ? get('supplier') : null;
  all.forEach((row,index)=>{
    row.querySelector('.tag').textContent = String(index+1).padStart(2,'0');
    const remove = row.querySelector('.remove');
    remove.hidden = all.length===1;
    remove.setAttribute('aria-label','Remove equipment '+(index+1));
    const note = row.querySelector('.line-note');
    const error = row.querySelector('.error');
    error.hidden = true;
    for (const field of fields(row)) field.removeAttribute('aria-invalid');
    try {
      const line = checkLine(values(row));
      valid.push(line);
      note.textContent = resultLabel(line);
      note.dataset.review = String(line.review);
    } catch (e) {
      if (!e.field) throw e;
      note.textContent = '';
      if (showErrors) {
        const field = row.querySelector('[name="'+e.field+'"]');
        field.setAttribute('aria-invalid','true');
        if (field.closest('details')) field.closest('details').open = true;
        error.textContent = field.parentElement.firstChild.textContent.trim()+' — '+e.message;
        error.hidden = false;
        firstError ??= field;
      }
    }
  });
  get('sample').hidden = sample || !!invoice() || !!supplier() || all.length>1 ||
    fields(all[0]).some(f=>f.value!==(f.defaultValue ?? 'daily'));
  get('add').hidden = all.length>=maxLines;
  get('badge').textContent = sample ? 'Sample' : 'GBP';
  const report = !tooLong && valid.length===all.length ? summarise(valid) : null;
  for (const key of ['above','actual','expected','below']) get(key).textContent = report ? money(report[key]) : '—';
  let status = showErrors ? 'Check the highlighted fields.' : 'Complete each line to see your totals. All amounts exclude VAT.';
  if (report) {
    status = report.flagged ? report.flagged+' of '+all.length+' lines to review.' : 'All lines match the terms entered.';
    if (all.length===1) status = report.flagged ? 'One line to review.' : 'This line matches the terms entered.';
  }
  get('status').textContent = status;
  if (firstError) firstError.focus();
  return report;
}

function render(report) {
  get('own').hidden = !sample;
  const intro = [sample?'Sample invoice':'Hire invoice',invoice(),supplier()].filter(Boolean).join(' · ');
  const overview = intro+' — '+get('status').textContent;
  get('overview').textContent = overview;
  // Older trackers prompt for names instead of silently splitting a separator inside a name.
  const ambiguous = [invoice(),supplier()].some(value=>/ [·—] /.test(value));
  const header = ambiguous ? (sample?'Sample invoice':'Hire invoice')+' — '+get('status').textContent : overview;
  const text = ['OffHire',header,'','Invoiced hire '+money(report.actual),'Expected hire '+money(report.expected),
    'Above expected '+money(report.above),'Below expected '+money(report.below),'All amounts exclude VAT and extras.',
    'OffHire TXT 1.1','Invoice number: '+invoice(),'Supplier: '+supplier(),''];
  const choices = [];
  for (const line of report.lines) {
    const article = element('article','');
    const heading = element('div','','bar');
    heading.append(element('h3',line.name),element('strong',resultLabel(line),line.review?'flag':'match'));
    article.append(heading);
    // An explicit empty collection field distinguishes a date-like reference from older combined lines.
    const details = [
      period(line),
      line.reference && 'Off-hire reference '+line.reference,
      line.collected ? 'Collected: '+dateLabel(line.collected) : line.reference && 'Collected: not recorded',
      plans[line.plan]+' · Quantity '+line.quantity,
      'Expected hire · '+line.agreed.formula,
      'Invoiced hire · '+money(line.actual),finding(line)
    ].filter(Boolean);
    for (const detail of details) article.append(element('p',detail));
    get('breakdown').append(article);
    text.push(line.name+' — '+resultLabel(line),...details,'');
    if (line.review) {
      const box = element('input','');
      box.type = 'checkbox';
      box.checked = true;
      const label = element('label','');
      label.append(box, get('breakdown').childElementCount+'. '+line.name+' — '+resultLabel(line));
      get('choices').append(label);
      choices.push({box,line});
    }
  }
  text.push(get('results').querySelector('.hint').textContent);
  get('query').hidden = !choices.length;
  function updateDraft() {
    const lines = choices.filter(({box})=>box.checked).map(({line})=>line);
    const email = draft({lines},invoice(),supplier());
    get('draft').value = email;
    get('draft').hidden = !email;
    get('copy').hidden = !email;
    get('feedback').textContent = email ? '' : 'Select a line to draft a query.';
    reportText = [...text,...(email ? ['','Supplier email draft','',email] : [])].join('\n')+'\n';
  }
  for (const {box} of choices) box.onchange = updateDraft;
  updateDraft();
  get('results').hidden = false;
  get('report-title').focus({preventScroll:true});
  get('results').scrollIntoView({block:'start'});
}

get('checker').oninput = ()=>update();
get('checker').onsubmit = e=>{
  e.preventDefault();
  const report = update(true);
  if (report) render(report);
};
get('add').onclick = ()=>{
  const row = addRow();
  update();
  row.querySelector('input').focus();
};
function reset() {
  sample = false;
  get('supplier').value = '';
  get('invoice').value = '';
  get('lines').replaceChildren();
  addRow();
  update();
}
get('own').onclick = get('reset').onclick = ()=>{
  reset();
  get('supplier').focus({preventScroll:true});
  get('checker').scrollIntoView({block:'start'});
};
get('sample').onclick = ()=>{
  sample = true;
  get('supplier').value = 'Example Plant Hire';
  get('invoice').value = 'INV-1042';
  get('lines').replaceChildren();
  addRow({name:'Mini digger',rate:'85.00',from:'2026-12-07',through:'2026-12-11',
    last:'2026-12-08',actual:'425.00',reference:'OH-238',collected:'2026-12-11'});
  addRow({name:'Site generator',quantity:'2',plan:'weekday',rate:'24.50',
    from:'2026-12-04',through:'2026-12-07',last:'2026-12-07',actual:'98.00'});
  get('checker').requestSubmit();
};
get('copy').onclick = async ()=>{
  try {
    await navigator.clipboard.writeText(get('draft').value);
    get('feedback').textContent = 'Draft copied.';
  } catch {
    get('draft').select();
    get('feedback').textContent = 'Copy the selected draft or download the report.';
  }
};
get('download').onclick = ()=>{
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([reportText],{type:'text/plain;charset=utf-8'}));
  link.download = sample?'offhire-sample.txt':'offhire-report.txt';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
};
reset();
