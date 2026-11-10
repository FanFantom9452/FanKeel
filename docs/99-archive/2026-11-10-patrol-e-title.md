---
status: current
last_verified: 2026-11-10
---

# 標題版本測試補陷阱 Implementation Plan

**Goal:** 讓 `tests/title.test.js` 在 `lib/title.js` 的 `versionFor` 被還原成 commit 1933959 之前的 transcript 掃描法時轉紅，還原回來轉綠。
**Architecture:** 在 `subagent()` 旁加一個 `trap()` 輔助，替同一個 subagents 目錄寫一份同名、帶另一個真 id 的 `agent-<id>.jsonl`。新做法只讀 `.prefix.json`，看不到它；舊做法會讀到它而顯示錯的版本。三個新案例各用陷阱釘住一條路徑。
**Tech Stack:** Node `>=22.13`（`package.json` 的 `engines.node`），`node:test` 與 `node:assert/strict`，不加任何依賴；暫存目錄一律走 `tests/tmp.js`。
**Spec:** ../records/task-20261109T235742/survey.md

## Global Constraints

Generated 2026-11-10 from `node F:/ymlab/fankeel-dist/scripts/map.js` (HEAD 9752f929d), `package.json` and the tests. The repository has no `CLAUDE.md` at its root, so nothing comes from one.

- `package.json`: `"private": true`, `"engines": { "node": ">=22.13" }`, no `dependencies` block; adding a dependency is not allowed.
- `package.json` scripts: `test` is `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`; `test:fast` adds `--test-skip-pattern=@slow`. An implementer runs only `node --test tests/title.test.js`; the parent runs the fast suite.
- `tests/title.test.js:1` opens with `'use strict';`, indents with 4 spaces, and takes scratch directories from `tests/tmp.js` (`tmp('title-')`), never `os.tmpdir()` directly; `tests/tmp.js` removes them on exit.
- `lib/title.js:15` `SCAN_CAP = 50`: at most 50 subagent files are opened, newest first. `lib/title.js:94` `versionFor` reads only `agent-<hex>.prefix.json`, and only when `state.buildVersion` equals the session transcript's `version`.
- The test world's session transcript carries `version: '2.1.317'` (`tests/title.test.js:20`), which is `subagent()`'s default `buildVersion`.
- The old scan matched `/^agent-[0-9a-f]+\.jsonl$/`, so a trap's `<id>` has to be hex (`a1`, `b2`).
- The lib is not changed. `lib/title.js` is touched only by the temporary mutation in Task 1 steps 5-7, and `git diff --stat lib/title.js` must print nothing at the end.
- Chat in 繁體中文; code, test names and commits stay as written. Commit message ends with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.
- Test-only change: no version bump, no plugin update.

## Risks
- The mutation restores the whole pre-1933959 `lib/title.js`, which may not export every name today's tests import — Task 1 step 5 — it checks that the file still exports `parseModel`, `prefixFor` and `retitle` (the run printing a `TypeError` instead of the three named failures means it does not, and the mutation is then cut down to `versionFor` and the `subagentFiles` regex alone).
- A trap `.jsonl` newer than the `.prefix.json` could hide a failure behind sorting order — Task 1 step 2 — `trap()` writes no utime, and the old scan has only the one `.jsonl` to find in each test, so order does not matter.
- A failed run mid-mutation leaves `lib/title.js` in its old shape — Task 1 steps 5-7 — the backup copy is made first and `git diff --stat lib/title.js` is the last command.

## Task 1: Trap `.jsonl` files and three cases that need them

**Files:**
- Modify: `tests/title.test.js` — add `trap()` beside `subagent()` and three test cases after `'a same-build prefix file of another family does not name this one'`
- Read: `lib/title.js` — `versionFor` (line 94), `subagentFiles` and `lastModel` define what the trap has to look like; steps 5-7 temporarily overwrite it with the pre-1933959 version and restore it, and a clean `git diff --stat lib/title.js` in step 7 is the proof
- Test: `tests/title.test.js`

**Interfaces:**
- Consumes: `world()`, `subagent(w, sid, id, model, ageMs, buildVersion = '2.1.317')`, `said(model)` and `ask(w, toolInput)` already in `tests/title.test.js`; `prefixFor`, `parseModel`, `retitle` from `lib/title.js`
- Produces: `trap(w, sid, id, model)` in `tests/title.test.js` — writes `<w.proj>/<sid>/subagents/agent-<id>.jsonl` holding one assistant line with `message.model` set to `model`; returns nothing. No later task uses it.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests and one scripted mutation.

- [ ] **Step 1: Write the failing check first**

Run the file as it stands so the green baseline is on record:

```sh
node --test tests/title.test.js
```

Expected: every test passes, `fail 0`.

- [ ] **Step 2: Write the `trap()` helper**

In `tests/title.test.js`, directly under the closing brace of `subagent()` (the line before `const ask = `), add:

```js
// The pre-1933959 versionFor read the model off the newest
// `agent-<id>.jsonl`. A `.jsonl` next to a prefix file is the bait it would
// take: the current code never opens it, so a version that shows up in a
// title came from the wrong source.
function trap(w, sid, id, model) {
    const sub = path.join(w.proj, sid, 'subagents');
    fs.mkdirSync(sub, { recursive: true });
    fs.writeFileSync(path.join(sub, 'agent-' + id + '.jsonl'), said(model));
}
```

- [ ] **Step 3: Write the three trap cases**

In `tests/title.test.js`, directly after the test `'a same-build prefix file of another family does not name this one'` and before `'with no subagent transcript the version is left out'`, add:

```js
test('a same-build prefix file names the version, not a transcript beside it', () => {
    const w = world();
    subagent(w, 's1', 'a1', 'claude-sonnet-5-5', 1000);
    trap(w, 's1', 'a1', 'claude-sonnet-5-4');
    assert.equal(ask(w, { subagent_type: 'fankeel:fankeel-reader', description: 'x' }), 'sonnet 5.5 · medium');
});

test('a prefix file from another build stays bare even when a transcript beside it names a version', () => {
    const w = world();
    subagent(w, 's1', 'a1', 'claude-sonnet-5', 1000, '2.1.200');
    trap(w, 's1', 'a1', 'claude-sonnet-5-3');
    assert.equal(ask(w, { subagent_type: 'fankeel:fankeel-reader', description: 'x' }), 'sonnet · medium');
});

test('a subagent transcript with no prefix file leaves the version out', () => {
    const w = world();
    trap(w, 's1', 'b2', 'claude-sonnet-5-3');
    assert.equal(ask(w, { subagent_type: 'fankeel:fankeel-reader', description: 'x' }), 'sonnet · medium');
});
```

- [ ] **Step 4: Run it and watch it pass against the current code**

```sh
node --test tests/title.test.js
```

Expected: `fail 0`, three more passes than step 1.

- [ ] **Step 5: Mutate — put the pre-1933959 `lib/title.js` back**

The mutation is the whole file as it stood before commit 1933959, which holds the `.jsonl` regex in `subagentFiles` and the `lastModel` loop in `versionFor`. Back up the current file first:

```sh
cp lib/title.js "$TEMP/title.current.js"
git show 1933959^:lib/title.js > lib/title.js
grep -c "^module.exports" lib/title.js
grep -n "parseModel\|prefixFor\|retitle" lib/title.js | tail -3
```

Expected: the file exports `parseModel`, `prefixFor` and `retitle`. If it does not, restore the backup (step 7) and instead edit only `subagentFiles`'s `.prefix\.json` back to `\.jsonl` and `versionFor`'s loop body to `const hit = lastModel(file, alias); if (hit) return hit.version;`.

- [ ] **Step 6: Run the file against the mutation and watch the three fail**

```sh
node --test tests/title.test.js
```

Expected: at least these three new tests fail:

- `a same-build prefix file names the version, not a transcript beside it` — `'sonnet 5.4 · medium' !== 'sonnet 5.5 · medium'`
- `a prefix file from another build stays bare even when a transcript beside it names a version` — `'sonnet 5.3 · medium' !== 'sonnet · medium'`
- `a subagent transcript with no prefix file leaves the version out` — `'sonnet 5.3 · medium' !== 'sonnet · medium'`

Three existing tests also go red under the old scan, because their prefix-file-only worlds have no `.jsonl` to find, and are expected reds, not a surprise: `an agent file and a transcript give alias, version and effort`, `tool_input.model wins over the frontmatter` and `the newest transcript names the version, not the most frequent`. Record all the failing names for the commit body in step 8. If none of the three fails, the trap is not reached: stop and report rather than commit.

- [ ] **Step 7: Restore, then prove the restore**

```sh
cp "$TEMP/title.current.js" lib/title.js
git diff --stat lib/title.js
node --test tests/title.test.js
```

Expected: `git diff --stat lib/title.js` prints nothing, and the run is `fail 0` again.

- [ ] **Step 8: Commit**

```sh
git add tests/title.test.js
git commit -m "test: title version cases carry a stale transcript as bait" -m "Mutation check: with lib/title.js put back to the pre-1933959 transcript scan, the three new cases fail (list every failing test name from step 6, including the three existing ones that also go red). Restored; git diff --stat lib/title.js is empty and the file is green."
```

## Coverage

| promise | task |
|---|---|
| 標題版本測試補陷阱 — 條目指向 tests/title.test.js，verify 的 adversary 已指出測試抓不到退化 — do now | Task 1 |
