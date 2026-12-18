// Parsing and comparison are local. Never render input as HTML.
export const limit = 1000000;
export const kinds = ['Breaking changes','Required actions','Removed','Deprecated','Security','New features','Bug fixes','Other changes'];
const versionPattern = /^(?:(?:release(?: notes)?(?: for)?|version):?\s+)?\[?v?(\d{1,9}\.\d{1,9}(?:\.\d{1,9})?(?:-[0-9a-z]+(?:[.-][0-9a-z]+)*)?)(?:\+[\w.-]+)?\]?(?:$|:|\s+(?:[-–—:|]|\(|\d{4}-))/i;
const issuePrefix = /^[A-Z][A-Z0-9_]*-\d+(?:\s*[:–-])?\s+/;

export function versionOrder(a,b) {
  const parts = s => s.split('-',1)[0].split('.').map(Number);
  const x = parts(a), y = parts(b);
  for (let i=0; i<3; i++) {
    const diff = (x[i] || 0) - (y[i] || 0);
    if (diff) return diff;
  }
  const pre = s => s.includes('-') ? s.slice(s.indexOf('-')+1).split('.') : [];
  const p = pre(a), q = pre(b);
  if (!p.length || !q.length) return q.length - p.length;
  for (let i=0; i<Math.min(p.length,q.length); i++) {
    if (p[i] === q[i]) continue;
    const numA = /^\d+$/.test(p[i]), numB = /^\d+$/.test(q[i]);
    if (numA && numB) return Number(p[i])-Number(q[i]);
    if (numA !== numB) return numA ? -1 : 1;
    return p[i] < q[i] ? -1 : 1;
  }
  return p.length - q.length;
}

function classify(section, text) {
  const heading = section.toLowerCase();
  // Ignore a leading module for classification only. Keep semantic tags
  // and the original entry intact for display, matching and export.
  const line = text.replace(issuePrefix, '')
    .replace(/^\[(?!breaking\b|security\]|fix\]|feature\]|action required\])[^\]]{1,80}\]\s*/i, '')
    .replace(issuePrefix, '').toLowerCase();
  if (/breaking change|^breaking\b|incompatible change/.test(heading) ||
      /^(?:\[?breaking\b|[\w-]+(?:\([^)]*\))?!:)|\bbreaking changes?:/.test(line)) return kinds[0];
  if (/migration|action required|required actions?|upgrade (?:steps|instructions)|manual steps/.test(heading) ||
      /\b(?:must (?:now )?(?:run|change|set|update|install|upgrade|migrate|remove|enable|disable|restart|switch|replace|rebuild|back up)|action required|requires manual|before upgrading)\b|^(?:run|migrate|replace|update your|upgrade to|restart) /i.test(line)) return kinds[1];
  if (/^remov|^delet/.test(heading) || /^(?:dropped support|no longer support|(?:removed?|deleted?) .*\bsupport\b)/.test(line)) return kinds[2];
  if (/^(?:removed?|deleted?)\b/.test(line)) {
    return /^(?:fixed|fixes|bug fixes|defects?)\b/.test(heading) ? kinds[6] : kinds[2];
  }
  if (/deprecat/.test(heading) || /\bdeprecated?\b/.test(line)) return kinds[3];
  if (/security/.test(heading) || /^(?:security|cve-\d+)|\bcve-\d+/.test(line)) return kinds[4];
  if (/^add|feature|^stories/.test(heading) || /^(?:add(?:ed|s)?\b|feat(?:\([^)]*\))?:|new feature\b)/.test(line)) return kinds[5];
  if (/fix|^bug|defect/.test(heading) || /^(?:fix(?:ed|es)?\b|resolved\b|corrected\b)/.test(line)) return kinds[6];
  return kinds[7];
}

function visible(line) {
  return line.replace(/\[([^\]\n]+)\]\([^)\n]+\)/g,'$1')
    .replace(/\*\*([^*\n]+)\*\*/g,'$1').replace(/\s+/g,' ').trim();
}
const sectionPattern = /^(?:added|changed|fixed|removed|deprecated|security(?: & compliance)?|breaking(?: changes?)?|new features?|features?|bug fixes|fixes|improvements|other changes|migration(?: steps)?|required actions?|action required|upgrade steps|notes|changes|all changes)(?:\s+\(\d+\))?:?$/i;

export function parse(source) {
  if (!source.trim() || source.length > limit || /[\u0000\uFFFD]/.test(source)) {
    throw Error('Use a non-empty UTF-8 Markdown or text file up to 1 MB.');
  }
  const lines = source.replace(/^\uFEFF/,'').split(/\r\n?|\n/);
  const versions = new Set(), entries = [];
  let version = '', section = '', skip = false, fence = '', last, pendingBlank = true;
  let unreleased = false, code = false;
  for (const raw of lines) {
    if (raw.length > 16000) throw Error('A line is too long. Try a plain-text changelog with one entry per line.');
    const line = raw.trim();
    if (/^(?:\x60{3}|~{3})/.test(line)) {
      const mark = line.slice(0,3);
      if (!fence || fence === mark) fence = fence ? '' : mark;
      code = true;
      last = null;
      continue;
    }
    if (fence) continue;
    if (!line) { pendingBlank = true; continue; }
    if (/^(?:[-=*_]{3,}|\[[^\]]+\]:\s+.*|<!--.*-->)$/.test(line)) continue;
    const heading = /^#{1,6}\s+/.test(line);
    const title = visible(line.replace(/^#{1,6}\s+/, '').replace(/\s+#+$/, ''));
    if (/^\[?unreleased\]?(?:\s|$)/i.test(title)) {
      unreleased = skip = true;
      last = null;
      continue;
    }
    const v = title.match(versionPattern)?.[1];
    if (v) {
      versions.add(v);
      if (versions.size > 2000) throw Error('Compare a smaller release range of up to 2,000 versions.');
      version = v;
      skip = false;
      last = null;
      section = '';
      continue;
    }
    if (skip) continue;
    if (heading || sectionPattern.test(title) || /^(?:changelog|release notes|change log)$/i.test(title)) {
      section = title.replace(/\s+\(\d+\)$/, '').replace(/:$/, '');
      last = null;
      continue;
    }
    const bullet = raw.match(/^(\s*)(?:[-+*•]|\d+[.)])\s+(?:\[[ xX]\]\s+)?/);
    const text = visible(raw.slice(bullet?.[0].length || 0));
    if (!text) continue;
    const indent = raw.length - raw.trimStart().length;
    if (last && ((indent > last.indent && (bullet || !pendingBlank)) || (last.bullet && !bullet && !pendingBlank))) {
      last.text += (bullet ? ' — ' : ' ') + text;
    } else {
      last = {version, section, text, indent, bullet:!!bullet};
      entries.push(last);
      if (entries.length > 15000) throw Error('Use a smaller file with up to 15,000 entries.');
    }
    pendingBlank = false;
  }
  for (const e of entries) {
    e.kind = classify(e.section,e.text);
    e.action = kinds.slice(0,3).includes(e.kind);
  }
  return {entries, versions:[...versions].sort(versionOrder), unreleased, code};
}

// Match exact wording after presentation-only Markdown and whitespace cleanup.
// An entry disappearing from a document does not prove a product feature was removed.
export function build(target, current = null, start = '', end = '') {
  const history = !current;
  const warnings = [];
  if (history) {
    if (!target.versions.includes(start) || !target.versions.includes(end) || versionOrder(start,end) >= 0) {
      throw Error('Choose a target version newer than the installed version.');
    }
  } else {
    start = current.versions.at(-1) || '';
    end = target.versions.at(-1) || '';
    if (start && end && versionOrder(start,end)>0) throw Error('The current version is newer than the target. Swap the files to compare an upgrade.');
    if (!current.entries.length && !start) throw Error('No entries or current version found. Include release notes or a version heading.');
  }
  if (!target.entries.length) throw Error('No target changes found. Add notes under release headings or use one change per line.');
  const versioned = start && end && versionOrder(start,end)<0;
  const seen = new Set();
  const old = new Set(current?.entries.map(e=>e.text));
  const entries = [];
  for (const e of target.entries) {
    if (versioned && (!e.version || versionOrder(e.version,start)<=0 || versionOrder(e.version,end)>0)) continue;
    if (!versioned && old.has(e.text)) continue;
    const key = JSON.stringify([e.version,e.section,e.text]);
    if (seen.has(key)) continue;
    seen.add(key);
    entries.push(e);
  }
  if (versioned) {
    entries.sort((a,b)=>versionOrder(a.version,b.version));
    if (target.entries.some(e=>!e.version)) warnings.push('Text before the first release heading was left out.');
    if (!history && !target.versions.some(v=>versionOrder(v,start)===0)) {
      warnings.push('The target file does not include the starting release. Check that you supplied all intermediate releases.');
    }
    if (target.versions.some(v=>v.includes('-') && versionOrder(v,start)>0 && versionOrder(v,end)<=0)) warnings.push('This range includes prerelease notes.');
  } else {
    warnings.push('Compared entry text. New or edited lines are included. Missing lines do not imply removed features.');
  }
  if (target.unreleased || current?.unreleased) warnings.push('Unreleased sections were skipped.');
  if (target.code || current?.code) warnings.push('Fenced code was skipped. Check the original for commands.');
  const title = versioned ? 'v' + start + ' → v' + end : (start && start===end ? 'Revisions to v' + start : 'Current → Target');
  return {title, warnings, entries};
}

export function summaryText(entry,hideKeys) {
  const trimmed = entry.text.replace(issuePrefix,'');
  return hideKeys && trimmed ? trimmed : entry.text;
}
export function groupEntries(entries) {
  return kinds.map(kind=>({kind,items:entries.filter(e=>e.kind===kind)})).filter(g=>g.items.length);
}
function escapeMarkdown(text) {
  return text.replace(/[\\\x60*_\[\]<>#|~!]/g,'\\$&');
}
export function markdown(report, done, hideKeys) {
  const count = report.entries.length;
  const lines = ['# Upgrade brief · ' + report.title,'',count + (count === 1 ? ' change' : ' changes') + ' from the supplied release notes.',''];
  const actions = report.entries.filter(e=>e.action);
  const label = e => (e.version ? 'v' + e.version + ' · ' : '') + escapeMarkdown(summaryText(e,hideKeys));
  if (report.warnings.length) lines.push(...report.warnings.map(w=>'> ' + w),'');
  if (actions.length) lines.push('## Upgrade checklist','',...actions.map(e=>'- [' + (done.has(e)?'x':' ') + '] ' + label(e)),'');
  for (const {kind,items} of groupEntries(report.entries)) {
    lines.push('## ' + kind + ' (' + items.length + ')','',...items.map(e=>'- ' + label(e)),'');
  }
  lines.push('Review the original notes for additional migration steps. Categories are inferred from headings and wording.');
  return lines.join('\n') + '\n';
}
