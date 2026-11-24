---
status: design-intent
---

# worktree gc — D docs Implementation Plan

**Goal:** land 收尾對已落地的 `claude/*` 分支只問一題（全部刪／留著，離開時排進收工清單），使用者文件寫清楚 sweep 新清的種類、`--dry-run` 與 `worktree.limit`。
**Architecture:** 只改兩份文件。land skill 的 **Agent branches.** 段改寫成「sweep，再讀 `residue.js --dry-run` 的 `confirm` 行問一題」，同時刪掉被它涵蓋的一句，使 skill 位元組數不增（上限只剩 3 位元組，逐字計算淨減 2）。scanners.md 的 residue 一節改寫，`worktree.limit` 只提一句並連到 profile.md（profile.md 由 C 組在加鍵的那個 task 重生）。
**Tech Stack:** Node 24.21 `node:test`；Markdown，LF 換行（`skills/fankeel-land/SKILL.md` 實測無 `\r\n`）。
**Spec:** [2026-11-24-worktree-gc-design.md](2026-11-24-worktree-gc-design.md)
**Planned at:** 4f64050d2

## Global Constraints

- `skills/fankeel-land/SKILL.md` 上限 33400 位元組（`tests/skill-size.test.js:21`），4f64050d2 時是 33397。本組不擁有 `tests/skill-size.test.js`，所以 Task 1 的改動淨增必須 ≤ 3 位元組；下面的四處替換逐字計算淨減 2（33397 → 33395：第 2 步 −107、第 3 步 +54、第 4 步 +51）。
- `tests/skill-branch.test.js:39-45` 釘住 §6 的 `Nothing else asks;`：claude/* 的提問放在 §7 的 **Agent branches.** 段，不放進 §6。
- `tests/todo-skill-wording-b.test.js:13` 釘住 land skill 第 242 行附近的 `todo.js new`：本組只改第 465 行之後，行號不動。
- `tests/land-skill-handover.test.js:20-32` 釘住 **Handed over.** 段、`tests/stall-skill.test.js:62` 釘住 **Processes.** 段：兩段都不碰。
- `docs/01-guide/profile.md` 歸 C 組：本組不改它，scanners.md 只連過去。
- `skills-check.js` 對 skill 裡寫到、腳本不接受的旗標 exit 1：`residue.js --dry-run` 要 A 組落地後才存在。
- 頁面原本是繁體中文的照寫繁體中文；land skill 是英文，照英文寫，提問文字照中文。改過且讀過為真的頁更新 `last_verified`。
- 只能吃 `## 共用介面` 的兩個形狀：`residue.js --dry-run` 印的行（`would sweep`／`would delete`，`confirm <branch> <worktree 路徑或 -> — 已落地、24 小時沒動，land 時問`，沒有 worktree 時印 `-`，結束碼 0）與 profile 鍵 `worktree.limit`（整數 ≥ 1，內建 `10`，`desc`「閒置的 worktree 超過幾個就在 orient 與 land 提醒；不擋建立」）。

## Risks

- A 組的 `--dry-run` 沒落地或旗標名不同，`skills-check.js` 會因 Task 1 寫到的旗標 exit 1 — Task 1 — 第 1 步先跑 `node scripts/residue.js --dry-run`，結束碼 0 才往下。
- `confirm` 行的第二欄是 `-` 時沒有 worktree，對它跑 `git worktree remove -` 會失敗 — Task 1 — skill 寫明第二欄是 `-` 就跳過 `git worktree remove`，只跑 `git branch -D`。
- 實作時 land skill 已被別的改動加長，淨減 2 也可能超過上限 — Task 1 — 第 5 步先量 `wc -c`；超過 33400 就停，回報需要調 `tests/skill-size.test.js` 的上限（本組不擁有）。
- scanners.md 連到的 profile.md 在 C 組落地前還沒有 `worktree.limit` 說明 — Task 2 — 本組排在 C 之後（index 的 build order），第 1 步先確認 profile.md 已有那一列。

## Task 1: land skill 的 claude/* 提問

**Files:**
- Modify: `skills/fankeel-land/SKILL.md` — §7 **Agent branches.** 段改寫並加上 claude/* 的一題、刪掉 worktree 段尾一句、Output 段加 `worktrees:` 行
- Read: `scripts/residue.js` — 確認 `--dry-run` 存在、`confirm` 行的格式
- Read: `tests/skill-size.test.js` — fankeel-land 的上限 33400
- Read: `tests/skill-branch.test.js` — §6 被釘住的句子
- Read: `tests/todo-skill-wording-b.test.js` — 第 242 行附近被釘住的 `todo.js new`
- Read: `tests/land-skill-handover.test.js` — 被釘住的 **Handed over.** 段
- Read: `tests/stall-skill.test.js` — 被釘住的 **Processes.** 段
- Read: `tests/skills.test.js` — 第 5 步跑的 skill 測試
- Read: `scripts/skills-check.js` — skill 寫到、腳本不接受的旗標 exit 1

**Interfaces:**
- Consumes: `residue.js --dry-run`（A 組）印的 `confirm <branch> <worktree 路徑或 -> — 已落地、24 小時沒動，land 時問`；`worktree.limit`（C 組）只以 land 印出的 `worktrees:` 行出現
- Produces: none

**Dispatch:** implementer, opus, high — the architectural class floor as `dispatchFor` (`lib/profile.js`) resolves it; no reason beyond the floor.

1. 確認 A 組已落地：

   ```
   node scripts/residue.js --dry-run; echo "exit $?"
   ```

   期望 `exit 0`，輸出裡的待確認分支是 `confirm <branch> <worktree 路徑或 -> — 已落地、24 小時沒動，land 時問` 這個形狀（第二欄是路徑或 `-`）。不是就停，回報 A 組的 `--dry-run` 未落地或格式不同。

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
   `node <plugin>/scripts/residue.js --dry-run`: each `confirm <branch> <path>`
   is a landed `claude/*` idle 24 h. Ask once, 「刪掉 <n> 條 claude/*？」, `全部刪`
   or `留著`; 全部刪: per line `git worktree remove <path>` unless it is `-`,
   then `git branch -D <branch>`. Handed over:
   `task.js stuck "<why>" --run "<those lines>"`.
   ```

   沒有 `confirm` 行就不問。路徑只取 `confirm` 行的第二欄，不另查 `git worktree list`。

4. 在 `skills/fankeel-land/SKILL.md` 的 `## Output` 段，把

   ```text
   land pushed; no push, no line, and `紀錄:` with the `filed:` value.
   ```

   在 `skills/fankeel-land/SKILL.md` 換成

   ```md
   land pushed; no push, no line, `worktrees:` lines as `task.js land` printed them, and `紀錄:` with the `filed:` value.
   ```

   這行後面的文字（`` `做了什麼:` is one line per thing … ``）不動。

5. 量大小，跑釘住 land skill 的測試與 skills gate：

   ```
   wc -c skills/fankeel-land/SKILL.md
   node --test tests/skill-size.test.js tests/skill-branch.test.js tests/todo-skill-wording-b.test.js tests/land-skill-handover.test.js tests/stall-skill.test.js tests/skills.test.js
   node scripts/skills-check.js
   ```

   期望 `33395 skills/fankeel-land/SKILL.md`（起點仍是 33397 時；任何情況都要 ≤ 33400），測試全綠，`skills-check.js` 結束碼 0。超過 33400 就停，回報需要調 `tests/skill-size.test.js:21` 的上限。

6. Commit：

   ```
   git add skills/fankeel-land/SKILL.md
   git commit -m "docs: land asks once before deleting landed claude/* branches"
   ```

## Task 2: scanners.md 的 residue 一節

**Files:**
- Modify: `docs/01-guide/scanners.md` — 開頭一句與 `## residue` 一節改寫：新清的種類、`--dry-run`、`claude/*` 交人確認、`worktrees:` 行與 `worktree.limit` 一句（連到 profile.md）
- Read: `docs/01-guide/profile.md` — C 組已重生的表，確認 `worktree.limit` 那一列在
- Read: `scripts/residue.js` — `--dry-run` 印的行

**Interfaces:**
- Consumes: `residue.js --dry-run`（A 組）的印出格式；profile 鍵 `worktree.limit`（C 組）只以名字與內建值 `10` 出現
- Produces: none

**Dispatch:** implementer, opus, high — the architectural class floor as `dispatchFor` (`lib/profile.js`) resolves it; no reason beyond the floor.

1. 確認 C 組已落地、profile.md 有那一列：

   ```
   grep -n '`worktree.limit`' docs/01-guide/profile.md
   ```

   期望至少一行。沒有就停，回報 C 組的 profile.md 未落地。

2. 第 9 行開頭一句裡，從「（移除用完的 agent worktree 與分支」到「目錄）」的那個括號，
   在 `docs/01-guide/scanners.md` 換成

   ```md
   （移除用完的 agent、fankeel 任務與暫存 worktree 與分支，也刪沒登記的孤兒目錄）
   ```

3. 在 `docs/01-guide/scanners.md` 的 `## residue：沒人決定過的東西`，指令區塊裡的 `node <plugin>/scripts/residue.js [--sweep]` 改成：

   ```
   node <plugin>/scripts/residue.js [--sweep | --dry-run]
   ```

   指令區塊之後的兩行（「列出沒追蹤也沒忽略的檔」開頭那行，與「`--sweep` 也刪」開頭、講兩小時的那行），在 `docs/01-guide/scanners.md` 整段換成：

   ```md
   列出沒追蹤也沒忽略的檔、分支已合併的 worktree、空目錄、被忽略的大東西。只列不刪；`--sweep` 才清。`--dry-run` 印出 `--sweep` 會清與會留的清單，動詞寫成 `would sweep`、`would delete`，什麼都不刪，結束碼 0。

   `--sweep` 在每次 land 收尾（`land.js clean`）和 `task.js start` 開 worktree 之前都會跑，清四種：

   - 用完的 agent worktree 與分支（`worktree-agent-*`）。
   - fankeel 任務自己的 `fk/<id 前 8 碼>` worktree 與分支：那個 session 已收工或不在 registry 裡，分支的 commit 也都已進目前的分支。session 還在的一律留下，理由寫「session <id8> 還在」。sweep 不改那個 session 的紀錄；`task.js adopt` 接手時，`worktree` 的目錄已不在就不抄，印一行 `worktree: <path> 已不在，沒接`。
   - 孤兒目錄：`.fankeel/worktrees/` 底下沒有登記的目錄，和 `.claude/worktrees/` 下沒有 worktree 指向的 `agent-*` 目錄，都要兩小時沒動才刪。
   - 暫存樹：系統暫存目錄裡、名稱以 `fankeel-ab-pin-`、`fankeel-base-` 或 `fankeel-drive-plugin-` 開頭的 worktree，三件都成立才刪。三件是 HEAD 超過 24 小時、它的 `.git` 建立超過 24 小時、兩小時內沒有檔改過；鎖著的也刪。drive.js 與 suite.js 會拿幾天前的 commit 建樹，所以只看 HEAD 會刪到還在跑的樹。同名但沒登記的暫存目錄，只有它自己或下一層的 `.git` 檔指回這個 repo 的 git 目錄、且 24 小時沒動才刪；別的 checkout 的暫存樹一律不碰。暫存樹本來就是丟棄用的，不看 commit 進來沒有，也不看有沒有未提交的檔。

   「commit 已進來」有兩種算法：`git cherry` 沒標 `+`；或標了 `+`，但目前分支的歷史裡有一筆作者、author date、subject 都相同的 commit，`+` 那筆增刪的行也都在那筆的同類行裡。cherry-pick 與 rebase 會換 hash，卻保留 author date，所以對得上。落地後再 `--amend` 或 squash 不改這三項，多出來的修補要比增刪行才看得出來。比的是行的集合，不管在哪個檔、出現幾次。重複的一行、搬到別的檔的文字都算在裡面；只改二進位檔、權限或檔名的 commit 沒有增刪行，也算已進來。這是已知、接受的限制。不是暫存樹的 worktree，有未提交的檔、兩小時內動過、或還有沒進來的 commit，一律留下；暫存樹兩小時內有檔改過也留下。兩種都印出原因。手建、不合任何樣式的 worktree 不刪，只算進閒置數。

   worktree 裡有 junction（Windows）或 symlink 時，`git worktree remove` 會解除登記，卻刪不掉目錄。sweep 接著刪掉留下的殘殼，不穿過 junction，所以 junction 指向的檔案不受影響。

   Desktop app 開的 `claude/*` 分支，和 `.claude/worktrees/` 下不是 `agent-*` 的目錄，sweep 永遠不刪：repo 裡沒有東西能判斷那個 session 還開不開著。已落地、沒有 worktree 或 worktree 乾淨、又 24 小時沒動的，`--dry-run` 印成 `confirm <branch> <worktree 路徑> — 已落地、24 小時沒動，land 時問`，沒有 worktree 的路徑寫 `-`。land 收尾時把它們合成一題，問你全部刪還是留著；你不在時不問，列進收工清單。

   閒置數是有登記、沒有進行中的任務指著、又過了兩小時安靜期的 worktree；build 會同時開好幾個 implementer worktree，所以不拿登記總數來比。有登記的 worktree 時，`orient.js` 印一行 `worktrees: <閒置數> 閒置 (<可清數> 可清 — residue.js --sweep)`。閒置數超過 profile 的 `worktree.limit`（內建 10，見 [profile.md](profile.md) 表後的 `worktree.limit` 說明段）時，這行結尾多 `— 超過 worktree.limit <n>`，land 報告也印同一行，並逐行列出每個留下的 worktree 與原因，寫成 `  kept <name> — <why>`；land 報告缺這行時，land gate 退回並寫 `past worktree.limit <n>`。它只提醒，不擋任何 worktree 的建立。
   ```

   frontmatter 的 `last_verified: 2026-11-09` 改成 `last_verified: 2026-11-24`，`source_of_truth` 那行在 `scripts/residue.js` 之後加 `, lib/worktree.js, scripts/orient.js`。

4. 跑文件檢查：

   ```
   node scripts/docs-check.js
   ```

   期望沒有指向 `docs/01-guide/scanners.md` 的新錯誤。

5. Commit：

   ```
   git add docs/01-guide/scanners.md
   git commit -m "docs: residue sweep kinds, --dry-run and the worktrees line"
   ```

## Coverage

§2 暫存樹那條的全文開頭：暫存樹：登記路徑在 `os.tmpdir()` 底下、路徑本身或上層目錄名合 `^fankeel-(ab-pin|base|drive-plugin)-` 的 worktree — Task 2 說明，實作在 A 組。

| promise | task |
|---|---|
| `fk/<id8>` 分支與它的 `.fankeel/worktrees/<id8>`：registry 裡 id 以 `<id8>` 開頭的 entry 已 stood down 或不存在；`task.js adopt` 目錄不在就不抄，印 `worktree: <path> 已不在，沒接` | Task 2（說明 sweep 與 adopt 那一行；實作在 A 組，adopt 在 C 組） |
| 孤兒目錄：`.fankeel/worktrees/` 底下任何沒有登記的目錄，和 `.claude/worktrees/agent-*` 一樣，兩小時沒動就刪。 | Task 2（說明；實作在 A 組） |
| 暫存樹：登記路徑在 `os.tmpdir()` 底下、路徑本身或上層目錄名合；沒登記的只在 `.git` 檔指回這個 repo 時刪，別的 checkout 的不碰 | Task 2（說明，含沒登記暫存目錄的限縮；實作在 A 組） |
| 手建、不合任何樣式的（例如 `mainck`）不刪，只算進第 4 節的數字。 | Task 2（說明；實作在 A 組） |
| `residue.js` CLI 加 `--dry-run`：印 sweep 會刪與會留的清單，不刪任何東西 | Task 2（說明）、Task 1（land 讀它 `confirm` 行的分支與路徑）；實作在 A 組 |
| `orient.js` 在有閒置或可清的 worktree 時印一行（只有活著的 session 的 worktree 時不印）：`worktrees: <閒置數> 閒置 (<可清數> 可清 — residue.js --sweep)`。 | Task 2（說明；實作在 C 組） |
| **閒置**＝registry 沒有 active entry 指著、且過了兩小時安靜期的登記 worktree。 | Task 2（scanners.md 一句；profile.md 的說明在 C 組） |
| 新 profile 鍵 `worktree.limit`（整數，內建 `10`）。閒置數超過時，orient 那一行結尾加；land 報告列出每個 kept 與原因，land gate 缺這一行就退回 | Task 2（scanners.md 寫 `  kept <name> — <why>` 與 gate 的 `past worktree.limit <n>`，並連到 profile.md）、Task 1（Output 段的 `worktrees:` 行）；鍵、profile.md 與 gate 在 C 組 |
| sweep 自己永遠不刪 `claude/*` 分支與非 agent 的 `.claude/worktrees/<name>` | Task 2（說明）、Task 1 |
| 符合「已落地（cherry 或第 3 節）＋沒有 worktree 或 worktree 乾淨＋24 小時沒動」的，land 收尾時合成**一題** AskUserQuestion | Task 1（全部刪時按 `confirm` 行的路徑，`-` 就只刪分支） |
| 這把已上線的承諾（`docs/90-agent/records/2026-11.md:83`「桌面 app 的 worktree 不會被碰」 | Task 1（程式不碰，人答了才刪）、Task 2 |
