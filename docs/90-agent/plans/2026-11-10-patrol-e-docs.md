---
status: design-intent
last_verified: 2026-11-10
---

# 全表盤點 E 組：文件與兩筆 Watch 條目 Implementation Plan

**Goal:** 補上 `skills/fankeel-explain/SKILL.md` 缺的 gate 規則句並更新 `last_verified`，關掉 altitude-1 的追蹤，把 stage-agents-10 的重跑交給使用者。
**Architecture:** skill 只加一句並指向 `plain-language.md`，不複製規則；`plain-language.md` 已涵蓋全部新規則，所以不改它。TODO 條目只經 `scripts/todo.js` 改。重跑 `claude --debug` 只有使用者能做，排在最後。
**Tech Stack:** Node `node --test`；文件檢查用 `scripts/docs-check.js`、`scripts/docs-audit.js`、`scripts/todo-check.js`；Claude Code 2.1.316。
**Spec:** [../records/task-20261110T050424/survey.md](../records/task-20261110T050424/survey.md)

## Global Constraints

- Skills: Keep an operation's skill thin. Do not copy routing tables, domain rules, or shared conventions out of the skill that owns them and into a wrapper.
- Documentation: A new or renamed page gets its index row in the same change. (This plan adds and renames no page.)
- TODO entries: the entry files under `docs/90-agent/todo/`, written by `scripts/todo.js`. There is no `TODO.md` here; `todo-check` refuses one beside the folder.
- Version numbers: Run `scripts/version.js` to move the number; hand-editing any of the eighteen files is how they stop agreeing. This plan does not touch a version.
- Skills keep `last_verified` frontmatter.
- Tests: `node --test`; a new test file has to be staged (`git add`) before `tests/source.test.js` can see it. This plan adds none.
- Prose for the user follows `docs/90-agent/reference/plain-language.md`: one thing per sentence, 160 columns at most, no bare codes.
- Nothing is committed by this plan's tasks; the release bump happens on main after the whole patrol lands.

## Risks

- `tests/skill-size.test.js` caps skill size, and Task 1 adds about 5 lines to SKILL.md — Task 1 — it runs `node --test tests/skill-size.test.js` first and shortens its sentence if the cap fails.
- `todo.js done` requires `--sha` and writes the entry itself — Task 2 — it reads the entry back with `todo-check.js` after the call and never edits the file by hand.
- `plain-language.md` contains a stray backtick pairing at the 「docs-check」 bullet (the `## Gate 前的白話說明` heading sits inside an inline code span) — Task 1 — it is not edited here (not in this plan's scope of change); `docs-check.js` output decides whether it is a finding.

## Task 1: fankeel-explain 補上 gate 的規則

**Files:**
- Modify: `skills/fankeel-explain/SKILL.md:6` — `last_verified` moves to 2026-11-10
- Modify: `skills/fankeel-explain/SKILL.md:100-104` — the paragraph under `## Controlled Chinese` names the `plain` block checks and points at plain-language.md
- Read: `lib/plain.js` — `plainProblem` (60 columns per clause, two 「的」 at most), `stockOpeners`, `DECISION_RULE_FROM`
- Read: `docs/90-agent/reference/plain-language.md` — already holds all four rules, the 60/兩個「的」 limits, `stock-opener` and `decision-shape`

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** implementer, sonnet — one paragraph of transcription plus a frontmatter date.

- [ ] **Step 1: Check the sizes before editing**

```sh
node --test tests/skill-size.test.js tests/skill-altitude-text.test.js
```

Both pass before the edit.

- [ ] **Step 2: Move last_verified**

In `skills/fankeel-explain/SKILL.md`, in the frontmatter at line 6, replace `last_verified: 2026-10-09` with:

```md
last_verified: 2026-11-10
```

- [ ] **Step 3: Replace the Controlled Chinese paragraph**

In `skills/fankeel-explain/SKILL.md`, replace the paragraph under `## Controlled Chinese` (lines 100-104, from `Where the profile's` to `(`proseProblem` in `lib/plain.js`).`) with:

```md
Where the profile's `model.lang` is 繁體中文, prose for the user follows
[plain-language.md](../../docs/90-agent/reference/plain-language.md): one
thing per sentence, at most 160 columns, the result first, and a name instead
of a code. A controlled stage's gate is sent back past either limit
(`proseProblem` in `lib/plain.js`), and also when its `plain` block — `done`,
`result`, `decide`, `risk`, printed before every gate — has a clause over 60
columns or more than two 「的」 (`plainProblem`). A decision page and a stock
opener such as 「值得注意的是」 are caught by docs-check. Where each rule is
checked is in plain-language.md; this skill does not repeat it.
```

- [ ] **Step 4: Run the tests and the doc checks**

```sh
node --test tests/skill-size.test.js tests/skill-altitude-text.test.js
node F:/ymlab/fankeel/scripts/docs-check.js --root F:/ymlab/fankeel
node F:/ymlab/fankeel/scripts/docs-audit.js --root F:/ymlab/fankeel
```

The two tests pass. `docs-audit.js` no longer lists `skills/fankeel-explain/SKILL.md` as drifted, and `docs-check.js` prints no new finding for it. If the size test fails, cut the last sentence of the paragraph and run again.

## Task 2: 關掉 altitude-1 追蹤

**Files:**
- Modify: `docs/90-agent/todo/altitude-1.md` — state becomes `done`, written by `scripts/todo.js done`
- Read: `lib/todo.js` — `close()` needs `--sha`; disposition is one of `done`, `measured-no-change`, `abandoned`

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** implementer, sonnet — one script call and a read-back.

使用者在 survey gate 決定：約 16 則 record 沒有任何一次改過分類、成功準則或 pick，所以關掉追蹤。skill 裡的 altitude 文字、`tests/skill-altitude-text.test.js` 和 `tests/skill-size.test.js` 的上限都不動。

- [ ] **Step 1: Close the entry**

```sh
node F:/ymlab/fankeel/scripts/todo.js done altitude-1 --sha e0e9d29ef --disposition measured-no-change --record "使用者在 2026-11-10 的 survey gate 決定關掉這筆追蹤。altitude 三段文字落地後約跑了 16 則 record，沒有證據顯示它改變過任何分類、成功準則或 pick。三段文字、tests/skill-altitude-text.test.js 與 tests/skill-size.test.js 的上限都保留，不刪。" --commits e0e9d29ef
```

It prints `fankeel todo: closed docs/90-agent/todo/altitude-1.md`.

- [ ] **Step 2: Read it back**

```sh
node F:/ymlab/fankeel/scripts/todo-check.js --root F:/ymlab/fankeel
node --test F:/ymlab/fankeel/tests/skill-altitude-text.test.js
```

`todo-check.js` reports no finding for `altitude-1`, and the altitude test still passes because no skill text was removed.

## Task 3: 用 Claude Code 2.1.316 重跑 stage-agents-10

**Files:**
- Modify: `docs/90-agent/todo/stage-agents-10.md` — the user's result is appended as a new `## <日期> 2.1.316 重跑` section on failure, or the entry is closed with `todo.js done` on success
- Read: `docs/90-agent/reference/subagents.md` — the entry's link

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** user — only the user can open `claude --debug` in auto mode, and no subagent can start a Claude Code session of its own version.

重跑的問題是：no verdict 在 2.1.314 修過之後還會不會出現，以及放行規則 `Edit(/.fankeel/build/**)` 有沒有被讀到。使用者自己做的步驟：

1. 確認版本。在終端機執行 `claude --version`，要看到 2.1.316 或更新。
2. 在這個專案目錄開 `claude --debug`，用 `Shift+Tab` 切到 auto mode，並確認 `.claude/settings.local.json` 還有 `Edit(/.fankeel/build/**)` 這一條。
3. 請它做三次寫入：Write `.fankeel/build/probe.md`；用一個子 agent（例如 fankeel-reader 之外的任一個會寫檔的）Write `.fankeel/build/probe-sub.md`；Edit 一個 `docs/90-agent/todo/` 底下的條目（10-14 出現過 no verdict 的路徑類型）。
4. 每次寫入看結果：成功，還是出現 "no verdict" / "blocked"。
5. 結束後在 `~/.claude/debug/` 找最新的檔，記下三件事：啟動時有沒有 `Adding … allow rule(s)` 且第一條是 `Edit(/.fankeel/build/**)`；每次寫入的 `permissionDecisionMs` 與其間有沒有 API request；有沒有 "no verdict" 的字樣。

做完後告訴 session 結果，由 session 把這幾件事寫進 `docs/90-agent/todo/stage-agents-10.md`：

- 三次都成功、沒有 "no verdict"：用 `node F:/ymlab/fankeel/scripts/todo.js done stage-agents-10 --sha <當時的 HEAD> --disposition measured-no-change --record "<日期>，Claude Code 2.1.316 在 auto mode 重跑三次寫入，都成功，規則有被讀到，沒有 no verdict。"` 關掉，因為條目的完成條件是「確認不再發生後關掉此條」。
- 任何一次出現 "no verdict"：條目不關，在條目底下加一段 `## <日期> 2.1.316 重跑`，寫出版本、哪一次失敗、失敗路徑、debug 檔名與上面第 5 點的三件事，條目維持 `watch`。

之後執行：

```sh
node F:/ymlab/fankeel/scripts/todo-check.js --root F:/ymlab/fankeel
```

沒有新的 finding 才算完成。

## Coverage

| promise | task |
|---|---|
| 飄移頁 skills/fankeel-explain/SKILL.md：頁面沒有一句已變錯，但不完整。`last_verified` 是 2026-10-09，之後 `lib/plain.js` 動了四次 | Task 1 |
| SKILL.md:18-21 只提 160 欄與「用名字代替代碼」，寫「either limit」，現在 gate 還多了四段 `plain` 的檢查 | Task 1 |
| plain-language.md 是否已涵蓋新規則（unknown） | Task 1 — read: it already covers the decision-page, `stock-opener`, four-part and 60/兩個「的」 rules, so only the skill changes |
| altitude-1：11-08 落地，其後約 16 則 record，沒記錄是否改過任何類別；needs the user | Task 2 |
| 〔altitude〕追蹤 altitude 幾行有沒有用：沒有，關掉追蹤 — 條目以 `todo.js done` 標完成，不刪 skill 裡的 altitude 文字 | Task 2 |
| stage-agents-10：沒有再發生，但內文「用 2.1.316 重跑」一步還沒做；do now | Task 3 |
