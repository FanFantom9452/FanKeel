---
status: design-intent
---

# worktree gc — D docs Implementation Plan

**Goal:** land 收尾對已落地的 `claude/*` 分支只問一題（全部刪／留著，離開時排進收工清單），使用者文件寫清楚 sweep 新清的種類、`--dry-run` 與 `worktree.limit`。
**Architecture:** 只改三份文件。land skill 的 **Agent branches.** 段改寫成「sweep，再讀 `residue.js --dry-run` 的 `confirm` 行問一題」，同時刪掉被它涵蓋的一句，使 skill 位元組數不變（上限只剩 3 位元組）。scanners.md 的 residue 一節改寫；profile.md 用 `scripts/profile-table.js` 重生表格，再加一段 `worktree.limit` 說明。
**Tech Stack:** Node 24.21 `node:test`；Markdown，LF 換行（`skills/fankeel-land/SKILL.md` 實測無 `\r\n`）。
**Spec:** [2026-11-24-worktree-gc-design.md](2026-11-24-worktree-gc-design.md)
**Planned at:** 4f64050d2

## Global Constraints

- `skills/fankeel-land/SKILL.md` 上限 33400 位元組（`tests/skill-size.test.js:21`），4f64050d2 時是 33397。本組不擁有 `tests/skill-size.test.js`，所以 Task 1 的改動淨增必須 ≤ 3 位元組；下面的四處替換在 scratch 實測淨增 0（33397 → 33397）。
- `tests/skill-branch.test.js:39-45` 釘住 §6 的 `Nothing else asks;`：claude/* 的提問放在 §7 的 **Agent branches.** 段，不放進 §6。
- `tests/todo-skill-wording-b.test.js:13` 釘住 land skill 第 242 行附近的 `todo.js new`：本組只改第 465 行之後，行號不動。
- `tests/land-skill-handover.test.js:20-32` 釘住 **Handed over.** 段、`tests/stall-skill.test.js:62` 釘住 **Processes.** 段：兩段都不碰。
- `docs/01-guide/profile.md` 在 `<!-- PROFILE_TABLE:START -->` 與 `END` 之間的表必須等於 `profileTableMarkdown()`（`tests/profile-table.test.js:15-17`）：只用 `node scripts/profile-table.js` 寫，不手改表格。
- `skills-check.js` 對 skill 裡寫到、腳本不接受的旗標 exit 1：`residue.js --dry-run` 要 A 組落地後才存在。
- 頁面原本是繁體中文的照寫繁體中文；land skill 是英文，照英文寫，提問文字照中文。改過且讀過為真的頁更新 `last_verified`。
- 只能吃 `## 共用介面` 的兩個形狀：`residue.js --dry-run` 印的行（`would sweep`／`would delete`，`confirm <branch> — 已落地、24 小時沒動，land 時問`，結束碼 0）與 profile 鍵 `worktree.limit`（整數 ≥ 1，內建 `10`，`desc`「閒置的 worktree 超過幾個就在 orient 與 land 提醒；不擋建立」）。

## Risks

- C 組加進 `lib/profile.js` 的 `worktree.limit` 一落地，`tests/profile-table.test.js` 就紅，直到 Task 2 重生表格 — Task 2 — 先跑 `node --test tests/profile-table.test.js`，紅的原因必須只是缺 `worktree.limit` 那一列。
- A 組的 `--dry-run` 沒落地或旗標名不同，`skills-check.js` 會因 Task 1 寫到的旗標 exit 1 — Task 1 — 第 1 步先跑 `node scripts/residue.js --dry-run`，結束碼 0 才往下。
- `confirm` 行只帶分支、不帶 worktree 路徑，刪除要另查 `git worktree list` — Task 1 — 文字照這個寫；路徑不從 `confirm` 行猜。
- 實作時 land skill 已被別的改動加長，淨增 0 也會超過上限 — Task 1 — 第 3 步先量 `wc -c`；超過就停，回報需要調 `tests/skill-size.test.js` 的上限（本組不擁有）。

## Task 1: land skill 的 claude/* 提問

**Files:**
- Modify: `skills/fankeel-land/SKILL.md` — §7 **Agent branches.** 段改寫並加上 claude/* 的一題、刪掉 worktree 段尾一句、Output 段加 `worktrees:` 行
- Read: `scripts/residue.js` — 確認 `--dry-run` 存在、`confirm` 行的格式
- Read: `tests/skill-size.test.js` — fankeel-land 的上限 33400
- Read: `tests/skill-branch.test.js` — §6 被釘住的句子

**Interfaces:**
- Consumes: `residue.js --dry-run`（A 組）印的 `confirm <branch> — 已落地、24 小時沒動，land 時問`；`worktree.limit`（C 組）只以 land 印出的 `worktrees:` 行出現
- Produces: none

**Dispatch:** implementer, opus, high — the architectural class floor as `dispatchFor` (`lib/profile.js`) resolves it; no reason beyond the floor.

1. 確認 A 組已落地：

   ```
   node scripts/residue.js --dry-run; echo "exit $?"
   ```

   期望 `exit 0`，輸出裡的待確認分支是 `confirm <branch> — 已落地、24 小時沒動，land 時問` 這個形狀。不是就停，回報 A 組的 `--dry-run` 未落地。

2. 在 `skills/fankeel-land/SKILL.md` §7 的 worktree 段，把這兩行（第 465-466 行）：

   ```text
   above. `scripts/residue.js` lists that worktree as in use, not spent, for as
   long as the task's record is active.
   ```

   換成一行 `above.`（「session 還在的留下」改由 scanners.md 與 sweep 的 kept 原因說）：

   ```text
   above.
   ```

3. 在 `skills/fankeel-land/SKILL.md`，把整段 **Agent branches.**（第 485-491 行，從 `**Agent branches.** \`node <plugin>/scripts/residue.js\` lists spent agent branches` 到 `gets \`git branch -D <name>\` by hand.`）換成：

   ```md
   **Agent branches.** `land.js clean` runs `residue.js --sweep`
   ([scanners.md](../../docs/01-guide/scanners.md)); only what it kept, each
   with why, gets `git branch -D <name>` by hand. Then
   `node <plugin>/scripts/residue.js --dry-run`: each `confirm <branch>` is a
   landed `claude/*` idle 24 h. Ask once, 「刪掉 <n> 條 claude/*？」, `全部刪` or
   `留著`; 全部刪: per line `git worktree remove <path>` where `git worktree list`
   names one, then `git branch -D <branch>`. Handed over:
   `task.js stuck "<why>" --run "<those lines>"`.
   ```

   沒有 `confirm` 行就不問。

4. 在 `skills/fankeel-land/SKILL.md` 的 `## Output` 段，把

   ```text
   land pushed; no push, no line, and `紀錄:` with the `filed:` value.
   ```

   在 `skills/fankeel-land/SKILL.md` 換成

   ```md
   land pushed; no push, no line, `worktrees:` lines as land printed them, and `紀錄:` with the `filed:` value.
   ```

   這行後面的文字（`` `做了什麼:` is one line per thing … ``）不動。

5. 量大小，跑釘住 land skill 的測試與 skills gate：

   ```
   wc -c skills/fankeel-land/SKILL.md
   node --test tests/skill-size.test.js tests/skill-branch.test.js tests/todo-skill-wording-b.test.js tests/land-skill-handover.test.js tests/stall-skill.test.js tests/skills.test.js
   node scripts/skills-check.js
   ```

   期望 `33397 skills/fankeel-land/SKILL.md`（≤ 33400），測試全綠，`skills-check.js` 結束碼 0。超過 33400 就停，回報需要調 `tests/skill-size.test.js:21` 的上限。

6. Commit：

   ```
   git add skills/fankeel-land/SKILL.md
   git commit -m "docs: land asks once before deleting landed claude/* branches"
   ```

## Task 2: scanners.md 與 profile.md

**Files:**
- Modify: `docs/01-guide/scanners.md` — 開頭一句與 `## residue` 一節改寫：新清的種類、`--dry-run`、`claude/*` 交人確認、`worktrees:` 行
- Modify: `docs/01-guide/profile.md` — 重生 PROFILE_TABLE（多 `worktree.limit` 一列），表後加一段 `worktree.limit` 說明
- Read: `scripts/profile-table.js` — 重生表格的腳本
- Read: `lib/profile.js` — C 組加的 `worktree.limit` 鍵
- Read: `scripts/residue.js` — `--dry-run` 印的行
- Read: `tests/profile-table.test.js` — 表格必須等於產生器輸出

**Interfaces:**
- Consumes: profile 鍵 `worktree.limit`（C 組，`lib/profile.js` 鍵表一列）；`residue.js --dry-run`（A 組）的印出格式
- Produces: none

**Dispatch:** implementer, opus, high — the architectural class floor as `dispatchFor` (`lib/profile.js`) resolves it; no reason beyond the floor.

1. 確認 C 組已落地、表格只差那一列：

   ```
   node --test tests/profile-table.test.js
   ```

   期望紅，訊息是 `docs/01-guide/profile.md is stale`。

2. 重生表格並看差異：

   ```
   node scripts/profile-table.js
   git diff --stat docs/01-guide/profile.md
   git diff docs/01-guide/profile.md | grep '^[+-]|'
   ```

   期望只多一列，開頭 `` | `worktree.limit` | 閒置的 worktree 超過幾個就在 orient 與 land 提醒；不擋建立 | ``。多出別的列就停，回報 C 組的鍵表與文件不一致。

3. 在 `docs/01-guide/profile.md`，`preanswer.rules` 那段（以 `` `preanswer.rules` 讓你自己調整預答 `` 開頭）之後、`compact.at` 那段之前，插入一段與一個指令區塊。段落：

   ```md
   `worktree.limit` 只管提醒，不擋任何 worktree 的建立。它比的是閒置數：有登記、沒有進行中的任務指著、又過了兩小時安靜期的 worktree。build 會同時開到 `dispatch.inflight` 個 implementer worktree，所以不拿登記總數來比。閒置數超過上限時，`orient.js` 那行 `worktrees:` 結尾多 `— 超過 worktree.limit <n>`；land 報告印同一行，並列出每個留下的 worktree 與原因，報告少了這行，land gate 會退回。哪些會被清、哪些留下，見 [scanners.md](scanners.md) 的 residue 一節；想先看清單，跑 `residue.js --dry-run`。例：
   ```

   段落下面接這個指令區塊（三個反引號、不帶語言）：

   ```
   node <plugin>/scripts/task.js profile set worktree.limit 20
   ```

   frontmatter 的 `last_verified: 2026-11-19` 改成 `last_verified: 2026-11-24`。

4. 第 9 行開頭一句裡，從「（移除用完的 agent worktree 與分支」到「目錄）」的那個括號，
   在 `docs/01-guide/scanners.md` 換成

   ```md
   （移除用完的 agent、fankeel 任務與暫存 worktree 與分支，也刪沒登記的孤兒目錄）
   ```

5. 在 `docs/01-guide/scanners.md` 的 `## residue：沒人決定過的東西`，指令區塊裡的 `node <plugin>/scripts/residue.js [--sweep]` 改成：

   ```
   node <plugin>/scripts/residue.js [--sweep | --dry-run]
   ```

   指令區塊之後的兩行（「列出沒追蹤也沒忽略的檔」開頭那行，與「`--sweep` 也刪」開頭、講兩小時的那行），在 `docs/01-guide/scanners.md` 整段換成：

   ```md
   列出沒追蹤也沒忽略的檔、分支已合併的 worktree、空目錄、被忽略的大東西。只列不刪；`--sweep` 才清。`--dry-run` 印出 `--sweep` 會清與會留的清單，動詞寫成 `would sweep`、`would delete`，什麼都不刪，結束碼 0。

   `--sweep` 在每次 land 收尾（`land.js clean`）和 `task.js start` 開 worktree 之前都會跑，清四種：

   - 用完的 agent worktree 與分支（`worktree-agent-*`）。
   - fankeel 任務自己的 `fk/<id 前 8 碼>` worktree 與分支：那個 session 已收工或不在 registry 裡，分支的 commit 也都已進目前的分支。session 還在的一律留下，理由寫「session <id8> 還在」。
   - 孤兒目錄：`.fankeel/worktrees/` 底下沒有登記的目錄，和 `.claude/worktrees/` 下沒有 worktree 指向的 `agent-*` 目錄，都要兩小時沒動才刪。
   - 暫存樹：系統暫存目錄裡、名稱以 `fankeel-ab-pin-`、`fankeel-base-` 或 `fankeel-drive-plugin-` 開頭的 worktree，HEAD 超過 24 小時就刪，鎖著的也刪；同名但沒登記的暫存目錄超過 24 小時也刪。暫存樹本來就是丟棄用的，不看 commit 進來沒有。

   「commit 已進來」有兩種算法：`git cherry` 沒標 `+`；或標了 `+`，但目前分支的歷史裡有一筆作者、author date、subject 都相同的 commit。cherry-pick 與 rebase 會換 hash，卻保留 author date，所以對得上。有未提交的檔、兩小時內動過、或還有沒進來的 commit，一律留下，並印出原因。手建、不合任何樣式的 worktree 不刪，只算進閒置數。

   worktree 裡有 junction（Windows）或 symlink 時，`git worktree remove` 會解除登記，卻刪不掉目錄。sweep 接著刪掉留下的殘殼，不穿過 junction，所以 junction 指向的檔案不受影響。

   Desktop app 開的 `claude/*` 分支，和 `.claude/worktrees/` 下不是 `agent-*` 的目錄，sweep 永遠不刪：repo 裡沒有東西能判斷那個 session 還開不開著。已落地、沒有 worktree 或 worktree 乾淨、又 24 小時沒動的，`--dry-run` 印成 `confirm <branch> — 已落地、24 小時沒動，land 時問`。land 收尾時把它們合成一題，問你全部刪還是留著；你不在時不問，列進收工清單。

   有登記的 worktree 時，`orient.js` 印一行 `worktrees: <閒置數> 閒置 (<可清數> 可清 — residue.js --sweep)`。閒置數超過 profile 的 `worktree.limit`（內建 10，見 [profile.md](profile.md)）時，這行結尾多 `— 超過 worktree.limit <n>`，land 報告也印同一行。它只提醒，不擋任何 worktree 的建立。
   ```

   frontmatter 的 `last_verified: 2026-11-09` 改成 `last_verified: 2026-11-24`，`source_of_truth` 那行在 `scripts/residue.js` 之後加 `, lib/worktree.js, scripts/orient.js`。

6. 跑測試與文件檢查：

   ```
   node --test tests/profile-table.test.js
   node scripts/docs-check.js
   ```

   期望 profile-table 綠；docs-check 沒有指向 `docs/01-guide/scanners.md` 或 `docs/01-guide/profile.md` 的新錯誤。

7. Commit：

   ```
   git add docs/01-guide/scanners.md docs/01-guide/profile.md
   git commit -m "docs: residue sweep kinds, --dry-run and worktree.limit"
   ```

## Coverage

§2 暫存樹那條的全文開頭：暫存樹：登記路徑在 `os.tmpdir()` 底下、路徑本身或上層目錄名合 `^fankeel-(ab-pin|base|drive-plugin)-` 的 worktree — Task 2 說明，實作在 A 組。

| promise | task |
|---|---|
| `fk/<id8>` 分支與它的 `.fankeel/worktrees/<id8>`：registry 裡 id 以 `<id8>` 開頭的 entry 已 stood down 或不存在 | Task 2（說明；實作在 A 組，adopt 在 C 組） |
| 孤兒目錄：`.fankeel/worktrees/` 底下任何沒有登記的目錄，和 `.claude/worktrees/agent-*` 一樣，兩小時沒動就刪。 | Task 2（說明；實作在 A 組） |
| 暫存樹：登記路徑在 `os.tmpdir()` 底下、路徑本身或上層目錄名合 | Task 2（說明；實作在 A 組） |
| 手建、不合任何樣式的（例如 `mainck`）不刪，只算進第 4 節的數字。 | Task 2（說明；實作在 A 組） |
| `residue.js` CLI 加 `--dry-run`：印 sweep 會刪與會留的清單，不刪任何東西 | Task 2（說明）、Task 1（land 讀它的 `confirm` 行）；實作在 A 組 |
| `orient.js` 在有 worktree 時印一行：`worktrees: <閒置數> 閒置 (<可清數> 可清 — residue.js --sweep)`。 | Task 2（說明；實作在 C 組） |
| **閒置**＝registry 沒有 active entry 指著、且過了兩小時安靜期的登記 worktree。 | Task 2（profile.md 段落與 scanners.md） |
| 新 profile 鍵 `worktree.limit`（整數，內建 `10`）。閒置數超過時，orient 那一行結尾加 | Task 2（表格與段落）、Task 1（Output 段的 `worktrees:` 行）；鍵與 gate 在 C 組 |
| sweep 自己永遠不刪 `claude/*` 分支與非 agent 的 `.claude/worktrees/<name>` | Task 2（說明）、Task 1 |
| 符合「已落地（cherry 或第 3 節）＋沒有 worktree 或 worktree 乾淨＋24 小時沒動」的，land 收尾時合成**一題** AskUserQuestion | Task 1 |
| 這把已上線的承諾（`docs/90-agent/records/2026-11.md:83`「桌面 app 的 worktree 不會被碰」 | Task 1（程式不碰，人答了才刪）、Task 2 |
