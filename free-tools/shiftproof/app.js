import {check, limit, money, reconcile, reportCsv} from './check.js';

const get = id => document.getElementById(id);
const shifts = () => [...get('rows').children];
const controls = row => Array.from(row.querySelectorAll('[name]'));
const examples = [
  'ref,worker,date,site,hours,signed,rate\nS-01,Alex,2026-12-07,West Yard,8,Yes,\nS-02,Jo,2026-12-08,West Yard,8,Yes,\nS-03,Sam,2026-12-09,West Yard,8,Yes,\nS-04,Eli,2026-12-10,West Yard,8,Yes,',
  'ref,hours\nS-01,8\nS-02,8\nS-02,8\nS-04,8'
];
let report, busy=0, edited=false, demo=false;
function add(parent, tag, text) {
  const node=document.createElement(tag);
  node.textContent=text;
  parent.append(node);
  return node;
}
function download(name, text) {
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'}));
  link.download=name;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}
function data(row) {
  return {...Object.fromEntries(controls(row).map(input=>[input.name,input.value.trim()])),
    parts:row.parts,reviewed:row.querySelector('.reviewed').checked,photo:row.querySelector('.preview img').getAttribute('src')};
}
function refresh() {
  const fields=shifts();
  const rows=fields.map(data);
  get('count').textContent=rows.length+' / '+limit;
  get('add').disabled=rows.length>=limit;
  get('notice').hidden=!demo;
  get('notice').textContent='Sample check · Reset to start your own.';
  get('totals').replaceChildren();
  get('paper').replaceChildren();
  get('advice').textContent='';
  const status=get('status');
  status.className='';
  report=null;
  fields.forEach((field,i)=>{
    const r=rows[i];
    const remove=field.querySelector('.remove');
    remove.disabled=rows.length===1;
    remove.setAttribute('aria-label','Remove shift '+(i+1));
    const details=[r.worker,r.date,r.site,r.photo?'Photo attached':''].filter(Boolean);
    field.querySelector('legend').textContent=['Shift '+(i+1),...details].join(' · ');
    const line=field.querySelector('.finding');
    line.textContent='';
    line.className='finding';
    try {
      const result=check([r],get('base').value).results[0];
      const amount=result.diff ? ' · '+money(Math.abs(result.diff))+(result.diff>0?' over':' short') : '';
      line.textContent=(result.flags.join(' · ')||'Matched')+amount;
      line.classList.add(result.flags.length?'flag':'ok');
    } catch (e) {
      if (r.sheet || r.billed || !r.ref) line.textContent=e.message.replace(/^Shift 1 · /,'');
    }
  });
  try {
    report=check(rows,get('base').value);
  } catch(e) {
    status.textContent=rows.length===1 && !rows[0].sheet && !rows[0].billed ?
      'Enter hours or try the sample to see your results.' : e.message;
  }
  get('print').disabled=get('download').disabled=!report || busy>0;
  if (!report) return;
  const {review,sheet,billed,overHours,shortHours,over,short}=report;
  status.textContent=review?review+' of '+rows.length+' to review':'All shifts match';
  status.className=review?'flag':'ok';
  const dl=add(get('totals'),'dl','');
  const stat=(name,value)=>{
    const pair=add(dl,'div','');
    add(pair,'dt',name);
    add(pair,'dd',value);
  };
  const value=(hours,pence)=>hours/100+' h'+(pence===null?'':' · '+money(pence));
  stat('Timesheets',sheet/100+' h');
  stat('Invoiced',billed/100+' h');
  stat('Over sheet hours',value(overHours,over));
  stat('Short of sheet hours',value(shortHours,short));
  stat('Net difference',value(billed-sheet,over===null?null:over-short));
  const advice=[];
  if (sheet===billed && overHours) advice.push('The totals match, but hours cancel out across different shifts.');
  if (over===null) advice.push('Add a rate for every shift to see estimates in pounds.');
  if (review) advice.push('Check flagged shifts against the originals before editing the invoice.');
  else advice.push('Hours and signature entries agree. Confirm rates and supporting documents before sending.');
  get('advice').textContent=advice.join(' ');
  buildPrintReport();
}

function buildPrintReport() {
  const paper=get('paper');
  add(paper,'h1','ShiftProof · '+(demo?'Sample review':'Invoice review'));
  add(paper,'p',[get('job').value,new Date().toLocaleDateString('en-GB'),get('status').textContent].filter(Boolean).join(' · '));
  paper.append(get('totals').firstElementChild.cloneNode(true));
  add(paper,'p',get('advice').textContent);
  report.results.forEach(r=>{
    const section=add(paper,'section','');
    add(section,'h2',[r.ref,r.worker,r.date,r.site].filter(Boolean).join(' · '));
    add(section,'p','Sheet '+r.sheet/100+' h · Invoice '+r.billed/100+' h · Signed? '+r.signed+
      (r.rate===null?'':' · '+money(r.rate)+'/h · Difference '+money(r.diff)));
    if (r.parts?.length) add(section,'p','Original invoice hours by line · '+r.parts.map(h=>h/100).join(' + '));
    if (r.reviewed) add(section,'p','Reviewer checked the original invoice lines for duplicates.');
    add(section,'strong',r.flags.join(' · ')||'Matched');
    if (r.note) add(section,'p',r.note);
  });
  add(paper,'p','Estimates use the same rate on both sides and exclude VAT and extras. Signature status is supplied by the reviewer.');
  for (const r of report.results.filter(r=>r.photo)) {
    const page=add(paper,'section','');
    page.className='evidence';
    add(page,'h2','Timesheet · '+r.ref);
    add(page,'img','').src=r.photo;
  }
}

function updateBusy(delta) {
  busy+=delta;
  for (const id of ['match','sample','reset','download','print']) get(id).disabled=busy>0;
  get('editor').inert=busy>0;
  refresh();
}
async function picture(row,file,rotate=false) {
  const error=row.querySelector('.error');
  const preview=row.querySelector('.preview');
  const image=preview.querySelector('img');
  error.textContent='';
  if (!rotate && (!file || file.size>10000000 || !['image/jpeg','image/png','image/webp'].includes(file.type))) {
    error.textContent='Choose a JPG, PNG or WebP photo up to 10 MB.';
    return;
  }
  updateBusy(1);
  let bitmap;
  try {
    bitmap=await createImageBitmap(rotate?image:file);
    const canvas=document.createElement('canvas');
    const scale=Math.min(1,2400/Math.max(bitmap.width,bitmap.height));
    const w=Math.max(1,Math.round(bitmap.width*scale)), h=Math.max(1,Math.round(bitmap.height*scale));
    canvas.width=rotate?h:w;
    canvas.height=rotate?w:h;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#fff';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    if (rotate) {ctx.translate(h,0);ctx.rotate(Math.PI/2);}
    ctx.drawImage(bitmap,0,0,w,h);
    image.src=canvas.toDataURL('image/jpeg',0.92);
    await image.decode();
    preview.hidden=false;
    edited=true;
  } catch {
    error.textContent='Could not read that photo. Try a smaller JPG or PNG.';
  } finally {
    bitmap?.close();
    updateBusy(-1);
  }
}
function insert(values) {
  const field=get('shift').content.firstElementChild.cloneNode(true);
  const find=selector=>field.querySelector(selector);
  for (const input of controls(field)) if (values[input.name]!=null) input.value=values[input.name];
  field.parts=values.parts;
  if (values.parts?.length>1) {
    find('.parts').textContent='Original invoice lines · '+values.parts.map(h=>h/100).join(' + ')+' h. Check for a split shift or duplicate.';
    find('.ack').hidden=false;
  }
  find('.remove').onclick=()=>{
    if ((data(field).photo || data(field).sheet || data(field).billed) && !confirm('Remove this shift and any attached photo?')) return;
    field.remove();
    edited=true;
    refresh();
    get('add').focus();
  };
  find('.photo').onchange=event=>{
    const file=event.target.files[0];
    event.target.value='';
    if (file) picture(field,file);
  };
  find('.detach').onclick=()=>{
    find('.preview img').removeAttribute('src');
    find('.preview').hidden=true;
    edited=true;
    refresh();
  };
  find('.rotate').onclick=()=>picture(field,null,true);
  find('.enlarge').onclick=()=>{
    get('viewer').querySelector('img').src=find('.preview img').src;
    get('viewer').showModal();
  };
  get('rows').append(field);
  return field;
}
function replace(rows=[{ref:'S-01'}],sample=false) {
  demo=sample;
  edited=!sample && rows[0].sheet!==undefined;
  get('rows').replaceChildren();
  rows.forEach(insert);
  get('job').value=sample?'West Yard · INV-042':'';
  get('base').value=sample?'25':'';
  get('import').open=false;
  get('import-error').textContent='';
  get('sheets').value=get('bills').value='';
  refresh();
}
const canReplace=()=>!edited || confirm('Replace this check? Unsaved edits and photos will be cleared.');
get('reset').onclick=()=>{if (canReplace()) replace();};
get('sample').onclick=()=>{if (canReplace()) replace(reconcile(...examples),true);};
get('editor').addEventListener('input',event=>{
  if (event.target.type==='file') return;
  if (event.target.name==='ref') event.target.closest('fieldset').querySelector('.reviewed').checked=false;
  edited=true;
  refresh();
});
get('add').onclick=()=>{
  const refs=shifts().map(row=>data(row).ref.toUpperCase());
  if (refs.length>=limit) return;
  let number=1;
  while (refs.includes('S-0'+number)) number++;
  const row=insert({ref:'S-0'+number});
  edited=true;
  refresh();
  row.querySelector('input').focus();
};
get('sheet-template').onclick=()=>download('timesheets.csv',examples[0]);
get('bill-template').onclick=()=>download('invoice.csv',examples[1]);
get('match').onclick=async()=>{
  const files=[get('sheets').files[0],get('bills').files[0]];
  const error=get('import-error');
  error.textContent='';
  if (files.some(f=>!f)) {error.textContent='Choose both CSV files first.';return;}
  if (files.some(f=>f.size>1000000)) {error.textContent='Choose files up to 1 MB each.';return;}
  updateBusy(1);
  try {
    const merged=reconcile(...await Promise.all(files.map(file=>file.text())));
    if (canReplace()) replace(merged);
  } catch(e) {error.textContent=e.message;}
  finally {updateBusy(-1);}
};
get('download').onclick=()=>{
  if (report) download(demo?'shiftproof-sample.csv':'shiftproof-review.csv',reportCsv(report,get('job').value));
};
get('print').onclick=()=>window.print();
get('close').onclick=()=>get('viewer').close();
get('viewer').onclose=()=>get('viewer').querySelector('img').removeAttribute('src');
replace();
