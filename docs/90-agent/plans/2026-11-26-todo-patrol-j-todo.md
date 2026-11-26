---
status: design-intent
task: task-20261126T144538
date: 2026-11-26
---

# TODO 全表盤點 J：條目換站 Implementation Plan

**Goal:** 把 9 條只剩驗收的 Ready 條目移到 Blocked 或 Watch。
**Architecture:** `scripts/todo.js` 沒有改 state 的動詞（`amend` 只收 `--timing`、`--group`、`--stamp`、`--append`，`lib/todo.js:607-663`），所以每條只手改 frontmatter 的 `state:` 一行，其餘一律用 `node scripts/todo.js amend`：timed 條目的 group、timing、stamp 和一段帶日期的說明都由它寫，它也替這次改動跑 docs-check。最後用 `node scripts/todo-check.js` 與 `node scripts/todo.js list` 驗。
**Tech Stack:** Node >=22.13（`package.json:8`）；只動 markdown 條目檔，不加依賴、不改程式。
**Spec:** [survey.md](../records/task-20261126T144538/survey.md)
**Planned at:** cf4e5fd27

## Global Constraints

- 只動本組 owns 的 9 個條目檔（index `2026-11-26-todo-patrol-index.md:48`）；test-19 由 I 組這輪建好並關掉，agent-4、audit-1、build-17、chartroom-1 在 cf4e5fd27 已蓋 2026-11-26，都不在本組；`scripts/todo.js`、`lib/todo.js`、`scripts/todo-check.js` 只讀。
- 四種 state 的定義照 `docs/90-agent/reference/todo.md:74-79`：`blocked` 等「一個 session 查得到的東西：日期、別的工作、上游版本」，timing 是 `on: MM-DD`、`after: <work>` 或 `upstream: <release>`；`watch` 等「只有碰到的人才知道的事件」，timing 是 `if: <event>`（`lib/todo.js:600` 的 `TIMING_KINDS`）。
- group 最多 28 欄、CJK 算兩欄（`lib/todo.js:647-648`）；stamp 寫 `YYYY-MM-DD`（`lib/todo.js:654`）；同 group 同 timing 的條目列在同一個 `### <group>` 下（`docs/90-agent/reference/todo.md:81-82`），所以同一批驗收的條目 group 與 timing 要一字不差。
- `amend --append` 只在 body 後加一段 `YYYY-MM-DD <text>`，不改舊字（`lib/todo.js:657-661`）；它會拒絕帶進樹裡沒有的路徑、符號或引用行（`scripts/todo.js:213-221`），所以 append 文字不放 backtick 路徑。
- 指令一律帶 `--root F:/ymlab/fankeel`，在主目錄跑（記憶：worktree 的 `--root` 會寫進主目錄）。
- commit 訊息符合 `.fankeel/profile.json:22` 的 `^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`，結尾 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`。
- 共用 checkout：只 `git add` 本 task 的條目檔，commit 前看 `git diff --cached --name-only`；多出別人的檔就停下回報，不 `git reset`、不 `git stash`。
- 每個 task 收尾前跑 `node scripts/todo-check.js --root F:/ymlab/fankeel`，它不能因本 task 的檔失敗。

## Risks

- survey 的 gate 選項寫「已做完只剩驗收的 8 條移到 Blocked」，但其中 ask-4、compact-9、pane-34、pane-35、survey-8 等的是使用者或某次濃縮親身碰到的事件，照 `todo.md:78-79` 是 Watch — Task 1、Task 2 — 本計畫照 todo.md 分：這五條進 Watch，station-ui-12、-24、-27、verify-11 進 Blocked；reviewer 或 plan gate 要改成全進 Blocked 時，只把對應步驟的 `state: watch` 換成 `state: blocked`、`if:` 換成 `after:`。
- `amend` 讀到 `state: ready` 就拒絕 `--group`（`lib/todo.js:627-629`）— 每一條 — 先手改 `state:` 一行再跑 amend；amend 回非零時條目檔保持原樣，先看訊息。
- `docs/90-agent/todo/verify-11.md` 在計畫時的 git status 顯示已修改（工作樹另一個 session 的改動）— Task 2 — 動它之前先 `git diff -- docs/90-agent/todo/verify-11.md`；有內容差異就停下回報，不把別人的改動一起 commit。

## Task 1: 三條移到 Watch（ask-4、compact-9、survey-8）

**Files:**
- Modify: `docs/90-agent/todo/ask-4.md` — `state: ready` 改 `watch`，amend 寫 group、timing、stamp、說明
- Modify: `docs/90-agent/todo/compact-9.md` — 同上
- Modify: `docs/90-agent/todo/survey-8.md` — 同上
- Read: `scripts/todo.js` — `amend` 的旗標（:204-223）
- Read: `lib/todo.js` — `amend` 的檢查（:607-663）
- Read: `scripts/todo-check.js` — 驗 timed 條目的規則（:61、:501）
- Read: `docs/90-agent/reference/todo.md` — 四種 state（:74-88）

**Interfaces:**
- Consumes: `node scripts/todo.js amend <id> [--timing <cond>] [--group <title>] [--stamp YYYY-MM-DD] [--append <text>]`，成功印 `amended: <path>`
- Produces: none

**Dispatch:** implementer, sonnet — 計畫帶了每一行要改的字與指令；照抄再跑檢查。

1. 先確認三條仍是 ready，沒有被別人動過：

```sh
cd F:/ymlab/fankeel && grep -n '^state:' docs/90-agent/todo/ask-4.md docs/90-agent/todo/compact-9.md docs/90-agent/todo/survey-8.md && git diff --stat -- docs/90-agent/todo/ask-4.md docs/90-agent/todo/compact-9.md docs/90-agent/todo/survey-8.md
```

預期三行都是 `state: ready`，diff 沒有輸出。

2. Write the state line. In `docs/90-agent/todo/ask-4.md`, `docs/90-agent/todo/compact-9.md` and `docs/90-agent/todo/survey-8.md`, in the frontmatter, replace the one line `state: ready` with:

```yaml
state: watch
```

3. 用 amend 寫 group、timing、stamp 與說明：

```sh
cd F:/ymlab/fankeel && node scripts/todo.js amend ask-4 --root F:/ymlab/fankeel --group "ask 截圖實機驗收" --timing "if: 使用者用 /fankeel-ask 貼真截圖，judge.images 的 ask、local、git 三種值各試一次" --stamp 2026-11-26 --append "TODO 全表盤點（task-20261126T144538）：判決 107、108 的 A1 到 A14 都已落地，只剩實機驗收，從 Ready 移到 Watch。碰到的人照完成條件記下三種值的實測結果後關掉這條。"
node scripts/todo.js amend compact-9 --root F:/ymlab/fankeel --group "濃縮實測" --timing "if: 下一次由 compact hook 觸發的對話濃縮" --stamp 2026-11-26 --append "TODO 全表盤點（task-20261126T144538）：保留使用者糾正的規則與測試都已在，只剩看一次真的濃縮留下了什麼，從 Ready 移到 Watch。碰到那次濃縮的 session 照完成條件寫實測紀錄後關掉這條。"
node scripts/todo.js amend survey-8 --root F:/ymlab/fankeel --group "盤點 gate 頁實點" --timing "if: 使用者在盤點的 survey gate 頁上點開本輪的 TODO" --stamp 2026-11-26 --append "TODO 全表盤點（task-20261126T144538）：survey gate 前印 gate 頁網址、頁上列本輪 TODO 都已做好，只剩使用者在頁上實際點一次，從 Ready 移到 Watch。"
```

預期三行 `amended: docs/90-agent/todo/<id>.md`。任一行非零就停下，照訊息修；不要手寫 group、timing、stamp。

4. 驗：

```sh
cd F:/ymlab/fankeel && node scripts/todo-check.js --root F:/ymlab/fankeel; node scripts/todo.js list --root F:/ymlab/fankeel | grep -E ' (ask-4|compact-9|survey-8) '
```

預期 todo-check 對這三個檔沒有失敗行；list 三行都以 `watch ` 開頭。

5. Commit：

```sh
cd F:/ymlab/fankeel && git add docs/90-agent/todo/ask-4.md docs/90-agent/todo/compact-9.md docs/90-agent/todo/survey-8.md && git diff --cached --name-only && git commit -m "docs: ask-4, compact-9, survey-8 wait on a check, so they sit under Watch" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

`git diff --cached --name-only` 只能列這三個檔。

## Task 2: Pane 兩條移到 Watch，verify-11 移到 Blocked

**Files:**
- Modify: `docs/90-agent/todo/pane-34.md` — `state: ready` 改 `watch`，amend 寫 group、timing、stamp、說明
- Modify: `docs/90-agent/todo/pane-35.md` — 同上，與 pane-34 同 group 同 timing
- Modify: `docs/90-agent/todo/verify-11.md` — `state: ready` 改 `blocked`，timing `on: 12-25`
- Read: `scripts/todo.js` — `amend` 的旗標（:204-223）
- Read: `lib/todo.js` — `amend` 對 `on:` 要 `MM-DD`（:642）
- Read: `scripts/todo-check.js` — 驗 timed 條目的規則（:61、:501）

**Interfaces:**
- Consumes: `node scripts/todo.js amend <id> [--timing <cond>] [--group <title>] [--stamp YYYY-MM-DD] [--append <text>]`
- Produces: none

**Dispatch:** implementer, sonnet — 計畫帶了每一行要改的字與指令；照抄再跑檢查。

1. 確認三條仍是 ready，verify-11 沒有別人的內容改動：

```sh
cd F:/ymlab/fankeel && grep -n '^state:' docs/90-agent/todo/pane-34.md docs/90-agent/todo/pane-35.md docs/90-agent/todo/verify-11.md && git diff -- docs/90-agent/todo/pane-34.md docs/90-agent/todo/pane-35.md docs/90-agent/todo/verify-11.md
```

預期三行 `state: ready`、diff 沒有內容行（只有換行符號差異時 git diff 不印內容）。diff 印出內容就停下回報。

2. Write the state lines. In `docs/90-agent/todo/pane-34.md` and `docs/90-agent/todo/pane-35.md`, replace `state: ready` with:

```yaml
state: watch
```

3. Write the state line. In `docs/90-agent/todo/verify-11.md`, replace `state: ready` with:

```yaml
state: blocked
```

4. 用 amend 寫其餘欄位（pane 兩條的 group、timing 一字不差，才會列在同一個 `### Pane 實機驗收` 下）：

```sh
cd F:/ymlab/fankeel && node scripts/todo.js amend pane-34 --root F:/ymlab/fankeel --group "Pane 實機驗收" --timing "if: 使用者重開 Claude Code 後，在下一個 gate 打開 Pane 的 TODO 分頁" --stamp 2026-11-26 --append "TODO 全表盤點（task-20261126T144538）：修正與測試已在、已送到安裝的外掛，只剩使用者實機看一次，從 Ready 移到 Watch。看到 TODO 分頁有清單就關。"
node scripts/todo.js amend pane-35 --root F:/ymlab/fankeel --group "Pane 實機驗收" --timing "if: 使用者重開 Claude Code 後，在下一個 gate 打開 Pane 的 TODO 分頁" --stamp 2026-11-26 --append "TODO 全表盤點（task-20261126T144538）：先用 id 查的修正已在、已送到安裝的外掛，只剩使用者實機點一次，從 Ready 移到 Watch。本輪每一列都點得開就關。"
node scripts/todo.js amend verify-11 --root F:/ymlab/fankeel --group "禁用寫法表 30 天檢討" --timing "on: 12-25" --stamp 2026-11-26 --append "TODO 全表盤點（task-20261126T144538）：四項都已落地，suite 已跑 ban-check.js，等 2026-12-25 的 30 天檢討，從 Ready 移到 Blocked。"
```

預期三行 `amended: …`。

5. 驗：

```sh
cd F:/ymlab/fankeel && node scripts/todo-check.js --root F:/ymlab/fankeel; node scripts/todo.js list --root F:/ymlab/fankeel | grep -E ' (pane-34|pane-35|verify-11) '
```

預期 todo-check 對這三個檔沒有失敗行；list 裡 pane-34、pane-35 以 `watch ` 開頭，verify-11 以 `blocked ` 開頭。

6. Commit：

```sh
cd F:/ymlab/fankeel && git add docs/90-agent/todo/pane-34.md docs/90-agent/todo/pane-35.md docs/90-agent/todo/verify-11.md && git diff --cached --name-only && git commit -m "docs: pane-34, pane-35 wait on a look under Watch; verify-11 waits for 12-25 under Blocked" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## Task 3: station 三條移到 Blocked（station-ui-12、station-ui-24、station-ui-27）

**Files:**
- Modify: `docs/90-agent/todo/station-ui-12.md` — `state: ready` 改 `blocked`，amend 寫 group、timing、stamp、說明
- Modify: `docs/90-agent/todo/station-ui-24.md` — 同上，與 station-ui-12 同 group 同 timing
- Modify: `docs/90-agent/todo/station-ui-27.md` — 同上
- Read: `scripts/todo.js` — `amend` 的旗標（:204-223）
- Read: `lib/todo.js` — `amend` 對 timing 的檢查（:607-663）
- Read: `scripts/todo-check.js` — 驗 timed 條目的規則（:61、:501）

**Interfaces:**
- Consumes: `node scripts/todo.js amend <id> [--timing <cond>] [--group <title>] [--stamp YYYY-MM-DD] [--append <text>]`
- Produces: none

**Dispatch:** implementer, sonnet — 計畫帶了每一行要改的字與指令；照抄再跑檢查。

1. 確認三條仍是 ready，沒有被別人動過：

```sh
cd F:/ymlab/fankeel && grep -n '^state:' docs/90-agent/todo/station-ui-12.md docs/90-agent/todo/station-ui-24.md docs/90-agent/todo/station-ui-27.md && git diff --stat -- docs/90-agent/todo/station-ui-12.md docs/90-agent/todo/station-ui-24.md docs/90-agent/todo/station-ui-27.md
```

預期三行都是 `state: ready`，diff 沒有輸出。

2. Write the state lines. In `docs/90-agent/todo/station-ui-12.md`, `docs/90-agent/todo/station-ui-24.md` and `docs/90-agent/todo/station-ui-27.md`, replace `state: ready` with:

```yaml
state: blocked
```

3. 用 amend 寫其餘欄位（三條的 group、timing 一字不差，才會列在同一個 `### station 重啟後重拍` 下）：

```sh
cd F:/ymlab/fankeel && node scripts/todo.js amend station-ui-12 --root F:/ymlab/fankeel --group "station 重啟後重拍" --timing "after: plugin update 並重啟 station 後，render reviewer 在 28888 重拍" --stamp 2026-11-26 --append "TODO 全表盤點（task-20261126T144538）：原始碼已改，28888 跑的仍是舊 dist，等重啟後重拍，從 Ready 移到 Blocked。"
node scripts/todo.js amend station-ui-24 --root F:/ymlab/fankeel --group "station 重啟後重拍" --timing "after: plugin update 並重啟 station 後，render reviewer 在 28888 重拍" --stamp 2026-11-26 --append "TODO 全表盤點（task-20261126T144538）：這條是匯總，等 station-ui-12 與 station-ui-26 收完後的同一次重拍，從 Ready 移到 Blocked。"
node scripts/todo.js amend station-ui-27 --root F:/ymlab/fankeel --group "station 重啟後重拍" --timing "after: plugin update 並重啟 station 後，render reviewer 在 28888 重拍" --stamp 2026-11-26 --append "TODO 全表盤點（task-20261126T144538）：Now 頁的 radio 從 11-20 起已是 44px，等重拍後的 a11y 掃描確認，從 Ready 移到 Blocked。"
```

預期三行 `amended: …`。任一行非零就停下，照訊息修；不要手寫 group、timing、stamp。

4. 驗：

```sh
cd F:/ymlab/fankeel && node scripts/todo-check.js --root F:/ymlab/fankeel; node scripts/todo.js list --root F:/ymlab/fankeel | grep -E ' (station-ui-12|station-ui-24|station-ui-27) '
```

預期 todo-check 對這三個檔沒有失敗行；list 三行都以 `blocked ` 開頭。

5. Commit：

```sh
cd F:/ymlab/fankeel && git add docs/90-agent/todo/station-ui-12.md docs/90-agent/todo/station-ui-24.md docs/90-agent/todo/station-ui-27.md && git diff --cached --name-only && git commit -m "docs: station-ui-12, -24, -27 wait on a recapture under Blocked" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

`git diff --cached --name-only` 只能列這三個檔。

## Coverage

| promise | task |
|---|---|
| ask-4 ask 截圖｜事後查不回 — waiting on 實機驗收，移到 Blocked | Task 1（照 todo.md 進 Watch，見 Risks） |
| compact-9 濃縮｜不保留使用者糾正 — waiting on 下一次由這個 hook 觸發的濃縮 | Task 1 |
| survey-8 盤點 gate｜只給 md 無頁 — waiting on 這一輪 gate 頁上實際點一次 | Task 1 |
| pane-34 Pane TODO｜survey 開著卻空白 — waiting on 使用者重開 Claude Code 後實機看一次 | Task 2 |
| pane-35 Pane 本輪 TODO｜點不開 — waiting on 同上的實機驗收 | Task 2 |
| verify-11 禁用寫法表｜自己先開 task 層 — waiting on 2026-12-25 的 30 天檢討 | Task 2 |
| station-ui-12 station 新 bundle｜沒重拍 — waiting on station 重啟後重拍 | Task 3 |
| station-ui-24 盤點五頁面｜render 沒到 ship — waiting on 同一次重拍 | Task 3 |
| station-ui-27 Now 選項 radio｜高 42px — waiting on 重拍後的 a11y 掃描確認 | Task 3 |
