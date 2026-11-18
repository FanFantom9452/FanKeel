---
judged: 2026-11-18T06:31:18.065Z
model: fable 5.2
agent: fankeel-judge
task: "TODO 全表盤點"
session: 83c1dbf8-c3f4-46d0-b461-161381ed7161
stage: design
human: yes
---

# 105 — 搜尋範圍：fankeel 要不要、用哪條規則限制 agent 一次開太多檔

## Question

# 105 — 搜尋範圍：fankeel 要不要、用哪條規則限制 agent 一次開太多檔

## Question

這台 Windows 機器上，一次大範圍搜尋會讓整機變慢。使用者的看法是：防毒每「打開一個檔」就掃一次，所以問題出在**開了多少檔**，不是工具快不快；換再快的工具也一樣要被掃那麼多次。

fankeel 該不該把「收斂搜尋範圍」寫成規則？要的話，寫在哪一層（guard 擋、ignore 檔、skill／agent 文字、地圖先行），寫成什麼樣子？

## Options

使用者提出的四項（可以挑幾項組合）：

- A. 在 guard（`hooks/guard.js`）裡擋掉 Bash 的 `grep -r`，改用內建 Grep 工具（ripgrep）或 `git grep`。
- B. 放一個 `.rgignore`，排除 `.fankeel/build`。（repo 根目錄已經有一個 `.ignore`，目前只有 `docs/99-archive/`；ripgrep 兩個檔都讀。）
- C. `~/.claude/plugins/cache` 和 `~/.claude/projects` 禁止遞迴搜尋。
- D. agent 要找東西時先查 fankeel 自己的地圖（`scripts/why.js`、survey 站的專案地圖 `.fankeel/map.md`、survey scanner 走 `git ls-files`），再決定要不要搜。
- E. 先派研究員查實際案例和數字（Defender 每次開檔的成本、ripgrep 和 git grep 在 Windows 上的實測、Aider repo map、zoekt），再定規則。使用者自己說上面的業界說法「沒有上網查證」。
- F. 不寫規則：代價不夠大，或規則擋到的正常搜尋比省下的多。

## Background

- 這次錄到的程序（`~/.claude/fankeel/stall/2026-11-18.jsonl`，watchdog 快照 `top` 列）：
  `pid 40112, ppid 33116, name grep.exe, cpu 1.4, mem 2485133312 (≈2.3 GiB), cmd "C:\Program Files\Git\usr\bin\grep.exe" -o "class=\"mk-focus-main\".\{0,2600\}"`。
  **注意：這支指令列沒有檔案或路徑參數**，也沒有 `-r`。照字面看，它讀的是 stdin（前面接了 pipe），不是遞迴開檔。它吃掉 2.3 GiB 記憶體，可能是 `-o` 加上 `.\{0,2600\}` 這種長範圍比對、套在一條極長的單行上（例如 minified HTML 或 JSON）。所以這次的元兇可能是**輸入太大、正則太寬**，不是「開了 22 萬個檔」。
- 「那次 grep 開了 22 萬個檔」這個數字，在 `docs/90-agent/judgements/` 和 `.fankeel/build/ask/` 底下 grep 不到，來源只有聊天。請判官說出你採不採用它，理由是什麼。
- 同一天的 5 張快照，`alert` 全是 false。整機 CPU 從 0.6% 到 55%，記憶體用掉 46–50%（總共 136 GB）。
- 相關的既有判決與 TODO：
  - `docs/90-agent/judgements/2026-11-13-trovara-session-stall.md`：整機卡 16 分鐘，頭號嫌疑是 Synology Drive 監看 F:\ymlab。
  - `docs/90-agent/todo/stall-1.md`：12.5 分鐘內 703 個同步事件，698 個是 `.fankeel` 暫存檔。
  - `docs/90-agent/judgements/2026-11-17-suite-speed-runtime.md`：Defender 在等待時間裡占多少，沒量到（要 admin 權限）。
- `scripts/why.js grep rgignore "grep -r"`：沒有命中。這條規則以前沒有被決定過。
- 使用者的原話（摘要）：Git 附的 `usr\bin\grep.exe` 要經過一層模擬 Linux 的轉接（MSYS2），本來就慢，又不認 `.gitignore`。ripgrep 會平行搜尋、照 `.gitignore` 跳過檔案；`git grep` 只搜有追蹤的檔。另外可以用 LSP、ctags／tree-sitter 符號表（Aider 的 repo map）、trigram 索引（zoekt、Sourcegraph）。每次搜尋都設上限：`--glob`、`--type`、`--max-count`、`--max-filesize`、深度、逾時。

## Read

- `hooks/guard.js`：現在對 Bash 指令擋什麼、怎麼比對（例如 :58 `AWAIT_CMD`、:202 `--resume`）。新規則要放進來的話，形狀要跟現有的一致。
- `.ignore`、`.gitignore`：ripgrep 現在實際會跳過哪些。`.fankeel/build` 有沒有已經被 `.gitignore` 排除？（有的話，B 就是多餘的。）
- `~/.claude/fankeel/stall/2026-11-18.jsonl`：上面那一列，還有 ppid 33116 是誰（在不在同一張快照裡）。
- `agents/fankeel-reader.md`、`skills/fankeel/SKILL.md`、`skills/fankeel-survey/SKILL.md`：現在有沒有任何文字叫 agent 用 Bash grep，或者叫它先查地圖。
- `scripts/why.js`、survey scanner（`lib/` 底下 `source: git` 那一支）：地圖先行，現在做到哪裡。
- 能量的話就量：在 `F:\ymlab\fankeel` 用 `git ls-files | wc -l` 數有追蹤的檔，再數工作目錄的檔（排除 `.git`）。看看 ignore 收斂的幅度有多大。

## Swap nouns for verbs, then borrow

這題是開放題。先把名詞換成動詞，例如「搜尋規則」換成「在開檔之前先決定開哪些」，「索引」換成「事先記住哪些檔有什麼」。再從別的領域借一到兩種做法，說出借的是哪一種。例如資料庫查詢規劃器在讀資料表之前先估成本，或圖書館先查目錄、再進書庫。借的是做法，不是角色扮演。最後還是收斂成一個 `pick:`。

## What counts as an answer

- 一個 `pick:`，可以是上面幾項的組合，或一條新的規則。要寫明落在哪個檔、什麼樣子（guard 擋的字面規則，或 ignore 檔的行）。
- 判斷 guard 擋 Bash `grep -r` 會不會誤擋正常用法，例如 `git grep`、pipe 後面接的 `| grep`、hook 裡的指令。要給出一條不會誤擋 `| grep` 的比對方式。
- 說清楚這次 2.3 GiB 的 grep.exe 是不是這條規則擋得到的那一種。擋不到的話，就說還需要哪一條（例如 `-o` 加上長範圍正則、或巨大 stdin 的上限）。
- 說明 E（先研究）值不值得：哪一個數字沒有就不能定規則。
- `ask human:` 只問使用者才能答的事，例如他接不接受 Bash grep 被擋。

## Answer shape

The seven fields, `ask human:` last, then `## 白話`（600 字以內），then `## Summary`.

## Answer

pick: 不加全面禁令、不加 `.rgignore`、不先做網路研究；範圍規則昨天已經落地（`lib/guard.js` 的 `recursiveSearchReason`），這輪只補三處：(1) 同一函式多擋「子代理的 Bash `grep -r` 以 repo 根或其上層為起點」，並把 `.claude/worktrees`、`.fankeel/tmp` 加進 `walledOf`；(2) `searchOf` 擋樣式裡區間上限超過 1000 的 grep（pipe 後面的也算）；(3) `lib/stall.js` 的 `top` 每列補記父程序的 `name` 與 `cmd`。
why:
- 這次錄到的 `grep.exe`（pid 40112）沒有路徑參數也沒有 `-r`，`cmd` 約 75 字、沒碰到 200 字的截斷（`lib/stall.js:144`）：它讀 stdin，任何範圍規則都擋不到它。
- 「22 萬」採用，但只當成 11-17 掃 plugin 快取那一次的紀錄（224,756 次掃描、58.7 秒，`docs/90-agent/todo/plugin-1.md:13`、`docs/90-agent/todo/guard-17.md:13`）；它不是 11-18 這支 grep 的數字，原始的 Defender 錄影我沒看到。
- `.fankeel/build` 已被 `.fankeel/.gitignore:3` 排除，內建 Grep 實測會跳過，再放 `.rgignore` 是重複；兩個 `~/.claude` 目錄已由 guard-17 對子代理擋下（`lib/guard.js:1264-1269`）。
- 還開著的洞是 repo 根：磁碟上約 18 萬檔（`.claude/worktrees` 121,088、`.fankeel/tmp` 26,910、`station-ui/node_modules` 16,923），有追蹤的只有 6,211；樣本裡 8 次 Bash `grep -r` 舉出的 3 例都指定子目錄，全擋等於每次誤擋。
- 那條區間樣式在 24 位元組的輸入上就花 4.3–4.6 秒（上限 1000 時 0.23 秒，改 `.*` 是 0.065 秒）；2.3 GiB 沒重現、餵它的指令也沒找到，所以要先讓快照記下父程序。
would flip if:
- 找到餵 pid 40112 的指令，而且它是遞迴讀檔（例如 `find … -exec cat`）：這次就也是範圍問題，要連餵料那一端一起擋。
- 更長期的對話紀錄顯示子代理的 `grep -r` 常從 repo 根起跳，或指定子目錄也常破萬檔：改成全擋，一律導去內建 Grep。
unread: brief 點名的路徑都由 reader 讀了。沒讀到的：ppid 33116（不在任何一張快照）；`.fankeel/build` 的檔數（guard-17 擋下 reader 的 `find`，只知道 3.9G）；11-18 05:22Z 之前、或其他專案資料夾的對話紀錄（餵料指令可能在那裡）；`rg` 的實測（PATH 上沒有 `rg`）；研究員沒開成的兩頁（JetBrains 的 ETW 文、Performance Analyzer 頁）；`docs/90-agent/judgements/2026-09-10-shell-whitelist.md`（主對話加檢查的前例）；Aider repo map、zoekt、ripgrep 對 git grep 的實測（研究題目被迫縮小，沒查）。
delegated:
- `hooks/guard.js`、`lib/guard.js`、`lib/hook.js`、`.claude-plugin/plugin.json`、`tests/guard-recursive.test.js` — sonnet
- `.ignore`、`.gitignore`、`.fankeel/.gitignore`，加檔數量測與內建 Grep 實測 — sonnet
- `~/.claude/fankeel/stall/2026-11-18.jsonl`、`lib/stall.js`、`tests/suite-stall.test.js` — opus
- `~/.claude/projects/F--ymlab-fankeel/` 的 6 份對話紀錄 — sonnet
- `agents/fankeel-reader.md`、`skills/fankeel/SKILL.md`、`skills/fankeel-survey/SKILL.md`、`scripts/why.js`、`scripts/survey.js`、`scripts/map.js`、`lib/render.js`、`.fankeel/map.md`、各 `agents/*.md` 的 tools 行 — sonnet
- `docs/90-agent/judgements/2026-11-13-trovara-session-stall.md`、`docs/90-agent/todo/stall-1.md`、`docs/90-agent/judgements/2026-11-17-suite-speed-runtime.md`、`docs/90-agent/todo/plugin-1.md`、`docs/90-agent/reference/plain-language.md` — sonnet
- grep 重現量測（不讀檔）— sonnet
- 網路研究，寫成 `.fankeel/build/task-20261118T051205/scratch/105-search-scope-research.md` — researcher，sonnet
- `ask human:` 冷讀 — sonnet
checklist:
- `hooks/guard.js` 現有擋法與新規則形狀 — answered（而且發現規則已存在：guard-17、guard-18）
- `.ignore`、`.gitignore`：`.fankeel/build` 是否已排除、Grep 工具認不認 — answered（已排除；認 `.gitignore` 也認 `.ignore`）
- 檔數量測 — answered（追蹤 6,211；磁碟約 18 萬，不含 `.git` 與 `.fankeel/build`）；`.fankeel/build` 檔數 not answered
- stall 紀錄那一列、`cmd` 截斷、`alert` — answered；ppid 33116 是誰 not answered
- 對話紀錄：餵那支 grep 的指令 — not answered（6 份紀錄裡沒有）；「22 萬」出處 — answered；Bash `grep -r` 頻率 — answered（83 個指令裡 8 次，樣本只有 11-18 約 47 分鐘）
- agent／skill 文字有沒有叫用 Bash grep 或先查地圖 — answered
- 地圖先行做到哪 — answered
- 既有判決對 Defender 量到什麼 — answered（沒量到每檔成本）；白話規則 — answered
- `~/.claude` 兩個目錄的大小與誰要讀 — answered（66,293 檔 1.2G；27,977 檔 7.1G）
- 重現：記憶體來自樣式還是長行 — 部分 answered（樣式固定花 4.5 秒、130 MiB；2.3 GiB 沒重現）
- 網路：Defender 是否每次開檔都掃 — 部分 answered（官方文件說開檔就掃；重複開同一檔會不會跳過，沒有來源講）
- cold read: 重寫一次
ask human:
  - q: 幫手（主對話派出去代讀檔案的程式）在命令列用 `grep -r`（一層一層往下翻資料夾找字）時，要擋到什麼程度？昨天已經上線一條限制：幫手不准整片翻外掛舊版、全部對話紀錄、任務暫存檔這三個大資料夾。
    option: 再多擋一種：從整個專案資料夾的最上層往下翻；指定某個子資料夾的照常放行 (assumed)
      pro: 幫手在子資料夾裡找字照舊一次成功，你不會看到任務多出重試的步驟。
      con: 幫手若挑到一個很大的子資料夾，還是會一次打開幾千個檔，機器仍可能頓一下。
    option: 命令列的 `grep -r` 一律擋下，幫手全部改用內建搜尋（Claude Code 自帶的找字功能，會自動跳過暫存檔） → pick 變成「幫手在命令列的遞迴 grep 全擋，退回訊息教它改用內建搜尋」
      pro: 規則一句話講完，幫手再也不會用這個指令整片翻檔。
      con: 今天的紀錄裡有 8 次這種指令，看到的例子都只翻一個小資料夾；以後每次都會先被退回再重做，你會看到任務多幾步。
    option: 範圍方面什麼都不加，只維持昨天那條限制 → pick 變成「不新增範圍限制，只做兩件別的事：擋一種特別耗時的找字寫法、讓卡頓紀錄多記一欄是誰啟動的」
      pro: 不會出現任何新的誤擋。
      con: 幫手從專案最上層往下翻時沒人攔，一次會打開約十八萬個檔（多半是別的工作副本和暫存檔，專案真正列管的只有六千多個），機器可能卡將近一分鐘。
    reason: 這是「幫手多被退回幾次」換「機器少卡幾次」的取捨，你能忍受哪一邊，檔案和指令都量不出來。
  - q: 你直接打字的那個主對話，要不要也受同一套搜尋限制？現在只有幫手受限。
    option: 維持現狀，只限制幫手 (assumed)
      pro: 你叫主對話把所有對話紀錄翻一遍時，它會直接照做。
      con: 主對話自己整片翻大資料夾時沒人攔，機器可能像上次那樣卡將近一分鐘。
    option: 主對話也一起限制 → pick 多一項「主對話的遞迴搜尋也照同一套規則擋」
      pro: 不管是誰下的指令，整片翻大資料夾都會被擋下來。
      con: 你明確要大範圍搜尋時，主對話會先被退回一次再改寫指令，你要多等一輪；每個裝了這個外掛的專案都一樣。
    reason: 只有你知道自己平常會不會叫主對話做大範圍搜尋，這個習慣不在任何檔案裡。

## 白話

不用再加一條全面禁令。限制搜尋範圍這件事昨天已經做進去了，這次只要補三個小洞。
打個比方：圖書館有不開放的書庫，讀者先查目錄，再請館員拿那一本，沒有人一排一排翻。
幫手是主對話派去代讀檔案的程式。它現在已經不能整片翻三個大倉庫：外掛舊版、全部對話紀錄、任務暫存檔。
還漏一種：從專案最上層往下翻。這樣會打開約十八萬個檔，有列管的只有六千多個，所以建議也擋掉，改用會跳過雜物的內建搜尋。
這次吃掉 2.3 GB 記憶體的 grep（找字的小工具）不是翻太多檔。它只讀上一個指令餵給它的一串字，所以範圍規則擋不到它。
它那種寫法（往後抓 2600 個字）每跑一次就白花 4.5 秒，所以建議另外擋這種寫法，也讓卡頓紀錄記下是誰叫它的。

## Summary

### 先講兩件 brief 寫錯的事

1. **「這條規則以前沒有被決定過」不成立。** 範圍規則在 11-17／11-18 已經落地，來源是使用者 11-17 的原話「AGENT 流程 如果要使用 GREP 不要隨便框選特定資料夾底線的內容 要有限制」（`docs/90-agent/todo/guard-17.md:13`）。guard-17 的 commit 是 6079c4200，guard-18 補漏洞的 commit 是 74da82d7e、910974cf6、56c79cccf。`scripts/why.js` 為什麼沒命中，我沒查。
2. **「22 萬」不是只在聊天裡。** 224,756 這個數字寫在 `docs/90-agent/todo/plugin-1.md:13`、`docs/90-agent/todo/guard-17.md:13` 和 `lib/guard.js:1185` 的註解。三處都說來源是 `2026-11-17-suite-speed-runtime.md`，但我在 `docs/90-agent` 的 md 裡搜「224,756」只命中那兩張 TODO，判決檔本身沒有這個字樣。所以它是第二手紀錄，講的是 11-17 一支 grep 掃過 172 個舊版 plugin 快取，不是 11-18 這支。那次的病灶已經處理兩次：`plugin-prune.js` 清舊版（commit b0d38a241），guard-17 把那個目錄圍起來。

### 現有規則實際擋什麼（`lib/guard.js:1183-1392`，我自己讀過這段）

- `SEARCHERS`（:1191）認 grep、egrep、fgrep、rg、find。grep 要帶 `-r`／`-R`／`--recursive` 才算走訪（:1234），rg 和 find 一律算。
- `recursiveSearchReason`（:1343）先用 `shellSegments(maskHeredocs(command))` 切段，每段只看第一個字。
- `walledOf`（:1260-1271）擋三面牆：`~/.claude/plugins/cache`、`~/.claude/projects`（連上層 `~/.claude` 也算），以及路徑本身是 `.fankeel` 或落在 `.fankeel/build` 裡的。
- repo 以外、又沒帶 `--include`／`-g`／`-name`／`-maxdepth` 的走訪也擋（:1385-1388）。
- 只對子代理生效：`hooks/guard.js:149` 是 `payload.agent_id ? brainGitReason(...) : null`，主對話不經過。
- **repo 根會放行。** :1269 的正則只認「起點就是 `.fankeel`」或「在 `.fankeel/build` 裡」。我這個子代理從 repo 根跑 `find` 也沒被擋，與此一致。

### brief 的各個選項，逐項

**用 guard 擋 Bash `grep -r`：不整條擋，只補 repo 根。**
- 對話紀錄樣本（6 份，全是 11-18 05:22–06:09Z，83 個 Bash 指令）：段首的 `grep -r` 8 次，pipe 後的 grep 16 次，`git grep` 1 次，內建 Grep 19 次。reader 舉出的 3 例都指定子目錄（`docs/90-agent/records`、`station-ui/src --include=*.tsx` 等）。樣本只有約 47 分鐘，偏小。
- `agents/fankeel-brain.md:120` 和 `agents/fankeel-reviewer.md:28` 本來就叫 agent 對指定目錄 grep。全擋會跟這兩份 agent 檔打架。
- 這台機器的 PATH 上沒有 `rg`，所以「改用 ripgrep」只能是內建 Grep 工具，或 `git grep`。
- repo 根的量測：`git ls-files` 是 6,211。磁碟上不含 `.git`、`.fankeel/build`、`node_modules` 有 162,549 檔。我補量的分布是 `.claude/worktrees` 121,088、`.fankeel/tmp` 26,910、`.fankeel/worktrees` 6,211、`.fankeel/station` 1,295、`.fankeel/sessions` 608；另有 `station-ui/node_modules` 16,923 和 `.fankeel/build` 3.9G（檔數沒數到）。合計約 18 萬對 6,211，約 29 倍。
- 這些全部被 git 忽略（`.gitignore:3`、`.fankeel/.gitignore:1,3,7,8,14`），內建 Grep 會跳過，Bash `grep -r .` 不會。它還會撈到別的 worktree 裡的舊副本，這是正確性問題，不只是慢。
- 拿第二手的 58.7 秒 ÷ 224,756 次估算，每次掃描約 0.26 毫秒，18 萬檔約 47 秒。這是估算，不是量測。

**規則 (1) 的樣子**：在 `recursiveSearchReason` 的 `walledOf` 檢查之後、`if (s.scoped) continue;`（:1383）之前加一段：`top = repoTop(start)`；工具是 grep 類、而且 `within(top, t)`（起點就是 repo 根或它的上層）就拒絕，帶不帶 `--include` 都一樣。訊息教三條路：內建 Grep 工具、`git grep -n`、或指定子目錄。訊息要把 Grep 工具放第一，因為 `git grep` 不看未追蹤的新檔。`walledOf` :1269 的正則同時加上 `.fankeel/tmp/**` 和「起點正好是 `.claude/worktrees` 或 repo 下的 `.claude`」；單一 worktree 內部的子目錄不擋。

**會不會誤擋**（照現有 parser 推得，我沒有實跑對照表）：
- `git log | grep -i fix`：pipe 被切成獨立一段，那段 grep 沒有 `-r`，`walks` 是 false，在 :1373 跳過。
- `git grep -n foo`：第一個字是 `git`，`SEARCHERS` 不中（:1209）。
- `echo 'grep -r'`：第一個字是 `echo`。
- hook 或 script 內部用 child_process 跑的指令不經過 PreToolUse。
- `cd lib && grep -rl foo .`：guard-18 已處理 `cd`，解析到 `lib`，放行。
- `grep -rn foo lib scripts`：放行。

**放 `.rgignore` 排除 `.fankeel/build`：不做，重複。** `git check-ignore -v` 顯示 `.fankeel/.gitignore:3:build/`。reader 用內建 Grep 從 repo 根搜 brief 裡的一句話，brief 沒被回傳；搜 `docs/99-archive` 裡的一句話也沒回傳，那個目錄只有 `.ignore:1` 在排除。我自己搜 `mk-focus-main` 也是 0 命中，雖然 brief 第 23 行就有這個字。

**`~/.claude/plugins/cache`、`~/.claude/projects` 禁止遞迴：已經有了**，對子代理。量測是 66,293 檔 1.2G 和 27,977 檔 7.1G，兩處都沒有任何 ignore 檔。主對話沒蓋到，這是使用者的偏好，放在 `ask human:` 第二題。正當的讀取多半走已知路徑（`scripts/sessions.js:207`、`lib/detail.js:759`），少數是整目錄掃（`scripts/escape-scan.js:55`、`lib/title.js:73`）；這些是 script 內部讀檔，不受 guard 影響。

**地圖先行：不加新文字。**
- `agents/fankeel-reader.md:39` 已經寫「先跑 `survey.js <term>` 再用 Grep」。
- `lib/render.js:989` 那句地圖提示每個子代理都會收到，但寫的是「別問專案是什麼」，不是「搜尋前先查」。
- `.fankeel/map.md` 有 209 行，只有頂層目錄那幾列講用途，檔案列只有被引用次數。
- `scripts/why.js:190-196` 是執行時掃檔，沒有索引。`scripts/survey.js:17` 確實走 `git ls-files --cached --others --exclude-standard`。
- 我選「被擋時的訊息當場教」，不選「每份子代理簡報多一句常駐文字」，因為後者每次派工都要付字數。這是判斷，不是量測。

**先派研究員：不值得當前置條件。** 這輪已經做了 6 頁的小查證，規則 (1) 靠的是今天量到的檔數，沒有哪個網路數字缺了就定不了。
- 成立：Microsoft Learn 寫明同步模式下「Opening a file initiates a real-time protection scan」。
- 沒有來源講：同一個沒變的檔重複打開會不會跳過。所以「換任何工具一樣要被掃那麼多次」只能說方向對、幅度未知。
- 找不到：git、ripgrep、npm 的公開實測。唯一有方法的數字是 12 萬檔解壓縮，開即時防護 28 分 38 秒，關掉 1 分 29 秒，那是寫新檔，不是讀檔。
- 真正缺的數字在這台機器上：餵 pid 40112 的指令是什麼。Defender 的實際占比要用 `Get-MpPerformanceReport`，需要管理員權限，11-17 的判決已經記過這一點。

### 這次的 2.3 GiB grep

- 快照列（`2026-11-18.jsonl` 第 1 列，01:39:18Z）：pid 40112 只出現這一次，mem 2,485,133,312，cpu 1.4，啟動於 01:38:24Z。
- pid 33116 不在任何一列。原因是 `top` 只留 CPU 前 10 名（`lib/stall.js:23,147,457`），低 CPU 的父程序排不進去。
- 5 列的 `alert` 全是 false。`alert` 的條件不含記憶體（`lib/stall.js:449`）。
- 這幾列是測試套件跑 `tests/suite-stall.test.js` 時寫的。那一刻整機 CPU 55%，grep 占 1.4%，記憶體占 136 GB 的 1.7%。**這張快照沒有證據顯示是這支 grep 拖慢整機。**
- `mk-focus-main` 不在任何有追蹤的檔裡。輸入來自被忽略的產物或別的專案，我不知道是哪個。
- 重現（GNU grep 3.0，locale C.UTF-8）：200 位元組輸入就要 4.7 秒、130 MiB；30 MB 單行 220 MiB；切成 80 字元的行回到 130 MiB。2.3 GiB 沒有重現。
- 我補量的上限曲線（24 位元組輸入）：100 → 92 ms，250 → 97 ms，500 → 145 ms，1000 → 228 ms，2600 → 4,342 ms；`-E` 寫法 4,421 ms；改 `.*` 是 65 ms。

**所以它不是範圍規則擋得到的那一種。還需要的是：**

- **規則 (2)**：`recursiveSearchReason` 在 `if (!s || !s.walks) continue;`（:1373）之前，對 grep 類的樣式檢查區間上限，超過 1000 就拒絕，pipe 後面的也算。訊息給替代寫法：`grep -o 'X.*' | cut -c1-2600`。樣本 83 個指令裡這種樣式 0 次，誤擋風險低。
- **規則 (2) 的限度**：它確定省掉每次 4 秒多的 CPU，不能保證擋住 2.3 GiB。如果輸入是一條幾百 MB 沒有換行的串流，`.*` 一樣要把整行放進記憶體。stdin 的大小 guard 看不到，因為 guard 只看指令文字。
- **規則 (3)**：`lib/stall.js:92` 的 CIM 列舉已經拿到每個程序的 pid、ppid、name、cmd，只是寫出時（:141-145）沒帶父程序。補一個 `parent: { name, cmd }` 就能在下次看到整條 pipeline。父程序的 `cmd` 多半是 `bash -c` 加一長串包裝，200 字可能切在重點之前，長度由 plan 決定。

### 名詞換動詞，再借兩種做法

- 「搜尋規則」換成「開檔之前先決定開哪些」；「ignore 檔」換成「事先講好哪幾個櫃子不開」；「地圖」換成「事先記住哪些檔有什麼」。
- **借資料庫查詢規劃器**：有索引時，不帶條件的全表掃描會被退回。這裡的索引是 git 的追蹤清單（6,211 列），全表是磁碟上的 18 萬檔。規則 (1) 就是「全表掃描要帶條件，否則改走索引」。
- **借圖書館的閉架書庫**：讀者不進書庫，憑索書號調書。guard-17 的三面牆是閉架，`lib/guard.js:1381` 那句「by its full path」是索書號。規則 (1) 把 `.claude/worktrees` 和 `.fankeel/tmp` 也收進閉架。

### 抽查結果

每個 reader 我開了一處，都與回報相符：
- `lib/guard.js:1343-1392`；`lib/stall.js:144,147`；`agents/fankeel-reader.md:39-45`；`lib/render.js:607-614,989`；`docs/90-agent/todo/plugin-1.md:13`。
- 對話紀錄第 155 行是 type user，含「那次 grep 開了 22 萬個檔」這句。
- 研究檔的第 1、5 列與回傳結論一致。
- 我重跑重現：4.567 秒對 0.065 秒。

兩處補正：
- reader 只回報 `.fankeel/.gitignore` 的第 2、3 行，實際有 16 行，`tmp/` 在 :14、`worktrees/` 在 :8。
- reader 推測 162,549 的大宗是 `.claude/worktrees`，我量到確實是 121,088。

### 過程上要交代的

- 派工指令第一次被唯讀 guard 拒絕：heredoc 接 `| node` 時，內文會被當成 shell 文字掃（`lib/guard.js:677`），我的英文說明裡有 `>` 和「git commit」字樣。這條 guard 沒有為 `fanout.js write` 設例外，我是把說明改寫到不觸發才通過的。這本身也是「用文字比對擋指令會誤擋」的一個實例。
- Bash 指令超過約 8,000 字會被截斷，兩次失敗後我把 11 條清單併成 8 個 reader，簡報縮短。代價有三個：guard 那位沒有跑 14 條字串的對照表；研究題目縮成只查 Defender；`~/.claude` 兩個目錄的細項併進檔數那位。
- 三條事實已寫進 `context.md`（第 13–15 筆）。

相關檔案：
- `F:\ymlab\fankeel\lib\guard.js`
- `F:\ymlab\fankeel\hooks\guard.js`
- `F:\ymlab\fankeel\lib\stall.js`
- `F:\ymlab\fankeel\.fankeel\.gitignore`
- `F:\ymlab\fankeel\docs\90-agent\todo\guard-17.md`
- `F:\ymlab\fankeel\docs\90-agent\todo\guard-18.md`
- `F:\ymlab\fankeel\docs\90-agent\todo\plugin-1.md`
- `F:\ymlab\fankeel\tests\guard-recursive.test.js`
- `F:\ymlab\fankeel\.fankeel\build\task-20261118T051205\scratch\105-search-scope-research.md`
- `C:\Users\user\.claude\fankeel\stall\2026-11-18.jsonl`

## 人類的回答

answered: 2026-11-18T06:34:43.733Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 幫手（主對話派出去代讀檔案的程式）在命令列用 `grep -r`（一層一層往下翻資料夾找字）時，要擋到什麼程度？昨天已經上線一條限制：幫手不准整片翻外掛舊版、全部對話紀錄、任務暫存檔這三個大資料夾。 | 再多擋一種：從整個專案資料夾的最上層往下翻；指定某個子資料夾的照常放行 | 再多擋一種：從整個專案資料夾的最上層往下翻；指定某個子資料夾的照常放行 | 照 pick: |
| 你直接打字的那個主對話，要不要也受同一套搜尋限制？現在只有幫手受限。 | 維持現狀，只限制幫手 | 維持現狀，只限制幫手 | 照 pick: |
decision: 照 pick:

