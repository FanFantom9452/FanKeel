'use strict';
// registry-3: rootFor({ session }) follows a session to the one root in roots.json that holds it.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'task.js');
const A = 'aaaaaaaa-1111-2222-3333-444444444444';

function registryAt(dir, withSession) {
  const sessions = path.join(dir, '.fankeel', 'sessions');
  fs.mkdirSync(sessions, { recursive: true });
  if (withSession) {
    fs.writeFileSync(path.join(sessions, A + '.json'), JSON.stringify({ task: 'far task', stage: 'build', active: true,
      started: new Date(Date.now() - 3600e3).toISOString(), updated: new Date().toISOString() }) + '\n');
  }
  return dir;
}

// A cwd root without the session, and `holders` other roots that have it, all listed in roots.json.
function setup(holders) {
  const base = tmp('fankeel-rootfor-');
  const cwdRoot = registryAt(path.join(base, 'cwd'), false);
  const cfg = path.join(base, 'cfg');
  fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
  const roots = { [cwdRoot]: new Date().toISOString() };
  for (let i = 0; i < holders; i++) {
    roots[registryAt(path.join(base, 'other' + i), true)] = new Date().toISOString();
  }
  fs.writeFileSync(path.join(cfg, 'fankeel', 'roots.json'), JSON.stringify(roots) + '\n');
  return { cwdRoot, cfg };
}

function show(s) {
  const env = Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: s.cfg });
  delete env.CLAUDE_PROJECT_DIR;
  return spawnSync(process.execPath, [SCRIPT, 'show', '--session', A, '--claude-dir', s.cfg],
    { encoding: 'utf8', cwd: s.cwdRoot, env });
}

test('task.js show finds a session that lives under another listed root and says so', () => {
  const s = setup(1);
  const r = show(s);
  assert.match(r.stdout, new RegExp('^registry: ' + A + ' lives under .*other0, not .*cwd$', 'm'));
  assert.match(r.stdout, /far task/);
});

test('a session present under the cwd root is not moved, and no line is printed', () => {
  const s = setup(1);
  registryAt(s.cwdRoot, true);
  assert.equal(registry.rootFor({ cwd: s.cwdRoot, session: A, configDir: s.cfg }), s.cwdRoot);
  assert.doesNotMatch(show(s).stdout, /^registry:/m);
});

test('two roots holding the session: no switch', () => {
  const s = setup(2);
  assert.equal(registry.rootFor({ cwd: s.cwdRoot, session: A, configDir: s.cfg }), s.cwdRoot);
  assert.doesNotMatch(show(s).stdout, /^registry:/m);
});

test('no root holding the session, or no session given: no switch', () => {
  const s = setup(0);
  assert.equal(registry.rootFor({ cwd: s.cwdRoot, session: A, configDir: s.cfg }), s.cwdRoot);
  const t = setup(1);
  assert.equal(registry.rootFor({ cwd: t.cwdRoot, configDir: t.cfg }), t.cwdRoot);
});
