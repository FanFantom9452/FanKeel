'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const tmp = require('./tmp.js');
const { clean, main, PREFIX } = require('../scripts/tmp-clean.js');

test('removes prefixed directories and leaves everything else', () => {
  const root = tmp('fankeel-cleanroot-');
  fs.mkdirSync(path.join(root, PREFIX + 'one'));
  fs.mkdirSync(path.join(root, PREFIX + 'two', 'nested'), { recursive: true });
  fs.writeFileSync(path.join(root, PREFIX + 'two', 'nested', 'a.txt'), 'x');
  fs.mkdirSync(path.join(root, 'someone-elses-dir'));
  fs.writeFileSync(path.join(root, PREFIX + 'a-file-not-a-dir'), 'x');

  const out = clean(root);

  assert.equal(out.scanned, 2);
  assert.equal(out.removed, 2);
  assert.equal(out.failed, 0);
  assert.equal(fs.existsSync(path.join(root, PREFIX + 'one')), false);
  assert.equal(fs.existsSync(path.join(root, PREFIX + 'two')), false);
  assert.equal(fs.existsSync(path.join(root, 'someone-elses-dir')), true);
  assert.equal(fs.existsSync(path.join(root, PREFIX + 'a-file-not-a-dir')), true);
});

test('a second run removes nothing', () => {
  const root = tmp('fankeel-cleantwice-');
  fs.mkdirSync(path.join(root, PREFIX + 'one'));
  clean(root);
  const out = clean(root);
  assert.equal(out.scanned, 0);
  assert.equal(out.removed, 0);
});

test('a directory that cannot be read is not an error', () => {
  const out = clean(path.join(tmp('fankeel-cleanmissing-'), 'no-such-dir'));
  assert.deepEqual(out, { scanned: 0, removed: 0, failed: 0, held: 0 });
});

// `main` is exported, so something has to import it: the test in
// `tests/source.test.js` named `every exported name is imported by something`
// fails a tracked non-test file that exports a name nothing reads. It is given
// a scratch root rather than being called bare: bare, it sweeps the real temp
// directory, which is this plan's one irreversible step and not a test's to take.
test('main prints a one-line summary naming the prefix', () => {
  const root = tmp('fankeel-cleanmain-');
  fs.mkdirSync(path.join(root, PREFIX + 'one'));
  assert.match(main(root), /^tmp-clean — 1 removed, 0 left, \d+ held by a running browser, 1 matched fankeel-\* in /);
});

test('main keeps a fankeel-render directory a running process names on its command line', async () => {
  const { spawn } = require('node:child_process');
  const root = tmp('fankeel-cleanheld-');
  const held = path.join(root, 'fankeel-render-held01');
  fs.mkdirSync(held);
  fs.mkdirSync(path.join(root, PREFIX + 'other'));
  // A node process stands in for the browser; FANKEEL_REAP_NAMES widens lib/reap.js to node.
  const fake = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)', '--', '--user-data-dir=' + held], { stdio: 'ignore' });
  const was = process.env.FANKEEL_REAP_NAMES;
  process.env.FANKEEL_REAP_NAMES = process.platform === 'win32' ? 'node.exe' : 'node';
  try {
    await new Promise((r) => setTimeout(r, 500));
    const line = main(root);
    assert.equal(fs.existsSync(held), true);
    assert.equal(fs.existsSync(path.join(root, PREFIX + 'other')), false);
    assert.match(line, /1 removed, 0 left, 1 held by a running browser, 2 matched/);
  } finally {
    if (was === undefined) delete process.env.FANKEEL_REAP_NAMES; else process.env.FANKEEL_REAP_NAMES = was;
    fake.kill();
  }
});
