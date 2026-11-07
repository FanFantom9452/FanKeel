'use strict';
// test-19: the render.json check on page ranges, split out of tests/ledger.test.js.

// Conversation memory does not survive compaction and a controller that lost its
// place re-dispatches work that is already committed. The ledger is the recovery
// map: its first line names its own plan, so a ledger belonging to a different
// plan is left alone rather than resumed from.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ledger = require('../lib/ledger.js');
const { withScan, SCAN_HEADING } = require('../scripts/ledger.js');
const tmp = require('./tmp.js');

const root = () => tmp('fankeel-ledger-');
// `groups` now reads the profile, and the machine profile lives under the
// config directory: pinned to an empty one so no test reads the real machine's.
process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-ledger-cfg-');
// rootFor reads it before cwd (lib/registry.js:68-70).
delete process.env.CLAUDE_PROJECT_DIR;

// `scripts/ledger.js` carries the same refusal as `scripts/task.js` -- a flag
// declared to take a value, given none, is named rather than defaulted. Only
// task.js's copy was ever exercised, so the mechanism was covered in one of the
// two files that rely on it and this is the other.
const SCRIPT = path.join(__dirname, '..', 'scripts', 'ledger.js');

const THREE_DISJOINT = [
  '## Task 1: one', '', '**Files:**', '- Modify: `lib/a.js`', '',
  '**Interfaces:**', '- Consumes: nothing.', '- Produces: nothing.', '',
  '## Task 2: two', '', '**Files:**', '- Modify: `lib/b.js`', '',
  '**Interfaces:**', '- Consumes: nothing.', '- Produces: nothing.', '',
  '## Task 3: three', '', '**Files:**', '- Modify: `lib/c.js`', '',
  '**Interfaces:**', '- Consumes: nothing.', '- Produces: nothing.', '',
].join('\n');

const TWO_DISJOINT = THREE_DISJOINT.split('## Task 3: three')[0];

function git(dir, args) {
  execFileSync('git', args, { cwd: dir, stdio: ['ignore', 'ignore', 'ignore'] });
}

function commit(dir, name) {
  fs.writeFileSync(path.join(dir, name), name + '\n');
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-qm', name]);
  return execFileSync('git', ['rev-parse', 'HEAD'], { cwd: dir, encoding: 'utf8' }).trim();
}

// A ledger-test-only helper: a bare repository with an identity, so a test
// only has to say which commits it wants. The pre-existing test above inlines
// this itself; kept there unchanged, used here so the next three tests do not
// triple it.
function freshRepo(dir) {
  git(dir, ['init', '-q']);
  git(dir, ['config', 'user.email', 'test@example.invalid']);
  git(dir, ['config', 'user.name', 'test']);
  git(dir, ['config', 'commit.gpgsign', 'false']);
}

// A fixture plan with a header, a constraints block, two tasks and a coverage
// table, beside the design it argues from. `lint` reads the design from the
// plan's own Spec line, so the two are written into one directory.
const PLAN_HEAD = [
  '# A plan', '',
  '**Goal:** one line, and a', 'second line of it.', '',
  '**Spec:** [design.md](design.md)', '',
  '## Global Constraints', '', '- **No dependency may be added.**', '- four-space indent', '',
  '## Risks', '', '- none found', '',
  '## File structure', '', '| file | responsibility |', '|---|---|', '| `lib/a.js` | a |', '',
].join('\n');

const PLAN_TASKS = [
  '## Task 1: the first', '',
  '**Files:**', '- Modify: `lib/a.js`', '',
  '**Interfaces:**', '- Consumes: nothing.', '- Produces: `makeA` — `makeA(x)` → `{ a }`, the thing Task 2 reads', '',
  'In `lib/a.js`, add:', '', '```js', 'x', '```', '',
  '## Task 2: the second', '',
  '**Files:**', '- Modify: `lib/b.js`', '- Read: `lib/z.js` — for makeA', '',
  '**Interfaces:**', '- Consumes: `makeA` from Task 1.', '- Produces: nothing.', '',
  'Then run:', '', '```', 'node --test', '```', '',
].join('\n');

const DESIGN = [
  '# A design', '',
  '## 1. The area', '',
  '- the page gains a `waited` column beside the burn column', '',
  '## What proves it done', '',
  '| test | fails now because |', '|---|---|',
  '| `tests/a.test.js` — makeA returns the thing | no makeA |', '',
].join('\n');

const writePair = (dir, coverage) => {
  fs.writeFileSync(path.join(dir, 'design.md'), DESIGN);
  const plan = path.join(dir, 'plan.md');
  fs.writeFileSync(plan, PLAN_HEAD + PLAN_TASKS + (coverage || ''));
  return plan;
};

const run = (dir, plan, ...args) => {
  try {
    return { out: execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', plan, ...args], { encoding: 'utf8' }), code: 0 };
  } catch (e) {
    return { out: String(e.stdout || ''), code: e.status };
  }
};

// docs/90-agent/plans/2026-10-15-render-gate-design.md §1: a range that
// changed a file a render.json page names in `src` completes only with a
// render verdict, and no ruling stands in for it.
const RENDER_JSON = JSON.stringify({
  pages: [{ name: 'home', url: 'site/index.html', src: ['site/**'] }, { name: 'admin', url: 'http://127.0.0.1:9/admin' }],
  roles: [{ name: 'guest' }],
  untraced: ['lib/**'],
});

function pageRepo(withConf) {
  const dir = root();
  freshRepo(dir);
  if (withConf !== false) {
    fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.fankeel', 'render.json'), RENDER_JSON);
  }
  return { dir, base: commit(dir, 'base.txt') };
}

function commitAt(dir, rel) {
  fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
  fs.writeFileSync(path.join(dir, rel), rel + '\n');
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-qm', rel]);
  return execFileSync('git', ['rev-parse', 'HEAD'], { cwd: dir, encoding: 'utf8' }).trim();
}

const inRepo = (dir, ...args) => {
  try {
    return { out: execFileSync(process.execPath, [SCRIPT, '--plan', 'p.md', ...args], { cwd: dir, encoding: 'utf8' }), code: 0 };
  } catch (e) {
    return { out: String(e.stdout || ''), code: e.status };
  }
};
const progress = (dir) => fs.readFileSync(ledger.ledgerPath(dir, 'p.md'), 'utf8');

test('renderShips reads the first non-blank line, and only disposition: ship passes', () => {
  assert.equal(ledger.renderShips('\n  \ndisposition: ship\nquality: ship\nthe rest'), true);
  assert.equal(ledger.renderShips('disposition: fix\ndisposition: ship'), false);
  assert.equal(ledger.renderShips('disposition: recapture'), false);
  assert.equal(ledger.renderShips(''), false);
});

test('complete refuses a range that changed a src page with no render verdict, naming the page, the path and both ways through', () => {
  const { dir, base } = pageRepo();
  const head = commitAt(dir, 'site/index.html');
  const { out, code } = inRepo(dir, '--range', base + '..' + head, 'complete', '1', 'the page');
  assert.equal(code, 1, out);
  assert.match(out, /home/);
  assert.match(out, /site\/index\.html/);
  assert.match(out, /--render <file>/);
  assert.doesNotMatch(out, /render skipped/);
  assert.doesNotMatch(out, /admin/);
  assert.equal(fs.existsSync(ledger.ledgerPath(dir, 'p.md')), false, 'nothing was recorded');
});

test('complete records a page range with a disposition: ship file and its path, and refuses a disposition: fix file or a missing one', () => {
  const { dir, base } = pageRepo();
  const head = commitAt(dir, 'site/index.html');
  fs.writeFileSync(path.join(dir, 'fix.md'), 'disposition: fix\n- site/index.html:3 — the header overlaps\n');
  fs.writeFileSync(path.join(dir, 'ship.md'), '\ndisposition: ship\nquality: ship\n');
  const fixed = inRepo(dir, '--range', base + '..' + head, '--render', 'fix.md', 'complete', '1', 'the page');
  assert.equal(fixed.code, 1);
  assert.match(fixed.out, /first line is not `disposition: ship`/);
  assert.equal(inRepo(dir, '--range', base + '..' + head, '--render', 'gone.md', 'complete', '1', 'the page').code, 1);
  const shipped = inRepo(dir, '--range', base + '..' + head, '--render', 'ship.md', 'complete', '1', 'the page');
  assert.equal(shipped.code, 0, shipped.out);
  assert.match(progress(dir), /^Task 1: complete \[[0-9a-f]+\.\.[0-9a-f]+\] — the page — render: ship\.md$/m);
});

test('a detected-UI file under a render.json, hit by no src glob, is refused naming (detected UI)', () => {
  const { dir, base } = pageRepo();
  const head = commitAt(dir, 'style/a.css');
  const { out, code } = inRepo(dir, '--range', base + '..' + head, 'complete', '1', 'the style');
  assert.equal(code, 1, out);
  assert.match(out, /\(detected UI\)/);
  assert.match(out, /style\/a\.css/);
  fs.writeFileSync(path.join(dir, 'ship.md'), 'disposition: ship\nquality: ship\n');
  assert.equal(inRepo(dir, '--range', base + '..' + head, '--render', 'ship.md', 'complete', '1', 'the style').code, 0);
});

test('detected UI under two render.json files is qualified by each directory', () => {
  const { dir, base } = pageRepo();
  fs.mkdirSync(path.join(dir, 'app', '.fankeel'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'app', '.fankeel', 'render.json'), RENDER_JSON);
  commitAt(dir, 'style/a.css');
  const head = commitAt(dir, 'app/style/b.css');
  const { out, code } = inRepo(dir, '--range', base + '..' + head, 'complete', '1', 'both');
  assert.equal(code, 1, out);
  assert.match(out, /\(detected UI\) \(\.\)/);
  assert.match(out, /\(detected UI\) \(app\)/);
  assert.match(out, /app\/style\/b\.css/);
});

test('a skip ruling no longer lets a page task through', () => {
  const { dir, base } = pageRepo();
  const one = commitAt(dir, 'site/index.html');
  inRepo(dir, 'ruling', 'render skipped', 'tuned live with the user', 'a broken page ships');
  const { out, code } = inRepo(dir, '--range', base + '..' + one, 'complete', '1', 'the page');
  assert.equal(code, 1, out);
  assert.doesNotMatch(out, /render skipped/);
});

test('a range touching no page, or a project with no render.json, completes as before', () => {
  const { dir, base } = pageRepo();
  const head = commitAt(dir, 'lib/x.js');
  assert.equal(inRepo(dir, '--range', base + '..' + head, 'complete', '1', 'no page').code, 0);
  const bare = pageRepo(false);
  const page = commitAt(bare.dir, 'site/index.html');
  assert.equal(inRepo(bare.dir, '--range', bare.base + '..' + page, 'complete', '1', 'no render.json').code, 0);
});

test('fix is held to the same render check, and records the render file it was given', () => {
  const { dir, base } = pageRepo();
  const head = commitAt(dir, 'site/index.html');
  assert.equal(inRepo(dir, '--range', base + '..' + head, 'fix', 'the header').code, 1);
  fs.writeFileSync(path.join(dir, 'ship.md'), 'disposition: ship\nquality: ship\n');
  assert.equal(inRepo(dir, '--range', base + '..' + head, '--render', 'ship.md', 'fix', 'the header').code, 0);
  assert.match(progress(dir), /^Fix: \[[0-9a-f]+\.\.[0-9a-f]+\] — the header — render: ship\.md$/m);
});

test('--render is a flag of complete and fix only', () => {
  const { out, code } = inRepo(root(), '--render', 'x.md', 'show');
  assert.equal(code, 1);
  assert.match(out, /refused: --render/);
});

// Fix round 1: git quotes a non-ASCII path and, with rename detection, lists
// only the new side of a rename, so either slipped a page past the check.
test('a src file with a non-ASCII name, or one renamed out of the glob, is refused', () => {
  const { dir, base } = pageRepo();
  const named = commitAt(dir, 'site/首頁.html');
  const refused = inRepo(dir, '--range', base + '..' + named, 'complete', '1', 'the page');
  assert.equal(refused.code, 1, refused.out);
  assert.match(refused.out, /site\/首頁\.html/);
  fs.writeFileSync(path.join(dir, 'ship.md'), '\ndisposition: ship\nquality: ship\n');
  assert.equal(inRepo(dir, '--range', base + '..' + named, '--render', 'ship.md', 'complete', '1', 'the page').code, 0);
  git(dir, ['mv', 'site/首頁.html', 'moved.html']);
  git(dir, ['commit', '-qm', 'move']);
  const moved = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: dir, encoding: 'utf8' }).trim();
  const { out, code } = inRepo(dir, '--range', named + '..' + moved, 'complete', '2', 'moved out');
  assert.equal(code, 1, out);
  assert.match(out, /home/);
});

test('a render.json that cannot be read or parsed, or a range git cannot read, is refused rather than waved through', () => {
  const dir = pageRepo(false);
  const head = commitAt(dir.dir, 'site/index.html');
  fs.mkdirSync(path.join(dir.dir, '.fankeel', 'render.json'), { recursive: true });
  const unreadable = inRepo(dir.dir, '--range', dir.base + '..' + head, 'complete', '1', 'the page');
  assert.equal(unreadable.code, 1, unreadable.out);
  assert.match(unreadable.out, /render\.json/);
  const broken = pageRepo(false);
  const page = commitAt(broken.dir, 'site/index.html');
  fs.mkdirSync(path.join(broken.dir, '.fankeel'), { recursive: true });
  fs.writeFileSync(path.join(broken.dir, '.fankeel', 'render.json'), '{');
  const parsed = inRepo(broken.dir, '--range', broken.base + '..' + page, 'complete', '1', 'the page');
  assert.equal(parsed.code, 1, parsed.out);
  assert.match(parsed.out, /render\.json: not JSON/);
  const { dir: ok } = pageRepo();
  const gone = inRepo(ok, '--range', 'aaaaaaa..bbbbbbb', 'complete', '1', 'the page');
  assert.equal(gone.code, 1, gone.out);
  assert.match(gone.out, /git could not read aaaaaaa\.\.bbbbbbb/);
});

test('complete with no --range, where a render.json page names its src, is refused; no ruling covers it', () => {
  const { dir } = pageRepo();
  const { out, code } = inRepo(dir, 'complete', '1', 'no range');
  assert.equal(code, 1, out);
  assert.match(out, /--range/);
  assert.match(out, /render check/);
  assert.equal(fs.existsSync(ledger.ledgerPath(dir, 'p.md')), false, 'nothing was recorded');
  inRepo(dir, 'ruling', 'render skipped', 'tuned live with the user', 'a broken page ships');
  assert.equal(inRepo(dir, 'complete', '1', 'no range').code, 1);
  const plain = pageRepo();
  fs.writeFileSync(path.join(plain.dir, '.fankeel', 'render.json'),
    JSON.stringify({ pages: [{ name: 'home', url: 'site/index.html' }], roles: [{ name: 'guest' }] }));
  assert.equal(inRepo(plain.dir, 'complete', '1', 'no range').code, 0);
  assert.equal(inRepo(pageRepo(false).dir, 'complete', '1', 'no range').code, 0);
});

test('a --render file that is not disposition: ship is refused even on a range touching no page', () => {
  const { dir, base } = pageRepo();
  const head = commitAt(dir, 'lib/x.js');
  fs.writeFileSync(path.join(dir, 'fix.md'), 'disposition: fix\n');
  const { out, code } = inRepo(dir, '--range', base + '..' + head, '--render', 'fix.md', 'complete', '1', 'no page');
  assert.equal(code, 1, out);
  assert.match(out, /first line is not `disposition: ship`/);
  assert.equal(fs.existsSync(ledger.ledgerPath(dir, 'p.md')), false, 'nothing was recorded');
});

// Fix round (verify): `src` is relative to the render.json that holds it, and
// the nearest one above each changed file is read, so a page in a project
// under the repository, or under a registry root below the toplevel, is seen.
const ledgerIn = (dir, ...args) => {
  try {
    return { out: execFileSync(process.execPath, [SCRIPT, ...args], { cwd: dir, encoding: 'utf8' }), code: 0 };
  } catch (e) {
    return { out: String(e.stdout || ''), code: e.status };
  }
};

test('a range changing a page of a project render.json is refused, and accepted with a ship file', () => {
  const { dir, base } = pageRepo(false);
  fs.mkdirSync(path.join(dir, 'app', '.fankeel'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'app', '.fankeel', 'render.json'), RENDER_JSON);
  const head = commitAt(dir, 'app/site/index.html');
  const { out, code } = inRepo(dir, '--range', base + '..' + head, 'complete', '1', 'the page');
  assert.equal(code, 1, out);
  assert.match(out, /home/);
  assert.match(out, /site\/index\.html/);
  fs.writeFileSync(path.join(dir, 'ship.md'), 'disposition: ship\nquality: ship\n');
  assert.equal(inRepo(dir, '--range', base + '..' + head, '--render', 'ship.md', 'complete', '1', 'the page').code, 0);
});

test('a registry root below the git toplevel matches src relative to itself', () => {
  const { dir, base } = pageRepo(false);
  const app = path.join(dir, 'app');
  fs.mkdirSync(path.join(app, '.fankeel'), { recursive: true });
  fs.writeFileSync(path.join(app, '.fankeel', 'render.json'), RENDER_JSON);
  const head = commitAt(dir, 'app/site/x.html');
  const { out, code } = ledgerIn(dir, '--root', app, '--plan', 'p.md', '--range', base + '..' + head, 'complete', '1', 'the page');
  assert.equal(code, 1, out);
  assert.match(out, /site\/x\.html/);
});

test('complete with no --range is refused when the plan sits under a project whose render.json names src', () => {
  const { dir } = pageRepo(false);
  fs.mkdirSync(path.join(dir, 'app', '.fankeel'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'app', '.fankeel', 'render.json'), RENDER_JSON);
  const { out, code } = ledgerIn(dir, '--plan', 'app/docs/p.md', 'complete', '1', 'no range');
  assert.equal(code, 1, out);
  assert.match(out, /--range/);
});

// Review round: a registry root above the repository (a workspace of several)
// is no git repository, so git runs where the plan sits, inside the repository.
test('a workspace root above the repository refuses a page range, and accepts it with a ship file', () => {
  const dir = root();
  const repo = path.join(dir, 'repo');
  fs.mkdirSync(repo);
  freshRepo(repo);
  const base = commit(repo, 'base.txt');
  fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.fankeel', 'render.json'), JSON.stringify({
    pages: [{ name: 'home', url: 'repo/site/x.html', src: ['repo/site/**'] }], roles: [{ name: 'guest' }],
  }));
  const head = commitAt(repo, 'site/x.html');
  const refused = ledgerIn(dir, '--root', dir, '--plan', 'repo/p.md', '--range', base + '..' + head, 'complete', '1', 'the page');
  assert.equal(refused.code, 1, refused.out);
  assert.match(refused.out, /repo\/site\/x\.html/);
  fs.writeFileSync(path.join(dir, 'ship.md'), 'disposition: ship\nquality: ship\n');
  const shipped = ledgerIn(dir, '--root', dir, '--plan', 'repo/p.md', '--range', base + '..' + head, '--render', 'ship.md', 'complete', '1', 'the page');
  assert.equal(shipped.code, 0, shipped.out);
});
