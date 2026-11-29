'use strict';
// suite-12 (docs/90-agent/todo/suite-12.md:16; design 2026-11-29-todo-patrol §11):
// the 落地了沒 column of docs/90-agent/records/2026-11-28-land-test-gaps.md
// is a claim about the code, so this holds it to the code. A 有 or 一半 cell
// proves itself with a test file on disk; a 沒有 or 一半 cell names every file
// its fix still needs, each on disk, and suite-12 as the entry kept open; and
// since 2026-11-29 (task-20261129T142248, every goal 有) the fixes are pinned,
// so undoing one turns this red until its row is rewritten.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const REPO = path.resolve(__dirname, '..');
const RECORD = path.join(REPO, 'docs', '90-agent', 'records', '2026-11-28-land-test-gaps.md');
const HEAD = '## suite-12 的目標 1 到 4 接得住哪一類';
const read = (...p) => fs.readFileSync(path.join(REPO, ...p), 'utf8');

function rows() {
  const text = fs.readFileSync(RECORD, 'utf8');
  const at = text.indexOf(HEAD);
  assert.ok(at !== -1, 'no ' + HEAD);
  const out = [];
  for (const l of text.slice(at).split(/\r?\n/).slice(1)) {
    if (l.startsWith('## ')) break;
    if (!l.startsWith('|') || /^\|\s*(?:目標|---)/.test(l)) continue;
    const cells = l.split('|').slice(1, -1).map((c) => c.trim());
    out.push({ goal: cells[0], proof: cells[2], state: cells[3] });
  }
  return out;
}
const paths = (cell) => [...cell.matchAll(/(?:scripts|lib|skills|tests|hooks|agents)\/[\w./-]+\.(?:js|md)/g)].map((m) => m[0]);

test('every 落地了沒 cell is 有, 一半： or 沒有：, one row per goal 1 to 4 and suite-11', () => {
  const got = rows();
  assert.equal(got.length, 5);
  for (const r of got) assert.match(r.state, /^(?:有$|有：|一半：|沒有：)/, r.goal);
});

test('a 有 or 一半 row proves itself with a test file that is on disk', () => {
  const held = rows().filter((r) => /^(?:有|一半)/.test(r.state));
  assert.ok(held.length >= 1);
  for (const r of held) {
    const tests = paths(r.proof).filter((p) => p.startsWith('tests/'));
    assert.ok(tests.length, r.goal + ': no test in 證明');
    for (const p of tests) assert.ok(fs.existsSync(path.join(REPO, p)), r.goal + ': ' + p);
  }
});

test('a 沒有 or 一半 row names the files its fix still needs, each on disk, and suite-12 as the entry kept open', () => {
  const open = rows().filter((r) => /^(?:沒有|一半)：/.test(r.state));
  for (const r of open) {
    const need = paths(r.state);
    assert.ok(need.length, r.goal + ': names no file');
    for (const p of need) assert.ok(fs.existsSync(path.join(REPO, p)), r.goal + ': ' + p);
    assert.match(r.state, /suite-12 留著開/, r.goal);
  }
});

test('the fixes the record names are the code — undoing one rewrites its row', () => {
  const land = read('scripts', 'land.js');
  assert.match(land, /function inCleanCheckout\(tree, fn\)/, 'goal 1: release no longer runs in a clean checkout');
  assert.match(land, /const tree = \(wt && mainCheckout\(/, 'goal 1: the land-log no longer names the main checkout');
  assert.match(read('scripts', 'residue.js'), /untrackedTests/, 'goal 1: residue.js no longer lists untracked test files');
  const verify = read('skills', 'fankeel-verify', 'SKILL.md');
  assert.match(verify, /todo\.js new --label suite/, 'goal 3: verify no longer opens a TODO for a red not of this branch');
  assert.match(read('lib', 'mainred.js'), /function mainRed\(root\)/, 'goal 3: nothing counts main\'s reds');
  assert.match(verify, /mutations applied N \/ killed K \/ survived S/, 'goal 4: the mutation half left verify');
  const audit = read('skills', 'fankeel-audit', 'SKILL.md');
  assert.match(audit, /fortnightly pass[\s\S]{0,1200}scripts\/test-audit\.js/, 'goal 4: audit runs test-audit.js in its fortnightly pass');
  assert.match(audit, /Then sample mutation:/, 'goal 4: audit no longer samples mutation');
});
