---
status: design-intent
last_verified: 2026-11-16
---

# 交棒任務在 profile 下自己走完 land — D 組：說明頁的 land 順序 Implementation Plan

**Goal:** 讓 `docs/01-guide/development.md` 的 worktree land 段照新的順序寫：`land.js merge` → `version.js` 加 `chore:` commit → `task.js land` → `land.js release` → `land.js clean`，說明 `land.js release` 為什麼存在、印什麼，並用一兩句說交棒中 `land.integration: merge` 時 guard 放行什麼、clean 先自證什麼。
**Architecture:** 只改說明頁一段文字（:405-418），換成三段：順序段（保留 `tests/worktree-land-order.test.js:35-41` 釘住的句子原文）、`land.js release` 段、交棒段；新測試檔釘順序、拿掉 "records nothing"、交棒句。措辭與 C 組 Task 2 改的 land skill 一致（`<item>` 與四個項目、release 的綠紅兩行）。
**Tech Stack:** Node.js `>=22.13`（`package.json` engines），`node:test`，沒有任何依賴套件。
**Spec:** [../../../.fankeel/build/task-20261116T080406/design.md](../../../.fankeel/build/task-20261116T080406/design.md)
**Planned at:** 5f8b4397f

## Global Constraints

- 這個 repo 沒有 `CLAUDE.md`，也沒有 `AGENTS.md`；慣例寫在 `CONTRIBUTING.md:8-10`。`node F:/ymlab/fankeel-dist/scripts/map.js` 在 HEAD 5f8b4397f 產生 `.fankeel/map.md`（2691 markdown files，9 planned）：說明頁歸 `docs/01-guide`，plan 歸 `docs/90-agent/plans`。
- 不加依賴：`package.json` 沒有 `dependencies`／`devDependencies`，engines `node >=22.13`。
- 全套測試指令：`node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`（`package.json` 的 `test`）。implementer 只跑自己的測試檔：`node --test tests/<檔名>.test.js`。
- 新測試檔要先 `git add`，`tests/source.test.js` 才看得到（`CONTRIBUTING.md` 的 Tests 列）；新測試檔用 4 個空白縮排（與 `tests/worktree-land-order.test.js` 相同）。
- `docs/01-guide/development.md` 已被釘住、必須原樣留著的句子（`tests/worktree-land-order.test.js:35-41`）：`` `merge: main into fk/<id8> before landing` ``、`` `No active entry for this session` ``、``Nothing checks that this merge happened: `land.js merge` and `task.js land` both pass a branch that never took `main` ``、`` `2d445bcb3`: twelve `main` commits not on `fk/3e073ad0`, suite record at `f45720ebc` ``；frontmatter `last_verified: 2026-11-14` 不動。
- `tests/version-prose.test.js:15-24`：說明頁要含 `nineteen`、`seventeen skills`，不得出現 `eighteen files`／`eighteen places`／`sixteen skills`——「Two parallel branches … the same nineteen version files」那句留著。
- `tests/contract.test.js:336-340` 讀這一頁的 hook 數句子，這次不碰那一段。
- 說明頁是給人看的 guide：英文、完整句子，與頁面其餘部分一致。
- commit 標題 `type: what changed, under 60 characters`（`tests/skills.test.js:915`）；升版不在任何一組，land 時在 main 合併後做（索引 :36）。

## Risks

- A 組印出的字和 `## 共用介面` 不同 — Task 1 — 動手前若 A 已合進這個分支，先 `grep -n "released land.lock\|suite red at\|not cleaning while away" scripts/land.js`；字不同就停下回報索引有誤，不自己改引文。
- C 組 Task 2 改 land skill 時用的佔位字與這頁不一致 — Task 1 — D 等 C 做完才開始（索引 build order）；動手前 `grep -n "not cleaning while away\|land.js release" skills/fankeel-land/SKILL.md`，C 用 `<item>` 這頁就用 `<item>`，不一致就停下回報。
- :46 也有一句 `records nothing`（說 nightly tier 的 `suite.js`），與這次無關 — Task 1 — 測試只釘 :415 那句的原文，:46 不動。
- 改寫時不小心動到被釘住的句子（換行位置也算，因為測試先把空白壓成一格，換行不影響，但字不能改）— Task 1 — 改完跑 `node --test tests/worktree-land-order.test.js tests/version-prose.test.js`。

## Task 1: 說明頁的 worktree land 順序改成以 land.js release 收尾

把 `docs/01-guide/development.md:405-418` 換成三段：新的順序、`land.js release` 的作用與兩行輸出（以及它存在的理由 `scripts/suite.js:533`），與交棒中的放行與自證。拿掉 "The `npm test` run on main records nothing and nothing enforces it"。

**Files:**
- Modify: `docs/01-guide/development.md:405-418` — worktree land 段換成三段
- Read: `tests/worktree-land-order.test.js` — :35-41 釘住的四句與 `last_verified: 2026-11-14`
- Read: `tests/version-prose.test.js` — `nineteen`、`seventeen skills` 的要求
- Read: `docs/90-agent/plans/2026-11-16-handover-land-c-text.md` — Task 2 的 land skill 措辭（`<item>`、四個項目、release 的綠紅兩行）
- Read: `docs/90-agent/plans/2026-11-16-handover-land-index.md` — `## 共用介面` 的 `land.js release`、land-log `test` 行、clean 交棒中的拒絕與自證行
- Read: `scripts/suite.js` — :533 對有 worktree 的 entry 拒絕 `--tree`
- Test: `tests/guide-land-order.test.js`

**Interfaces:**
- Consumes: `land.js release`（綠 `land.js: released land.lock — suite green at <sha8> in <main>`，紅 `land.js: suite red at <sha8> in <main> — land.lock kept; fix it on main, or task.js stuck`）、land-log `test` 行、clean 交棒中的拒絕行 `land.js: not cleaning while away — <項>` 與四個 `<項>`（A 組，只引用文字）；`landAllows(kind, data, extra)` 的放行範圍（B 組，只描述行為，不寫名字或行號）
- Produces: none

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:494)

1. Write the failing test. 在 `tests/guide-land-order.test.js` 寫：

```js
'use strict';
// docs/90-agent/judgements/2026-11-16-handover-cleanup-lookback.md §3 改動 3
// and 2026-11-16-handover-profile-priority.md §3: the development guide gives
// the worktree order land.js merge → version.js and the chore: commit →
// task.js land → land.js release → land.js clean, says the post-merge check
// leaves a record (land.js release's land-log `test` line, because
// scripts/suite.js:533 refuses --tree for an entry with its own worktree), and
// says what a handover lets through under land.integration: merge.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const GUIDE = 'docs/01-guide/development.md';
const flat = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\s+/g, ' ');

test('the worktree order puts land.js release between task.js land and land.js clean', () => {
    const t = flat(GUIDE);
    let at = t.indexOf('The order is `land.js merge`');
    assert.ok(at >= 0, 'the order sentence');
    for (const s of [
        'then `node scripts/version.js <x.y.z>` and the `chore:` commit on `main`',
        'then `task.js land`',
        'then `land.js release --session <id>`',
        'then `land.js clean`',
    ]) {
        const i = t.indexOf(s, at);
        assert.ok(i > at, s + ' comes after the step before it');
        at = i;
    }
});

test('the post-merge check is land.js release, which leaves a record; "records nothing" is gone', () => {
    const t = flat(GUIDE);
    // :46 says the nightly tier "records nothing"; that sentence is about suite.js and stays.
    assert.doesNotMatch(t, /The `npm test` run on main records nothing/);
    assert.doesNotMatch(t, /nothing enforces it/);
    assert.doesNotMatch(t, /then `npm test` from the main checkout/);
    assert.doesNotMatch(t, /the `npm test` on `main` is then the only run/);
    assert.match(t, /so the `land\.js release` run on `main` is then the only run of the merged tree/);
    assert.match(t, /`node scripts\/land\.js release --session <id>` is the post-merge check, and it leaves a record/);
    assert.ok(t.includes('`land.js: released land.lock — suite green at <sha8> in <main>`'), 'the green line');
    assert.ok(t.includes('`land.js: suite red at <sha8> in <main> — land.lock kept; fix it on main, or task.js stuck`'), 'the red line');
    assert.match(t, /`suite\.js --tree` is refused for an entry that has its own worktree \(`scripts\/suite\.js:533`\)/);
});

test('under a handover with land.integration: merge, the guard lets the merge and the own clean through, and clean proves first', () => {
    const t = flat(GUIDE);
    assert.match(t, /Under a handover, after the plan-gate handover or `task\.js away`, and with the profile's `land\.integration` set to `merge`, the guard lets `land\.js merge` \(and `git merge main` into the branch\) and the task's own `land\.js clean --session <id>` through/);
    for (const w of [
        '`land.js: not cleaning while away — <item>`',
        '`merge not done`',
        '`<branch> is not in <base>`',
        '`no green test line on <main> after the merge`',
        '`<worktree> has uncommitted files`',
        '收工清單',
    ]) assert.ok(t.includes(w), w);
});
```

2. Run it and watch it fail:

```
node --test tests/guide-land-order.test.js
```

預期：三條全紅（頁裡還沒有 `The order is`、仍有 :415 的 `The npm test run on main records nothing`、沒有 `Under a handover`）。

3. Write the minimal implementation. 在 `docs/01-guide/development.md`，把 :405 的 `When the task ran in its own worktree, on branch` 起、到 :418 的 `on every one of them.` 為止的整段（下一行空行與 `` ## `skills-check.js` `` 標題不動），也就是這段：

```text
When the task ran in its own worktree, on branch `fk/<id8>` opened by
... (unchanged through) ...
then `npm test` from the main checkout, then `land.js clean`. If `main` has moved ...
... so the `npm test` on `main` is then the only run of the merged tree. ...
check the bump. The `npm test` run on main records nothing and nothing enforces it;
it is the post-merge check you make yourself. Two parallel branches
that each bumped would both rewrite the same nineteen version files and conflict
on every one of them.
```

換成下面三段，寫進 `docs/01-guide/development.md`（段與段之間空一行）：

```md
When the task ran in its own worktree, on branch `fk/<id8>` opened by
`task.js start` with the profile's `worktree` set, steps 3 to 5 move to after
`land.js merge` and run on `main`. The suite inside the worktree needs no bump,
because `lib/release.js` `unbumped` returns null on an `fk/` branch. The order is
`land.js merge`, then `node scripts/version.js <x.y.z>` and the `chore:` commit on
`main`, then `task.js land`, then `land.js release --session <id>`, then
`land.js clean`. If `main` has moved since the branch forked, first merge it into the task branch inside the worktree (`git merge main`, subject `merge: main into fk/<id8> before landing`). Run the suite there after that merge, so the green record describes what `land.js merge` will produce. Nothing checks that this merge happened: `land.js merge` and `task.js land` both pass a branch that never took `main`, and the green record then describes only the branch tip. task-20261113T134726 landed that way (`2d445bcb3`: twelve `main` commits not on `fk/3e073ad0`, suite record at `f45720ebc`), so the `land.js release` run on `main` is then the only run of the merged tree. Do all of this while the session's record is still active: `task.js land` stops with `No active entry for this session` on an ended one. A merge left to the user after the session ended lands with no `land` on the record, and `land.js clean` refiles no card.
`task.js land` reads the worktree's suite record, so it runs before `land.js clean`:
once the worktree is gone it stops with "is not a worktree any more". `land.js clean`
first refiles the card and any changed closing records into `docs/90-agent/records/`
(only after `task.js land` ran), printing `record:` lines before the process lines. `task.js land` does not
check the bump. Two parallel branches that each bumped would both rewrite the
same nineteen version files and conflict on every one of them.

`node scripts/land.js release --session <id>` is the post-merge check, and it
leaves a record. It refuses unless the land-log shows the `merge` step done, then
runs the suite in the main checkout — the `--command` it is given, otherwise the
daily tier of `.fankeel/suite.json`, otherwise the `test` script in
`package.json` — and writes a `test` line to the task's land-log, red or green.
Green prints `land.js: released land.lock — suite green at <sha8> in <main>` and
lets `.fankeel/land.lock` go. Red prints
`land.js: suite red at <sha8> in <main> — land.lock kept; fix it on main, or task.js stuck`
and keeps the lock, so no neighbour merges onto a `main` that is red. The check
is a subcommand of its own because `suite.js --tree` is refused for an entry that
has its own worktree (`scripts/suite.js:533`), so the suite record cannot
describe the main checkout; the land-log line is the record instead, and
`scripts/version.js` no longer lets the lock go when it bumps.

Under a handover, after the plan-gate handover or `task.js away`, and with the
profile's `land.integration` set to `merge`, the guard lets `land.js merge` (and
`git merge main` into the branch) and the task's own
`land.js clean --session <id>` through instead of queueing them. Before it
removes anything, `land.js clean` proves four things; when one fails it prints
`land.js: not cleaning while away — <item>`, where the item is `merge not done`,
`<branch> is not in <base>`, `no green test line on <main> after the merge` or
`<worktree> has uncommitted files`, leaves the worktree and the branch in place,
and queues the line for the 收工清單.
```

frontmatter 的 `last_verified: 2026-11-14` 不動（`tests/worktree-land-order.test.js:41` 釘住）。第一段 `If main has moved` 到 `refiles no card.` 的長行照原文逐字保留，只把其中 `the \`npm test\` on \`main\`` 換成 `the \`land.js release\` run on \`main\``。

4. Run it and watch it pass, then the files that pin this page:

```
node --test tests/guide-land-order.test.js
node --test tests/worktree-land-order.test.js tests/version-prose.test.js tests/contract.test.js
```

5. Commit:

```
git add tests/guide-land-order.test.js docs/01-guide/development.md
git commit -m "docs: guide land order ends in land.js release"
```

## Coverage

| promise | task |
|---|---|
| skills/fankeel-land/SKILL.md — 交棒段落；合併後測試改 `suite.js --session <id> --tree <main>`；merge→升版→`task.js land`→suite→`release`→clean 的順序 | 延伸到說明頁的部分在 Task 1（順序、`land.js release`、交棒兩句）；SKILL.md 本身是 C 組 Task 2；`suite.js --tree <main>` 那半句 struck — `scripts/suite.js:533` 對有 worktree 的 entry 拒絕 `--tree`，合併後檢查改由 `land.js release` 寫 land-log `test` 行（索引 :13） |
| 說明頁 `docs/01-guide/development.md:404-416` 的舊順序與 "records nothing" 那句 | Task 1 |
