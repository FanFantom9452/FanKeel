---
status: current
last_verified: 2026-11-24
source_of_truth: scripts/docs-check.js, scripts/docs-audit.js, scripts/residue.js, lib/worktree.js, scripts/orient.js, scripts/memory-check.js, scripts/input-check.js, skills/fankeel-audit/SKILL.md
---

# 五支掃描器

fankeel 帶五支掃描器，它們只回報。會改檔案的只有 `residue.js --sweep`（移除用完的 agent、fankeel 任務與暫存 worktree 與分支，也刪沒登記的孤兒目錄）和 audit 對這次執行與使用者否決過的提議的紀錄（`.fankeel/audit.json`）。它們只回報機械上能判斷的事，不會判斷兩份文件互相矛盾——那要人讀。`/fankeel-audit` 一次跑完五支、讀它們的清單，最後才提議清理。

`<plugin>` 是插件安裝的目錄；在這個 repo 裡就是 `.`。

## docs-check：參照還解析得到嗎

```
node <plugin>/scripts/docs-check.js [--root <專案>]
```

一秒跑完：連結指向不存在的檔、`path:line` 超出檔尾、文件提到的符號沒人宣告。`verify` 與 `audit` 每次都跑它。哪些頁檢查什麼，看 `.fankeel/docs.json` 給它的 role：archive 提到已刪的程式是正常的，reference 這樣就是錯。

## docs-audit：哪些頁已經不是真的

```
node <plugin>/scripts/docs-audit.js [--root <專案>] [--since <天數>] [--quiet] [--batches] [--batch <n>] [--record] [--reject <target> --kind <cut|merge|move|rule> [--why <文字>]]
```

`--record` 會把結果寫進 `.fankeel/audit.json`。`--reject` 把一則被使用者否決的提議（同一個 target 加 kind 只記一次；merge 的 target 寫成 `<a>,<b>`，順序不拘）附加進 `audit.json` 的 `rejected`，下一次掃描會把那條 merge、move、cut 候選略過，報告結尾印出 `rejected earlier: <n>`。

大約兩週一次。找出主題改了、文件卻沒跟著改的頁（drift），工作已落地的 plan，索引與實際檔案對不上的地方，以及 mermaid 圖列了一個目錄大半卻漏掉其餘檔案的圖——這四類會讓它失敗。描述同一個原始檔的兩頁、沒人連到的頁、沒歸到任何 bucket 的 markdown 只是線索，不算失敗。

## residue：沒人決定過的東西

```
node <plugin>/scripts/residue.js [--sweep | --dry-run]
```

列出沒追蹤也沒忽略的檔、分支已合併的 worktree、空目錄、被忽略的大東西。只列不刪；`--sweep` 才清。`--dry-run` 印出 `--sweep` 會清與會留的清單，動詞寫成 `would sweep`、`would delete`，什麼都不刪，結束碼 0。

`--sweep` 在每次 land 收尾（`land.js clean`）和 `task.js start` 開 worktree 之前都會跑，清四種：

- 用完的 agent worktree 與分支（`worktree-agent-*`）。
- fankeel 任務自己的 `fk/<id 前 8 碼>` worktree 與分支：那個 session 已收工或不在 registry 裡，分支的 commit 也都已進目前的分支。session 還在的一律留下，理由寫「session <id8> 還在」。sweep 不改那個 session 的紀錄；`task.js adopt` 接手時，`worktree` 的目錄已不在就不抄，印一行 `worktree: <path> 已不在，沒接`。
- 孤兒目錄：`.fankeel/worktrees/` 底下沒有登記的目錄，和 `.claude/worktrees/` 下沒有 worktree 指向的 `agent-*` 目錄，都要兩小時沒動才刪。
- 暫存樹：系統暫存目錄裡、它自己或上一層目錄名稱以 `fankeel-ab-pin-`、`fankeel-base-` 或 `fankeel-drive-plugin-` 開頭的 worktree，三件都成立才刪。三件是 HEAD 超過 24 小時、它的 `.git` 最後修改超過 24 小時、兩小時內沒有檔改過；鎖著的也刪。drive.js 與 suite.js 會拿幾天前的 commit 建樹，所以只看 HEAD 會刪到還在跑的樹。同名但沒登記的暫存目錄，只有它自己或下一層的 `.git` 檔指回這個 repo 的 git 目錄、且 24 小時沒動才刪；別的 checkout 的暫存樹一律不碰。暫存樹本來就是丟棄用的，不看 commit 進來沒有，也不看有沒有未提交的檔。

「commit 已進來」有兩種算法：`git cherry` 沒標 `+`；或標了 `+`，但目前分支的歷史裡有一筆作者、author date、subject 都相同的 commit，`+` 那筆增刪的行也都在那筆的同類行裡。cherry-pick 與 rebase 會換 hash，卻保留 author date，所以對得上。落地後再 `--amend` 或 squash 不改這三項，多出來的修補要比增刪行才看得出來。比的是行的集合，不管在哪個檔、出現幾次。重複的一行、搬到別的檔的文字都算在裡面；只改二進位檔、權限或檔名、新增或刪除空檔的 commit 沒有增刪行，也算已進來。這是已知、接受的限制。不是暫存樹的 worktree，有未提交的檔、兩小時內動過、或還有沒進來的 commit，一律留下；暫存樹兩小時內有檔改過也留下。兩種都印出原因。手建、不合任何樣式的 worktree 不刪，只算進閒置數。

worktree 裡有 junction（Windows）時，`git worktree remove` 會解除登記，卻刪不掉目錄。sweep 接著刪掉留下的殘殼，不穿過 junction，所以 junction 指向的檔案不受影響。

Desktop app 開的 `claude/*` 分支，和 `.claude/worktrees/` 下不是 `agent-*` 的目錄，sweep 永遠不刪：repo 裡沒有東西能判斷那個 session 還開不開著。已落地、沒有 worktree 或 worktree 乾淨、又 24 小時沒動的，`--dry-run` 印成 `confirm <branch> <worktree 路徑> — 已落地、24 小時沒動，land 時問`，沒有 worktree 的路徑寫 `-`。land 收尾時把它們合成一題，問你全部刪還是留著；你不在時不問，列進收工清單。

閒置數是有登記、沒有進行中的任務指著、又過了兩小時安靜期的 worktree；build 會同時開好幾個 implementer worktree，所以不拿登記總數來比。有閒置或可清的 worktree 時，`orient.js` 印一行 `worktrees: <閒置數> 閒置 (<可清數> 可清 — residue.js --sweep)`。閒置數超過 profile 的 `worktree.limit`（內建 10，見 [profile.md](profile.md) 表後的 `worktree.limit` 說明段）時，這行結尾多 `— 超過 worktree.limit <n>`，land 報告也印同一行，並逐行列出每個留下的 worktree 與原因，寫成 `  kept <name> — <why>`；land 報告缺這行時，land gate 退回並寫 `past worktree.limit <n>`。它只提醒，不擋任何 worktree 的建立。

## memory-check：Claude Code 的記憶還對嗎

```
node <plugin>/scripts/memory-check.js
```

檢查這個專案的 memory 目錄：`MEMORY.md` 索引與檔案一致、引用的路徑還在、`path:line` 還在檔內。

## input-check：每輪讀進來多少

```
node <plugin>/scripts/input-check.js
```

列出每個 session 都會讀進的檔（全域與專案的 `CLAUDE.md`、各專案的 `MEMORY.md`），由大到小，附位元組與估計 token，再列可以修剪的地方。只列，不失敗，不改檔。

也會印出 hook 每輪注入的區塊大小（各階段的 bytes 數，對照 2,990 bytes 的上限：header 360、常駐規則 880、該階段自己的規則 1750 三段相加），以及 `orient.js` 實際輸出的大小；量不到時印「not measured」。另在暫存目錄實跑 `task.js start`，印出每個任務開頭一次的輸出大小（`task.js start output, once per task`），量不到時印「task.js start: not measured」。

## 其他 `*-check`

`todo-check.js`、`skills-check.js`、`version.js`、`stage-registry.js` 是開發這個插件用的，說明在 [development.md](development.md)。
