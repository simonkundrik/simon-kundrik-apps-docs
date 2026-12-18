import test from 'node:test';
import assert from 'node:assert/strict';
import {parse, build, markdown, versionOrder, summaryText, groupEntries} from '../free-tools/upgradebrief/changelog.js';

const releases = parse([
  '# Changelog', 'Introduction', '## [Unreleased]', '### Removed', '- In progress',
  '## [2.0.0] - 2026-12-18', '### Breaking changes', '- Changed units',
  '## [1.10.0](https://example.org/release)', '### Fixed', '- Print margins',
  '~~~', '## 8.0', '- Ignore code', '~~~',
  '## [1.9.0]', '### Deprecated', '- Old layout',
  '## [1.8.0]', '### Added', '- Print button'
].join('\r\n'));

test('a history includes intermediate releases in numeric order and stops at the target', () => {
  assert.deepEqual(releases.versions,['1.8.0','1.9.0','1.10.0','2.0.0']);
  const result = build(releases,null,'1.8.0','1.10.0');
  assert.deepEqual(result.entries.map(e=>e.text),['Old layout','Print margins']);
  assert.deepEqual(groupEntries(result.entries).map(g=>g.kind),['Deprecated','Bug fixes']);
  assert.match(result.warnings.join(' '),/Unreleased.*Fenced code/);
});

test('two cumulative files use the newest heading in each file', () => {
  const report = build(releases,parse('# Release v1.9.0\n- Old layout\n## 1.8.0\n- Print button'));
  assert.equal(report.title,'v1.9.0 → v2.0.0');
  assert.deepEqual(report.entries.map(e=>e.text),['Print margins','Changed units']);
  assert.deepEqual(report.entries.filter(e=>e.action).map(e=>e.kind),['Breaking changes']);
});

test('linked Jira issues and their nested descriptions stay together in the checklist and export', () => {
  const notes = parse('# Release v2.4 (2026-12-18)\n## Breaking changes (1)\n- [TEST-22](https://example.org/TEST-22) New column names\n  - Update your spreadsheet mappings.');
  const report = build(notes,parse('# Release v1.2\n- Save a report'));
  const [item] = report.entries;
  assert.equal(report.entries.length,1);
  assert.equal(summaryText(item,true),'New column names — Update your spreadsheet mappings.');
  assert.match(report.warnings.join(' '),/intermediate releases/);
  const file = markdown(report,new Set([item]),true);
  assert.match(file,/1 change from/);
  assert.match(file,/- \[x\] v2\.4 · New column names/);
  assert.doesNotMatch(file,/TEST-22|example\.org/);
  assert.match(markdown(report,new Set(),false),/- \[ \] v2\.4 · TEST-22/);
});

test('plain text comparison ignores presentation, duplicate entries and omitted lines', () => {
  const before = parse('Added export\nOld option');
  const after = parse('- **Added**  export\n- Added filters\n- Added filters\n- Fixed layout');
  assert.deepEqual(build(after,before).entries.map(e=>e.kind),['New features','Bug fixes']);
  assert.deepEqual(build(before,before).entries,[]);
  assert.equal(build(parse('# v1.0\n- Edited'),parse('# v1.0\n- Original')).entries[0].text,'Edited');
});

test('classification prioritises risks over generic headings and preserves CVE references', () => {
  const notes = parse('Changes:\n- APP-5: BREAKING: New names\n- You must run setup\n- Removed old format\n- Deprecated forms\n- CVE-2026-1234 patched\n- feat(ui): Print reports\n- fix: Missing dates\n- Better contrast');
  assert.deepEqual(notes.entries.map(e=>e.kind),['Breaking changes','Required actions','Removed','Deprecated','Security','New features','Bug fixes','Other changes']);
  assert.equal(notes.entries.filter(e=>e.action).length,3);
  assert.equal(summaryText(notes.entries[4],true),'CVE-2026-1234 patched');
});

test('version ordering accounts for prereleases, patch numbers and equivalent versions', () => {
  assert.ok(versionOrder('1.2.0-rc.10','1.2.0-rc.2')>0);
  assert.ok(versionOrder('1.2.0-rc.1','1.2.0')<0);
  assert.equal(versionOrder('1.2','1.2.0'),0);
  assert.deepEqual(parse('Version 1.2.1:\n- Fix\n## v1.2.0-rc.1\n- Preview').versions,['1.2.0-rc.1','1.2.1']);
});

test('empty, malformed, oversized or reversed input cannot produce a misleading report', () => {
  for (const text of ['', '\0bad', 'a'.repeat(16001), 'x\n'.repeat(500001)]) assert.throws(()=>parse(text));
  assert.throws(()=>build(releases,null,'1.9.0','1.9.0'),/newer/);
  assert.throws(()=>build(releases,null,'1.0','2.0.0'),/newer/);
  assert.throws(()=>build(releases,parse('# v3.1\n- Newer')),/Swap/);
  assert.throws(()=>build(parse('# v2.1'),releases),/No target changes/);
});

test('exports escape HTML and Markdown from changelog entries', () => {
  const report = build(parse('- Added <b>label</b> and *option*'),parse('Earlier change'));
  assert.ok(markdown(report,new Set(),true).includes('Added \\<b\\>label\\</b\\> and \\*option\\*'));
});

test('module labels do not mask upgrade work or disappear from the brief', () => {
  const notes = parse('### Changed\n- [Imports] Removed legacy CSV support.\n- [Billing] BREAKING: Switch to invoice v2.\n- APP-42 [Sales] Run setup\n- [Orders] APP-19 Replace imported mappings\n- [Breaking changes] Move to UTC');
  assert.deepEqual(notes.entries.map(e=>e.kind),['Removed','Breaking changes','Required actions','Required actions','Breaking changes']);
  assert.ok(notes.entries.every(e=>e.action));
  assert.equal(summaryText(notes.entries[2],true),'[Sales] Run setup');
  assert.match(markdown(build(notes,parse('Previous')),new Set(),true),/\\\[Imports\\\] Removed legacy CSV/);
});

test('corrections in Fixed avoid false removals while upgrade warnings remain actionable', () => {
  const notes = parse('### Fixed\n- Removed duplicate rows in exports.\n- [Reports] Removed extra whitespace from printed reports.\n- BREAKING: Format changed\n- Removed legacy CSV support\n- You must run setup\n### Removed\n- Obsolete API');
  assert.deepEqual(notes.entries.map(e=>e.kind),['Bug fixes','Bug fixes','Breaking changes','Removed','Required actions','Removed']);
  assert.equal(notes.entries.filter(e=>e.action).length,4);
});
