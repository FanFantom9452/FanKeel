'use strict';
// suite.js on red names the live neighbour whose claims hold the path:line a failing test points at.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const live = require('../lib/live.js');
const tmp = require('./tmp.js');

process.env.FANKEEL_SUITE_LOCK = path.join(tmp('fankeel-suitelock-'), 'suite.lock');
delete process.env.FANKEEL_SUITE_HELD;
const { main } = require('../scripts/suite.js');

const SELF = '5e1f0000-aaaa-bbbb';
const OTHER = 'abcdef12-3456-7890';
const NOW = new Date().toISOString();
const git = (dir, args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd: dir, encoding: 'utf8' });

// A repo whose one test fails with a message naming `at`; a config dir where
// only the ids in `running` have a live process.
function world(at, running, others) {
  const dir = tmp('fankeel-owner-');
  git(dir, ['init', '-q']);
  fs.mkdirSync(path.join(dir, '.fankeel'));
  fs.writeFileSync(path.join(dir, '.fankeel', '.gitignore'), 'build/\n');
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ scripts: { test: 'node --test' } }));
  fs.writeFileSync(path.join(dir, 'a.test.js'), "require('node:test')('a', () => { throw new Error(" + JSON.stringify('bad at ' + at) + "); });\n");
  git(dir, ['add', '.']);
  git(dir, ['commit', '-qm', 'a']);
  const cfg = tmp('fankeel-cfg-');
  fs.mkdirSync(path.join(cfg, 'sessions'));
  running.forEach((id, i) => fs.writeFileSync(path.join(cfg, 'sessions', i + '.json'), JSON.stringify({ sessionId: id, pid: process.pid })));
  process.env.CLAUDE_CONFIG_DIR = cfg;
  registry.writeSession(dir, SELF, { task: 'me', stage: 'build', active: true, started: NOW, updated: NOW, claims: ['a.test.js'] });
  for (const [id, data] of Object.entries(others)) registry.writeSession(dir, id, { task: 'theirs', stage: 'build', active: true, started: NOW, updated: NOW, claims: ['lib/m.js'], ...data });
  return dir;
}

const run = (dir) => {
  const lines = main(['--session', SELF, '--root', dir]).text.split('\n');
  assert.match(lines[lines.length - 1], /^suite: \d+ pass, 1 fail @ /);
  return lines;
};

test('a red run names the live neighbour that claims the path:line in the failure', () => {
  const dir = world('lib/m.js:12', [SELF, OTHER], { [OTHER]: { host: 'local_x1' } });
  const lines = run(dir);
  assert.equal(lines[0], 'suite: red at lib/m.js:12 — owned by abcdef12 (theirs) @ build — host local_x1');
  assert.match(lines[lines.length - 1], /^suite: \d+ pass, 1 fail @ /);
  assert.equal(lines.filter((l) => l.includes('owned by')).length, 1);
});

test('no owner line without a host part when the neighbour has no host', () => {
  const dir = world('lib/m.js:12', [SELF, OTHER], { [OTHER]: {} });
  assert.equal(run(dir)[0], 'suite: red at lib/m.js:12 — owned by abcdef12 (theirs) @ build');
});

test('a path nobody else claims prints no owner line', () => {
  const dir = world('lib/zzz.js:3', [SELF, OTHER], { [OTHER]: {} });
  assert.equal(run(dir).filter((l) => l.includes('owned by')).length, 0);
});

test('a neighbour whose process is gone is not named', () => {
  const dir = world('lib/m.js:12', [SELF], { [OTHER]: {} });
  assert.equal(run(dir).filter((l) => l.includes('owned by')).length, 0);
});

test('a stale neighbour is not named', () => {
  const old = new Date(Date.now() - 48 * 3600e3).toISOString();
  const dir = world('lib/m.js:12', [SELF, OTHER], { [OTHER]: { updated: old } });
  assert.equal(run(dir).filter((l) => l.includes('owned by')).length, 0);
});

test('the session itself is not named even when its own claims hold the path', () => {
  const dir = world('a.test.js:1', [SELF, OTHER], { [OTHER]: {} });
  assert.equal(run(dir).filter((l) => l.includes('owned by')).length, 0);
});

test('a Windows absolute path under the tree resolves to its relative claim', () => {
  for (const fmt of [(p) => p, (p) => 'file:///' + p.split(path.sep).join('/')]) {
    const dir = world('x', [SELF, OTHER], { [OTHER]: {} });
    fs.writeFileSync(path.join(dir, 'a.test.js'), "require('node:test')('a', () => { throw new Error(" + JSON.stringify('bad at ' + fmt(path.join(fs.realpathSync(dir), 'lib', 'm.js')) + ':12') + "); });\n");
    git(dir, ['commit', '-qam', 'b']);
    const lines = run(dir);
    assert.equal(lines.filter((l) => l.includes('red at lib/m.js:12 — owned by abcdef12')).length, 1, lines.join('\n'));
  }
});

test('a path on another drive is not read as drive-less and matched inside the tree', { skip: process.platform !== 'win32' }, () => {
  const dir = world('x', [SELF, OTHER], { [OTHER]: {} });
  const tap = "not ok 1 - a\n  ---\n  error: 'bad at C:\\\\proj\\\\lib\\\\m.js:12'\n  ...\n";
  const hit = (tree) => require('../lib/suite.js').redOwners(dir, tree, tap, SELF).length;
  assert.equal(hit('C:\\proj'), 1);
  assert.equal(hit('D:\\proj'), 0);
});

test('a node: internal frame never yields an owner even when a neighbour claims its tail', () => {
  const dir = world('node:internal/fs/x.js:3', [SELF, OTHER], { [OTHER]: { claims: ['nternal/fs/x.js', 'internal/fs/x.js'] } });
  assert.equal(run(dir).filter((l) => l.includes('owned by')).length, 0);
});

test('liveHostId accepts local_ ids and rejects others', () => {
  const was = process.env.CLAUDE_CODE_HOST_SESSION_ID;
  try {
    process.env.CLAUDE_CODE_HOST_SESSION_ID = 'local_x';
    assert.equal(live.liveHostId(), 'local_x');
    process.env.CLAUDE_CODE_HOST_SESSION_ID = 'abc';
    assert.equal(live.liveHostId(), null);
    delete process.env.CLAUDE_CODE_HOST_SESSION_ID;
    assert.equal(live.liveHostId(), null);
  } finally {
    if (was === undefined) delete process.env.CLAUDE_CODE_HOST_SESSION_ID; else process.env.CLAUDE_CODE_HOST_SESSION_ID = was;
  }
});
