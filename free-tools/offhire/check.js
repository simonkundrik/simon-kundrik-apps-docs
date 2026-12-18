// Use whole UTC days and integer pence. Round pro-rata rates once per line.
export const plans = {
  daily: 'Per calendar day',
  weekday: 'Per weekday (Mon to Fri)',
  weekly: 'Per week, pro rata over 7 days',
  started: 'Per started week (7 days)'
};
export const maxLines = 30;
const formatter = new Intl.NumberFormat('en-GB', {style:'currency', currency:'GBP'});
export const money = pence => formatter.format(pence / 100);
const dates = new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
const dayMs = 86400000;
export const dateLabel = date => dates.format(new Date(date + 'T00:00:00Z'));

function invalid(field,message) {
  throw Object.assign(new Error(message),{field});
}

function day(value,field) {
  if (!/^[1-9]\d{3}-\d\d-\d\d$/.test(value)) invalid(field,'Enter a complete date.');
  const time = Date.parse(value + 'T00:00:00Z');
  if (!Number.isFinite(time) || new Date(time).toISOString().slice(0,10) !== value) {
    invalid(field,'Enter a valid date.');
  }
  return time / dayMs;
}

function pence(input,field) {
  const value = String(input).trim().replace(/^£\s*/, '');
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(value)) {
    invalid(field,'Enter an amount in pounds with up to two decimal places.');
  }
  const [pounds, pennies=''] = value.replaceAll(',','').split('.');
  const amount = Number(pounds)*100 + Number(pennies.padEnd(2,'0'));
  if (field === 'rate' && (amount < 1 || amount > 9999999)) invalid(field,'Enter a rate from £0.01 to £99,999.99.');
  if (amount > 99999999999) invalid(field,'Enter a line amount below £1 billion.');
  return amount;
}

function cost(start,end,plan,rate,quantity) {
  const span = Math.max(0,end-start+1);
  let days = span;
  if (plan === 'weekday') {
    days = Math.floor(span/7)*5;
    const first = new Date(start * dayMs).getUTCDay();
    for (let i=0; i<span%7; i++) {
      const dow = (first+i)%7;
      if (dow !== 0 && dow !== 6) days++;
    }
  }
  const units = plan === 'started' ? Math.ceil(days/7) : days;
  const divisor = plan === 'weekly' ? 7 : 1;
  const total = Math.round(units*rate*quantity/divisor);
  const unit = plan === 'started' ? 'started week' : plan === 'weekday' ? 'weekday' : 'day';
  const formula = units + ' ' + unit + (units===1?'':'s') + ' × ' + money(rate) +
    (divisor===7?' ÷ 7':'') + ' × ' + quantity + ' = ' + money(total);
  return {days,units,total,formula};
}

export function checkLine(input) {
  const name = input.name.trim();
  if (!name) invalid('name','Enter the equipment name or plant number.');
  if (!/^[1-9]\d{0,2}$/.test(input.quantity)) invalid('quantity','Enter a whole quantity from 1 to 999.');
  const quantity = Number(input.quantity);
  if (!Object.hasOwn(plans,input.plan)) invalid('plan','Choose a rate basis.');
  const rate = pence(input.rate,'rate');
  const start = day(input.from,'from'), through = day(input.through,'through');
  if (through < start) invalid('through','The billed period must end on or after its first day.');
  if (through-start >= 3653) invalid('through','Check a billing period of 10 years or less.');
  const last = day(input.last,'last');
  if (input.collected) day(input.collected,'collected');
  const actual = pence(input.actual,'actual');
  // A periodic invoice can cover just part of a hire or sit entirely after off-hire.
  const agreed = cost(start,Math.min(through,last),input.plan,rate,quantity);
  const billed = cost(start,through,input.plan,rate,quantity);
  const late = Math.max(0,through-Math.max(start,last+1)+1);
  const difference = actual-agreed.total;
  return {...input,name,quantity,rate,actual,agreed,billed,late,difference,
    dateEffect:billed.total-agreed.total, other:actual-billed.total,
    review:late > 0 || difference !== 0};
}

export function summarise(lines) {
  if (!lines.length || lines.length>maxLines) throw Error('Include 1 to 30 lines from one invoice.');
  const sum = fn => lines.reduce((amount,line)=>amount+fn(line),0);
  return {lines,actual:sum(l=>l.actual),expected:sum(l=>l.agreed.total),
    above:sum(l=>Math.max(0,l.difference)),below:sum(l=>Math.max(0,-l.difference)),
    flagged:lines.filter(l=>l.review).length};
}

export function period(line) {
  return dateLabel(line.from)+' to '+dateLabel(line.through)+' · Last chargeable day '+dateLabel(line.last);
}

export function finding(line) {
  const parts = [];
  if (line.late && !line.difference) {
    return 'The billed dates extend past the agreed end, but the amount matches the expected hire. Check the dates only.';
  }
  if (line.late) {
    parts.push('The invoice includes '+line.late+' calendar day'+(line.late===1?'':'s')+
      ' after the agreed end. '+(line.dateEffect ? 'At the agreed rate, those dates add '+money(line.dateEffect)+'.' :
      'Those dates add no cost on this rate basis.'));
  }
  if (line.other) parts.push('The line amount is '+money(Math.abs(line.other))+
    (line.other>0?' above':' below')+' the agreed rate calculation for the full billed period ('+money(line.billed.total)+').');
  return parts.join(' ') || 'The amount and dates match the terms entered.';
}

export function draft(report,invoice,supplier) {
  const query = report.lines.filter(l=>l.review);
  if (!query.length) return '';
  const text = ['Subject: Hire charge query'+(invoice?' for invoice '+invoice:''),'',
    'Hello'+(supplier?' '+supplier:'')+',','',
    'Could you check the following hire charges'+(invoice?' on invoice '+invoice:'')+' against your records? All figures exclude VAT and extras.',''];
  for (const line of query) {
    text.push(line.name+' × '+line.quantity+(line.reference?' · Off-hire reference '+line.reference:''),
      period(line)+(line.collected?' · Collected '+dateLabel(line.collected):''),
      plans[line.plan]+' · '+money(line.rate)+' per unit',
      'Invoiced '+money(line.actual)+' · Expected '+money(line.agreed.total),
      finding(line),'');
  }
  text.push('Please confirm how you calculated these charges and whether any adjustment is due.','',
    'Many thanks');
  return text.join('\n');
}
