import {limit, parse, build, markdown, groupEntries, summaryText} from './changelog.js?v=1.1';

const get = id => document.getElementById(id);
function el(tag, text, cls) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
function message(id,text='') {
  get(id).textContent = text;
  get(id).hidden = !text;
}

const oldNotes = '## [1.0.0] - 2026-06-01\n### Added\n- Export reports as CSV.';
const newNotes = `## [2.0.0] - 2026-12-01
### Breaking changes
- [APP-52](https://example.org/APP-52) Report dates now use ISO format.
### Required actions
- Update your saved import templates before upgrading.
### Removed
- Legacy spreadsheet exporter.
### Added
- Schedule reports by team.

## [1.5.0] - 2026-09-01
### Deprecated
- Classic report layouts.
### Fixed
- **APP-41** Keep currency symbols when printing.
- Preserve filters when returning to a report.

## [1.1.0] - 2026-07-01
### Added
- Download multiple reports together.
- Filter reports by owner.

${oldNotes}`;

let single = false, report, groups, shown, sample = false;
const done = new Set(), pending = new Set(), generation = {current:0,target:0};
function clearReport() {
  report = null;
  groups = [];
  done.clear();
  get('results').hidden = true;
  for (const id of ['stats','checklist','groups']) get(id).replaceChildren();
  for (const id of ['error','feedback','warning']) message(id);
  get('title').textContent = 'Upgrade brief';
}

function versions() {
  const start = get('start'), end = get('end');
  const prev = [start.value,end.value];
  start.replaceChildren();
  end.replaceChildren();
  if (!single) return;
  let names = [];
  try {
    if (get('target').value.trim()) names = parse(get('target').value).versions;
  } catch (e) { message('error',e.message); }
  for (const select of [start,end]) {
    select.disabled = names.length < 2;
    if (select.disabled) select.add(new Option('Need two versions',''));
    else for (const name of names) select.add(new Option('v'+name,name));
  }
  if (names.length >= 2) {
    start.value = names.includes(prev[0]) ? prev[0] : names[0];
    end.value = names.includes(prev[1]) ? prev[1] : names.at(-1);
  }
}
function mode(next) {
  if (single === next) return;
  clearReport();
  single = next;
  get('current-box').hidden = single;
  get('range').hidden = !single;
  get('inputs').classList.toggle('one',single);
  get('single').setAttribute('aria-pressed',String(single));
  get('two').setAttribute('aria-pressed',String(!single));
  get('target-label').replaceChildren(el('b',single?'01':'02'),document.createTextNode(single?' Release history':' Target release'));
  get('target-note').textContent = single ? 'Include both versions and every release in between' : 'Include any releases you skipped';
  versions();
}
get('single').onclick = ()=>mode(true);
get('two').onclick = ()=>mode(false);
for (const id of ['start','end']) get(id).onchange = clearReport;

function invalidate(id) {
  generation[id]++;
  pending.delete(id);
  get('compare').disabled = !!pending.size;
  get('label-'+id).textContent = 'or drop it here';
  clearReport();
}
function clearSources() {
  sample = false;
  get('sample').hidden = false;
  for (const id of ['current','target']) {
    invalidate(id);
    get(id).value = '';
  }
  versions();
}
get('clear').onclick = ()=>{
  clearSources();
  get('hide').checked = true;
  mode(false);
  get('current').focus();
};
get('sample').onclick = ()=>{
  clearSources();
  sample = true;
  get('sample').hidden = true;
  get('current').value = oldNotes;
  get('target').value = newNotes;
  versions();
  get('checker').requestSubmit();
};

for (const id of ['current','target']) {
  const box = get(id+'-box'), field = get(id), picker = get('file-'+id);
  function changed() {
    sample = false;
    get('sample').hidden = !!(get('current').value || get('target').value);
    invalidate(id);
    if (single) versions();
  }
  async function load(files) {
    if (!files.length) return;
    const file = files[0], count = files.length;
    picker.value = '';
    clearReport();
    const token = ++generation[id];
    pending.add(id);
    get('sample').hidden = true;
    get('compare').disabled = true;
    try {
      if (count !== 1) throw Error('Choose one file per box.');
      if (file.size > limit) throw Error('Select a file no larger than 1 MB.');
      if (!/\.(md|markdown|txt)$/i.test(file.name)) throw Error('Use a Markdown (.md or .markdown) or .txt file.');
      const source = await file.text();
      if (generation[id] !== token) return;
      parse(source);
      if (sample) get(id === 'target' ? 'current' : 'target').value = '';
      field.value = source;
      changed();
      get('label-'+id).textContent = file.name;
    } catch (e) {
      if (generation[id] === token) message('error',e.message);
    } finally {
      if (generation[id] === token) pending.delete(id);
      get('compare').disabled = !!pending.size;
      get('sample').hidden = !!(pending.size || get('current').value || get('target').value);
    }
  }
  get('choose-'+id).onclick = ()=>picker.click();
  picker.onchange = ()=>load(picker.files);
  field.oninput = changed;
  box.ondragover = e=>{e.preventDefault();box.classList.add('over');};
  box.ondragleave = ()=>box.classList.remove('over');
  box.ondrop = e=>{
    box.classList.remove('over');
    if (e.dataTransfer.files.length) {
      e.preventDefault();
      load(e.dataTransfer.files);
    }
  };
}

function entryText(entry) {
  return (entry.version?'v'+entry.version+' · ':'') + summaryText(entry,get('hide').checked);
}
function showMore() {
  const next = Math.min(shown + 100, report.entries.length);
  while (shown < next) {
    const {kind,items} = groups[0];
    if (!groups[0].list) {
      groups[0].list = el('ul','');
      get('groups').append(el('h3',kind + ' (' + items.length + ')'),groups[0].list);
      groups[0].cursor = 0;
    }
    groups[0].list.append(el('li',entryText(items[groups[0].cursor++])));
    shown++;
    if (groups[0].cursor === items.length) groups.shift();
  }
  get('more').hidden = shown >= report.entries.length;
}
get('more').onclick = showMore;
function render() {
  const {title,entries,warnings} = report;
  const actions = entries.filter(e=>e.action);
  get('title').textContent = (sample?'Sample · ':'') + title;
  for (const id of ['stats','checklist','groups']) get(id).replaceChildren();
  for (const [label,n] of [['Changes',entries.length],['Checklist items',actions.length],['Deprecations',entries.filter(e=>e.kind==='Deprecated').length]]) {
    const box = el('div','');
    box.append(el('strong',String(n)),el('span',label));
    get('stats').append(box);
  }
  message('warning',warnings.join(' '));
  const list = get('checklist');
  if (actions.length) {
    const heading = el('h3','');
    const progress = ()=>{heading.textContent = 'Upgrade checklist · ' + done.size + ' of ' + actions.length + ' reviewed';};
    progress();
    list.append(heading);
    for (const action of actions) {
      const label = el('label','','tick');
      const input = el('input','');
      input.type = 'checkbox';
      input.checked = done.has(action);
      input.onchange = ()=>{
        if (input.checked) done.add(action);
        else done.delete(action);
        progress();
        message('feedback');
      };
      label.append(input,el('span',entryText(action)));
      list.append(label);
    }
  } else {
    list.append(el('p',entries.length?'No explicit breaking changes, removals or required actions detected.':'No new entries detected in the supplied notes.'));
  }
  groups = groupEntries(entries);
  shown = 0;
  showMore();
  get('results').hidden = false;
}
get('hide').onchange = ()=>{
  message('feedback');
  if (report) render();
};
function focusReport() {
  get('title').focus({preventScroll:true});
  get('results').scrollIntoView({block:'start'});
}
get('checker').onsubmit = e=>{
  e.preventDefault();
  if (pending.size) return;
  // Source, mode and range changes already invalidate the report. Reusing it
  // also preserves the entry identities tracked by the checklist and export.
  if (report) return focusReport();
  clearReport();
  try {
    if (!get('target').value.trim() || (!single && !get('current').value.trim())) {
      throw Error(single?'Paste a release history with two or more version headings.':'Add both changelogs or try the sample.');
    }
    const target = parse(get('target').value);
    if (single && target.versions.length < 2) {
      throw Error('Include at least two version headings, such as ## [1.0.0] and ## [2.0.0].');
    }
    report = build(target, single?null:parse(get('current').value),get('start').value,get('end').value);
    render();
    focusReport();
  } catch (err) { message('error',err.message); }
};

const output = ()=>markdown(report,done,get('hide').checked);
get('copy').onclick = async ()=>{
  try {
    await navigator.clipboard.writeText(output());
    message('feedback','Copied the full brief.');
  } catch { message('feedback','Clipboard unavailable. Download the Markdown file instead.'); }
};
get('download').onclick = ()=>{
  const a = el('a','');
  a.href = URL.createObjectURL(new Blob([output()],{type:'text/markdown;charset=utf-8'}));
  a.download = sample?'upgradebrief-sample.md':'upgradebrief.md';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
};
