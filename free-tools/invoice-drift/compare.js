// Parse one record at a time so large comment fields need not remain in memory.
export function readRows(source, consume) {
  const text = source.replace(/^\uFEFF/, '');
  if (!text || /[\u0000\uFFFD]/.test(text)) throw Error('Choose a non-empty UTF-8 CSV file.');
  let separator;
  let field = '', row = [], quoted = false, closed = false, line = 1;
  for (let i = 0; i <= text.length; i++) {
    const c = text[i] ?? '\n';
    // Pick the first separator outside the quoted header fields.
    if (!separator && !quoted && ',;\t'.includes(c)) separator = c;
    if (field.length > 100000) throw Error('A field is too long in record ' + line + '. Remove long comments or check the file format.');
    if (quoted) {
      if (c !== '"') field += c;
      else if (text[i + 1] === '"') { field += '"'; i++; }
      else { quoted = false; closed = true; }
    } else if (c === separator || c === '\n' || c === '\r') {
      row.push(field.trim());
      if (row.length > 250) throw Error('Use a ledger with 250 columns or fewer.');
      field = '';
      closed = false;
      if (c !== separator) {
        if (row.length > 1 || row[0]) consume(row, line);
        row = [];
        if (c === '\r' && text[i + 1] === '\n') i++;
        line++;
      }
    } else if (c === '"' && !field && !closed) quoted = true;
    else if (closed || c === '"') throw Error('Check quotation marks in record ' + line + '.');
    else field += c;
  }
  if (quoted) throw Error('Unclosed quotation mark in record ' + line + '.');
}

const groups = {
  Client: ['client', 'customer', 'clientname'],
  Project: ['projectkey', 'project'],
  Issue: ['issuekey', 'issue', 'ticket', 'ticketkey'],
  Author: ['author', 'contributor', 'employee', 'user'],
  Date: ['date', 'workdate', 'worklogdate'],
  'Worklog ID': ['worklogid']
};

function hoursToSeconds(raw) {
  // Up to eight fractional digits. Keep the numerator small by splitting off whole hours.
  const [whole, fraction = ''] = raw.split(/[.,]/);
  const scale = 10 ** fraction.length;
  return Number(whole) * 3600 + Math.floor((Number(fraction) * 3600 + scale / 2) / scale);
}

export function parseLedger(source) {
  let fields, width, seconds, hours, count = 0, total = 0;
  const entries = new Map();
  readRows(source, (row, line) => {
    if (!fields) {
      width = row.length;
      const names = row.map(s => s.toLowerCase().replace(/[\s_-]/g, ''));
      const column = aliases => {
        const matches = names.flatMap((n, i) => aliases.includes(n) ? [i] : []);
        if (matches.length > 1) throw Error('Keep just one column for ' + aliases[0] + '.');
        return matches[0];
      };
      seconds = column(['timespentseconds', 'seconds']);
      hours = column(['hours', 'decimalhours', 'timespenthours']);
      if (seconds == null && hours == null) throw Error('Add an hours or timeSpentSeconds column. Use Ledger CSV for Jira.');
      fields = Object.entries(groups).map(([name, aliases]) => [name, column(aliases)]).filter(([, i]) => i != null);
      if (!fields.length) throw Error('Add a client, project, issue, author, date or worklog ID column.');
      return;
    }
    if (row.length !== width) throw Error('Record ' + line + ' has ' + row.length + ' columns. Expected ' + width + '.');
    const dims = fields.map(([, i]) => row[i]);
    if (!dims.some(Boolean)) throw Error('Missing group details in record ' + line + '.');
    const raw = row[seconds ?? hours];
    const valid = seconds != null ? /^\d+$/.test(raw) : /^(?:\d+(?:[.,]\d{1,8})?|[.,]\d{1,8})$/.test(raw);
    const duration = seconds != null ? Number(raw) : hoursToSeconds(raw);
    if (!valid || !Number.isSafeInteger(duration) || duration > 3600000000) {
      throw Error('Check ' + (seconds != null ? 'whole seconds' : 'decimal hours') + ' in record ' + line + '. Use a non-negative number without thousands separators.');
    }
    const key = JSON.stringify(dims);
    entries.set(key, (entries.get(key) || 0) + duration);
    total += duration;
    if (++count > 50000 || total > 36000000000) throw Error('Split the export into smaller billing periods (up to 50,000 rows and 10 million hours).');
  });
  if (!count) throw Error('Include at least one worklog below the header.');
  return { entries, count, total, fields: fields.map(([name]) => name) };
}

export function compare(billed, current) {
  if (billed.fields.join() !== current.fields.join()) {
    throw Error('Use the same grouping columns in both files. Billed has ' + billed.fields.join(', ') + '. Current has ' + current.fields.join(', ') + '.');
  }
  const changes = [];
  let added = 0, reduced = 0, shared = 0;
  for (const key of new Set([...billed.entries.keys(), ...current.entries.keys()])) {
    const before = billed.entries.get(key) ?? 0;
    const after = current.entries.get(key) ?? 0;
    if (billed.entries.has(key) && current.entries.has(key)) shared++;
    const delta = after - before;
    if (!delta) continue;
    if (delta > 0) added += delta;
    else reduced -= delta;
    changes.push({ labels: JSON.parse(key), before, after, delta });
  }
  changes.sort((a,b) => Math.abs(b.delta) - Math.abs(a.delta));
  return { fields: billed.fields, changes, shared, added, reduced, net: added - reduced };
}

// Round each estimate independently to the nearest minor unit, symmetrically.
export function estimate(seconds, rateInCents) {
  return Math.sign(seconds) * Math.round(Math.abs(seconds) * rateInCents / 3600) / 100;
}

export function reportCsv(report, rate, currency) {
  function escape(value) {
    if (typeof value === 'number') return String(value);
    const safe = /^[\s\u0000-\u001f]*[=+@-]/.test(value) ? "'" + value : value;
    return '"' + safe.replaceAll('"', '""') + '"';
  }
  const rows = [[...report.fields, 'Billed seconds', 'Current seconds', 'Change seconds', 'Change hours',
    ...(rate ? ['Hourly rate (' + currency + ')', 'Estimated change (' + currency + ')'] : [])]];
  for (const {labels, before, after, delta} of report.changes) {
    rows.push([...labels, before, after, delta, Number((delta / 3600).toFixed(6)),
      ...(rate ? [rate / 100, estimate(delta, rate)] : [])]);
  }
  return '\uFEFF' + rows.map(row => row.map(escape).join(',')).join('\r\n');
}
