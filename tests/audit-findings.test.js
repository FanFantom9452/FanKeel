'use strict';

// TODO audit-15: the audit remembers what its last run found, and the report
// opens with known, resolved and new (claude-cookbook-borrow.md:110).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const audit = require('../scripts/docs-audit.js');

const DAY1 = Date.parse('2026-11-25T00:00:00Z');
const DAY2 = Date.parse('2026-12-09T00:00:00Z');

test('findingId ignores line numbers, so a moved line is the same finding', () => {
  assert.equal(audit.findingId('docs/a.md:12'), audit.findingId('docs/a.md:40'));
  assert.notEqual(audit.findingId('docs/a.md:12'), audit.findingId('docs/b.md:12'));
  assert.match(audit.findingId('docs/a.md'), /^[0-9a-f]{8}$/);
});

test('parseFound reads finding lines and seen replies, and keeps two findings on one page apart', () => {
  const { found, seen } = audit.parseFound([
    '- docs/a.md:12 — names a flag that is gone',
    'docs/a.md:40 — a second claim on the same page',
    'seen 0123abcd fixed',
    '',
    'not a finding line',
  ].join('\n'));
  assert.equal(found.length, 2);
  assert.notEqual(found[0].id, found[1].id);
  assert.deepEqual(seen, { '0123abcd': 'fixed' });
});

test('two runs: the second report opens with known, resolved and new, and an id no reply names is doubt', () => {
  const root = tmp('fankeel-audit-findings-');
  const first = audit.recordFindings(root, 'docs/a.md:12 — gone flag\ndocs/b.md:3 — dead page\ndocs/c.md:9 — stale count\n', DAY1);
  assert.equal(first.fresh.length, 3);
  assert.equal(first.since, null);
  const ids = Object.fromEntries(first.fresh.map((f) => [f.target, f.id]));
  const second = audit.recordFindings(root, [
    'docs/a.md:14 — gone flag, two lines lower',
    'docs/d.md:1 — new orphan',
    'seen ' + ids['docs/b.md:3'] + ' fixed',
  ].join('\n'), DAY2);
  assert.deepEqual(second.known.map((f) => f.id), [ids['docs/a.md:12']]);
  assert.deepEqual(second.resolved.map((f) => f.id), [ids['docs/b.md:3']]);
  assert.deepEqual(second.fresh.map((f) => f.target), ['docs/d.md:1']);
  assert.deepEqual(second.doubt.map((f) => f.id), [ids['docs/c.md:9']]);
  const text = audit.findingsReport(second);
  const lines = text.split('\n');
  assert.equal(lines[0], 'findings against the run of 2026-11-25:');
  assert.ok(lines.indexOf('known: 2') > 0);
  assert.ok(lines.indexOf('known: 2') < lines.indexOf('resolved: 1'));
  assert.ok(lines.indexOf('resolved: 1') < lines.indexOf('new: 1'));
  assert.match(text, /docs\/c\.md:9 — stale count \(doubt — no reply named it\)/);
});

test('a resolved finding is not offered to the next brief', () => {
  const root = tmp('fankeel-audit-findings-');
  const first = audit.recordFindings(root, 'docs/a.md:1 — one\ndocs/b.md:1 — two\n', DAY1);
  const gone = first.fresh.find((f) => f.target === 'docs/b.md:1').id;
  audit.recordFindings(root, 'docs/a.md:1 — one\nseen ' + gone + ' fixed\n', DAY2);
  const listed = audit.main(['--root', root, '--findings'], DAY2).text.split('\n');
  assert.equal(listed.length, 1);
  assert.match(listed[0], /^[0-9a-f]{8} docs\/a\.md:1 — one$/);
});

test('audit.json keeps findings beside last and rejected, and --findings lists the open ones', () => {
  const root = tmp('fankeel-audit-findings-');
  fs.mkdirSync(path.join(root, '.fankeel'));
  const file = path.join(root, '.fankeel', 'audit.json');
  fs.writeFileSync(file, JSON.stringify({ last: '2026-11-01', rejected: [{ target: 'x.js', kind: 'cut', date: '2026-11-01', why: '' }] }));
  audit.recordFindings(root, 'docs/a.md:1 — one\n', DAY1);
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.equal(data.last, '2026-11-01');
  assert.equal(data.rejected.length, 1);
  assert.equal(data.findingsAt, '2026-11-25');
  assert.deepEqual(data.findings.map((f) => [f.target, f.state, f.first]), [['docs/a.md:1', 'open', '2026-11-25']]);
  const out = audit.main(['--root', root, '--findings'], DAY2);
  assert.deepEqual(out, { text: data.findings[0].id + ' docs/a.md:1 — one', code: 0 });
});

test('--found on an unreadable file prints the real error, not the usage line', () => {
  const root = tmp('fankeel-audit-findings-');
  const out = audit.main(['--root', root, '--found', path.join(root, 'missing.txt')], DAY1);
  assert.equal(out.code, 2);
  assert.match(out.text, /ENOENT/);
});

test('--found reads a file and prints the three lists; an empty --found is refused', () => {
  const root = tmp('fankeel-audit-findings-');
  assert.equal(audit.main(['--root', root, '--findings'], DAY1).text, 'no findings recorded');
  const file = path.join(root, 'found.txt');
  fs.writeFileSync(file, 'docs/a.md:1 — one\n');
  const out = audit.main(['--root', root, '--found', file], DAY1);
  assert.equal(out.code, 0);
  assert.match(out.text, /^findings against no earlier run:$/m);
  assert.match(out.text, /^known: 0$/m);
  assert.match(out.text, /^new: 1$/m);
  assert.equal(audit.main(['--root', root, '--found'], DAY1).code, 2);
  assert.equal(audit.main(['--root', root, '--found', path.join(root, 'missing.txt')], DAY1).code, 2);
});

test('the audit skill sends the last ids in every brief and opens the report with the three lists', () => {
  const skill = fs.readFileSync(path.join(__dirname, '..', 'skills', 'fankeel-audit', 'SKILL.md'), 'utf8').replace(/\s+/g, ' ');
  assert.match(skill, /scripts\/docs-audit\.js --findings/);
  assert.match(skill, /`seen <id> fixed` or `seen <id> still`/);
  assert.match(skill, /An id no reply names is `doubt`/);
  assert.match(skill, /scripts\/docs-audit\.js --found <file>/);
  assert.match(skill, /known, resolved and new lists; they open the report/);
});
