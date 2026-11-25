'use strict';
// verify-11 (docs/90-agent/todo/verify-11.md 完成條件 1, 2, 4, 5; judgement
// 2026-11-25-slop-four-slogans §7): scripts/ban-check.js reads the line-match
// ban table, `bans` in .fankeel/suite.json, and runs as a task-tier entry
// through scripts/suite.js --task, held by scripts/ledger.js complete. The
// table sits in a file lib/lenses.js already grades as check config, so a
// range that drops a row and does not name the file is blocked (verify-11.md:22).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-ban-cfg-');
delete process.env.CLAUDE_PROJECT_DIR;
delete process.env.FANKEEL_TASK_TIMEOUT_MS;

const REPO = path.resolve(__dirname, '..');
const BAN = path.join(REPO, 'scripts', 'ban-check.js');
const LEDGER = path.join(REPO, 'scripts', 'ledger.js');
const ban = require('../scripts/ban-check.js');
const suiteCli = require('../scripts/suite.js');
const { suppressionsFor } = require('../lib/lenses.js');

const ROWS = [
  { pattern: 'writeSession(', allow: ['lib/registry.js'], instead: 'registry.update or registry.replace', incident: 'scripts/task.js used it nine times' },
  { pattern: 'renameSync(', allow: ['lib/registry.js'], instead: 'registry.writeAtomic', incident: '8f74caabf' },
];
const RUN = 'node "' + BAN.replace(/\\/g, '/') + '"';
const PLAN = [
  '# P', '', '**Goal:** g.', '**Spec:** d.md', '', '## Global Constraints', '', '- none', '',
  '## Task 1: one', '', '**Files:**', '- Modify: `scripts/b.js`', '',
  '**Interfaces:**', '- Consumes: nothing.', '- Produces: nothing.', '',
  '**Dispatch:** implementer, sonnet', '',
].join('\n');

// A scratch repository: the table and, with `tier`, the task entry in
// .fankeel/suite.json, the plan at docs/p.md, `files`, all committed. Only the
// paths written are staged, so the task-check record under the root stays out.
function repo(files, tier = true) {
  const dir = tmp('fankeel-ban-');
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
  const conf = Object.assign({ bans: ROWS }, tier ? { task: [{ dir: '.', run: RUN }] } : {});
  const base = commit({ ...files, '.fankeel/suite.json': JSON.stringify(conf, null, 2) + '\n', 'docs/p.md': PLAN }, 'base');
  return { dir, base, commit, g };
}

const LIB = 'fs.writeFileSync(t, x);\nfs.renameSync(t, f);\nfunction writeSession(r, i, d) {}\n';
const TWO = 'fs.renameSync(a, b);\nfs.renameSync(c, d);\n';

const suite = (r, ...more) => suiteCli.main([...more, '--plan', 'docs/p.md', '--root', r.dir]);
const check = (r, range) => suite(r, '--task', range, '--n', '1');
const complete = (r, range) => {
  try {
    return { out: execFileSync(process.execPath, [LEDGER, '--root', r.dir, '--plan', 'docs/p.md', '--range', range, 'complete', '1', 'x'], { cwd: r.dir, encoding: 'utf8' }), code: 0 };
  } catch (e) {
    return { out: String(e.stdout || ''), code: e.status };
  }
};

test('one line per hit with what to write instead; an allowed path and a non-code file are not hits', () => {
  const r = repo({ 'lib/registry.js': LIB, 'scripts/a.js': TWO, 'docs/n.md': 'fs.renameSync(a, b)\n' }, false);
  const got = ban.main(['--root', r.dir]);
  assert.equal(got.code, 1);
  assert.equal(got.text, 'scripts/a.js:1: renameSync( — registry.writeAtomic\nscripts/a.js:2: renameSync( — registry.writeAtomic');
  r.commit({ 'scripts/a.js': 'ok\n' }, 'clean');
  assert.deepEqual(ban.main(['--root', r.dir]), { text: '', code: 0 });
});

test('完成條件 4: a row with no instead or no incident is refused, exit 2, by the script itself', () => {
  const dir = tmp('fankeel-ban-table-');
  for (const drop of ['instead', 'incident']) {
    const row = Object.assign({}, ROWS[0]);
    delete row[drop];
    fs.writeFileSync(path.join(dir, 't.json'), JSON.stringify({ bans: [row] }));
    const got = ban.main(['--root', dir, '--table', 't.json']);
    assert.equal(got.code, 2, drop);
    assert.match(got.text, new RegExp('^ban-check: row 0 \\(writeSession\\(\\) has no ' + drop), drop);
  }
  const cli = (() => {
    try { execFileSync(process.execPath, [BAN, '--table', 't.json'], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); return 0; } catch (e) { return e.status; }
  })();
  assert.equal(cli, 2);
});

test('完成條件 1: a planted registry.writeSession( in a scripts file is task-check: red, exit 1, and complete refuses the range', () => {
  const r = repo({ 'lib/registry.js': LIB, 'scripts/a.js': TWO });
  const base = suite(r, '--task-baseline');
  assert.equal(base.ok, true, base.text);
  assert.match(base.text, /^baseline \.: .+ — exit 1, 2 lines, \d+ ms\n/);
  const sha = r.commit({ 'scripts/b.js': 'registry.writeSession(root, id, data);\n' }, 'plant');
  const range = r.base + '..' + sha;
  const got = check(r, range);
  assert.equal(got.ok, false);
  assert.equal(got.code, undefined, 'a red check exits 1, not the usage 2');
  assert.match(got.text, /^grew \.: .+ — exit 1, 3 lines \(base 2\)\ntask-check: red\n/);
  assert.match(got.text, /scripts\/b\.js:1: writeSession\( — registry\.update or registry\.replace/);
  const done = complete(r, range);
  assert.equal(done.code, 1, done.out);
  assert.match(done.out, /task check: red at [0-9a-f]{8}/);
});

test('完成條件 2: the row red from the start passes one fewer and blocks one more', () => {
  const r = repo({ 'lib/registry.js': LIB, 'scripts/a.js': TWO });
  suite(r, '--task-baseline');
  const fewer = r.commit({ 'scripts/a.js': 'fs.renameSync(a, b);\n' }, 'fewer');
  const one = check(r, r.base + '..' + fewer);
  assert.equal(one.ok, true, one.text);
  assert.match(one.text, /^fewer \.: .+ — exit 1, 1 lines \(base 2\)\ntask-check: pass$/);
  const more = r.commit({ 'scripts/b.js': 'fs.renameSync(e, f);\n' }, 'more');
  const two = check(r, fewer + '..' + more);
  assert.equal(two.ok, false);
  assert.match(two.text, /^grew \.: .+ — exit 1, 2 lines \(base 1\)\ntask-check: red\n/);
});

test('verify-11.md:22: a diff that drops a row is a config block unless the task names .fankeel/suite.json', () => {
  const r = repo({ 'lib/registry.js': LIB }, false);
  const sha = r.commit({ '.fankeel/suite.json': JSON.stringify({ bans: ROWS.slice(1) }, null, 2) + '\n' }, 'drop a row');
  const diff = r.g('-c', 'core.quotepath=false', 'diff', '--no-color', '--no-ext-diff', '--src-prefix=a/', '--dst-prefix=b/', r.base + '..' + sha);
  assert.deepEqual(suppressionsFor(diff, { named: ['scripts/b.js'] }).block.map((h) => [h.file, h.kind]), [['.fankeel/suite.json', 'config']]);
  assert.deepEqual(suppressionsFor(diff, { named: ['.fankeel/suite.json'] }).block, []);
});

test('完成條件 5: the real table on fankeel names no writeSession( and no allowed path, in under 5 seconds', () => {
  const started = Date.now();
  const got = ban.main(['--root', REPO]);
  const ms = Date.now() - started;
  assert.ok(ms < 5000, ms + ' ms');
  const lines = got.text ? got.text.split('\n') : [];
  assert.ok(lines.length >= 1, 'renameSync( is red from the start');
  for (const l of lines) {
    assert.match(l, /^[^:]+:\d+: renameSync\( — /, l);
    assert.doesNotMatch(l, /^(?:lib\/registry\.js|tests\/)/, l);
  }
  const rows = ban.readTable(REPO, null).rows;
  assert.deepEqual(rows.map((x) => x.pattern), ['writeSession(', 'renameSync(']);
});

test('a tracked file that cannot be read is exit 2 with the cause; one deleted from the tree is skipped', () => {
  const r = repo({ 'scripts/a.js': TWO, 'scripts/gone.js': TWO }, false);
  fs.rmSync(path.join(r.dir, 'scripts', 'gone.js'));
  assert.equal(ban.main(['--root', r.dir]).code, 1);
  fs.rmSync(path.join(r.dir, 'scripts', 'a.js'));
  fs.mkdirSync(path.join(r.dir, 'scripts', 'a.js'));
  const got = ban.main(['--root', r.dir]);
  assert.equal(got.code, 2);
  assert.match(got.text, /^ban-check: .*scripts\/a\.js.*EISDIR/);
});

test('a table that cannot be read says why; only bad JSON is "does not parse"', () => {
  const dir = tmp('fankeel-ban-tbl-');
  fs.mkdirSync(path.join(dir, 'd.json'));
  const unread = ban.main(['--root', dir, '--table', 'd.json']);
  assert.equal(unread.code, 2);
  assert.match(unread.text, /EISDIR/);
  assert.doesNotMatch(unread.text, /does not parse/);
  fs.writeFileSync(path.join(dir, 'bad.json'), '{ nope');
  assert.match(ban.main(['--root', dir, '--table', 'bad.json']).text, /the table does not parse/);
});

test('a row is a call of that name: writeSessionX( and mywriteSession( are not hits', () => {
  const r = repo({
    'scripts/near.js': 'writeSessionX(a);\nmywriteSession(a);\nthis.$writeSession(a);\n',
    'scripts/hit.js': 'registry.writeSession(a);\nwriteSession(a);\n',
  }, false);
  assert.equal(ban.main(['--root', r.dir]).text,
    'scripts/hit.js:1: writeSession( — registry.update or registry.replace\nscripts/hit.js:2: writeSession( — registry.update or registry.replace');
});
