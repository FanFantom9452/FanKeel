---
status: design-intent
last_verified: 2026-11-29
task: task-20261129T142248
---

# 做完怎麼算（D todo）Implementation Plan

**Goal:** `todo.js done` refuses a close that brings only a sha, and the done entries closed that way since 2026-10-29 get their named tests re-run, with the output attached, reopened, or listed for the user.
**Architecture:** `scripts/todo.js` gets an evidence check before `close` (`lib/todo.js`, not changed) and an `attachEvidence` after it, which appends `## 驗收證據` below the three sections, so `accept:` does not move. It also gets a `reopen` command that turns a done entry back to `ready`, locked on the failing test. The new `scripts/sha-only.js` selects the entries, re-runs each named test file (`tests/*.test.js` under `node --test`, `station-ui/src/**` under station-ui's own vitest with the prefix stripped), and writes `sha-only.md`. Task 3 runs it on the repository and commits the changed entries.
**Tech Stack:** Node >=22.13 (`package.json` engines), `node:test`, no new dependencies; `lib/todolint.js` `sections`/`lint`/`acceptHash`; `lib/todo.js` `parse`/`serialize`/`readFolder`/`folderOf`/`gapOf`/`barTitle`.
**Spec:** [2026-11-29-handoff-sweep-design.md](2026-11-29-handoff-sweep-design.md)
**Planned at:** 8c5cc0390

## Global Constraints

- There is no `CLAUDE.md` and no `AGENTS.md`. The conventions are in `CONTRIBUTING.md`: `scripts/*.js` are thin CLI wrappers, and nothing in `lib/` reaches into `scripts/`. The new logic stays in `scripts/todo.js` and `scripts/sha-only.js`. The one `lib/` change, `lib/todolint.js` `realArgv` in Task 3, is applied only when the six station-ui entries run 0 tests.
- Every exported name needs an importer (`CONTRIBUTING.md`, Tests row). `attachEvidence`, `reopen` and `EVIDENCE_HEADING` are imported by `scripts/sha-only.js`. `select`, `run`, `commandFor` and `failLine` are imported by `tests/sha-only.test.js`.
- A new test file has to be staged (`git add`) before `tests/source.test.js` can see it (`CONTRIBUTING.md`).
- TODO entry files are written only through `scripts/todo.js` (`CONTRIBUTING.md`, TODO entries row). Task 3 writes them through `attachEvidence`/`reopen`, never by hand.
- Indentation: 4 spaces in `scripts/`, 2 spaces in `tests/` (as in `scripts/todo.js` and `tests/todo-done-verify.test.js`).
- Test files take scratch dirs from `tests/tmp.js` and `delete process.env.NODE_TEST_CONTEXT` first (`tests/todo-done-verify.test.js:6`).
- A command in `## 驗收` is split into argv and never run through a shell (`docs/90-agent/reference/todo.md:60`). `node --test` takes only files under `tests/` (`lib/todolint.js:143`).
- Commit messages follow the repo's `feat:` / `test:` / `docs:` style, with a `Fankeel-Req: R<n>` trailer (`git log`).
- `title` is at most 28 columns, with a CJK character counting two (`MAX_TITLE_WIDTH`, `lib/todo.js`). A frontmatter value may not name a repository path bare (`tests/source.test.js`, quoted at `scripts/todo.js:100`), so the generated description backticks it.
- From a worktree session, `--root` must be the worktree's absolute path. `resolveRoot` from cwd can land in the main checkout (`scripts/todo.js:129-134`).

## Risks

- `reopen`'s generated `## 要做的` item opens with the test file's path. `lib/todolint.js` might not accept a `tests/` path as "the file that changes". — Task 2 — Task 2's red-to-green step runs `reopen` through `lint` in the fixture. If lint refuses, the item opens with the source file the entry's body names first, and the test fixture names one.
- An old done body may cite a path or line that is gone. `reopen` then refuses, because `checkFile` must pass for an open entry. — Task 3 — such entries get the line `重跑:不過→reopen被擋` in `sha-only.md` (in the `## 共用介面` shape), and land lists them for the user.
- `npx vitest run station-ui/<file>` from the repository root finds no `vite.config.ts` and runs 0 tests (found by group J2). `lib/todolint.js` `realArgv` still passes `station-ui/src/...` as the filter after switching cwd to station-ui. Whether vitest's filter matches that is unverified: there was no `station-ui/node_modules` to try it. — Task 2, Task 3 — `sha-only.js` runs station-ui files itself, from `station-ui/` with the prefix stripped. The six ready entries with that line (station-122, station-123, station-ui-29, -30, -32, -33) are run through `todo.js lint` in Task 3 step 4. If any runs 0 tests, step 5 strips the package prefix in `realArgv`, test first. No `run:` text can say "cd" without a shell, so the entries stay as they are.
- Abandoned entries are left out of R7's selection. A test re-run cannot speak for work nobody did. The design does not say this. — Task 2 — to take them in, delete the `abandoned` filter line in `select()`.
- Several hundred entries are selected (437 by a rough count, 81 naming a `tests/` file), and some named tests are slow. — Task 3 — it runs in the background with a 600 s per-file timeout.

## Task 1: `todo.js done` demands this run's output or the user's words

**Covers:** R6
**Components:** none
**Files:**
- Modify: `scripts/todo.js` — `FLAGS` gets `ran`, `user`; `evidenceRefusal()` before `todo.close`; `attachEvidence()` after it; `EVIDENCE_HEADING`; usage comment and `USAGE` text; exports
- Modify: `docs/90-agent/reference/todo.md` — the `record.js write` bullet (todo.md:171), after the sentence ending "land stops there and shows the user those lines." (:181)
- Read: `lib/todolint.js` — `sections(text).accept[].kind`, `acceptHash`
- Read: `lib/todo.js` — `parse`, `serialize`, `folderOf`, `isoDay`, `close`
- Test: `tests/todo-done-evidence.test.js`
- Test: `tests/todo-done-verify.test.js` — "todo.js done --session hears what the user typed" brings `--ran` and `--user`
- Test: `tests/todo-done-forged.test.js` — `done()` brings `--ran` and `--user SAID`, so `close`'s transcript check still does the refusing
- Test: `tests/todo-files.test.js` — the `eps-1` close (a `measure:` line) brings `--ran`

**Interfaces:**
- Consumes: `sections(text) → { accept: [{ kind: 'run'|'measure'|'user', … }] }` (`lib/todolint.js`); `todo.close(root, id, opts)` (`lib/todo.js`)
- Produces: `node scripts/todo.js done <id> --sha <sha> --ran <file>` / `--user "<原話>"`. A sha alone exits 1 with `todo done: <id> 只有 sha，要 --ran 或 --user`. Also `attachEvidence(root, id, { at, ranFile, ranText, user }) → boolean` and `EVIDENCE_HEADING = '## 驗收證據'`, both exported from `scripts/todo.js`.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test `tests/todo-done-evidence.test.js`:

In `tests/todo-done-evidence.test.js`, the whole file:

```js
'use strict';

// R6 (docs/90-agent/plans/2026-11-29-handoff-sweep-design.md §2): todo.js
// done on an entry whose ## 驗收 has run:/measure: takes this run's output
// (--ran), one with user: the user's words (--user); a sha alone is refused.
delete process.env.NODE_TEST_CONTEXT;
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const lib = require('../lib/todo.js');
const { main } = require('../scripts/todo.js');
const { acceptHash } = require('../lib/todolint.js');
const tmp = require('./tmp.js');

function git(dir, args) {
  return execFileSync('git', args, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

function write(dir, rel, text) {
  const file = path.join(dir, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

function commit(dir, msg) {
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-qm', msg]);
  return git(dir, ['rev-parse', 'HEAD']);
}

const RUN_BODY = [
  '來源：測試。',
  '',
  '## 要做的',
  '',
  '- lib/feature.js （新檔） 加 answer()',
  '',
  '## 驗收',
  '',
  '- run: node --test tests/feature.test.js',
  '',
  '## 不算完成',
  '',
  '- touch: lib/keep.js',
].join('\n');
const SAID = '頁面看過了，可以';
const USER_BODY = RUN_BODY.replace('- run: node --test tests/feature.test.js',
  '- run: node --test tests/feature.test.js\n- user: docs/page.md 「' + SAID + '」');

const FEATURE = "'use strict';\nfunction answer() { return 42; }\nmodule.exports = { answer };\n";
const REAL_TEST = "const test = require('node:test');\nconst assert = require('node:assert/strict');\n"
  + "test('answer', () => { assert.equal(require('../lib/feature.js').answer(), 42); });\n";

// A repository with the entry filed, then the work committed; `sha` is the work.
function repo(body) {
  const dir = tmp('fankeel-evidence-');
  git(dir, ['init', '-q']);
  git(dir, ['config', 'user.email', 'test@example.invalid']);
  git(dir, ['config', 'user.name', 'test']);
  git(dir, ['config', 'commit.gpgsign', 'false']);
  write(dir, 'README.md', 'x\n');
  commit(dir, 'chore: init');
  write(dir, '.fankeel/docs.json', JSON.stringify({ buckets: [
    { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
  fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
  write(dir, 'lib/keep.js', 'module.exports = 1;\n');
  commit(dir, 'chore: base');
  const made = lib.add(dir, { label: 'x', title: '回答功能', description: '回答功能', state: 'ready',
    body, accept: acceptHash(body) });
  commit(dir, 'docs: file x');
  write(dir, 'lib/feature.js', FEATURE);
  write(dir, 'tests/feature.test.js', REAL_TEST);
  const sha = commit(dir, 'feat: answer');
  return { dir, id: made.id, file: made.file, sha };
}

// A transcript under <CLAUDE_CONFIG_DIR>/projects/, as tests/todo-done-verify.test.js:267 builds it.
function transcript(t, said) {
  const held = [['CLAUDE_CONFIG_DIR', process.env.CLAUDE_CONFIG_DIR], ['CLAUDE_CODE_SESSION_ID', process.env.CLAUDE_CODE_SESSION_ID]];
  t.after(() => {
    for (const [k, v] of held) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  });
  const cfg = tmp('fankeel-evidence-cfg-');
  process.env.CLAUDE_CONFIG_DIR = cfg;
  delete process.env.CLAUDE_CODE_SESSION_ID;
  const session = 'sess-' + path.basename(cfg).replace(/[^a-z0-9]/gi, '').toLowerCase();
  write(cfg, 'projects/p/' + session + '.jsonl', JSON.stringify({ sessionId: session, type: 'user', message: { content: said } }) + '\n');
  return session;
}

function ranFile(text) {
  const file = path.join(tmp('fankeel-evidence-ran-'), 'ran.txt');
  fs.writeFileSync(file, text);
  return file;
}

const read = (r) => fs.readFileSync(path.join(r.dir, r.file), 'utf8');

test('a run: entry closed on a sha alone is refused with the one line, and stays open', () => {
  const r = repo(RUN_BODY);
  const out = main(['done', r.id, '--root', r.dir, '--sha', r.sha]);
  assert.equal(out.ok, false);
  assert.equal(out.text, 'todo done: ' + r.id + ' 只有 sha，要 --ran 或 --user');
  assert.match(read(r), /state: ready/);
});

test('a run: entry closes with --ran, keeps the output under ## 驗收證據 and its accept: hash', () => {
  const r = repo(RUN_BODY);
  const empty = main(['done', r.id, '--root', r.dir, '--sha', r.sha, '--ran', ranFile('')]);
  assert.equal(empty.ok, false);
  assert.match(empty.text, /是空的/);
  const out = main(['done', r.id, '--root', r.dir, '--sha', r.sha, '--ran', ranFile('ok 1 - answer\n# pass 1\n'), '--at', '2026-11-29']);
  assert.equal(out.ok, true, out.text);
  const e = lib.parse(read(r));
  assert.equal(e.state, 'done');
  assert.match(e.body, /## 驗收證據\n\n2026-11-29 實跑輸出（ran\.txt，2 行）：\n\n```text\nok 1 - answer\n# pass 1\n```/);
  assert.equal(acceptHash(e.body), e.accept, 'the three sections hash as before');
});

test('a user: entry needs the user\'s words: --ran alone is refused, --user with the session closes it', (t) => {
  const r = repo(USER_BODY);
  const ran = ranFile('ok 1 - answer\n');
  const half = main(['done', r.id, '--root', r.dir, '--sha', r.sha, '--ran', ran]);
  assert.equal(half.ok, false);
  assert.equal(half.text, 'todo done: ' + r.id + ' 驗收有 user:，要 --user "<使用者原話>"');
  const session = transcript(t, SAID);
  const out = main(['done', r.id, '--root', r.dir, '--sha', r.sha, '--session', session, '--ran', ran, '--user', SAID]);
  assert.equal(out.ok, true, out.text);
  assert.match(lib.parse(read(r)).body, new RegExp('使用者原話：「' + SAID + '」'));
});

test('an entry with no ## 驗收 still closes on a sha alone', () => {
  const dir = tmp('fankeel-evidence-legacy-');
  write(dir, '.fankeel/docs.json', JSON.stringify({ buckets: [
    { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
  fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
  const made = lib.add(dir, { label: 'x', title: 'old', description: 'old', state: 'ready' });
  const out = main(['done', made.id, '--root', dir, '--sha', 'abcdef1']);
  assert.equal(out.ok, true, out.text);
});
```

2. Run it and watch it fail:

```sh
node --test tests/todo-done-evidence.test.js
```

Expected: the first three tests fail. The sha-alone close succeeds, `--ran` is ignored, and there is no `## 驗收證據`. The legacy test passes.

3. Write the implementation in `scripts/todo.js`.

In `scripts/todo.js`, line 11 of the usage comment, replace the `done` line with:

```js
//   node todo.js done    <id> --sha <sha> --session <id> [--ran <output file>] [--user "<原話>"] [--disposition done|measured-no-change|abandoned] [--reason <text>] [--record <text> --commits <sha,sha>]
//                        an entry whose ## 驗收 has run:/measure: needs --ran, one with user: needs --user (R6)
```

In `scripts/todo.js`, change the line that loads `lib/todolint.js` to:

```js
const { lint, acceptHash, sections } = require('../lib/todolint.js');
```

In `scripts/todo.js`, after `insideRoot()` and before `const USAGE`, add:

```js
// R6 (docs/90-agent/plans/2026-11-29-handoff-sweep-design.md §2): closing as
// done an entry whose ## 驗收 has run: or measure: takes this run's output
// (--ran <file>), one with user: the user's own words (--user). A sha alone
// is refused before close runs anything; null when nothing is owed.
function evidenceRefusal(root, id, disposition, ran, user) {
    if (disposition !== 'done' || !todo.ID.test(String(id || ''))) return null;
    const folder = todo.folderOf(root);
    const full = folder ? path.join(root, folder, id + '.md') : '';
    if (!full || !fs.existsSync(full)) return null;
    const entry = todo.parse(fs.readFileSync(full, 'utf8'));
    if (entry.state === 'done') return null;
    const kinds = sections(entry.body).accept.map((a) => a.kind);
    const needRan = kinds.includes('run') || kinds.includes('measure');
    const needUser = kinds.includes('user');
    if (!needRan && !needUser) return null;
    const said = String(user || '').trim();
    if (!ran && !said) return 'todo done: ' + id + ' 只有 sha，要 --ran 或 --user';
    if (needRan && !ran) return 'todo done: ' + id + ' 驗收有 run:／measure:，要 --ran <這次的輸出檔>';
    if (needUser && !said) return 'todo done: ' + id + ' 驗收有 user:，要 --user "<使用者原話>"';
    if (ran) {
        let text;
        try {
            text = fs.readFileSync(path.resolve(ran), 'utf8');
        } catch (e) {
            return 'todo done: ' + id + ' --ran ' + ran + ' 讀不到';
        }
        if (!text.trim()) return 'todo done: ' + id + ' --ran ' + ran + ' 是空的';
    }
    return null;
}

// What a close carried, under ## 驗收證據 after the three sections, which end
// at the next heading (lib/todolint.js blocks), so accept: does not move: the
// last EVIDENCE_TAIL lines of the --ran output in a text fence, and the user's
// words. It goes before a ## 完成紀錄 if one is there, so recordOf
// (lib/todo.js) keeps reading only the record. scripts/sha-only.js reads the
// heading as "has evidence". False when there was nothing to attach.
const EVIDENCE_HEADING = '## 驗收證據';
const EVIDENCE_TAIL = 40;
const RECORD_HEADING = '## 完成紀錄';
function attachEvidence(root, id, { at, ranFile, ranText, user } = {}) {
    const folder = todo.folderOf(root);
    if (!folder) throw new Error('no todo folder under ' + root);
    const full = path.join(root, folder, id + '.md');
    const e = todo.parse(fs.readFileSync(full, 'utf8'));
    const day = at || todo.isoDay(Date.now());
    const parts = [];
    const text = ranText !== undefined ? String(ranText) : (ranFile ? fs.readFileSync(path.resolve(ranFile), 'utf8') : '');
    if (text.trim()) {
        const lines = text.replace(/\r\n?/g, '\n').replace(/\n+$/, '').split('\n');
        const name = ranFile ? path.basename(ranFile) : 'output';
        const cut = lines.length > EVIDENCE_TAIL ? '，末 ' + EVIDENCE_TAIL + ' 行' : '';
        parts.push(day + ' 實跑輸出（' + name + '，' + lines.length + ' 行' + cut + '）：\n\n```text\n'
            + lines.slice(-EVIDENCE_TAIL).join('\n').replace(/```/g, "'''") + '\n```');
    }
    const said = String(user || '').replace(/\s+/g, ' ').trim();
    if (said) parts.push(day + ' 使用者原話：「' + said + '」');
    if (!parts.length) return false;
    const block = (e.body.includes(EVIDENCE_HEADING) ? '' : EVIDENCE_HEADING + '\n\n') + parts.join('\n\n');
    const at2 = e.body.indexOf(RECORD_HEADING);
    e.body = at2 === -1
        ? e.body + '\n\n' + block
        : e.body.slice(0, at2).replace(/\s+$/, '') + '\n\n' + block + '\n\n' + e.body.slice(at2);
    fs.writeFileSync(full, todo.serialize(e));
    return true;
}
```

In `scripts/todo.js`, in `USAGE`, replace the second line with:

```js
    '       | done <id> --sha <sha> --session <id> [--ran <file>] [--user "<原話>"] [--disposition done|measured-no-change|abandoned] [--reason <text>] [--record <text> --commits <sha,sha>] | migrate    [--root <dir>]',
```

In `scripts/todo.js`, in `FLAGS`, replace `'append', 'reason', 'why'];` with:

```js
    'append', 'reason', 'why', 'ran', 'user'];
```

In `scripts/todo.js`, in `if (cmd === 'done')`, replace the lines from `if (!arg) return { text: USAGE, ok: false };` through `let shut;` with:

```js
            if (!arg) return { text: USAGE, ok: false };
            const owed = evidenceRefusal(root, arg, str('disposition') || 'done', str('ran'), str('user'));
            if (owed) return { text: owed, ok: false };
            let shut;
```

In `scripts/todo.js`, in the same branch, replace `return { text: 'fankeel todo: closed ' + shut.file, ok: true };` with:

```js
            if (shut.done) attachEvidence(root, arg, { at: str('at') || todo.isoDay(at), ranFile: str('ran'), user: str('user') });
            return { text: 'fankeel todo: closed ' + shut.file, ok: true };
```

In `scripts/todo.js`, replace `module.exports = { main };` with:

```js
module.exports = { main, attachEvidence, EVIDENCE_HEADING };
```

4. Update `docs/90-agent/reference/todo.md`. In the `record.js write` bullet, after the sentence ending `land stops there and shows the user those lines.`, add:

In `docs/90-agent/reference/todo.md`, inside the `record.js write` bullet, add:

```md
  Before any of that, `--disposition done` on an open entry whose `## 驗收`
  has `run:` or `measure:` needs `--ran <file>`, the output of those commands
  this time. One with `user:` needs `--user "<原話>"`, the user's own words. A
  sha alone exits 1 with `todo done: <id> 只有 sha，要 --ran 或 --user`, and
  the file is not touched. Once closed, the last 40 lines of the `--ran` file
  and the words go under a `## 驗收證據` heading after the three sections,
  before any `## 完成紀錄`. They sit outside the sections, so `accept:` holds.
  A `run: npx vitest run station-ui/<file>` line is run by hand as
  `cd station-ui && npx vitest run <file>`, after `npm ci` in `station-ui/`.
  From the repository root vitest finds no `vite.config.ts` and runs 0 tests.
```

5. Run it and watch it pass, then run the three tests whose closes now owe evidence:

```sh
node --test tests/todo-done-evidence.test.js tests/todo-reference-wording.test.js
node --test tests/todo-done-verify.test.js tests/todo-done-forged.test.js tests/todo-files.test.js
```

Expected: the first line passes. In the second, `todo-done-verify` "todo.js done --session hears what the user typed", every `todo-done-forged` case (now refused with `只有 sha，要 --ran 或 --user` instead of the transcript line), and `todo-files` "new writes an entry file…" fail on the new refusal.

6. Give the three tests what R6 asks for.

In `tests/todo-done-verify.test.js`, in the test 'todo.js done --session hears what the user typed in that session', replace the line `const shut = main(['done', r.id, '--root', r.dir, '--sha', sha, '--session', session]);` with:

```js
  // R6: USER_BODY has run:/measure: and user:, so the close brings this run's output and the words.
  const ran = path.join(tmp('fankeel-verify-ran-'), 'ran.txt');
  fs.writeFileSync(ran, 'ok 1 - answer\n');
  const shut = main(['done', r.id, '--root', r.dir, '--sha', sha, '--session', session, '--ran', ran, '--user', '頁面看過了，可以']);
```

In `tests/todo-done-forged.test.js`, replace the line `const done = (r, session) => main(['done', r.id, '--root', r.dir, '--sha', r.sha, '--session', session]);` with:

```js
// R6: BODY has run: and user:, so each close brings an output file and the
// words; what refuses a forged transcript is still close's session check.
function done(r, session) {
  const ran = path.join(tmp('fankeel-forged-ran-'), 'ran.txt');
  fs.writeFileSync(ran, 'ok 1 - answer\n');
  return main(['done', r.id, '--root', r.dir, '--sha', r.sha, '--session', session, '--ran', ran, '--user', SAID]);
}
```

In `tests/todo-files.test.js`, in the test 'new writes an entry file and no TODO.md, …', replace the line `const shut = main(['done', 'eps-1', '--root', dir, '--sha', 'abcdef1', '--session', 'sess-1'], NOW);` with:

```js
  // R6: eps-1 has a measure: line, so the close brings an output file and reaches close's checks.
  const ran = path.join(tmp('fankeel-todofiles-ran-'), 'ran.txt');
  fs.writeFileSync(ran, '5\n');
  const shut = main(['done', 'eps-1', '--root', dir, '--sha', 'abcdef1', '--session', 'sess-1', '--ran', ran], NOW);
```

Run them again:

```sh
node --test tests/todo-done-verify.test.js tests/todo-done-forged.test.js tests/todo-files.test.js tests/todo-close-late.test.js
```

Expected: all pass. The forged cases are refused with `user: no transcript for session …` again, and the one real transcript closes.

7. Commit:

```sh
git add scripts/todo.js docs/90-agent/reference/todo.md tests/todo-done-evidence.test.js tests/todo-done-verify.test.js tests/todo-done-forged.test.js tests/todo-files.test.js
git commit -m "feat: todo.js done wants --ran or --user, not a sha alone" -m "Fankeel-Req: R6"
```

## Task 2: `todo.js reopen` and `scripts/sha-only.js`

**Covers:** R7
**Components:** none
**Files:**
- Modify: `scripts/todo.js` — `reopen()` and the `reopen` command; `FLAGS` gets `test`; exports
- Modify: `scripts/sha-only.js` — （新檔） selection, re-run, attach or reopen, `sha-only.md`
- Modify: `docs/90-agent/reference/todo.md` — bullets for `todo.js reopen` and `scripts/sha-only.js`
- Read: `lib/todo.js` — `readFolder`, `parse`, `serialize`, `gapOf`, `barTitle`, `MAX_TITLE_WIDTH`, `isoDay`
- Read: `lib/todolint.js` — `sections`, `lint`, `acceptHash`
- Read: `scripts/docs-check.js` — `checkFile(root, file, 'todo')`
- Test: `tests/sha-only.test.js`

**Interfaces:**
- Consumes: `attachEvidence(root, id, { at, ranFile })`, `EVIDENCE_HEADING` (Task 1, `scripts/todo.js`)
- Produces: `node scripts/todo.js reopen <id> --why "<失敗行>" --test <tests/x.test.js|station-ui/src/x.test.tsx>`, which prints `fankeel todo: reopened <file>` or exits 1. `reopen(root, id, { why, test, at }) → { ok: true, file } | { ok: false, text }`. `node scripts/sha-only.js --root <abs> [--since YYYY-MM-DD] [--run --out <file>]`. `select(root, since) → [{ id, tests: string[] }]`. `run(root, { since, out, at }) → { lines: string[], refused: [{ id, text }] }`. `commandFor(root, file) → { cmd, args, cwd, shown }`. `failLine(output) → string`. Each line of `sha-only.md` is `- <id>｜<重跑:過|重跑:不過→reopen|重跑:不過→reopen被擋|沒有可重跑測試|沒跑成>｜<shown command, tests joined by " ; ", or 無>`.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test `tests/sha-only.test.js`:

In `tests/sha-only.test.js`, the whole file:

```js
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
const { acceptHash } = require('../lib/todolint.js');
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
```

2. Run it and watch it fail:

```sh
node --test tests/sha-only.test.js
```

Expected: `Cannot find module '../scripts/sha-only.js'`.

3. Write `reopen` in `scripts/todo.js`.

In `scripts/todo.js`, after `attachEvidence()` (Task 1), add:

```js
// R7 (handoff-sweep §2): a done entry whose named test fails on a re-run goes
// back to ready, locked on that test — the failing line in its body, the
// three sections built from the test file, accept: from them; a description
// or title the open-entry rules refuse is replaced, the test backticked so
// no bare path lands in frontmatter. The entry lint (run: red now) and
// docs-check run as for new; a refusal leaves the file as it was.
const REOPEN_TEST = /^(?:tests\/[A-Za-z0-9_./-]+\.test\.js|station-ui\/src\/[A-Za-z0-9_./-]+\.test\.tsx?)$/;
const HAS_SECTIONS = /^## (?:要做的|驗收|不算完成)[ \t]*$/m;
const columns = (s) => Array.from(String(s)).reduce((n, ch) => n + (/[ᄀ-￿]/.test(ch) ? 2 : 1), 0);
function clip(s, max) {
    let out = '';
    for (const ch of Array.from(String(s))) {
        if (columns(out + ch) > max) break;
        out += ch;
    }
    return out;
}
function reopen(root, id, { why, test, at } = {}) {
    const no = (t) => ({ ok: false, text: 'todo reopen: ' + id + ' ' + t });
    if (!todo.ID.test(String(id || ''))) return no('不是 kebab id');
    const said = String(why || '').replace(/\s+/g, ' ').replace(/^#+\s*/, '').trim();
    if (!said) return no('要 --why "<失敗行>"');
    if (!REOPEN_TEST.test(String(test || '')) || !fs.existsSync(path.join(root, test))) {
        return no('要 --test tests/<檔>.test.js 或 station-ui/src/<檔>.test.tsx，且檔案在');
    }
    const folder = todo.folderOf(root);
    const file = folder ? folder + '/' + id + '.md' : '';
    const full = file ? path.join(root, file) : '';
    if (!full || !fs.existsSync(full)) return no('沒有這條');
    const before = fs.readFileSync(full, 'utf8');
    const e = todo.parse(before);
    if (e.state !== 'done') return no('不是 done，不用重開');
    if (HAS_SECTIONS.test(e.body)) return no('已有 ## 要做的／## 驗收／## 不算完成，不自動重開');
    const was = e.done || {};
    const day = at || todo.isoDay(Date.now());
    const cmd = test.startsWith('tests/') ? 'node --test ' + test : 'npx vitest run ' + test;
    const body = e.body + '\n\n' + day + ' 重開：' + test + ' 重跑不過——' + said
        + '（原本 ' + (was.at || '?') + ' 以 ' + (was.sha || '?') + ' 關閉，沒有附實跑輸出）\n\n'
        + ['## 要做的', '', '- ' + test + ' 重跑不過，修到過', '', '## 驗收', '', '- run: ' + cmd, '',
            '## 不算完成', '', '- skip: ' + test].join('\n');
    const next = Object.assign({}, e, { state: 'ready', done: null, group: '', timing: '', stamp: '', body, accept: acceptHash(body) });
    if (!todo.gapOf(next.description)) {
        next.description = '現在：這條在 ' + (was.at || '之前') + ' 標了完成，但 `' + test + '` 這次重跑不過。'
            + '缺什麼：關閉時沒有附實跑輸出，壞掉沒人看到。不補會怎樣：條目寫著做完，功能其實是壞的，後來的人照錯的狀態往下做。';
    }
    if (!todo.barTitle(next.title)) {
        const tail = '｜重跑不過';
        next.title = clip(String(next.title || id).replace(/｜/g, ' ').trim(), todo.MAX_TITLE_WIDTH - columns(tail)) + tail;
    }
    const lintSaid = lint(body, { state: 'ready', froms: judgementPaths(root, body), root, plugin: PLUGIN });
    if (lintSaid.length) return { ok: false, text: refusal('not reopened ' + id + ' — as a ready entry the body fails the entry lint (lib/todolint.js):', lintSaid) };
    fs.writeFileSync(full, todo.serialize(next));
    const found = checkFile(root, file, 'todo');
    if (found.length) {
        fs.writeFileSync(full, before);
        return { ok: false, text: ['todo reopen: ' + id + ' not reopened — the entry names what the tree does not have:']
            .concat(found.map((f) => '  ' + f.tag + ': ' + f.what)).join('\n') };
    }
    return { ok: true, file };
}
```

In `scripts/todo.js`, in `FLAGS`, replace `'append', 'reason', 'why', 'ran', 'user'];` with:

```js
    'append', 'reason', 'why', 'ran', 'user', 'test'];
```

In `scripts/todo.js`, in `main()`, directly before `if (cmd === 'amend') {`, add:

```js
        if (cmd === 'reopen') {
            if (!arg) return { text: USAGE, ok: false };
            const back = reopen(root, arg, { why: str('why'), test: str('test'), at: str('at') || todo.isoDay(at) });
            return back.ok ? { text: 'fankeel todo: reopened ' + back.file, ok: true } : { text: back.text, ok: false };
        }
```

In `scripts/todo.js`, in the usage comment, after the `lint` line, add:

```js
//   node todo.js reopen  <id> --why "<失敗行>" --test <tests/x.test.js|station-ui/src/x.test.tsx>   done → ready, locked on that test (R7)
```

In `scripts/todo.js`, in `USAGE`, replace the last line with:

```js
    '       | rewrite <id> --body <file> --why <一句話> [--from <judgement>]... [--state ready|decision|watch|blocked --group --timing] | lint --all | lint <id> | reopen <id> --why <失敗行> --test <file>',
```

In `scripts/todo.js`, replace `module.exports = { main, attachEvidence, EVIDENCE_HEADING };` with:

```js
module.exports = { main, attachEvidence, EVIDENCE_HEADING, reopen };
```

4. Write `scripts/sha-only.js`.

In `scripts/sha-only.js`, the whole file:

```js
#!/usr/bin/env node
'use strict';

// R7 (docs/90-agent/plans/2026-11-29-handoff-sweep-design.md §2): the done
// entries closed on a sha alone. Selected: state done, done.at on or after
// --since, disposition not abandoned, ## 驗收 with no run:/measure:/user:,
// no ## 驗收證據. With --run, each one's named test files run again: all
// green attaches the output (todo.js attachEvidence), a red one reopens the
// entry on that test (todo.js reopen), none named is listed for the user.
//
//   node scripts/sha-only.js --root <abs dir> [--since YYYY-MM-DD]              list only
//   node scripts/sha-only.js --root <abs dir> [--since YYYY-MM-DD] --run --out <file>

const { parseArgs } = require('node:util');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const todo = require('../lib/todo.js');
const { sections } = require('../lib/todolint.js');
const { attachEvidence, reopen, EVIDENCE_HEADING } = require('./todo.js');

const SINCE = '2026-10-29';
const NAMED_TEST = /(?<![\w/.-])(?:tests\/[A-Za-z0-9_.-]+\.test\.js|station-ui\/src\/[A-Za-z0-9_./-]+\.test\.tsx?)/g;
const UI = 'station-ui/';
const VITEST = ['station-ui', 'node_modules', 'vitest', 'vitest.mjs'];
const TIMEOUT = 600000;

function testsNamed(root, body) {
    const out = [];
    for (const m of String(body || '').matchAll(NAMED_TEST)) {
        if (!out.includes(m[0]) && fs.existsSync(path.join(root, m[0]))) out.push(m[0]);
    }
    return out;
}

function select(root, since) {
    const folder = todo.folderOf(root);
    if (!folder) throw new Error('no todo folder under ' + root);
    const day = since || SINCE;
    return todo.readFolder(root, folder)
        .filter((e) => e.state === 'done' && e.done && e.done.at >= day && e.done.disposition !== 'abandoned')
        .filter((e) => !sections(e.body).accept.some((a) => ['run', 'measure', 'user'].includes(a.kind)))
        .filter((e) => !String(e.body || '').includes(EVIDENCE_HEADING))
        .map((e) => ({ id: e.id, tests: testsNamed(root, e.body) }))
        .sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));
}

// How one named test file runs. A tests/ file: node --test from root, TAP so
// failLine can read it. A station-ui file: station-ui's own vitest from
// station-ui/, the prefix stripped — from the repository root vitest finds no
// vite.config.ts and runs 0 tests (group J2, 2026-11-29). `shown` is what
// sha-only.md lists.
function commandFor(root, file) {
    if (!file.startsWith(UI)) {
        return { cmd: process.execPath, args: ['--test', '--test-reporter=tap', file], cwd: root, shown: 'node --test ' + file };
    }
    const rel = file.slice(UI.length);
    return { cmd: process.execPath, args: [path.join(root, ...VITEST), 'run', rel], cwd: path.join(root, 'station-ui'),
        shown: 'cd station-ui && npx vitest run ' + rel };
}

function rerun(root, file) {
    const c = commandFor(root, file);
    const env = Object.assign({}, process.env);
    delete env.NODE_TEST_CONTEXT;
    const r = spawnSync(c.cmd, c.args, { cwd: c.cwd, env, encoding: 'utf8', timeout: TIMEOUT, windowsHide: true, maxBuffer: 64 * 1024 * 1024 });
    return { ok: r.status === 0, out: String(r.stdout || '') + String(r.stderr || ''), shown: c.shown };
}

// The line a reopened entry quotes: the first TAP `not ok`, a vitest FAIL or
// ×, else the last line printed.
function failLine(out) {
    const s = String(out || '');
    const tap = /^\s*not ok \d+ - (.+)$/m.exec(s);
    if (tap) return 'not ok — ' + tap[1].trim();
    const vt = /^\s*(?:FAIL|×)\s+(.+)$/m.exec(s);
    if (vt) return 'FAIL — ' + vt[1].trim();
    return s.split('\n').map((l) => l.trim()).filter(Boolean).pop() || 'exit non-zero, no output';
}

function run(root, { since, out, at } = {}) {
    const day = at || todo.isoDay(Date.now());
    const picked = select(root, since);
    if (picked.some((e) => e.tests.some((t) => t.startsWith(UI))) && !fs.existsSync(path.join(root, ...VITEST))) {
        throw new Error('station-ui/node_modules has no vitest — run npm ci in station-ui/ first');
    }
    const dir = path.join(path.dirname(out), 'sha-only');
    fs.mkdirSync(dir, { recursive: true });
    const lines = [];
    const refused = [];
    for (const e of picked) {
        if (!e.tests.length) {
            lines.push('- ' + e.id + '｜沒有可重跑測試｜無');
            continue;
        }
        const runs = e.tests.map((t) => Object.assign({ file: t }, rerun(root, t)));
        const shown = runs.map((r) => r.shown).join(' ; ');
        const red = runs.find((r) => !r.ok);
        if (!red) {
            const file = path.join(dir, e.id + '.txt');
            fs.writeFileSync(file, runs.map((r) => '$ ' + r.shown + '\n' + r.out).join('\n'));
            attachEvidence(root, e.id, { at: day, ranFile: file });
            lines.push('- ' + e.id + '｜重跑:過｜' + shown);
            continue;
        }
        const back = reopen(root, e.id, { why: failLine(red.out), test: red.file, at: day });
        lines.push('- ' + e.id + '｜' + (back.ok ? '重跑:不過→reopen' : '重跑:不過→reopen被擋') + '｜' + shown);
        if (!back.ok) refused.push({ id: e.id, text: back.text });
    }
    return { lines, refused };
}

function main(argv) {
    const { values } = parseArgs({ args: argv, strict: false, options: {
        root: { type: 'string' }, since: { type: 'string' }, out: { type: 'string' }, run: { type: 'boolean' } } });
    const root = typeof values.root === 'string' ? values.root : '';
    if (!root || !path.isAbsolute(root)) return { text: 'sha-only: --root <absolute dir> is required — from a worktree the cwd can lead to the main checkout', ok: false };
    const since = typeof values.since === 'string' ? values.since : SINCE;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(since)) return { text: 'sha-only: --since is YYYY-MM-DD', ok: false };
    try {
        if (!values.run) {
            const picked = select(root, since);
            return { text: picked.map((e) => e.id + '｜' + (e.tests.join(' ') || '無'))
                .concat([picked.length + ' 條只有 sha（' + since + ' 起）']).join('\n'), ok: true };
        }
        if (typeof values.out !== 'string' || !values.out) return { text: 'sha-only: --run needs --out <file>', ok: false };
        const out = path.resolve(values.out);
        fs.mkdirSync(path.dirname(out), { recursive: true });
        const r = run(root, { since, out });
        fs.writeFileSync(out, r.lines.join('\n') + (r.lines.length ? '\n' : ''));
        const count = (k) => r.lines.filter((l) => l.includes('｜' + k + '｜')).length;
        const head = 'sha-only: ' + r.lines.length + ' 條 — 過 ' + count('重跑:過') + '，重開 ' + count('重跑:不過→reopen')
            + '，被擋 ' + count('重跑:不過→reopen被擋') + '，沒有測試 ' + count('沒有可重跑測試') + ' → ' + out;
        return { text: [head].concat(r.refused.map((x) => x.text)).join('\n'), ok: r.refused.length === 0 };
    } catch (e) {
        return { text: 'sha-only: ' + e.message, ok: false };
    }
}

if (require.main === module) {
    const { text, ok } = main(process.argv.slice(2));
    process.stdout.write(text + '\n');
    process.exit(ok ? 0 : 1);
}

module.exports = { select, run, commandFor, failLine, main };
```

5. Document both in `docs/90-agent/reference/todo.md`. After the `record.js write` bullet and before the `migrate` bullet, add:

In `docs/90-agent/reference/todo.md`, under `## Opening, listing and closing one`, add:

```md
- `node scripts/todo.js reopen <id> --why "<失敗行>" --test <file>` turns a
  done entry whose test fails on a re-run back to `ready`. `<file>` is a
  `tests/*.test.js` or a `station-ui/src/**/*.test.tsx`. The command drops
  `done:` and appends `<date> 重開：<file> 重跑不過——<why>` plus the three
  sections built on that file (`run:` it, `skip:` it). It writes a fresh
  `accept:` and replaces a description or title the open-entry rules refuse.
  The entry lint and docs-check run as for `new`. A refusal, including an
  entry that already has the three sections, exits 1 and leaves the file as
  it was.
- `node scripts/sha-only.js --root <abs dir> [--since YYYY-MM-DD]` lists the
  done entries closed on a sha alone: done on or after the day (2026-10-29 by
  default), not `abandoned`, a `## 驗收` with no `run:`, `measure:` or `user:`,
  and no `## 驗收證據`. Each line shows the test files the body names. With
  `--run --out <file>`, it runs each one again. A `tests/` file runs under
  `node --test`. A `station-ui/src/` file runs under station-ui's own vitest
  from `station-ui/`, with the prefix stripped (`npm ci` there first). All
  green attaches the output. A red one reopens the entry. No named test is
  listed. The out file has one line each:
  `- <id>｜<重跑:過|重跑:不過→reopen|重跑:不過→reopen被擋|沒有可重跑測試|沒跑成>｜<command or 無>`.
```

6. Run it and watch it pass:

```sh
node --test tests/sha-only.test.js tests/todo-done-evidence.test.js tests/todo-reference-wording.test.js
```

Expected: all pass. If `reopen` in the second test is refused by the entry lint on the `## 要做的` item, read the violation it prints. Make the item open with the first non-test path the old body names that exists. Add `lib/feature.js` to the fixture body of `fail-1` (`'修好了 lib/feature.js，tests/bad.test.js 會過。'` with `write(dir, 'lib/feature.js', 'x\n')`) and re-run.

7. Commit:

```sh
git add scripts/todo.js scripts/sha-only.js docs/90-agent/reference/todo.md tests/sha-only.test.js
git commit -m "feat: todo.js reopen and sha-only.js re-run sha-only done entries" -m "Fankeel-Req: R7"
```

## Task 3: Re-run the sha-only done entries in this repository

**Covers:** R7
**Components:** none
**Files:**
- Modify: `docs/90-agent/todo/*.md` — done entries get `## 驗收證據` or are reopened, written only by `scripts/sha-only.js`
- Modify: `lib/todolint.js` — `realArgv` strips the vitest package prefix from file arguments; only if step 4 finds 0 tests run
- Test: `tests/sha-only.test.js` — one case for that `realArgv` change, added with it
- Read: `scripts/sha-only.js` — the run
- Read: `scripts/todo.js` — `reopen`, `lint <id>`

**Interfaces:**
- Consumes: `node scripts/sha-only.js --root <abs> --run --out <file>` (Task 2); `runCheck(item, { root }) → { ok, exit, number, argv }` (`lib/todolint.js`)
- Produces: `.fankeel/build/task-20261129T142248/sha-only.md`, in the `## 共用介面` shape `- <id>｜<重跑:過|重跑:不過→reopen|重跑:不過→reopen被擋|沒有可重跑測試|沒跑成>｜<測試指令或 無>`. Land reads it.

**Dispatch:** implementer, sonnet — running the script and reading its output; the one conditional code change is given whole.

1. Install station-ui's dependencies in the worktree, then list what will run:

```sh
cd F:/ymlab/fankeel/.fankeel/worktrees/75b346b5/station-ui && npm ci
node F:/ymlab/fankeel/.fankeel/worktrees/75b346b5/scripts/sha-only.js --root F:/ymlab/fankeel/.fankeel/worktrees/75b346b5
```

Expected: one `<id>｜<tests or 無>` line per entry and a last line `<n> 條只有 sha（2026-10-29 起）`. Note `n` for the report.

2. Run it, in the background (`run_in_background`, it takes many minutes):

```sh
node F:/ymlab/fankeel/.fankeel/worktrees/75b346b5/scripts/sha-only.js --root F:/ymlab/fankeel/.fankeel/worktrees/75b346b5 --run --out F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/sha-only.md
```

Expected: `sha-only: <n> 條 — 過 <a>，重開 <b>，被擋 <c>，沒有測試 <d> → …sha-only.md`. Exit 1 when `c > 0`, with each refusal printed below. That is not a failure of the task: those entries are listed for the user.

3. Check the tree still passes its own TODO checks:

```sh
node F:/ymlab/fankeel/.fankeel/worktrees/75b346b5/scripts/todo-check.js --root F:/ymlab/fankeel/.fankeel/worktrees/75b346b5
node F:/ymlab/fankeel/.fankeel/worktrees/75b346b5/scripts/todo.js lint --all --root F:/ymlab/fankeel/.fankeel/worktrees/75b346b5
```

Expected: no new failure from a reopened entry. A reopened entry that fails here is a defect in Task 2's `reopen`: report it with its line, rather than editing the entry by hand.

4. Check the six ready entries whose `run:` is `npx vitest run station-ui/…` (station-122, station-123, station-ui-29, station-ui-30, station-ui-32, station-ui-33), now that `station-ui/node_modules` exists:

```sh
node F:/ymlab/fankeel/.fankeel/worktrees/75b346b5/scripts/todo.js lint station-122 --root F:/ymlab/fankeel/.fankeel/worktrees/75b346b5
```

Run it once per id. Each `run:` names a test file groups J1 and J2 have not written yet, so lint reports it red or missing. Record per id whether lint's vitest run found the file (`1 passed`/`failed`) or ran 0 tests (`No test files found`). Leave the entries as they are: the `run:` text cannot carry a `cd`. If no id ran 0 tests, skip step 5 and say so in the return.

5. Only if step 4 found 0 tests run: strip the package prefix in `lib/todolint.js`, test first.

In `tests/sha-only.test.js`, replace `const { acceptHash } = require('../lib/todolint.js');` with:

```js
const { acceptHash, runCheck } = require('../lib/todolint.js');
```

In `tests/sha-only.test.js`, at the end of the file, add:

```js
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
```

Run it and watch it fail:

```sh
node --test tests/sha-only.test.js
```

Expected: the new case fails: `got.argv` still ends with the fixture file under its station-ui/ prefix.

In `lib/todolint.js`, in `realArgv`, replace the line `if (sub[0] === 'npx' && sub[1] === 'vitest') return [process.execPath, path.join(root, findVitest(sub, root).rel), ...sub.slice(2)];` with:

```js
    if (sub[0] === 'npx' && sub[1] === 'vitest') {
        // runCheck spawns vitest from its own package (station-ui/), where a
        // filter still carrying the repository-root prefix matches no file.
        const vt = findVitest(sub, root);
        const rel = vt.pkg ? path.relative(root, vt.pkg).replace(/\\/g, '/') : '';
        const pre = rel ? rel + '/' : '';
        const strip = (t) => (pre && t.startsWith(pre) ? t.slice(pre.length) : t);
        return [process.execPath, path.join(root, vt.rel), ...sub.slice(2).map(strip)];
    }
```

Run the case and the entry-lint tests, then step 4's six lints again:

```sh
node --test tests/sha-only.test.js tests/todolint.test.js
```

Expected: all pass, and each of the six now reports `failed` or `passed` for its file, not `No test files found`. Commit:

```sh
git -C F:/ymlab/fankeel/.fankeel/worktrees/75b346b5 add lib/todolint.js tests/sha-only.test.js
git -C F:/ymlab/fankeel/.fankeel/worktrees/75b346b5 commit -m "fix: todolint runs station-ui vitest files without the station-ui/ prefix" -m "Fankeel-Req: R7"
```

6. Commit the changed entries:

```sh
git -C F:/ymlab/fankeel/.fankeel/worktrees/75b346b5 add -u docs/90-agent/todo/
git -C F:/ymlab/fankeel/.fankeel/worktrees/75b346b5 commit -m "docs: attach re-run output to sha-only done entries, reopen the red ones" -m "Fankeel-Req: R7"
```

Return the summary line from step 2, the count from step 1, the six lines from step 4, and whether step 5 ran.

## Coverage

| R | promise | task |
|---|---|---|
| R6 | `todo.js done` 在條目的 `## 驗收` 有 `run:`／`measure:` 時，要附那條指令這次的輸出（`--ran <file>`），有 `user:` 時要附使用者確認的原話 | Task 1 |
| R7 | 選取規則：`state: done`、done 日期 2026-10-29 以後、`## 驗收` 沒有 `run:`／`measure:`／`user:` 也沒有附輸出的條目，由腳本列出 | Task 2, Task 3 |
