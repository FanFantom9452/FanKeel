'use strict';
// suite-8: tests that read the live docs tree carry @docs. The fast run skips
// them; land's whole run and .fankeel/suite.json's docs tier still run them.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const suite = require('../lib/suite.js');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

process.env.FANKEEL_SUITE_LOCK = path.join(tmp('fankeel-suitelock-'), 'suite.lock');
delete process.env.FANKEEL_SUITE_HELD;
const { main } = require('../scripts/suite.js');

const git = (dir, args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd: dir, encoding: 'utf8' }).trim();
const DATA = { task: 't', stage: 'verify', active: true, started: '2026-11-18T02:00:00.000Z' };
const FULL = 'node --test "tests/*.test.js"';
const FAST = 'node --test --test-skip-pattern=@slow "tests/*.test.js"';
const DOCS_RUN = 'node --test tests/docs.test.js';

// One code test that passes and one docs test that is red, as a report with no sources.md row makes it.
function project() {
  const dir = tmp('fankeel-docs-tier-');
  git(dir, ['init', '-q']);
  fs.mkdirSync(path.join(dir, '.fankeel'));
  fs.writeFileSync(path.join(dir, '.fankeel', '.gitignore'), 'build/\n');
  fs.writeFileSync(path.join(dir, '.fankeel', 'suite.json'), JSON.stringify({ docs: [{ dir: '.', run: DOCS_RUN }] }));
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'x', scripts: { test: FULL, 'test:fast': FAST } }));
  fs.mkdirSync(path.join(dir, 'tests'));
  fs.writeFileSync(path.join(dir, 'tests', 'code.test.js'), "const test = require('node:test'); test('code', () => {});\n");
  fs.writeFileSync(path.join(dir, 'tests', 'docs.test.js'), "const test = require('node:test'); test('every report has a row @docs', () => { throw new Error('unfiled report'); });\n");
  git(dir, ['add', '.']);
  git(dir, ['commit', '-qm', 'base']);
  return dir;
}

test('skipDocs puts the @docs skip pattern on a node --test command and leaves any other command alone', () => {
  assert.equal(suite.DOCS_TAG, '@docs');
  assert.equal(suite.skipDocs(FAST), 'node --test --test-skip-pattern=@docs --test-skip-pattern=@slow "tests/*.test.js"');
  assert.equal(suite.skipDocs('make test'), 'make test');
  assert.equal(suite.skipDocs(null), null);
});

test('declared reads a docs tier; with none it is [] and not enumerable, so the old shape still compares equal', () => {
  const dir = project();
  assert.deepEqual(suite.declared(dir).docs, [{ dir: '.', run: DOCS_RUN }]);
  fs.writeFileSync(path.join(dir, '.fankeel', 'suite.json'), JSON.stringify({ nightly: [] }));
  const none = suite.declared(dir);
  assert.deepEqual(none.docs, []);
  assert.deepEqual(none, { daily: [], nightly: [] });
  fs.writeFileSync(path.join(dir, '.fankeel', 'suite.json'), JSON.stringify({ docs: {} }));
  assert.deepEqual(suite.declared(dir), { error: '.fankeel/suite.json: docs is not an array' });
});

test('with a red docs test the fast run is green, the full run and the docs tier are red, and the fast set without the skip is red @slow', () => {
  const dir = project();
  registry.writeSession(dir, 'abcdef0301', { ...DATA });
  const fast = main(['--session', 'abcdef0301', '--root', dir, '--fast']);
  assert.equal(fast.ok, true, fast.text);
  assert.match(suite.readRecord(dir, DATA).command, /--test-skip-pattern=@docs/);
  assert.equal(suite.runSuite(dir, FAST).ok, false, 'the docs test folded back into the fast run turns it red');
  assert.equal(suite.runSuite(dir, FULL).ok, false, "land's whole run still runs the docs test");
  const docs = main(['--docs', '--tree', dir]);
  assert.equal(docs.ok, false, docs.text);
  assert.match(docs.text, / — red at \.: node --test tests\/docs\.test\.js \(docs: not recorded\)$/);
});

test('--docs on a tree with no docs entries says so and runs nothing', () => {
  const dir = project();
  fs.writeFileSync(path.join(dir, '.fankeel', 'suite.json'), JSON.stringify({ nightly: [] }));
  assert.deepEqual(main(['--docs', '--tree', dir]), { text: 'suite: .fankeel/suite.json has no docs entries', ok: false });
});

const { spawnSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..');
const DOCS_CHECK = path.join(ROOT, 'scripts', 'docs-check.js');

// docs-check runs as land and the build close run it: a child process, the scratch lock inherited through process.env.
test('docs-check runs the docs tier: red exits 1 with the suite line, green exits 0, and with no tier it prints no suite line @slow', () => {
  const dir = project();
  const check = () => spawnSync(process.execPath, [DOCS_CHECK, '--root', dir], { cwd: dir, encoding: 'utf8', windowsHide: true });
  const red = check();
  assert.equal(red.status, 1, red.stdout + red.stderr);
  assert.match(red.stdout, /^suite: .* — red at \.: node --test tests\/docs\.test\.js \(docs: not recorded\)$/m);
  assert.doesNotMatch(red.stdout, /no longer resolve/, 'the scan itself found nothing; only the docs tier is red');
  fs.writeFileSync(path.join(dir, 'tests', 'docs.test.js'), "const test = require('node:test'); test('every report has a row @docs', () => {});\n");
  const green = check();
  assert.equal(green.status, 0, green.stdout + green.stderr);
  assert.match(green.stdout, /^suite: [^\n]*\(docs: not recorded\)$/m);
  assert.doesNotMatch(green.stdout, /red at/);
  fs.writeFileSync(path.join(dir, '.fankeel', 'suite.json'), JSON.stringify({ nightly: [] }));
  const none = check();
  assert.equal(none.status, 0, none.stdout + none.stderr);
  assert.doesNotMatch(none.stdout, /^suite: /m);
});

test('this repository: the docs tier runs tests/sources-doc.test.js, and every test in it carries @docs', () => {
  const decl = suite.declared(ROOT);
  assert.equal(decl.docs.length, 1);
  assert.match(decl.docs[0].run, /^node --test .*tests\/sources-doc\.test\.js$/);
  const text = fs.readFileSync(path.join(ROOT, 'tests', 'sources-doc.test.js'), 'utf8');
  const names = [...text.matchAll(/^test\('((?:[^'\\]|\\.)*)'/gm)].map((m) => m[1]);
  assert.equal(names.length, 2);
  for (const n of names) assert.match(n, / @docs$/, n);
});
