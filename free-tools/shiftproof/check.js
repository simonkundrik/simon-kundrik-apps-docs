import {readRows} from '../invoice-drift/compare.js?v=2';

export const limit = 5;
export const money = pence => (pence / 100).toLocaleString('en-GB', {style:'currency', currency:'GBP'});
const key = value => value.trim().replace(/\s+/g,' ').toLowerCase();
const statuses = ['Yes','No','Unchecked','Missing'];
const tooMany = 'Use at most five distinct shift references across both files. Split larger batches first.';

// Work in hundredths of an hour and pence. Round each line before totalling.
function units(raw, label, max) {
  const text = String(raw ?? '').trim();
  if (!/^(?:\d+([.,]\d{1,2})?|[.,]\d{1,2})$/.test(text) || Number(text.replace(',','.')) > max) {
    throw Error('Enter '+label+' from 0 to '+max+' with up to two decimal places.');
  }
  return Math.round(Number(text.replace(',','.'))*100);
}

export function check(rows, defaultRate='') {
  if (!rows.length || rows.length > limit) throw Error('Enter one to five shifts.');
  const base = defaultRate.trim() ? units(defaultRate,'the hourly rate',10000) : null;
  const seen = new Map();
  const results = rows.map((row,i)=>{
    try {
      const ref = row.ref.trim();
      if (!ref) throw Error('Add a shift reference.');
      if (seen.has(key(ref))) throw Error('Same reference as shift '+seen.get(key(ref))+'. Combine invoice lines or use distinct references.');
      seen.set(key(ref),i+1);
      if (!statuses.includes(row.signed)) throw Error('Choose a signature status.');
      const missing = row.signed === 'Missing';
      const sheet = units(row.sheet,'timesheet hours',24);
      const billed = units(row.billed,'invoice hours',120);
      if (missing && sheet) throw Error('Use 0 timesheet hours for a missing sheet, or change the signature status.');
      if (!sheet && !billed) throw Error('Enter positive hours on at least one side.');
      const rate = row.rate?.trim() ? units(row.rate,'the shift rate',10000) : base;
      const value = hours => Math.round(hours*rate/100);
      const flags = [];
      if (missing) flags.push('Missing timesheet');
      if (row.signed === 'No') flags.push('Unsigned sheet');
      if (row.signed === 'Unchecked') flags.push('Check signature');
      if (!billed) flags.push('Missing invoice hours');
      if (row.parts?.length > 1 && !row.reviewed) flags.push('Check '+row.parts.length+' invoice lines for duplicates');
      else if (sheet && billed === 2*sheet) flags.push('Possible double billing');
      if (sheet !== billed && !missing) flags.push(Math.abs(billed-sheet)/100+' h '+(billed>sheet?'over':'short'));
      return {...row,ref,rate,sheet,billed,flags,diff:rate===null?null:value(billed)-value(sheet)};
    } catch (e) {
      throw Error('Shift '+(i+1)+' · '+e.message);
    }
  });
  const total = fn => results.reduce((sum,r)=>sum+fn(r),0);
  const priced = results.every(r=>r.rate!==null);
  return {
    results, review:total(r=>Number(r.flags.length>0)),
    sheet:total(r=>r.sheet), billed:total(r=>r.billed),
    overHours:total(r=>Math.max(0,r.billed-r.sheet)),
    shortHours:total(r=>Math.max(0,r.sheet-r.billed)),
    over:priced?total(r=>Math.max(0,r.diff)):null,
    short:priced?total(r=>Math.max(0,-r.diff)):null
  };
}

function records(text, invoice) {
  const label = invoice?'Invoice':'Timesheet';
  const rows = [];
  let heads;
  readRows(text,(values,line)=>{
    if (!heads) {
      heads = values.map(v=>key(v).replace(/[\s_-]/g,''));
      if (!heads.includes('ref') || !heads.includes('hours')) throw Error(label+' file needs ref and hours columns.');
      if (new Set(heads).size!==heads.length) throw Error(label+' file has repeated column names.');
      return;
    }
    const at = label+' row '+line+' · ';
    if (values.length!==heads.length) throw Error(at+'Check the column count.');
    const get = name => values[heads.indexOf(name)] ?? '';
    const ref = get('ref'), worker=get('worker'), site=get('site'), date=get('date');
    if (!ref || [ref,worker,site].some(v=>v.length>60 || /[\r\n]/.test(v))) throw Error(at+'Provide a reference and use up to 60 characters per field.');
    if (date && (!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) ||
      new Date(date).toISOString().slice(0,10)!==date)) throw Error(at+'Use a valid YYYY-MM-DD date.');
    const signed = statuses.find(s=>key(s)===key(get('signed') || 'Unchecked'));
    if (!invoice && (!signed || signed==='Missing')) throw Error(at+'Use Yes, No or Unchecked for signed.');
    const hours = units(get('hours'),label.toLowerCase()+' hours on row '+line,invoice?120:24);
    if (!invoice && !hours) throw Error(at+'A timesheet needs positive hours.');
    const rate = invoice?'':get('rate');
    if (rate) units(rate,'the rate on row '+line,10000);
    rows.push({ref,worker,site,date,signed,hours,rate});
    if (rows.length>50) throw Error('Split files with more than 50 lines.');
  });
  if (!rows.length) throw Error(label+' file needs at least one row of data.');
  return rows;
}

export function reconcile(sheets,invoices) {
  const rows = new Map();
  for (const {hours,...r} of records(sheets,false)) {
    if (rows.has(key(r.ref))) throw Error('Repeated timesheet reference '+r.ref+'. Give each shift a unique reference.');
    rows.set(key(r.ref),{...r,sheet:String(hours/100),billed:'0',parts:[]});
  }
  for (const line of records(invoices,true)) {
    const id=key(line.ref);
    if (!rows.has(id)) rows.set(id,{ref:line.ref,sheet:'0',signed:'Missing',rate:'',parts:[]});
    const row=rows.get(id);
    for (const field of ['worker','site','date']) {
      if (row[field] && line[field] && key(row[field])!==key(line[field])) {
        throw Error('Conflicting '+field+' for '+line.ref+'. Check the references in both files.');
      }
      row[field] ||= line[field];
    }
    row.parts.push(line.hours);
    row.billed=String(row.parts.reduce((a,b)=>a+b,0)/100);
  }
  if (rows.size>limit) throw Error(tooMany);
  const merged=[...rows.values()];
  check(merged);
  return merged;
}

function cell(value) {
  const s=String(value??'');
  const safe=typeof value==='string' && /^[\s\uFEFF]*[=+@-]/.test(s) ? "'"+s : s;
  return '"'+safe.replaceAll('"','""')+'"';
}
export function reportCsv(report,job) {
  const fields=['Job','Ref','Worker','Date','Site','Signed','Sheet hours','Invoice hours','Rate GBP','Difference GBP','Review','Original invoice hours by line','Multiple lines reviewed','Note','Photo attached'];
  return '\uFEFF'+[fields,...report.results.map(r=>[
    job,r.ref,r.worker,r.date,r.site,r.signed,r.sheet/100,r.billed/100,
    r.rate===null?'':r.rate/100,r.diff===null?'':r.diff/100,r.flags.join(' / ')||'Matched',
    r.parts?.map(h=>h/100).join(' + '),r.parts?.length>1?(r.reviewed?'Yes':'No'):'',r.note,r.photo?'Yes':'No'
  ])].map(row=>row.map(cell).join(',')).join('\r\n');
}
