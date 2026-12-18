import {categories, reviewed} from './markets.js?v=11';

export const days = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
export const money = p => (p < 0 ? '−' : '') + '£' + (Math.abs(p)/100).toLocaleString('en-GB',{minimumFractionDigits:p % 100 ? 2 : 0, maximumFractionDigits:2});
export function schedule(rate) {
  if (!rate.days) return 'Ask for dates';
  if (rate.days.length === 7) return 'Every day';
  return [...rate.days].map(d => days[d-1].slice(0,3)).join(', ');
}

const plain = text => text.toLowerCase().replace(/[’']/g,'').trim();
export function validBudget(value) {
  return value === '' || (/^(?:\d+|\d*\.\d{1,2})$/.test(value) && Number.isFinite(Number(value)));
}
export function filterMarkets(markets, {query='',region='',type='',day='',budget='',sort=''} = {}) {
  if (!validBudget(budget)) return [];
  const maxPence = budget === '' ? null : Math.round(Number(budget)*100);
  const results = [];
  for (const market of markets) {
    if (region && region !== market.region) continue;
    const search = plain([market.town,market.name,market.region].join(' '));
    if (!plain(query).split(/\s+/).every(word => search.includes(word))) continue;
    const rates = [];
    for (const rate of market.rates) {
      if (type && !rate.types.includes(type)) continue;
      if (maxPence !== null && (rate.pence == null || rate.pence > maxPence)) continue;
      const matching = [...rate.days].filter(d => !day || day.includes(d)).join('');
      if (day && !matching) continue;
      rates.push({...rate,days:matching});
    }
    if (!rates.length) continue;
    rates.sort((a,b) => (a.pence ?? Infinity) - (b.pence ?? Infinity));
    results.push({...market,rates,types:[...new Set(rates.flatMap(rate=>rate.types))]});
  }
  if (sort === 'price') results.sort((a,b)=>(a.rates[0].pence ?? Infinity)-(b.rates[0].pence ?? Infinity));
  if (sort === 'town') results.sort((a,b)=>a.town.localeCompare(b.town,'en-GB') || a.name.localeCompare(b.name,'en-GB'));
  return results;
}

// Money is in integer pence. Negative contributions cannot recover fixed costs.
export function estimate({fee,travel,other,price,cost,units}) {
  const fixed = fee + travel + other;
  const margin = price - cost;
  return {fixed, margin, sales:margin > 0 ? Math.ceil(fixed / margin) : null,
    revenue:units * price, profit:units * margin - fixed};
}

export function csv(results) {
  const rows = [['Market','Town','Region','Products','Trading days','Fee GBP','Starting price','Notes','Trader page','Additional information','Reviewed']];
  for (const market of results) {
    for (const rate of market.rates) {
      rows.push([market.name,market.town,market.region,rate.types.map(k=>categories[k]).join(', '),
        schedule(rate),rate.pence == null ? '' : (rate.pence / 100).toFixed(2),
        market.from ? 'Yes' : '',market.note,market.url,market.extra || '',reviewed]);
    }
  }
  return '\uFEFF' + rows.map(row=>row.map(s=>'"' + s.replaceAll('"','""') + '"').join(',')).join('\r\n');
}
