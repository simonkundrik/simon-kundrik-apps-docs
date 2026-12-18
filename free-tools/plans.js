// Public proposals only. Previews and registration requests never read tool data.
export const inbox = 'support@kundrikapps.co.uk';

export const plans = {
  'invoice-drift': {
    name: 'Invoice Drift Pro', price: '£19', period: 'per month',
    free: 'Compare worklog CSVs, estimate differences and export the results.',
    benefit: 'Catch edits to Jira worklogs after an invoice goes out.',
    previews: [
      ['Jira sync', 'Recheck a billed period automatically against Jira.', 'March billing run', '120 h billed', '128 h now', '8 h to review'],
      ['Billing history', 'Keep a record of what was invoiced for each client.', 'Oak Studio · April', 'First invoice · 40 h', 'Correction · 3 h', '43 h billed'],
      ['Change alerts', 'Get a heads-up when someone changes billed time.', 'Late worklog · APP-18', 'Added on 6 May', '2 h at £85 per hour', '£170 to review']
    ]
  },
  sendsafe: {
    name: 'SendSafe Pro', price: '£19', period: 'per month',
    free: 'Check up to five Shopify products, review sizes and offers, and export a CSV.',
    benefit: 'Recheck up to 100 products just before a campaign goes out.',
    previews: [
      ['Larger campaigns', 'Check a whole collection in one run.', 'Summer collection', '64 products checked', '61 available', '3 sold out'],
      ['Scheduled checks', 'Set a final catalogue check before the send time.', 'Friday newsletter', 'Scheduled send · 10 am', 'Recheck · 9.30 am', '30 min to make changes'],
      ['Stock alerts', 'See which featured sizes changed since your first check.', 'Linen shirt · Navy', 'Size M still available', 'Size L sold out', 'Review the featured sizes']
    ]
  },
  offhire: {
    name: 'OffHire Pro', price: '£29', period: 'per month',
    free: 'Check up to 30 lines on one invoice, download a report and draft a supplier query.',
    benefit: 'Follow each hire from the original invoice to the final credit.',
    previews: [
      ['PDF import', 'Extract hire lines from a PDF and check the figures before comparing.', 'Invoice INV-1042', '12 lines found', '11 rates matched', '1 rate needs a check'],
      ['Hire tracker', 'Keep off-hire references and dates together across invoices.', 'Mini digger · OH-238', 'Agreed end · 8 Dec', 'Billed through · 11 Dec', '3 extra days to review'],
      ['Credit tracker', 'Match promised credits to later statements.', 'Credit note · CN-21', 'Agreed credit · £255', 'Received · £170', '£85 outstanding']
    ]
  },
  pitchradar: {
    name: 'PitchRadar Pro', price: '£4.99', period: 'per month',
    free: 'Browse UK markets, export a shortlist and work out your stall profit.',
    benefit: 'Get notified about pitches that match what you sell and where you trade.',
    previews: [
      ['Market alerts', 'Save your area, product category and maximum fee.', 'Saturday makers’ fair', 'Ceramics · 8 miles away', 'Pitch fee · £30', 'Within your £35 limit'],
      ['Cancellations', 'Hear when an organiser advertises a reopened pitch.', 'Riverside craft market', 'Saturday · Jewellery', 'Cancellation advertised', 'Check with the organiser'],
      ['Applications', 'Keep upcoming deadlines and replies in one place.', 'Summer applications', '3 awaiting replies', '2 confirmed', 'Next deadline · 12 June']
    ]
  },
  venuemath: {
    name: 'VenueMath Wedding Decision Pack', price: '£9.99', period: 'one-off',
    free: 'Compare three wedding venues, explore guest counts and see an itemised breakdown.',
    benefit: 'Take a printable comparison, viewing questions and a payment plan to your next venue visit.',
    previews: [
      ['Comparison PDF', 'Compare more than three quotes in a printable report.', 'Shortlist · 80 guests', 'The Barn · £9,600', 'Orchard Hall · £9,250', '£350 difference'],
      ['Viewing questions', 'Get questions based on the fees in your quotes.', 'Minimum spend', 'Quoted minimum · £6,000', 'Planned catering · £5,500', 'Can drinks cover the £500 gap?'],
      ['Payment planner', 'Track deposits, due dates and the balance left to pay.', 'Orchard Hall · £9,250', 'Deposit paid · £1,250', 'Balance due · 15 May', '£8,000 remaining']
    ]
  },
  upgradebrief: {
    name: 'UpgradeBrief Pro', price: '£15', period: 'per month',
    free: 'Compare changelogs, select a version range and export a Markdown checklist.',
    benefit: 'Prepare a branded upgrade report for each customer from your release history.',
    previews: [
      ['Customer reports', 'Tailor the brief to the modules a customer uses.', 'Oak Studio · v1.4 → v2.0', 'Reporting · 6 changes', 'Exports · 2 changes', '1 migration step'],
      ['Jira import', 'Build a draft directly from released Jira versions.', 'Project APP', '4 releases selected', '28 issues imported', '3 internal issues excluded'],
      ['Release tracking', 'Flag customers who may need a new upgrade brief.', 'Version 2.1 released', '5 customers on v1.8', '2 customers on v2.0', '7 briefs ready for review']
    ]
  }
};

// Only fixed catalogue values can be included in a mailto URL.
export function registration(slug, choice = '') {
  const plan = plans[slug];
  const feature = plan.previews.find(([label]) => label === choice)?.[0];
  const subject = '[Early access] ' + plan.name;
  const body = [
    'Hello Kundrik Apps,', '',
    'Please register my sending address for early access to ' + plan.name + ' and email me when it is ready to try.',
    ...(feature ? ['I am most interested in ' + feature + '.'] : []),
    '', 'Thank you'
  ].join('\r\n');
  const href = 'mailto:' + inbox + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  return {subject,body,href};
}
