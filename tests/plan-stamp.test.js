'use strict';

// `**Planned at:** <sha>`: the commit a plan's path:line references were read
// at. lint holds a plan without one; brief names the task's files that moved
// since, so an implementer re-reads them before trusting a line number.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-stamp-cfg-');
delete process.env.CLAUDE_PROJECT_DIR;

const SCRIPT = path.join(__dirname, '..', 'scripts', 'ledger.js');

const DESIGN = ['# A design', '', '## 1. The area', '', '- the stamp promise stands alone here', ''].join('\n');

const plan = (stamp) => [
  '# A plan', '',
  '**Goal:** one line.', '',
  '**Spec:** [design.md](design.md)', '',
  ...(stamp ? ['**Planned at:** ' + stamp, ''] : []),
  '## Global Constraints', '', '- four-space indent', '',
  '## Risks', '', '- none found', '',
  '## Task 1: the first', '',
  '**Files:**', '- Modify: `lib/a.js`', '- Read: `lib/b.js` — beside it', '',
  '**Interfaces:**', '- Consumes: nothing.', '- Produces: nothing.', '',
  '**Dispatch:** implementer, sonnet — transcription.', '',
  '## Coverage', '', '| promise | task |', '|---|---|',
  '| the stamp promise stands alone here | Task 1 |', '',
].join('\n');

const run = (dir, file, ...args) => {
  try {
    return { out: execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', file, ...args], { encoding: 'utf8' }), code: 0 };
  } catch (e) {
    return { out: String(e.stdout || ''), code: e.status };
  }
};

const git = (dir, ...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();

// A repository with lib/a.js, lib/b.js, lib/c.js and the design committed;
// its short HEAD is the stamp a plan written now would carry.
function repo() {
  const dir = tmp('fankeel-stamp-');
  git(dir, 'init', '-q');
  git(dir, 'config', 'user.email', 'test@example.invalid');
  git(dir, 'config', 'user.name', 'test');
  git(dir, 'config', 'commit.gpgsign', 'false');
  fs.mkdirSync(path.join(dir, 'lib'));
  for (const f of ['a', 'b', 'c']) fs.writeFileSync(path.join(dir, 'lib', f + '.js'), f + '\n');
  fs.writeFileSync(path.join(dir, 'design.md'), DESIGN);
  git(dir, 'add', '-A');
  git(dir, 'commit', '-qm', 'base');
  return { dir, sha: git(dir, 'rev-parse', '--short', 'HEAD') };
}

const commitChange = (dir, rel) => {
  fs.writeFileSync(path.join(dir, rel), 'moved\n');
  git(dir, 'add', '-A');
  git(dir, 'commit', '-qm', 'move ' + rel);
};

const briefLines = (dir, file) => {
  const { out, code } = run(dir, file, 'brief', '1');
  assert.equal(code, 0, out);
  return fs.readFileSync(out.trim().replace(/^fankeel ledger — /, ''), 'utf8').split('\n');
};

test('lint names a plan header with no Planned at line, and is clean once it carries one', () => {
  const dir = tmp('fankeel-stamp-');
  fs.writeFileSync(path.join(dir, 'design.md'), DESIGN);
  const file = path.join(dir, 'plan.md');
  fs.writeFileSync(file, plan(null));
  const missing = run(dir, file, 'lint');
  assert.equal(missing.code, 1);
  assert.match(missing.out, /lint: 1 findings/);
  assert.match(missing.out, /the plan header has no `\*\*Planned at:\*\* <sha>` line/);
  fs.writeFileSync(file, plan('ce8a705'));
  const present = run(dir, file, 'lint');
  assert.equal(present.code, 0, present.out);
  assert.match(present.out, /lint: clean/);
  fs.writeFileSync(file, plan('`ce8a70565`'));
  assert.equal(run(dir, file, 'lint').code, 0);
});

test('lint does not take a word that is not a sha for the stamp', () => {
  const dir = tmp('fankeel-stamp-');
  fs.writeFileSync(path.join(dir, 'design.md'), DESIGN);
  const file = path.join(dir, 'plan.md');
  for (const bad of ['later', 'ce8a7', 'HEAD']) {
    fs.writeFileSync(file, plan(bad));
    const r = run(dir, file, 'lint');
    assert.equal(r.code, 1, bad);
    assert.match(r.out, /no `\*\*Planned at:\*\* <sha>` line/, bad);
  }
});

test('lint leaves a plan dated before 2026-11-14 by its name alone, and holds one dated on or after it', () => {
  const dir = tmp('fankeel-stamp-');
  fs.writeFileSync(path.join(dir, 'design.md'), DESIGN);
  const old = path.join(dir, '2026-11-13-old.md');
  fs.writeFileSync(old, plan(null));
  const before = run(dir, old, 'lint');
  assert.equal(before.code, 0, before.out);
  const fresh = path.join(dir, '2026-11-14-new.md');
  fs.writeFileSync(fresh, plan(null));
  const after = run(dir, fresh, 'lint');
  assert.equal(after.code, 1);
  assert.match(after.out, /no `\*\*Planned at:\*\* <sha>` line/);
});

test('brief opens with a line naming the task files changed since the plan was written', () => {
  const { dir, sha } = repo();
  const file = path.join(dir, 'plan.md');
  fs.writeFileSync(file, plan(sha));
  commitChange(dir, 'lib/b.js');
  commitChange(dir, 'lib/c.js');
  const lines = briefLines(dir, file);
  assert.match(lines[0], /^# Task 1 — the first$/);
  assert.match(lines[1], /^> \*\*Changed since the plan was written\*\* \(`[0-9a-f]{7,40}\.\.HEAD`\): `lib\/b\.js` — re-read them/);
  // lib/c.js moved too, but it is in no Files block of this task.
  assert.doesNotMatch(lines[1], /lib\/c\.js/);
});

test('brief carries no such line when the task files are untouched, or the stamp is no commit git knows', () => {
  const { dir, sha } = repo();
  const file = path.join(dir, 'plan.md');
  fs.writeFileSync(file, plan(sha));
  commitChange(dir, 'lib/c.js');
  const untouched = briefLines(dir, file);
  assert.equal(untouched[1], '');
  assert.ok(!untouched.join('\n').includes('Changed since the plan was written'));
  fs.writeFileSync(file, plan('0000000'));
  const unknown = briefLines(dir, file);
  assert.ok(!unknown.join('\n').includes('Changed since the plan was written'));
});
