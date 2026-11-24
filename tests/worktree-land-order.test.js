'use strict';
// land-16 (patrol 2026-11-13): the two worktree lands of 2026-11-13 each merged
// main into fk/<id8> first (a15381dfe, 1cc1b6fac), and 605f7e5a's record has no
// `land` because task.js land refuses an entry that is no longer active. The
// land skill and the development guide say both. users.md names station v2.
// land-16 (sweep 2026-11-14): task-20261113T134726 landed as 2d445bcb3 with
// twelve main commits not on fk/3e073ad0 and nothing refused it, so both pages
// say no script checks the main-into-branch merge.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const flat = (rel) => read(rel).replace(/\s+/g, ' ');

test('the refusal the pages quote is the one task.js land prints', () => {
    assert.match(read('scripts/task.js'), /fail\('No active entry for this session under ' \+ root\)/);
});

test('land.js merge does not check that main was merged into the branch', () => {
    assert.doesNotMatch(read('scripts/land.js'), /main into/);
});

test('land skill: main is merged into fk/<id8> before the worktree suite, and the order runs while the record is active', () => {
    const t = flat('skills/fankeel-land/SKILL.md');
    assert.match(t, /\(`git merge main`, no `-m` when handed over\), then run the suite; no script checks it\./);
    assert.match(t, /`No active entry for this session`/);
    assert.match(t, /`task\.js land` reads the worktree's suite record, so it runs before `land\.js clean`, and does not check the bump\./);
    assert.ok(t.indexOf('no script checks it.') < t.indexOf('`land.js merge` merges `fk/<id8>`'), 'the new sentences sit before the merge paragraph');
    assert.match(read('skills/fankeel-land/SKILL.md'), /^last_verified: 2026-11-16$/m);
});

test('development guide says the same two things, and that nothing checks the merge', () => {
    const t = flat('docs/01-guide/development.md');
    assert.match(t, /`merge: main into fk\/<id8> before landing`/);
    assert.match(t, /`No active entry for this session`/);
    assert.match(t, /Nothing checks that this merge happened: `land\.js merge` and `task\.js land` both pass a branch that never took `main`/);
    assert.match(t, /`2d445bcb3`: twelve `main` commits not on `fk\/3e073ad0`, suite record at `f45720ebc`/);
    assert.match(read('docs/01-guide/development.md'), /^last_verified: 2026-11-14$/m);
});

test('users.md names station v2 at /v2 and the versions station-ui/package.json pins', () => {
    const t = flat('docs/02-architecture/users.md');
    const dev = JSON.parse(read('station-ui/package.json')).devDependencies;
    assert.match(t, /`\/v2`/);
    assert.match(t, /`station-ui\/`/);
    assert.ok(t.includes('React ' + dev.react), 'React ' + dev.react);
    assert.ok(t.includes('Vite ' + dev.vite), 'Vite ' + dev.vite);
    assert.match(t, /`assets\/station-v2\/`/);
    assert.match(t, /roles ↔ render\.json: match/);
    assert.match(read('docs/02-architecture/users.md'), /^last_verified: 2026-11-24$/m);
});

test('land skill: a red or cut-off land resumes from land.js resume, which runs nothing', () => {
    const para = read('skills/fankeel-land/SKILL.md').split(/\r?\n\r?\n/).find((p) => p.startsWith('**Merge:** from the main repo root'));
    assert.ok(para, 'the **Merge:** paragraph of step 7');
    const t = para.replace(/\s+/g, ' ');
    assert.match(t, /`node <plugin>\/scripts\/land\.js resume --session <id>`/);
    assert.match(t, /runs nothing/);
    assert.match(t, /`merge`, `version`, `record`, `card`, `test` as `done`\/`begun`\/`pending`/);
    assert.match(t, /run its `next:` line; `next: none` is done, and `no land-log` means land as usual\./);
    assert.doesNotMatch(t, /investigate/);
    const land = read('scripts/land.js');
    assert.match(land, /resume/);
    assert.match(land, /no land-log for task-/);
});
