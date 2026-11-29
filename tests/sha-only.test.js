'use strict';

// R7 (docs/90-agent/plans/2026-11-29-handoff-sweep-design.md §2): done
// entries closed on a sha alone since 2026-10-29 have their named tests run
// again — green attaches the output, red reopens the entry on that test.
delete process.env.NODE_TEST_CONTEXT;
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const lib = require('../lib/todo.js');
const { acceptHash, runCheck } = require('../lib/todolint.js');
const { main } = require('../scripts/todo.js');
const { select, run, commandFor, failLine } = require('../scripts/sha-only.js');
const tmp = require('./tmp.js');

function write(dir, rel, text) {
  const file = path.join(dir, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

const GOOD = "const test = require('node:test');\ntest('fine', () => {});\n";
const BAD = "const test = require('node:test');\nconst assert = require('node:assert/strict');\n"
  + "test('breaks', () => { assert.equal(1, 2); });\n";

function done(at, extra) {
  return Object.assign({ label: 'x', title: '回答功能', description: '舊的', state: 'done',
    done: { at, sha: 'abcdef1', disposition: 'done', session: '' } }, extra);
}

function project() {
  const dir = tmp('fankeel-shaonly-');
  for (const args of [['init', '-q'], ['config', 'user.email', 'test@example.invalid'], ['config', 'user.name', 'test']]) {
    execFileSync('git', args, { cwd: dir, stdio: 'ignore' });
  }
  write(dir, '.fankeel/docs.json', JSON.stringify({ buckets: [
    { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
  write(dir, 'tests/good.test.js', GOOD);
  write(dir, 'tests/bad.test.js', BAD);
  const put = (id, e) => write(dir, 'docs/todo/' + id + '.md', lib.serialize(e));
  put('pass-1', done('2026-11-01', { body: '修好了，tests/good.test.js 會過。' }));
  put('fail-1', done('2026-11-02', { body: '修好了，tests/bad.test.js 會過。' }));
  put('none-1', done('2026-11-03', { body: '改了文件，沒有測試。' }));
  put('old-1', done('2026-10-01', { body: 'tests/good.test.js' }));
  put('gave-1', done('2026-11-05', { body: 'tests/good.test.js',
    done: { at: '2026-11-05', sha: 'abcdef1', disposition: 'abandoned', session: '' } }));
  put('ran-1', done('2026-11-05', { body: '## 驗收\n\n- run: node --test tests/good.test.js' }));
  put('seen-1', done('2026-11-05', { body: 'tests/good.test.js\n\n## 驗收證據\n\n2026-11-06 實跑輸出（x.txt，1 行）：' }));
  put('open-1', { label: 'x', title: '甲｜乙', description: '現在：a 缺什麼：b 不補會怎樣：c', state: 'ready', body: 'tests/good.test.js' });
  return dir;
}

const entry = (dir, id) => lib.parse(fs.readFileSync(path.join(dir, 'docs', 'todo', id + '.md'), 'utf8'));

test('select takes done entries since the day, not abandoned, with no run:/measure:/user: and no evidence', () => {
  const dir = project();
  assert.deepEqual(select(dir, '2026-10-29'), [
    { id: 'fail-1', tests: ['tests/bad.test.js'] },
    { id: 'none-1', tests: [] },
    { id: 'pass-1', tests: ['tests/good.test.js'] },
  ]);
});

test('run attaches a green re-run, reopens a red one on its test, and lists one with no test', () => {
  const dir = project();
  const out = path.join(tmp('fankeel-shaonly-out-'), 'sha-only.md');
  const r = run(dir, { since: '2026-10-29', out, at: '2026-11-29' });
  assert.deepEqual(r.lines, [
    '- fail-1｜重跑:不過→reopen｜node --test tests/bad.test.js',
    '- none-1｜沒有可重跑測試｜無',
    '- pass-1｜重跑:過｜node --test tests/good.test.js',
  ]);
  assert.deepEqual(r.refused, []);
  assert.ok(fs.existsSync(path.join(path.dirname(out), 'sha-only', 'pass-1.txt')));
  assert.match(entry(dir, 'pass-1').body, /## 驗收證據\n\n2026-11-29 實跑輸出（pass-1\.txt，/);
  const back = entry(dir, 'fail-1');
  assert.equal(back.state, 'ready');
  assert.equal(back.done, null);
  assert.equal(back.accept, acceptHash(back.body));
  assert.match(back.body, /^- run: node --test tests\/bad\.test\.js$/m);
  assert.match(back.body, /2026-11-29 重開：tests\/bad\.test\.js 重跑不過——not ok — breaks/);
  assert.ok(lib.barTitle(back.title), back.title);
  assert.ok(lib.gapOf(back.description), back.description);
  assert.deepEqual(select(dir, '2026-10-29').map((e) => e.id), ['none-1'], 'the evidence and the reopen take them off the list');
});

test('a run that times out is listed 沒跑成 and leaves the done entry as it was', () => {
  const dir = tmp('fankeel-shaonly-');
  write(dir, '.fankeel/docs.json', JSON.stringify({ buckets: [{ path: 'docs/todo', role: 'todo' }] }));
  write(dir, 'tests/slow.test.js', 'setTimeout(() => {}, 6000);\n');
  write(dir, 'docs/todo/slow-1.md', lib.serialize(done('2026-11-02', { body: 'tests/slow.test.js' })));
  const out = path.join(tmp('fankeel-shaonly-out-'), 'sha-only.md');
  const r = run(dir, { since: '2026-10-29', out, at: '2026-11-29', timeout: 1500 });
  assert.deepEqual(r.lines, ['- slow-1｜沒跑成｜node --test tests/slow.test.js']);
  assert.equal(entry(dir, 'slow-1').state, 'done');
  assert.doesNotMatch(entry(dir, 'slow-1').body, /重開|驗收證據/);
});

test('run writes each line to --out as produced, so a throw on a later entry keeps the earlier record', () => {
  const dir = tmp('fankeel-shaonly-');
  write(dir, '.fankeel/docs.json', JSON.stringify({ buckets: [{ path: 'docs/todo', role: 'todo' }] }));
  write(dir, 'tests/good.test.js', GOOD);
  write(dir, 'docs/todo/a-1.md', lib.serialize(done('2026-11-02', { body: '沒有測試' })));
  write(dir, 'docs/todo/b-1.md', lib.serialize(done('2026-11-03', { body: 'tests/good.test.js' })));
  const out = path.join(tmp('fankeel-shaonly-out-'), 'sha-only.md');
  fs.mkdirSync(path.join(path.dirname(out), 'sha-only', 'b-1.txt'), { recursive: true });
  assert.throws(() => run(dir, { since: '2026-10-29', out, at: '2026-11-29' }));
  assert.equal(fs.readFileSync(out, 'utf8'), '- a-1｜沒有可重跑測試｜無\n');
});

test('reopen refuses an open entry and one without --why', () => {
  const dir = project();
  const open = main(['reopen', 'open-1', '--root', dir, '--why', 'x', '--test', 'tests/bad.test.js']);
  assert.equal(open.ok, false);
  assert.match(open.text, /不是 done/);
  const bare = main(['reopen', 'fail-1', '--root', dir, '--test', 'tests/bad.test.js']);
  assert.equal(bare.ok, false);
  assert.match(bare.text, /要 --why/);
  assert.equal(entry(dir, 'fail-1').state, 'done');
});

test('a station-ui test runs from station-ui/ with the prefix stripped, and run stops when vitest is not installed', () => {
  const dir = project();
  const c = commandFor(dir, 'station-ui/src/v3/pm/a.test.tsx');
  assert.equal(c.cwd, path.join(dir, 'station-ui'));
  assert.deepEqual(c.args.slice(1), ['run', 'src/v3/pm/a.test.tsx']);
  assert.equal(c.shown, 'cd station-ui && npx vitest run src/v3/pm/a.test.tsx');
  write(dir, 'station-ui/src/v3/pm/a.test.tsx', 'x\n');
  write(dir, 'docs/todo/ui-1.md', lib.serialize(done('2026-11-04', { body: 'station-ui/src/v3/pm/a.test.tsx' })));
  assert.throws(() => run(dir, { since: '2026-10-29', out: path.join(tmp('fankeel-shaonly-out-'), 's.md') }), /npm ci/);
});

test('failLine names the first not ok, else the last line', () => {
  assert.equal(failLine('TAP version 13\n    not ok 1 - inner\nnot ok 1 - outer\n'), 'not ok — inner');
  assert.equal(failLine(' FAIL  src/a.test.tsx > x\n'), 'FAIL — src/a.test.tsx > x');
  assert.equal(failLine('\nboom\n\n'), 'boom');
});

test('started as a process, sha-only without an absolute --root says so and exits 1', () => {
  const r = require('node:child_process').spawnSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'sha-only.js')], { encoding: 'utf8' });
  assert.match(r.stdout, /--root <absolute dir> is required/);
  assert.equal(r.status, 1);
});

// A fake station-ui vitest that passes only when it runs from station-ui/ and
// gets the file without the station-ui/ prefix, as the real one needs.
test('a run: npx vitest run station-ui/<file> line runs from station-ui/ with the prefix stripped', () => {
  const dir = tmp('fankeel-shaonly-vt-');
  write(dir, 'station-ui/node_modules/vitest/vitest.mjs',
    "process.exit(process.argv.slice(2).join(' ') === 'run src/a.test.tsx' && process.cwd().endsWith('station-ui') ? 0 : 1);\n");
  write(dir, 'station-ui/src/a.test.tsx', 'x\n');
  const got = runCheck({ kind: 'run', argv: ['npx', 'vitest', 'run', 'station-ui/src/a.test.tsx'] }, { root: dir });
  assert.deepEqual(got.argv.slice(2), ['run', 'src/a.test.tsx']);
  assert.equal(got.ok, true);
});
