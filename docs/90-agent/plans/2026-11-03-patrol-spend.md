---
status: design-intent
last_verified: 2026-11-03
---

# TODO 全表盤點 11-03（第二輪）Implementation Plan

**Goal:** 把今天到期的重量寫回「主對話 1h cache write 佔 29%」並讓它可以結案，其餘 Blocked 條目照盤點結果重新蓋章。
**Architecture:** 只動 `docs/90-agent/todo/` 底下的條目檔，不改程式。Task 1 在 spend-6 正文補上 11-03 的量測與結論；Task 2 到 4 把盤點查過、條件未滿足的七條 Blocked 的 `stamp:` 改成今天：FILE_CAP 是 3，所以分三批。fankeel-build 的 patrol 規則要同一批蓋章落在一個 commit，這裡以 FILE_CAP 為準，三批 commit 在同一站、同一分支連著落地。結案（`todo.js done spend-6`）留給 land，用 Task 1 的 commit sha。
**Tech Stack:** `scripts/usage-compare.js`、`scripts/todo-check.js`、`scripts/commit.js`。
**Spec:** [../records/task-20261103T101926/survey.md](../records/task-20261103T101926/survey.md)

## Global Constraints

- 條目檔的 frontmatter 欄位只改這裡寫明的那一個；`timing:`、`state:`、`group:` 不動（盤點結論：七條都沒有解除，`docs/90-agent/records/task-20261103T101926/survey.md` 的 `## Blocked`）。
- `stamp:` 的格式是 `YYYY-MM-DD`，今天是 `2026-11-03`。
- 條目正文是給人讀的繁體中文，新增的紀錄一段一個日期開頭，比照 spend-6 既有的 `2026-10-27 重量（…）：` 寫法。
- 量測只寫數字與「分母變了、不歸因」，不寫成「措施有效」（spend-6 正文 2026-10-27 那段的既有判斷）。
- 每個 task 跑完 `node scripts/todo-check.js` 必須是乾淨的。
- profile：land merge、no push；guard deny，別的 session 佔的檔一律不碰。
- 「前端設計：角色分畫面少點擊」（design-5）這次不做也不結案：使用者在 survey gate 選了另開獨立任務。land 印出的 `todo.js done design-5` 那行不要跑。

## Risks

- usage-compare 今天重跑的數字可能跟 survey 記的（28% → 15%、$2705.11 → $921.11、4307 → 89 sessions）不同，因為 11-02 那天的紀錄可能還在補 — Task 1 — 先重跑同一個指令，以重跑的數字為準，跟 survey 不同就在正文寫重跑的數字。

## Task 1: 「主對話 1h cache write 佔 29%」補 11-03 重量與結論

**Files:**
- Modify: `docs/90-agent/todo/spend-6.md` — 正文最後加一段 11-03 重量與結論
- Read: `scripts/usage-compare.js` — 只執行，不改

**Interfaces:**
- Consumes: none
- Produces: Task 1 的 commit sha，land 用它跑 `node scripts/todo.js done spend-6 --sha <sha>`

**Dispatch:** implementer, sonnet — 一段文字加一次量測，照著抄。

1. 重跑量測：

```
node scripts/usage-compare.js --before 2026-10-13..2026-10-19 --after 2026-10-27..2026-11-02
```

2. Write：在 `docs/90-agent/todo/spend-6.md` 的最後一行之後，空一行，加入這段（數字換成第 1 步實際印出的；跟下面不同時以實際的為準）：

```md
2026-11-03 重量（`node scripts/usage-compare.js --before 2026-10-13..2026-10-19 --after 2026-10-27..2026-11-02`）：1h cache write 佔總花費 28% → 15%，總花費 $2705.11 → $921.11，session 數 4307 → 89。分母又變了，只記佔比下降，不歸因。

2026-11-03 結論：完成標準的兩半都已成立。方案已選定並在 2026-10-20 落地（agent 回報超過 3000 字退回一次、跨 session 訊息超過 2000 字退回、回答「要離開」後在下一個問題壓縮）；閒置壓縮由 CC 2.1.314 自己做，分工已寫進 docs/01-guide/profile.md（compact-8）。1h write 佔比三次量測都在降：28% → 18% → 15%。結案。
```

3. 跑檢查：

```
node scripts/todo-check.js
```

預期最後一行沒有 `spend-6` 的錯誤。

4. 寫 commit 檔，回傳 `commit <file>`：第一行 `docs/90-agent/todo/spend-6.md`，空一行，message `docs: spend-6 records the 11-03 re-measure and its conclusion`。

## Task 2: Blocked 重新蓋章（一）

**Files:**
- Modify: `docs/90-agent/todo/station-70.md` — `stamp: 2026-11-01` → `stamp: 2026-11-03`
- Modify: `docs/90-agent/todo/audit-1.md` — 同上
- Modify: `docs/90-agent/todo/build-1.md` — 同上

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** implementer, sonnet — 每個檔改一行 frontmatter。

1. 每個檔只把 `stamp: 2026-11-01` 換成 `stamp: 2026-11-03`：

```
for f in station-70 audit-1 build-1; do sed -i 's/^stamp: 2026-11-01$/stamp: 2026-11-03/' docs/90-agent/todo/$f.md; done
git diff --stat -- docs/90-agent/todo/station-70.md docs/90-agent/todo/audit-1.md docs/90-agent/todo/build-1.md
```

預期 3 個檔、各 1 行增 1 行刪。

2. 跑檢查：

```
node scripts/todo-check.js
```

3. 寫 commit 檔，回傳 `commit <file>`：這幾個路徑各一行，空一行，message `docs: patrol 11-03 restamps station-70, audit-1, build-1`。

## Task 3: Blocked 重新蓋章（二）

**Files:**
- Modify: `docs/90-agent/todo/docs-1.md` — `stamp: 2026-11-01` → `stamp: 2026-11-03`
- Modify: `docs/90-agent/todo/foreign-1.md` — 同上
- Modify: `docs/90-agent/todo/model-4.md` — 同上

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** implementer, sonnet — 每個檔改一行 frontmatter。

1. 每個檔只把 `stamp: 2026-11-01` 換成 `stamp: 2026-11-03`：

```
for f in docs-1 foreign-1 model-4; do sed -i 's/^stamp: 2026-11-01$/stamp: 2026-11-03/' docs/90-agent/todo/$f.md; done
git diff --stat -- docs/90-agent/todo/docs-1.md docs/90-agent/todo/foreign-1.md docs/90-agent/todo/model-4.md
```

預期 3 個檔、各 1 行增 1 行刪。

2. 跑檢查：

```
node scripts/todo-check.js
```

3. 寫 commit 檔，回傳 `commit <file>`：這幾個路徑各一行，空一行，message `docs: patrol 11-03 restamps docs-1, foreign-1, model-4`。

## Task 4: Blocked 重新蓋章（三）

**Files:**
- Modify: `docs/90-agent/todo/security-1.md` — `stamp: 2026-11-01` → `stamp: 2026-11-03`

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** implementer, sonnet — 每個檔改一行 frontmatter。

1. 每個檔只把 `stamp: 2026-11-01` 換成 `stamp: 2026-11-03`：

```
for f in security-1; do sed -i 's/^stamp: 2026-11-01$/stamp: 2026-11-03/' docs/90-agent/todo/$f.md; done
git diff --stat -- docs/90-agent/todo/security-1.md
```

預期 1 個檔、各 1 行增 1 行刪。

2. 跑檢查：

```
node scripts/todo-check.js
```

3. 寫 commit 檔，回傳 `commit <file>`：這個路徑一行，空一行，message `docs: patrol 11-03 restamps security-1`。

## Coverage

| promise | task |
|---|---|
| spend-6 — 把量測寫回條目，並決定剩下的離開前壓縮與回報長度上限是否結案 | Task 1 |
| station-70、audit-1、build-1 — waiting on | Task 2 |
| docs-1、foreign-1、model-4 — waiting on | Task 3 |
| security-1 — waiting on | Task 4 |
| design-5 — needs the user | struck — 使用者選另開獨立任務 |
| Watch 21 條 — keep | struck — 沒有 stale，不動 |
