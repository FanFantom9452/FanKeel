---
status: design-intent
task: task-20261121T160736
---

# TODO 全表盤點（第四輪）— D desktop-hands Implementation Plan

**Goal:** 使用者在 Claude Code Desktop 用 `--debug` 啟動，照清單親手點 Pane 的第 1-7 步，再按遠端 chip 兩次（第 8、9 步）。session 依回報做三件事：補 users.md 一句；關掉 pane-21、pane-30、station-ui-21；封存 k-ready 與 l-bundle 兩份計畫和它們的 notes。哪一步沒過，就開一條 TODO，那條相關的檔不關。
**Architecture:** 程式都已落地：pressRemote 與兩句 toast（各有 zh、en、中英並陳三種）在 `hooks/pane.ts:910-944`，由 `tests/pane-remote-press.test.js:150-184` 鎖住。這組不改程式。三個 task 都是 `Dispatch: user`，照使用者手上的結果分開：Task 1 是第 1-7 步，管 pane-21 與 l-bundle；Task 2 是第 8、9 步，管 users.md 與 pane-30，並把 chip 的回報寫進 `.fankeel/build/task-20261121T160736/desktop-hands.md`；Task 3 讀那份回報，封存 k-ready 並關 station-ui-21。pane-30 只看第 8、9 步，pane-21 只看第 1-7 步，互不擋。文件只改一句。TODO 用 `scripts/todo.js` 關。計畫用 `scripts/archive.js` 封存：它會 `git mv` 進 `docs/99-archive/`，並把 `status: design-intent` 改成 `current`。
**Tech Stack:** Node ≥ 22.13（`package.json` engines）、`node --test`；`scripts/todo.js`、`scripts/archive.js`、`scripts/commit.js`、`scripts/todo-check.js`。
**Spec:** [survey.md](../records/task-20261121T160736/survey.md)
**Planned at:** 0052474a8

## Global Constraints

- 這個 repo 沒有 `CLAUDE.md`；慣例在 `CONTRIBUTING.md`。`docs/99-archive` 是 archive bucket（`.fankeel/map.md` filing）。
- `docs/90-agent/todo/*.md` 一律透過 `scripts/todo.js` 改，不手改（index :43；`CONTRIBUTING.md` 的 TODO entries 列）。`todo.js done <id> --sha <sha>` 一定要帶 `--sha`（`lib/todo.js:582`）。`--record <text> --commits <sha,sha>` 會在條目尾加完成紀錄（`lib/todo.js:589-593`）。
- `todo.js new` 的 `--body` 至少 200 字（`lib/todo.js:28` `MIN_BODY_CHARS = 200`），而且要有一行以 `完成條件：` 開頭（`lib/todo.js:35`）。`--state` 只能是 `ready`、`decision`、`blocked`、`watch`（`lib/todo.js:315`、`:540`）。新條目的路徑要等 `todo.js` 配號後才知道，它會印出來；那個路徑要跟同一次 commit 一起加進去。
- `docs/02-architecture/users.md` 的 `last_verified: 2026-11-18` 不能動（`tests/worktree-land-order.test.js:53`）。同檔要留著這幾段字：`` `/v2` ``、`` `station-ui/` ``、`React 19.3.1`、`Vite 8.3.8`、`` `assets/station-v2/` ``、`roles ↔ render.json: match`（同檔 :47-52）。`status: current`、`## Frame`、`## Roles` 與角色表頭也照舊（`tests/users-doc.test.js:15-21`）。這一頁用英文寫，Pane 段一句一行，前面縮兩格。
- 計畫只用 `node scripts/archive.js <page.md>...` 封存，它會 `git mv` 並改 status（`scripts/archive.js:65-78`）。這是移動，不是刪除，所以計畫與 notes 列在 `Modify:` 下，不列在 `Delete:` 下。不手改 frontmatter，也不另外 `git mv`。
- 不手改任何 `version:` 行；版本由 `scripts/version.js` 在 release 時寫（`CONTRIBUTING.md` 的 Version numbers 列）。
- commit 走 `scripts/commit.js`，訊息用英文 conventional 格式，結尾加 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`。
- 和使用者對話用繁體中文。網址單獨放一行，不接中文標點。
- `--debug` 的 log 在 `~/.claude/debug/<session id>.txt`（`docs/90-agent/records/task-20261121T152016/survey.md:20`）。pane-30 的完成條件要每次按壓都有結果與 debug log，所以第 8、9 步一定要在 `--debug` 啟動的 session 裡按，不能豁免。

## Risks

- 使用者沒用 `--debug` 啟動，第 8、9 步就沒有 log 可記 — Task 2 — 第 1 步先確認 log 檔在；不在就請使用者用 `--debug` 重開 Desktop，只重按第 8、9 步，不關 pane-30。
- Desktop 上 toast 可能畫不出來，host 介面在本機沒有型別檔可查（k-ready Risks :37）— Task 2 — 第 8、9 步任一步不對，就不寫 users.md、不關 pane-30，改開一條 TODO（第 3 步的「沒過」分支）。Task 3 讀到 `fail` 就不關 station-ui-21。
- Pane 的語言可能是 zh、en 或中英並陳，toast 原文會跟著換（`hooks/pane.ts:911-913`）— Task 2 — 三種 `REMOTE_BUSY` 原文都算過；`REMOTE_NONE` 的三種（`:916-918`）算沒過，因為那表示 `$.command.run` 在這個 host 上不存在。
- 第 7 步「長清單要捲動還是截斷」沒有任何文件寫明預期（survey `task-20261121T152016` 的 unknown 行）— Task 1 — 使用者看過後說哪一種對，就照那句判斷；使用者說「不對」才算第 7 步沒過。
- archive.js 封存後，其他還沒封存的計畫仍會寫著舊路徑（`archive.js refs` 在 0052474a8 量到 `2026-11-21-todo-patrol-*.md` 等檔）— Task 1、Task 3 — 這些是歷史紀錄，照 fd11d9dcc 的做法不改；archive.js 印出的 `still names` 清單會抄進完成紀錄。

## Task 1: Pane 實機第 1-7 步 — 關 pane-21，封存 l-bundle

**Files:**
- Modify: `docs/90-agent/todo/pane-21.md` — 用 `todo.js done` 關掉
- Modify: `docs/90-agent/plans/2026-11-19-station-redesign-l-bundle.md` — 用 `scripts/archive.js` 移進 `docs/99-archive/`，status 改成 current
- Modify: `docs/90-agent/plans/2026-11-19-station-redesign-l-bundle-notes.md` — 同一個 `archive.js` 指令一起移進 `docs/99-archive/`
- Read: `docs/90-agent/records/task-20261121T152016/survey.md` — 十步清單的出處（:24-33）
- Read: `scripts/archive.js` — 封存指令（:65-78）
- Read: `scripts/todo.js` — `done` 與 `new` 的參數（:9、:58-59）
- Note: 沒過時 `todo.js new` 開的新條目 `docs/90-agent/todo/pane-<n>.md`，檔名等配號才知道；照它印出的路徑，跟第 3 步的 commit 一起加進去。

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** user — Desktop 的點擊、滑過、縮放，只有使用者本人能做；subagent 和 `claude -p` 都沒有 Desktop 的 Pane。

1. session 把下面七步原樣貼給使用者（出自 `docs/90-agent/records/task-20261121T152016/survey.md:24-30`，第 1 步把 `--debug` 改成必要，因為 Task 2 要用那份 log），請使用者一次點完，每一步回一句看到什麼：

```
1. 用 `--debug` 啟動 Claude Code Desktop，開一個有 fankeel 任務的 session，打開 Pane。第 8、9 步要用這份 debug log，所以這一步不能省。
2. 依序點六個 tab：總覽、代理、Shell、任務、筆記、花費。每點一個，底線要移到它下面、字變粗，內容換成那一頁。計數 pill（tab 上的數字小框）寬度要剛好包住數字。
3. 滑鼠慢慢移過每個 tab、每個摺疊標頭、代理樹的箭頭、語言 EN、遠端 chip、監控站按鈕。指到的那個要變亮並上移 1px，移開就恢復原樣。這一步驗的是滑過訊息有沒有送到透明 hit 層。
4. 按住任一按鈕不放，它要變暗、下移 1px，放開後恢復。
5. 按底列的「監控站」，按鈕要顯示「開啟中…」，瀏覽器開好或 5 秒到了就恢復。
6. 用 Ctrl+加號、Ctrl+減號各縮放一次，回頭看 Pane 的格寬：tab 列、計數卡、底列都要對齊，不能被切掉或錯位。
7. 找一個有 9 個以上 agent 或 38 個計畫步驟的 session，看代理和任務兩頁，記下長清單是捲得動還是被截掉。
```

使用者沒回到的步驟當成沒過。

2. 判斷。第 1 步開得起來，第 2、3、4、5、6 步都過，第 7 步使用者說長清單的行為可以接受，才算過，往第 4 步做。

3. 沒過的話，pane-21 保持開著，l-bundle 也不封存。每一步沒過的地方合成一條 TODO，`<…>` 換成回報原文：

```
node F:/ymlab/fankeel/scripts/todo.js new --label pane --title "Pane｜Desktop 實點有步沒過" --state ready --link hooks/pane.ts --description "現在：2026-11-22 使用者在 Desktop 照清單點 Pane，第 <步號> 步沒過：<原文>。缺什麼：<那一步要看到、實際沒看到的東西>。不補會怎樣：Pane 在 Desktop 上的 <tab 切換／hover／按下／監控站／縮放／長清單> 跟文件說的不一樣。" --body "來源：task-20261121T160736 的 D 組 Task 1，清單出自 docs/90-agent/records/task-20261121T152016/survey.md:24-30。沒過的步驟與原話：<每步一句>。過了的步驟：<步號列表>。要做成：查 hooks/pane.ts 與 hooks/pane-tabs.ts 裡跟這些步驟有關的路徑並修好，再請使用者只重點沒過的那幾步。
完成條件：使用者在 Desktop 重點沒過的那幾步都過了；再關 pane-21，並跑 node scripts/archive.js docs/90-agent/plans/2026-11-19-station-redesign-l-bundle.md docs/90-agent/plans/2026-11-19-station-redesign-l-bundle-notes.md。"
node F:/ymlab/fankeel/scripts/todo-check.js
```

`todo.js new` 會印出新條目的路徑，todo-check 要通過。用 `scripts/commit.js` commit 那個印出的路徑，訊息是 `docs(todo): Pane Desktop check left steps open (pane-21 stays open)`。這個 task 到這裡結束，不做第 4、5 步。

4. 封存 l-bundle 計畫和它的 notes：

```
node F:/ymlab/fankeel/scripts/archive.js docs/90-agent/plans/2026-11-19-station-redesign-l-bundle.md docs/90-agent/plans/2026-11-19-station-redesign-l-bundle-notes.md
```

預期印出兩行 `archived docs/90-agent/plans/… -> docs/99-archive/…`。plan 那行帶 `status: design-intent -> current`；notes 沒有 frontmatter 時，印的是 `status left as it was`。Commit 這兩個移動，訊息是 `docs: archive the l-bundle plan, Pane checked on Desktop (pane-21)`，再記下這個 commit 的 short sha，下面寫作 `<l-sha>`。

5. 關 pane-21：

```
node F:/ymlab/fankeel/scripts/todo.js done pane-21 --sha <l-sha> --session c0bc1ec9-0efd-4385-8da6-8895efbb1cfd --record "使用者 2026-11-22 在 Desktop 照清單點完：六個 tab 切換 <第 2 步原文>；hover <第 3 步原文>；按下 <第 4 步原文>；監控站 <第 5 步原文>；縮放 <第 6 步原文>；長清單 <第 7 步原文>。l-bundle 計畫與 notes 已封存進 docs/99-archive；archive.js 說還寫著舊路徑的頁：<still names 清單>。" --commits <l-sha>
node F:/ymlab/fankeel/scripts/todo-check.js
```

預期第一行印 `fankeel todo: closed docs/90-agent/todo/pane-21.md`，todo-check 通過。用 `scripts/commit.js` commit `docs/90-agent/todo/pane-21.md`，訊息是 `docs(todo): close pane-21, checked on Desktop`。

## Task 2: 遠端 chip 第 8、9 步 — users.md 補一句，關 pane-30

**Files:**
- Modify: `docs/02-architecture/users.md` — 在 `The chip is a dot when connected, …`（:38）那一行之後插入一句，說明 toast 會講原因
- Modify: `docs/90-agent/todo/pane-30.md` — 用 `todo.js done` 關掉
- Modify: `.fankeel/build/task-20261121T160736/desktop-hands.md` — session 把第 8、9 步的回報、toast 原文、debug log 行，以及 `users-sha:` 寫進來。gitignored 的 build 目錄，不 commit
- Read: `hooks/pane.ts` — 六句 toast 的原文（:910-919）與 log 行的寫法（:937）
- Read: `scripts/todo.js` — `done` 與 `new` 的參數（:9、:58-59）
- Read: `scripts/commit.js` — 每次 commit 都走它
- Note: 沒過時 `todo.js new` 開的新條目 `docs/90-agent/todo/pane-<n>.md`，檔名等配號才知道；照它印出的路徑，跟第 3 步的 commit 一起加進去。

**Interfaces:**
- Consumes: none
- Produces: `.fankeel/build/task-20261121T160736/desktop-hands.md`。內容是下面這幾行：`8. pass|fail — <使用者原話>`、`log 8: <debug log 那次按壓的行>`、`9. pass|fail — <使用者原話>`、`toast: <原文>`、`log 9: <debug log 那次按壓的行>`；過了再加一行 `users-sha: <sha>`。

**Dispatch:** user — 遠端 chip 只有使用者能在 Desktop 上按；subagent 和 `claude -p` 都沒有 Desktop 的 Pane。

1. 確認 debug log 在。session 找 `~/.claude/debug/<這個 Desktop session 的 id>.txt`。檔案不在，表示 Task 1 第 1 步沒用 `--debug` 啟動。這時請使用者用 `--debug` 重開 Desktop 與 Pane，再做第 2 步。pane-30 的完成條件要兩次按壓都有 debug log，所以沒有 log 就不往下判斷。

2. session 把下面三步原樣貼給使用者（出自 `docs/90-agent/records/task-20261121T152016/survey.md:31-33`，第 9 步改成 log 一定要抄），並問 Pane 現在的語言是中文、EN 還是中英並陳：

```
8. session 閒置時按「遠端」chip，Remote Control 要打開，或者顯示連結。
9. 請 session 跑一個長 turn，例如讀一個大檔，在它還在跑的時候再按一次 chip。要出現「遠端沒打開：session 在跑」那句 toast（英文介面是 Remote Control not opened: the session is busy…）。請把 toast 原文抄下來。
10. 第 8、9 步任一步不對，就照原樣說出看到什麼。
```

每按一次，session 都去那份 debug log 搜 `fankeel pane: Remote Control`，把那次按壓的行抄下來。第 8 步打開了，就不會有 `not opened` 那行，這時記 `log 8: 沒有 Remote Control not opened 行`。log 檔裡同一種錯誤只記一次（`logOnce`，`hooks/pane.ts:88`），所以第 9 步要抄的是按下之後才新出現的那一行。第 10 步原文是「改回 build 修 hooks/pane.ts」，這一輪改成開一條 TODO（第 3 步），因為 `hooks/pane.ts` 不在任何一組的 owns 裡。

3. 判斷，並把回報照 Produces 的格式寫進 `.fankeel/build/task-20261121T160736/desktop-hands.md`。過的條件有兩個。第一，第 8 步 Remote Control 打開了，或顯示了連結。第二，第 9 步的 toast 原文是 `REMOTE_BUSY` 三種之一（`hooks/pane.ts:911-913`），而且 `log 9:` 有一行 `fankeel pane: Remote Control not opened, …`：

```
遠端沒打開：session 在跑，等它停下或打 /remote-control
Remote Control not opened: the session is busy. Wait for it to stop, or type /remote-control
遠端沒打開(Remote Control not opened)：session 在跑，等它停下或打 /remote-control
```

兩個都成立才算過，往第 4 步做。toast 若是 `REMOTE_NONE` 那三句（`:916-918`，「這裡不能代打指令」），表示 `$.command.run` 在這個 host 上不存在，算沒過。

沒過的話，在 `desktop-hands.md` 照實寫 `fail`，只開一條 TODO，然後停下：不寫 users.md，pane-30 保持開著。在 `F:/ymlab/fankeel` 下跑（`<…>` 換成回報原文）：

```
node F:/ymlab/fankeel/scripts/todo.js new --label pane --title "Pane｜遠端 chip 實按沒過" --state ready --link hooks/pane.ts --description "現在：2026-11-22 使用者在 Desktop 實按遠端 chip，<第 8 或第 9 步看到的原文>。缺什麼：pressRemote（hooks/pane.ts:920）在這種情況下沒有打開 Remote Control，或沒有顯示預期的 toast。不補會怎樣：使用者按了 chip 卻不知道為什麼沒反應。" --body "來源：task-20261121T160736 的 D 組 Task 2，清單出自 docs/90-agent/records/task-20261121T152016/survey.md:31-32。Pane 語言：<中文／EN／中英並陳>。第 8 步（閒置時按）：<回報原文>；debug log：<log 8 那一行>。第 9 步（turn 進行中按）：<回報原文>；toast：<原文或「沒出現」>；debug log：<log 9 那一行>。要做成：查 \$.command.run 在這種情況下被拒的原因，修 hooks/pane.ts，用 tests/pane-remote-press.test.js 鎖住。
完成條件：Desktop 上閒置時按 chip 會打開 Remote Control，turn 進行中按會出現 REMOTE_BUSY 那句 toast，兩次都記下 debug log；再補 users.md 的 chip 句、關 pane-30 與 station-ui-21，並封存 k-ready 計畫與 notes。"
node F:/ymlab/fankeel/scripts/todo-check.js
```

`todo.js new` 會印出新條目的路徑，todo-check 要通過。用 `scripts/commit.js` commit 那個印出的路徑，訊息是 `docs(todo): the remote chip failed on Desktop (pane-30 stays open)`。

4. 寫 users.md。在 `docs/02-architecture/users.md` 裡找到這一行：`  The chip is a dot when connected, a hollow ring when not, and a dashed ring where the session file cannot be read; the version follows when it fits.`。在它之後插入下面這一行，前面同樣縮兩格：

```md
  Pressing the chip runs /remote-control; when the host refuses it, a toast says why — the session is busy, so wait for it to stop or type /remote-control, or this surface cannot run the command, so type it.
```

5. 跑文件檢查：

```
node --test tests/users-doc.test.js tests/worktree-land-order.test.js
```

預期全綠。紅了就先看 `last_verified:` 有沒有被動到，那一行必須還是 `2026-11-18`。

6. Commit users.md：

```
docs/02-architecture/users.md

docs(users): the remote chip says why a press opened nothing (pane-30, checked on Desktop)
```

把 commit 的 short sha 加在 `.fankeel/build/task-20261121T160736/desktop-hands.md` 最後一行，寫成 `users-sha: <sha>`，下面寫作 `<users-sha>`。

7. 關 pane-30：

```
node F:/ymlab/fankeel/scripts/todo.js done pane-30 --sha <users-sha> --session c0bc1ec9-0efd-4385-8da6-8895efbb1cfd --record "使用者 2026-11-22 在 --debug 啟動的 Desktop 各按一次遠端 chip（Pane 語言：<語言>）。閒置時：<第 8 步原文>；debug log：<log 8>。turn 進行中：toast 是「<第 9 步 toast 原文>」；debug log：<log 9>。被拒時顯示原因的程式在 9deeda8a8，tests/pane-remote-press.test.js:150-184 鎖住；users.md 補了 chip 被拒那句。" --commits 9deeda8a8,<users-sha>
node F:/ymlab/fankeel/scripts/todo-check.js
```

預期第一行印 `fankeel todo: closed docs/90-agent/todo/pane-30.md`，todo-check 通過。用 `scripts/commit.js` commit `docs/90-agent/todo/pane-30.md`，訊息是 `docs(todo): close pane-30, the remote chip checked on Desktop`。

## Task 3: k-ready 第三項 — 封存 k-ready，關 station-ui-21

**Files:**
- Modify: `docs/90-agent/plans/2026-11-19-station-redesign-k-ready.md` — 用 `scripts/archive.js` 移進 `docs/99-archive/`，status 改成 current
- Modify: `docs/90-agent/plans/2026-11-19-station-redesign-k-ready-notes.md` — 同一個 `archive.js` 指令一起移進 `docs/99-archive/`
- Modify: `docs/90-agent/todo/station-ui-21.md` — 用 `todo.js done` 關掉
- Read: `.fankeel/build/task-20261121T160736/desktop-hands.md` — Task 2 記下的第 8、9 步與 `users-sha:`
- Read: `scripts/archive.js` — 封存指令（:65-78）
- Read: `scripts/todo.js` — `done` 的參數（:9）

**Interfaces:**
- Consumes: `.fankeel/build/task-20261121T160736/desktop-hands.md`（Task 2，含 `users-sha: <sha>`）
- Produces: none

**Dispatch:** user — station-ui-21 只剩使用者在 Desktop 按 chip 的結果，那是 Task 2 裡使用者親手做的；排成 user，build 會接在 Task 2 後面跟使用者一起做，`ledger.js ready` 不會在使用者按之前就把它列出去。

1. 讀 `.fankeel/build/task-20261121T160736/desktop-hands.md`。下面三種情況都停下，k-ready 不封存，station-ui-21 保持開著：檔案不在；第 8 或第 9 步不是 `pass`；沒有 `users-sha:` 那一行。Task 2 第 3 步沒過時已經開了 TODO，這裡不重開。

2. 封存 k-ready 計畫和它的 notes：

```
node F:/ymlab/fankeel/scripts/archive.js docs/90-agent/plans/2026-11-19-station-redesign-k-ready.md docs/90-agent/plans/2026-11-19-station-redesign-k-ready-notes.md
```

預期印出兩行 `archived docs/90-agent/plans/… -> docs/99-archive/…`。plan 那行帶 `status: design-intent -> current`；notes 沒有 frontmatter 時，印的是 `status left as it was`。Commit 這兩個移動，訊息是 `docs: archive the k-ready plan, its Task 3 done on Desktop (station-ui-21)`，再記下這個 commit 的 short sha，下面寫作 `<archive-sha>`。

3. 關 station-ui-21：

```
node F:/ymlab/fankeel/scripts/todo.js done station-ui-21 --sha <archive-sha> --session c0bc1ec9-0efd-4385-8da6-8895efbb1cfd --record "使用者 2026-11-22 在 Desktop 按遠端 chip：閒置時 <第 8 步原文>；turn 進行中 toast 是「<第 9 步 toast 原文>」，兩次的 debug log 記在 pane-30。users.md 補了 chip 被拒那句，k-ready 計畫與 notes 已封存進 docs/99-archive；archive.js 說還寫著舊路徑的頁：<still names 清單>。" --commits <users-sha>,<archive-sha>
node F:/ymlab/fankeel/scripts/todo-check.js
```

預期第一行印 `fankeel todo: closed docs/90-agent/todo/station-ui-21.md`，todo-check 通過。用 `scripts/commit.js` commit `docs/90-agent/todo/station-ui-21.md`，訊息是 `docs(todo): close station-ui-21`。

## Coverage

| promise | task |
|---|---|
| pane-21 Pane｜Desktop 實機沒點過 — 程式的前四點已修；`docs/90-agent/records/2026-11.md:2693` 記著實機十步延到收工清單，還沒人點 — needs the user | Task 1（第 1-7 步、關檔與封存 l-bundle） |
| station-ui-21 k-ready 計畫｜第三項沒做 — 審查檔名（`agents/fankeel-brain.md:134`）與 users.md 的 nature、Screens（`docs/02-architecture/users.md:11`、`:53`）已做；剩你在 Desktop 按遠端 chip，再封存計畫 — needs the user | Task 2（第 8、9 步與 users.md）、Task 3（封存 k-ready、關檔） |
| pane-30 Pane｜遠端 chip 沒反應 — `hooks/pane.ts:920` 的 pressRemote 被拒時會用 toast 說原因（9deeda8a8），不用再選做法；剩你在 session 閒置與跑 turn 時各按一次 — needs the user | Task 2（第 8、9 步各記結果與 debug log；沒過時開 TODO；過了就關檔） |
