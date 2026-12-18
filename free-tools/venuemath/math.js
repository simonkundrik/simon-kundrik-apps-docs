// Monetary inputs and totals are in pence. Rates are in basis points.
export const maxGuests = 1000;
export const examples = [
  {name:'Rose Barn', base:180000, food:6000, drinks:2000, minGuests:50, minimum:400000, service:1000, extras:30000, capacity:130},
  {name:'Willow Hall', base:760000, included:80, food:6500, drinks:2000, extras:30000, capacity:180},
  {name:'Oak House', base:420000, food:3800, drinks:1200, minimum:300000, extras:20000, capacity:250}
];

const whole = new Intl.NumberFormat('en-GB', {style:'currency',currency:'GBP',maximumFractionDigits:0,minimumFractionDigits:0});
const fractional = new Intl.NumberFormat('en-GB', {style:'currency',currency:'GBP'});
export const money = pence => (pence % 100 ? fractional : whole).format(pence / 100);
const charge = (pence, rate) => Math.round(pence * rate / 10000);

export function quoteAt(quote, guests) {
  if (!Number.isInteger(guests) || guests < 1 || guests > maxGuests) throw RangeError('Invalid guest count');
  const {base=0, food=0, drinks=0, included=0, minGuests=0, minimum=0,
    extras=0, accommodation=0, service=0, vat=0, capacity=0, threshold=0, surcharge=0} = quote;
  const paidGuests = Math.max(0, Math.max(guests,minGuests) - included);
  const catering = food * paidGuests;
  const beverages = drinks * paidGuests;
  const topUp = Math.max(0, minimum - catering - beverages);
  const serviceFee = charge(catering + beverages + topUp, service);
  const roomFee = threshold && guests > threshold ? surcharge : 0;
  const subtotal = base + catering + beverages + topUp + accommodation + extras + roomFee + serviceFee;
  const tax = charge(subtotal, vat);
  const total = subtotal + tax;
  const withinCapacity = !capacity || guests <= capacity;
  // A blank extra rate is unknown until the venue confirms a zero charge.
  const missingRate = withinCapacity && included > 0 && paidGuests > 0 && !food && !drinks && quote.freeExtras !== true;
  return {available:withinCapacity && !missingRate, missingRate, total, perHead:Math.round(total/guests), paidGuests,
    breakdown:{'Hire or package':base,'Food':catering,'Drinks':beverages,'Minimum spend top-up':topUp,
      'Accommodation':accommodation,'Other costs':extras,'Guest threshold fee':roomFee,'Service charge':serviceFee,'VAT added':tax}};
}

export function compare(quotes, guests) {
  const results = quotes.map(q=>quoteAt(q,guests));
  const order = results.map((r,index)=>({...r,index})).filter(r=>r.available).sort((a,b)=>a.total-b.total);
  const winners = order.filter(r=>r.total === order[0].total).map(r=>r.index);
  return {results, winners, incomplete:results.some(r=>r.missingRate), eligible:order.length, saving:order.length > 1 ? order[1].total-order[0].total : 0};
}

// Enumerating whole guest counts preserves isolated ties and capacity cut-offs.
export function ranges(quotes, limit) {
  const bands = [];
  for (let n=1; n<=limit; n++) {
    const {winners,incomplete} = compare(quotes,n);
    const last = bands.at(-1);
    if (last && !!last.incomplete === incomplete && last.winners.join() === winners.join()) last.end=n;
    else bands.push(incomplete ? {start:n,end:n,winners,incomplete} : {start:n,end:n,winners});
  }
  return bands;
}
