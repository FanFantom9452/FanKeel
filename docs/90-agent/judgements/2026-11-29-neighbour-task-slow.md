---
judged: 2026-11-29T01:55:25.455Z
model: fable 5.2
agent: fankeel-judge
task: ""
session: 5bbd1345-d767-4a5e-862a-410a45fe5037
stage: ask
human: no
---

# 隔壁任務 task-20261128T145612（session f04f976c）從開始到併回 main 跑了約 10 小時，時間花去哪、主因是什麼？

## Question

隔壁任務 task-20261128T145612（session f04f976c）從開始到併回 main 跑了約 10 小時，時間花去哪、主因是什麼？
related: docs/90-agent/judgements/2026-11-20-neighbour-build-slow.md, docs/90-agent/judgements/2026-11-09-parallel-session-contention.md, docs/90-agent/judgements/2026-10-21-land-slow.md, docs/90-agent/judgements/2026-10-21-plan-stage-duration.md

## Question

使用者問：「幫我分析為甚麼隔壁任務會跑這麼久」。隔壁任務是 session `f04f976c-247d-43c8-8f1e-734688d69c3c`，task `task-20261128T145612`，題目「TODO 寫成像 plan 任務：要做的、驗收、不算完成三段，todo.js new/done 用 script 擋文字遊戲與繞過」，route survey→design→plan→build→verify→audit→land，class architectural，worktree `.fankeel/worktrees/f04f976c`（分支 fk/f04f976c）。

要回答：這 10 小時按「分鐘數」排，前幾名是哪幾塊；每塊是必要的工作、重工、還是等人／卡住；以及哪一件改了能省最多下次的時間。

## Options

- A — 主因是 build 本身工作量大（25 個 group、5 份 plan、約 40 條 TODO 重寫），時間大多是第一遍真工作，不是浪費。
- B — 主因是重工：build 內的 review→fix 輪（review-*-fix*.txt）、verify 退回 build 第二輪、mutation 測試等，占比最大。
- C — 主因是等人／卡住：land 在 06:38（本地）卡在主 checkout 7 份未追蹤 TODO 副本擋住併回，等使用者到 09:00 約 2 小時 20 分；使用者 00:10 交棒離開後沒人能處理。
- D — 主因是 fankeel 自身開銷（每回合 hook、handback 被截、station、suite 多次全跑、子 agent 數量 796 個），不在任務內容。
- E — 以上混合，給出按分鐘的排名。

## Background（控制端已查到的，reader 請核對，不要照抄）

時區：task id 與 registry 的時間是 UTC，使用者在 UTC+8。以下已換成本地時間。

registry `.fankeel/sessions/f04f976c-247d-43c8-8f1e-734688d69c3c.json` 的 `clock`／`moves`：

| 階段 | 本地時間 | 長度 |
|---|---|---|
| survey | 11-28 22:56–23:08 | 約 12 分（waited 219601 ms） |
| design | 23:08–23:17 | 約 9 分（waited 182830 ms） |
| plan | 23:17–00:10 | 約 53 分 |
| build 第 1 輪 | 00:11–04:00 | 約 3 小時 49 分（groupSeq build:1 = 25） |
| verify 第 1 輪 | 04:00–05:05 | 約 65 分，之後退回 build |
| build 第 2 輪 | 05:05–05:42 | 約 37 分（groupSeq build:2 = 4） |
| verify 第 2 輪 | 05:42–06:01 | 約 19 分（preanswered verify backs:1） |
| audit | 06:01–06:13 | 約 12 分 |
| land | 06:13 → 併回 09:00 | 約 2 小時 47 分 |

- `handoverAt` 2026-11-28T16:10:04Z（本地 00:10）：plan 之後交棒，preanswer 全 Recommended，push/delete/merge/launch 仍停。
- `stuck` 2026-11-28T22:38:12Z（本地 06:38）：「併回 main 被主 checkout 7 份未追蹤 TODO 副本擋住；刪掉後再跑一次 land 的併回」。`land.at` 2026-11-29T01:01:28Z（本地 09:01）。git log 有 `27ad60586 11-29 09:00 merge: …`。
- `notes`：「land: 刪主 checkout 未追蹤 upstream-1/station-ui-28/pane-39 副本再 merge；foundRefusal 不讀 worktree」。
- `later`：「lint 拒絕還不存在的測試檔，11 條合進來的 TODO 寫不出 → 放行標了（新檔）的測試檔」。
- `burn` 每階段一對數字（意義未確認，reader 查 scripts/task.js 或 lib 裡寫 burn 的地方）。
- `handbackCapped` 有一長串 agent id（handback 被截）。
- 逐字稿 `C:\Users\user\.claude\projects\F--ymlab-fankeel\f04f976c-247d-43c8-8f1e-734688d69c3c.jsonl` 8973 行；同名資料夾 `subagents/` 有 796 個檔。
- 這期間主 checkout 還有其他 session 在跑（git log 01:36–02:07 有 task-20261127T225042 的 land，0.268.0）。
- build 第 1 輪各 group 落地時間（`.fankeel/build/task-20261128T145612/build-g1-*-commit.done.md` mtime）：a-lint 00:51、b-done 01:39、c-cli 02:36、e-entries 03:03、g21 03:52。git log 02:46–03:04 有約 15 個「TODO 三段驗收重寫」commit。

前例（related 行的判決）：11-20 隔壁 build 慢，判決主因是修正輪重工 42% + 沒人能按的權限詢問卡 3.25 小時；10-21 land 慢，主因是 suite 跑了三次。請比對這次是否同一型。

## Paths to read

- `.fankeel/sessions/f04f976c-247d-43c8-8f1e-734688d69c3c.json`（全檔，特別是 clock、moves、burn、waited、stuck、handbackCapped）
- `.fankeel/build/task-20261128T145612/`：build.md、build-2.md、verify.md、verify-answer.md、verify-2.md、context.md、land-log.jsonl、suite.json、suite.tap、gate.board、queued.sh、review-*.txt（數修正輪）、scratch/（mut/ 下的 mutation 目錄數）
- 逐字稿 `C:\Users\user\.claude\projects\F--ymlab-fankeel\f04f976c-247d-43c8-8f1e-734688d69c3c.jsonl`：用 `node F:/ymlab/fankeel-dist/scripts/conversation.js`（先看它的用法）或按 timestamp 抽，找最長的空檔（兩則訊息之間 > 10 分鐘）、每個空檔在等什麼（agent、suite、權限詢問、使用者）、API error／429。
- 該資料夾的 `subagents/`：按 agent 類型與耗時統計（最久的前 10 個在做什麼）。
- `git log --since="2026-11-28 22:00" --until="2026-11-29 09:10"`（本地時間；在 F:/ymlab/fankeel 跑）
- related 行的四份判決，只讀 pick／why 兩段。

注意：不要在磁碟根目錄或整個 `.fankeel` 跑 find／grep -r，會跑很久；路徑都已列出。

## What counts as an answer

- 一張按分鐘數排的表：每塊時間（必須有起訖時間與分鐘數，引出處 path:line 或 timestamp），標「第一遍工作／重工／等人／fankeel 開銷」。四類分鐘加起來要對得上約 10 小時（差額註明）。
- 指出最大的一塊，以及它的根因（不是表象，例如「land 卡住」要說為什麼主 checkout 會有那 7 份副本、為什麼 land 沒先處理）。
- 一件下次能省最多時間的具體改動（哪個檔、改什麼），附估計省多少分鐘；如果它已有 TODO，給 id。
- 和 11-20 判決同型還是不同型，一句。

這是開放題：先把名詞換成動詞（「build 長」→ 等 reviewer、改了又改、跑 mutation…），再從別的領域借一兩個做法當候選（例如工廠的 value-stream mapping 把等待和加工分開算、CI 的 critical-path 分析），但最後收斂成一個 `pick:`。

## Answer shape

照判官固定的七個欄位，`pick:` 用上面 A–E 其一並附一句排名結論，`ask human:` 放最後（沒有就寫 nothing），然後 `## 白話`（600 字內，繁體中文），再 `## Summary`。

## Answer

pick: E — 混合。到併回 main 共 604 分：第一遍真工作約 261 分（43%）、重工約 166 分（27%，範圍 25–38%）、等人／卡住約 163 分（27%）、量得到的 fankeel 開銷約 15 分（2%）。單一最大、也最好省的一塊是 land 卡住等人 142 分。
why: 各階段分鐘來自 registry `moves`，加總 604.2 分；land 167.3 分裡 141.6 分是卡住等人（06:38:13→08:31:47 共 113.6 分，08:32:12→09:00:16 共 28.1 分）。
卡住的根因是 fankeel 自己三個缺口疊在一起：`F:/ymlab/fankeel-dist/scripts/task.js:1055-1056` 的 foundRefusal 只讀主 checkout 的 TODO 編號，session 只好把分支上的 TODO 複製過去；`scripts/land.js:255-267` 併回前不查主 checkout 的未追蹤撞檔；`F:/ymlab/fankeel/docs/90-agent/reference/enforcement.md:110` 交棒中刪檔一律 deny。
重工約 166 分 = build 第 1 輪內約 110 分（估計，下限 98、上限 172）+ build 第 2 輪 37.1 + verify 第 2 輪 18.6；讀到的修正輪多半是真 bug 或漏測。
逐字稿與 `subagents/` 已在 09:41 被刪（`desktop-released.json` 寫 `reason: delete`），build 內部的分法只能靠審查檔 mtime、commit 和 station 聊天紀錄估；選項 D 的 hook、handback、796 個 agent 量不出來，registry 只記 101 個 subagent。
抽查 11 處：verify reader 引的 `verify.md:2`、`:4-5` 實際在 `:3`、`:6-7`（內容相符）；兩位 reader 說「19 份審查檔、6 份修正檔」不對，實數是 13 份審查加 5 份修正；其餘相符。
would flip if: 逐字稿若從備份找回，顯示 a、b、c 三組「第一次審查到 commit」那 124 分多數是修正輪（重工升到 38% 左右）→ 變 B，與 11-20 同型；反之全是後續 task 的第一遍（重工 25%）→ 變「A 為主、C 第二」。
unread: 逐字稿 `f04f976c-….jsonl` 與 `subagents/`（已不在磁碟，沒人讀得到，`conversation.js` 因此沒用上）；`context.md`、`gate.board`、`suite.tap`（沒有 reader 回報讀過，suite 數字取自 `suite.json`）；`scratch/mut/`（連同 worktree 已刪）；11-20 判決第 211 行後的修法清單。
delegated: registry `f04f976c-….json`（sonnet，另 opus 一位）；`fankeel-dist/lib/registry.js`（sonnet）；`build.md`、`build-2.md`、18 份 `review-*.txt` 與目錄 mtime、`a-lint/progress.md`、`c-cli/progress.md`（sonnet）；`verify.md`、`verify-answer.md`、`verify-2.md`、`verify-2-answer.md`（sonnet）；`land-log.jsonl`、`queued.sh`、`suite.json`、`land.md`、`plan.md`、`audit.md`（sonnet 與 opus）；`enforcement.md`（sonnet）；`fankeel-dist/scripts/task.js`、`scripts/land.js`、`skills/fankeel-land/SKILL.md`（opus）；`git log` 與 `.fankeel/sessions/` 列表（sonnet）；四份 related 判決、判決資料夾 grep、`todo.js list` 與 `docs/90-agent/todo/`（sonnet）；`desktop-released.json`（opus）。另：`.fankeel/station/phone/f04f976c-…/chat.jsonl` 是我自己用指令掃的，沒派 reader。
checklist: 1 registry 各階段分鐘、waited、stuck、burn — answered。2 build.md、build-2.md — answered；context.md — not answered。3 審查檔與 mtime — answered；mutation 目錄數 — not answered（已刪）。4 verify 三頁 — answered。5 land-log、queued.sh、suite.json — answered；suite.tap、gate.board — not answered。6 逐字稿空檔與分類 — not answered（檔已刪），改用 chat.jsonl 得到空檔與 5 則人打的訊息。7 build 第 1 輪逐組派工 — 部分（mtime、commit、chat.jsonl；派工數不可得）。8 退回一輪的成本 — answered。9 land 卡住前後 — answered。10 subagents 統計 — not answered（資料夾已刪；registry 記 101 個、499 agent 分鐘）。11 hook、API error、compaction、權限詢問 — not answered；suite 全跑 — answered。12 git log 與其他 session — answered。13 四份判決 — answered，另找到 1 頁沒列的。14 副本根因 — answered。15 既有 TODO — answered（沒有對應的）。16 survey／design／plan — 部分（gate 等待與離開訊息有，派工分鐘沒有）。cold read: 沒有題目可讀（ask human 是 nothing）。
ask human: nothing

## 白話
這 10 小時不是單一原因，是三塊加起來：真正第一次做的工作約 4 小時 20 分，做完被退回重改約 2 小時 45 分，卡住等你回來約 2 小時 45 分。
像裝潢：師傅動工四個多小時，被監工退回重做近三小時，最後有 8 個箱子擋在門口，照規定師傅不能自己搬，只能等屋主回來，那一等就是 2 小時 22 分。
那些箱子大半是它自己放的：檢查「發現的問題有沒有記成待辦」的腳本只看主資料夾，它只好把待辦檔複製一份過去；要併回時這些副本擋路，而你離開期間刪檔一律被擋。
最划算的一件事：讓「併回」那一步自己先把撞名的檔移到旁邊再併，這次可省約 142 分。目前沒有對應的待辦，要新開一條。
和 11-20 那次只有一半像：都是重工加上沒人在時卡住，但這次重工不是最大塊，卡住的原因也不是權限詢問。
提醒：這場對話的逐字稿今早 09:41 已被刪，build 裡「第一遍／重改」的分法是用檔案時間估的。

## Summary
missed: none → docs/90-agent/judgements/2026-11-16-handover-land-stall.md

### 資料來源與缺口
簡報點名的逐字稿和 `subagents/` 都不在了。`C:/Users/user/.claude/projects/F--ymlab-fankeel/f04f976c-247d-43c8-8f1e-734688d69c3c.desktop-released.json:3-4` 寫 `releasedAt 2026-11-29T01:41:26.758Z`、`reason: delete`，也就是 land 完成後約 40 分鐘被 Desktop 刪掉。所以「等 agent／等工具／模型生成」這種分法做不出來。

時間線改由四個還在的來源重建：
- registry `F:/ymlab/fankeel/.fankeel/sessions/f04f976c-247d-43c8-8f1e-734688d69c3c.json` 的 `moves`、`waited`、`stuck`。
- build 資料夾 `F:/ymlab/fankeel/.fankeel/build/task-20261128T145612/`（以下稱 BUILD）的檔案 mtime 與內容。
- `git log`。
- `F:/ymlab/fankeel/.fankeel/station/phone/f04f976c-247d-43c8-8f1e-734688d69c3c/chat.jsonl`：184 行，每行有時間戳，是這場 session 的狀態訊息和人打的字。簡報沒列，我用指令掃過，沒派 reader。

### 按分鐘排的表（本地時間 UTC+8，22:56:13 起到 09:00:27 併回）

| # | 區塊 | 起訖 | 分鐘 | 類別 | 出處 |
|---|---|---|---|---|---|
| 1 | land 卡住等人 | 06:38:13–08:31:47，再 08:32:12–09:00:16 | 141.6 | 等人／卡住 | registry `stuck[0]`、`stuck[1]` 的 `at` 與 `seen`；`BUILD/land-log.jsonl:1-4`；chat.jsonl L177→L178、L180→L181 |
| 2 | build 第 1 輪的第一遍 | 落在 00:11:40–04:00:41 | 約 119（57–131） | 第一遍 | 229.0 減下一列 |
| 3 | build 第 1 輪的重工 | 同上 | 約 110（98–172） | 重工 | 18 份 `review-*.txt` 的 mtime；commit 9186126bd、08274f957（03:23）、47eeb35c6（03:52）；`BUILD/build.md:20-22` |
| 4 | plan | 23:17:30–00:11:40 | 54.2 | 第一遍 | registry `moves` |
| 5 | verify 第 1 輪的真驗證 | 04:00:41–05:05:21 扣掉第 8 列 | 約 49.9 | 第一遍 | `BUILD/verify.md:3`（77 個變異、6 個活下來） |
| 6 | build 第 2 輪 | 05:05:21–05:42:24 | 37.1 | 重工 | commit c9836bf22 05:41:03 |
| 7 | verify 第 2 輪 | 05:42:24–06:01:02 | 18.6 | 重工 | registry `moves` |
| 8 | session 重啟，等人打 continue | 04:32:06–04:46:54 | 最多 14.8 | 等人／卡住 | chat.jsonl L136→L137、L138 |
| 9 | survey 加 design 的真工作 | 22:56:13–23:17:30 扣掉 gate | 14.6 | 第一遍 | registry `moves` |
| 10 | land 併回前的全套測試、嘗試併回、排卡住 | 06:24:08–06:38:13 | 14.1 | fankeel 開銷 | `BUILD/suite.json`（708.7 秒）；`BUILD/queued.sh:130-140` |
| 11 | audit | 06:01:02–06:13:11 | 12.2 | 第一遍 | registry `moves` |
| 12 | land 併回前的真工作 | 06:13:11–06:24:08 | 11.0 | 第一遍 | commit e921ade79 06:13:49、40770f424 06:23:51；chat.jsonl L175 |
| 13 | survey、design 兩個 gate 等使用者 | — | 6.7 | 等人 | registry `waited` 219601 與 182830 毫秒 |
| 14 | 使用者回來後重跑併回 | 08:31:47–08:32:12、09:00:16–09:00:27 | 0.6 | fankeel 開銷 | `BUILD/land-log.jsonl:2-4` |

合計 604.3，registry 算出來是 604.2，差 0.1 是四捨五入。

四類加總：
- 第一遍：261 分（43%）。
- 重工：166 分（27%）。
- 等人／卡住：163 分（27%）。
- 量得到的 fankeel 開銷：15 分（2%）。

併回之後還有 31.5 分的尾巴（到 09:31:58），不在這 10 小時內：升版、任務卡、紀錄，再跑一次全套測試（09:12:58 結束，8875 過、9 失敗，`BUILD/land-log.jsonl:11`），然後查 release 為什麼紅。

### build 第 1 輪的 229 分怎麼分
這是全表最不確定的一塊。
- 下限 98 分：審查檔到修正檔的 mtime 跨度共 50 分（a 組 26、b 組 18、c 組 6，不含修完再審），加 E 組把被刪掉的完成門檻補回 19 分（03:04–03:23），加修掉自己弄紅的 4 個測試 29 分（03:23–03:52）。
- 上限 172 分：把 a、b、c 三組「第一次審查到 commit」整段 124 分都算重工。
- 我取 110 分，靠下限。理由是 chat.jsonl L109→L110 顯示 c 組那段 31 分的空檔是「第三個 task 還在寫」，屬於第一遍。

其他 reader 找到、我沒另外抽查的事實：
- 計畫是 A 到 G 七組、16 個 task，不是 25 組；`groupSeq build:1 = 25` 是派工批次數。改寫的 TODO 是 75 條，不是 40 條（`BUILD/build.md:7`，已抽查）。
- 整個 build 跑在一個 build stage agent 裡，一組接一組：A 與 D 並行，然後 B、C，最後 E、F、G 一起。A、B、C 排隊是因為共用 `lib/todolint.js` 和 `scripts/todo.js`。
- 修正輪讀到的內容：b 組是真 bug（調高上限的檢查用位置配對數字，可以繞過）；a 組兩輪是真 bug、一輪是漏測；c 組是漏測加四句文件寫得比程式多。

### 最大的一塊：land 卡住 142 分，根因
1. plan 階段把三條任務範圍外的問題記成 TODO，commit 在分支上（167760f48，00:08:20）。另外計畫決定把只存在主 checkout、沒被追蹤的 inject-8、9、10 搬進分支改寫（commit 訊息寫「搬入」，02:49–03:04）。
2. 換階段時 foundRefusal 檢查「報告裡 found: 的每一項有沒有 TODO 編號」，但它讀的是專案根（主 checkout）的編號，不是任務的 worktree（`F:/ymlab/fankeel-dist/scripts/task.js:1055-1056`，已抽查）。分支上的 TODO 它看不到。
3. session 於是把 TODO 檔複製到主 checkout。它自己寫的：「檢查的那個腳本只讀主 checkout，不複製過去 stage 就換不了」（chat.jsonl L177）；`BUILD/queued.sh:140` 也寫「其餘是我為 foundRefusal 複製的」。audit 換 land 時又複製了 todo-12、todo-13。
4. 分支帶著同樣路徑的檔，git 拒絕覆蓋未追蹤檔。`land.js merge` 併回前只檢查 worktree 有沒有未 commit 的東西（`scripts/land.js:255-258`，已抽查），沒有檢查主 checkout 的撞檔。所以先花 11.8 分跑完全套測試，06:37:55 才撞牆。
5. 交棒中刪檔是 deny 加排隊，只有 land 的 merge 和任務自己的 `land.js clean` 例外（`enforcement.md:110`，已抽查）。連 plan gate 就列好要刪的那 3 份也被擋。session 只能記成卡住（06:38:13）。
6. 沒人在。使用者 23:23 打了「我要離開 自己完成」，之後只在 04:46 打 continue、05:52 問「還沒好嗎」，下一次是 08:31。
7. 卡住項目附的刪除指令只列了 7 份，漏了第 8 份 `upstream-1.md`，所以使用者刪完重跑又被擋，再等 28 分。`BUILD/build.md:31`（04:00 寫的）其實已經把 upstream-1 列在要刪的清單裡。

這塊表面是選項 C（等人），根子是 fankeel 自己的設計缺口。

### 改一件事能省最多
改 `scripts/land.js` 的 merge（原始檔在 `F:/ymlab/fankeel/scripts/land.js`，第 258 行之後、第 264 行開始併回之前）：
- 先算出分支新增的路徑，和主 checkout 的未追蹤檔取交集。
- 撞到的檔移到任務的 build 資料夾底下（移開，不是刪），在 land 報告列出來，然後照常併回。
- `land.js merge` 本來就是交棒的例外，不需要新權限。
- 估計省約 142 分，等於這次全程的 23%。只在使用者不在時才省這麼多；人在場時大約省幾分鐘。
- 「自動移開主 checkout 的未追蹤檔」是一個政策決定，開任務時要先問過。

配套的小修：`scripts/task.js:1055` 的 foundRefusal 在任務有 worktree 時改讀 worktree 的 TODO 編號。這能讓 8 份副本裡的 5 份根本不會產生，但 inject-8、9、10 仍會擋路，所以單靠它省不到那 114 分。

兩件都沒有既有 TODO。`docs/90-agent/todo/` 裡 grep `foundRefusal` 沒有結果，registry 只留了一句 note「foundRefusal 不讀 worktree」。相鄰但不是這件事的 TODO：
- away-16：離開時把權限詢問改成 deny。
- todo-13：lint 拒絕還不存在的測試檔，來自這次的 `later`。
- build-23：修正輪也要有審查者。

### 和前例比
- 11-20（`docs/90-agent/judgements/2026-11-20-neighbour-build-slow.md:70`，pick B）：半同型。一樣是「重工加沒人在場時卡住」，但那次重工佔 42% 是最大塊，這次約 27%；那次卡在權限詢問，這次卡在自己複製的副本擋住併回、而交棒不准刪檔。
- 11-16（`2026-11-16-handover-land-stall.md:81`，pick B＋C）：卡住那一塊和它是同一家，都是交棒把 land 的收尾擋住。這頁簡報的 related 沒列，所以上面記一行 missed。它的修法「人回到 land 開口就結束交棒」這次幫不上，因為人不在。
- 10-21 land 慢（suite 跑三次）：不同型。這次併回前的全套測試完整跑了一次，另有一次忘了設瀏覽器路徑而中止重開。
- 11-09 平行 session 互卡：看不出來。另一個任務（task-20261127T225042）只在 00:16–02:07 有 commit，沒有證據說它拖慢了這場。
- docs reader 另列了 4 頁談「離開時卡在硬停」的判決（11-09 neighbour-wait-no-wake、11-14 plan-gate-stuck、11-15 away-handover-self-stop、11-26 away-deny-instead-of-prompting）。我沒驗它們是否同題，不計入 missed。它提到的 `2026-11-28-build-verify-loops.md` 在判決資料夾找不到。

### 選項 D 能說到哪裡
量不出總數，只有零星看得到的幾件，每件都不超過 15 分：
- build stage agent 在 03:05 context 用滿，換了一個新的接手（chat.jsonl L128）。
- 04:32 之後 session 重啟，verify stage agent 停住，直到人打 continue（L137–L138）。
- `suite.js` 在 worktree 裡不能用（`BUILD/verify.md:6`）。
- verify 第 2 輪頭 7 個 mutator 站在舊的 main commit 上，全部重派（verify reader 回報）。
- 02:46–02:49 worktree 裡的 inject 副本擋住 cherry-pick（L120–L124）。
- registry 記 42 個 handback 被截。

subagent 數目三個來源對不上：registry 101、`land.md` 277、簡報 796，沒解開。

### 各 reader 與抽查
- early、overhead、build1、files、verify、land、git、docs（sonnet）和 cause（opus）都交了有出處的結果。gaps（opus）和 agents（sonnet）因為檔案已刪，只回報了缺口和 registry 的替代數字。
- 我抽查了 `registry.js:521`（burn 是每階段兩個 context token 數，不是時間）、`desktop-released.json`、`build.md:7-31`、`verify.md:1-8`、`land-log.jsonl:1-11`、`queued.sh:126-140`、`task.js:1047-1069`、`land.js:250-267`、`enforcement.md:110`、8 個 commit 的時間、兩份判決的 pick 行。除了 why 欄寫的兩處出入，都相符。
- early reader 把全程算到 09:31（635 分）；我照簡報問的「到併回 main」算 604 分，尾巴另列。

```chartroom
{"chartroom":1,"title":"task-20261128T145612 的 604 分鐘","root":"main"}
{"view":"main","title":"task-20261128T145612 的 604 分鐘","dir":"LR"}
{"node":"early","in":"main","label":"survey＋design＋plan 75 分：第一遍 69、等 gate 7"}
{"node":"b1","in":"main","label":"build 第 1 輪 229 分：第一遍約 119、重工約 110"}
{"node":"v1","in":"main","label":"verify 第 1 輪 65 分：真驗證 50、重啟等人最多 15"}
{"node":"b2","in":"main","label":"build 第 2 輪 37 分：重工"}
{"node":"v2","in":"main","label":"verify 第 2 輪 19 分：重工"}
{"node":"audit","in":"main","label":"audit 12 分"}
{"node":"landwork","in":"main","label":"land 做事 25 分：真工作 11、測試與嘗試併回 14"}
{"node":"stall","in":"main","label":"land 卡住等人 142 分：7 份副本 114、第 8 份 28"}
{"node":"merged","in":"main","label":"09:00 併回 main"}
{"edge":"e1","in":"main","from":"early","to":"b1","label":"00:11","arrow":"end"}
{"edge":"e2","in":"main","from":"b1","to":"v1","label":"04:00","arrow":"end"}
{"edge":"e3","in":"main","from":"v1","to":"b2","label":"05:05 退回","arrow":"end"}
{"edge":"e4","in":"main","from":"b2","to":"v2","label":"05:42","arrow":"end"}
{"edge":"e5","in":"main","from":"v2","to":"audit","label":"06:01","arrow":"end"}
{"edge":"e6","in":"main","from":"audit","to":"landwork","label":"06:13","arrow":"end"}
{"edge":"e7","in":"main","from":"landwork","to":"stall","label":"06:38 併回被擋","arrow":"end"}
{"edge":"e8","in":"main","from":"stall","to":"merged","label":"09:00","arrow":"end"}
```
