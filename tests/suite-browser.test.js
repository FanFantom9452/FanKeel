'use strict';
// suite-4: suite.js says so when FANKEEL_BROWSER is unset (a warning on stderr) and refuses
// when it is set to something that is not a file.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

process.env.FANKEEL_SUITE_LOCK = path.join(tmp('fankeel-suitelock-'), 'suite.lock');
delete process.env.FANKEEL_SUITE_HELD;
const { main, browserProblem } = require('../scripts/suite.js');

const OK = 'node -e "process.exit(0)"';
const SCRIPT = path.join(__dirname, '..', 'scripts', 'suite.js');

function repo() {
  const dir = tmp('fankeel-browser-');
  const git = (args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd: dir });
  git(['init', '-q']);
  fs.mkdirSync(path.join(dir, '.fankeel'));
  fs.writeFileSync(path.join(dir, '.fankeel', '.gitignore'), 'build/\n');
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'x', scripts: { test: 'node --test' } }));
  git(['add', '.']);
  git(['commit', '-qm', 'a']);
  registry.writeSession(dir, 'abcdef0401', { task: 't', stage: 'build', active: true, started: '2026-11-06T09:30:12.345Z' });
  return dir;
}

test('browserProblem: unset warns, a missing path errors, a real file is fine', () => {
  assert.match(browserProblem({}).warn, /^FANKEEL_BROWSER is not set/);
  assert.match(browserProblem({ FANKEEL_BROWSER: '' }).warn, /^FANKEEL_BROWSER is not set/);
  assert.match(browserProblem({ FANKEEL_BROWSER: path.join(tmp('fankeel-nobrowser-'), 'chrome.exe') }).error, /^FANKEEL_BROWSER is set to .*chrome\.exe, which is not a file/);
  assert.equal(browserProblem({ FANKEEL_BROWSER: process.execPath }), null);
});

test('suite.js refuses a FANKEEL_BROWSER that is not a file, and runs with a real one @slow', () => {
  const dir = repo();
  const was = process.env.FANKEEL_BROWSER;
  try {
    process.env.FANKEEL_BROWSER = path.join(dir, 'no-such-chrome.exe');
    const refused = main(['--session', 'abcdef0401', '--root', dir, '--command', OK]);
    assert.equal(refused.ok, false);
    assert.match(refused.text, /^suite: FANKEEL_BROWSER is set to .*no-such-chrome\.exe, which is not a file/);
    process.env.FANKEEL_BROWSER = process.execPath;
    assert.equal(main(['--session', 'abcdef0401', '--root', dir, '--command', OK]).ok, true);
  } finally {
    if (was === undefined) delete process.env.FANKEEL_BROWSER; else process.env.FANKEEL_BROWSER = was;
  }
});

test('the CLI prints the unset warning on stderr and still runs the suite @slow', () => {
  const dir = repo();
  const env = { ...process.env, FANKEEL_SUITE_LOCK: path.join(tmp('fankeel-suitelock-'), 'suite.lock') };
  delete env.FANKEEL_BROWSER;
  delete env.FANKEEL_SUITE_HELD;
  const r = spawnSync(process.execPath, [SCRIPT, '--session', 'abcdef0401', '--root', dir, '--command', OK], { encoding: 'utf8', env });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stderr, /^suite: FANKEEL_BROWSER is not set — render tests fall back to Edge or Chrome and may fail on a machine where they differ/m);
  assert.match(r.stdout, /^suite: ok @ /m);
});
