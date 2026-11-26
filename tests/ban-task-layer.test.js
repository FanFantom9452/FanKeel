'use strict';
// verify-11 (docs/90-agent/todo/verify-11.md 要做 2-4; judgement
// 2026-11-25-slop-four-slogans §7): a range that takes a row out of `bans` in
// .fankeel/suite.json is blocked by scripts/suite.js --task unless the same
// file says why under `retired` — whether or not the task names the file,
// since naming it only lifts lib/lenses.js's `config` grade (verify-11.md:22).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-bantier-cfg-');
delete process.env.CLAUDE_PROJECT_DIR;
delete process.env.FANKEEL_TASK_TIMEOUT_MS;

const REPO = path.resolve(__dirname, '..');
const BAN = path.join(REPO, 'scripts', 'ban-check.js');
const suiteCli = require('../scripts/suite.js');
const { droppedBans } = require('../lib/lenses.js');
const suiteLib = require('../lib/suite.js');
const ban = require('../scripts/ban-check.js');

const ROWS = [
  { pattern: 'writeSession(', allow: ['lib/registry.js'], instead: 'registry.update', incident: 'nine bypasses of the lock' },
  { pattern: 'renameSync(', allow: ['lib/registry.js'], instead: 'registry.writeAtomic', incident: '8f74caabf' },
];
const RUN = 'node "' + BAN.replace(/\\/g, '/') + '"';
const TIER = [{ dir: '.', run: RUN }];
const WHY = 'every call moved into writeAtomic';
const conf = (more) => JSON.stringify(Object.assign({ bans: ROWS }, more), null, 2) + '\n';
const FILE = '.fankeel/suite.json';

test('droppedBans: a row gone from bans is a ban-row block; one retired with a reason is listed', () => {
  const before = conf();
  assert.deepEqual(droppedBans(before, before), { block: [], list: [] });
  assert.deepEqual(droppedBans(before, conf({ bans: ROWS.slice(0, 1) })),
    { block: [{ file: FILE, line: 0, kind: 'ban-row', rule: 'renameSync(', reason: null }], list: [] });
  const why = conf({ bans: ROWS.slice(0, 1), retired: [{ pattern: 'renameSync(', reason: WHY }] });
  assert.deepEqual(droppedBans(before, why),
    { block: [], list: [{ file: FILE, line: 0, kind: 'named', rule: 'renameSync(', reason: WHY }] });
  const blank = conf({ bans: ROWS.slice(0, 1), retired: [{ pattern: 'renameSync(', reason: '  ' }] });
  assert.deepEqual(droppedBans(before, blank).block.map((h) => h.rule), ['renameSync(']);
});

test('droppedBans: no file before drops nothing; a file deleted or not parsing after drops every row', () => {
  assert.deepEqual(droppedBans(null, conf()), { block: [], list: [] });
  assert.deepEqual(droppedBans(conf(), null).block.map((h) => h.rule), ['writeSession(', 'renameSync(']);
  assert.deepEqual(droppedBans(conf(), '{ nope').block.map((h) => h.rule), ['writeSession(', 'renameSync(']);
});

const PLAN = [
  '# P', '', '**Goal:** g.', '**Spec:** d.md', '', '## Global Constraints', '', '- none', '',
  '## Task 1: one', '', '**Files:**', '- Modify: `.fankeel/suite.json`', '',
  '**Interfaces:**', '- Consumes: nothing.', '- Produces: nothing.', '',
  '**Dispatch:** implementer, sonnet', '',
].join('\n');
const LIB = 'fs.renameSync(t, f);\nfunction writeSession(r, i, d) {}\n';

// A scratch repository with the table, the task tier and a plan whose Task 1
// names .fankeel/suite.json, committed; only the paths written are staged.
function repo() {
  const dir = tmp('fankeel-bantier-');
  const g = (...a) => execFileSync('git', a, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  g('init', '-q', '-b', 'main');
  g('config', 'user.name', 't');
  g('config', 'user.email', 't@t');
  g('config', 'commit.gpgsign', 'false');
  const commit = (map, msg) => {
    for (const [f, body] of Object.entries(map)) {
      fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
      fs.writeFileSync(path.join(dir, f), body);
    }
    g('add', '--', ...Object.keys(map));
    g('commit', '-q', '--no-verify', '-m', msg);
    return g('rev-parse', 'HEAD');
  };
  const base = commit({ 'lib/registry.js': LIB, [FILE]: conf({ task: TIER }), 'docs/p.md': PLAN }, 'base');
  return { dir, base, commit };
}

const suite = (r, ...more) => suiteCli.main([...more, '--plan', 'docs/p.md', '--root', r.dir]);

test('a range that drops a bans row is task-check: red, though the task names .fankeel/suite.json', () => {
  const r = repo();
  assert.equal(suite(r, '--task-baseline').ok, true);
  const sha = r.commit({ [FILE]: conf({ bans: ROWS.slice(0, 1), task: TIER }) }, 'drop a row');
  const got = suite(r, '--task', r.base + '..' + sha, '--n', '1');
  assert.equal(got.ok, false, got.text);
  assert.match(got.text, /^block \.fankeel\/suite\.json:0 ban-row renameSync\( — -$/m);
  assert.match(got.text, /^task-check: red$/m);
});

test('the same drop with its reason under retired passes, and the reason is listed', () => {
  const r = repo();
  assert.equal(suite(r, '--task-baseline').ok, true);
  const sha = r.commit({ [FILE]: conf({ bans: ROWS.slice(0, 1), retired: [{ pattern: 'renameSync(', reason: WHY }], task: TIER }) }, 'retire a row');
  const got = suite(r, '--task', r.base + '..' + sha, '--n', '1');
  assert.equal(got.ok, true, got.text);
  assert.match(got.text, new RegExp('^list \\.fankeel/suite\\.json:0 renameSync\\( — ' + WHY + '$', 'm'));
  assert.match(got.text, /^task-check: pass$/m);
});

test('verify-11 要做 2: fankeel declares its task tier, one entry that runs the ban table', () => {
  assert.deepEqual(suiteLib.declared(REPO).task, [{ dir: '.', run: 'node scripts/ban-check.js' }]);
  assert.ok(ban.readTable(REPO, null).rows.length >= 2);
});

test('verify-11 要做 3: the retro may return one bans row as a hunk, and never one that takes a row out', () => {
  const text = fs.readFileSync(path.join(REPO, 'agents', 'fankeel-retro.md'), 'utf8').replace(/\s+/g, ' ');
  const job = text.slice(text.indexOf('## Job'), text.indexOf('## Facets'));
  const refuse = text.slice(text.indexOf('## Refuse'));
  assert.match(job, /is a hunk on the project's `\.fankeel\/suite\.json` adding one row to its `bans` array/);
  assert.match(job, /`pattern`[^.]*`allow`[^.]*`instead`[^.]*`incident`/);
  assert.match(refuse, /Never return a hunk that takes a row out of `bans` or widens its `allow`/);
});
