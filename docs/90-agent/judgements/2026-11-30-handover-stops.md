---
judged: 2026-11-30T14:48:07.843Z
model: fable 5.2
agent: fankeel-judge
task: ""
session: 5fa3f83c-9845-4cb5-8627-9713b8bf5bd1
stage: ask
human: yes
---

# 工作流自己停掉：多數在交棒中、少數是沒接著做、極少是久等——各是哪個機制，先改哪一個？

## Question

record: docs/90-agent/judgements/2026-11-30-workflow-stops-itself.md
# 工作流自己停掉：多數在交棒中、少數是沒接著做、極少是久等——各是哪個機制，先改哪一個？
related: docs/90-agent/judgements/2026-11-30-workflow-stops-itself.md, docs/90-agent/judgements/2026-11-30-why-paused-unstable.md, docs/90-agent/judgements/2026-11-15-away-handover-self-stop.md, docs/90-agent/judgements/2026-11-16-handover-land-stall.md, docs/90-agent/judgements/2026-10-22-stage-agent-pause.md, docs/90-agent/judgements/2026-11-09-neighbour-wait-no-wake.md, docs/90-agent/judgements/2026-11-26-away-deny-instead-of-prompting.md, docs/90-agent/judgements/2026-11-23-cli-plan-gate-no-handover.md

## Question

上一份判決（record 行那份）只量得到 11-30 晚上三個 session，判定「其實在等、沒停」，建議 Stop hook 放行時印一行「在等什麼」。使用者回答判官第一題時，不在任何選項裡，逐字：

「很久沒動靜 極少數 比較多的時候是交棒 另外少數是他沒有接著做」

第二題選了：「分不出來，看起來跟它做完了或停下來問我問題時一樣」。補充：沒有。

所以頻率排序是：(1) 最多：交棒（`task.js away` / gate.away 預答、使用者離開）途中停下；(2) 少數：背景工作做完了、它卻沒接著做，要打字才動；(3) 極少：久等沒動靜（上一份判的那種）。

要判：(1) 和 (2) 各是哪個機制（路徑:行），各自出現幾次；先改哪一個、怎麼改，一個 pick。上一份建議的「等待提示行」是否仍值得做（第二題答「分不出來」）。

Options（選一個或提別的）：
- A. 交棒中的停下多數是照設計的硬停（hooks/gate.js 第二次 Back to 不預答、硬停排隊、away-deny 等），早上那份修正已上線；這輪只要讓交棒中的停下「大聲說出為什麼停、要你做什麼」，不改停的規則。
- B. 交棒中的停下有一個非設計的漏洞（例如站 agent 回來後主對話沒接著跑下一站、stop hook 在交棒中放行了沒有待回工作的回合、gate 被拒後沒重問），修那個漏洞。
- C. (2)「做完沒接著做」是通知漏接或 stop hook 誤判 pendingWork（例如背景 Bash 已結束但仍算待回），修 lib/stop.js 的判定。
- D. 其他。

## Background

- 這台電腦 `C:/Users/user/.claude/projects/F--ymlab-fankeel/` 的 .jsonl：11-26 有 31 份、11-27 至 11-29 是 0 份、11-30 有 3 份（mtime）。早上那份判決引的 75b346b5 只剩 `.desktop-released.json`。`docs/90-agent/records/2026-11.md:3086` 提到收工或暫停時會把對話打包——請追打包到哪裡（station 的匯出、`scripts/archive.js`、`~/.claude/fankeel/` 之類），找回 11-20 至 11-29 的交棒 session 逐字稿。也看 mtime 11-26 及更早的 31 份。
- 另一個來源：`docs/90-agent/records/2026-11.md` 與 `docs/90-agent/records/task-*/card.md`（狀態：停在…、停下原因），以及 `.fankeel/sessions/*.json`（awayAt、leavingAt、preanswer 欄位）。
- desktop 的 session 事件也可能還在：主對話可以用 `mcp__ccd_session_mgmt__list_sessions` / `list_events` 讀，但判官與讀者沒有那些工具；只用檔案。
- 上一份判決的量化：11-30 三份逐字稿背景未回就結束 26 次，23 次被通知叫醒，壓縮 0、API 錯誤 0、stop hook 擋 0。
- 旁支（判官 2 發現）：`hooks/gate.js:413` HOLD 路徑只看 `leavingAt` 與 `gate.station`，不讀 `gate.away`；`fanout.js:59` 待送清單每站共用，兩個判官同站並行會互相掃走。
- 相關硬停規則：`hooks/gate.js:221`、`:309-311`；`lib/registry.js:900`；`lib/stop.js:159`（pendingWork 放行）、`:162`（站開著且沒背景就擋）。
- 今天同一台機器另一位使用者回報（不同電腦）：Desktop session 超過 compact.at 不壓縮（已另修，與本題無關，除非逐字稿顯示壓縮後交棒停下）。

## Paths to read

- docs/90-agent/judgements/2026-11-30-workflow-stops-itself.md（上一份，含 Summary）
- related 列的各判決的 pick 與 why
- F:/ymlab/fankeel-dist/hooks/gate.js、hooks/stop.js、lib/stop.js、hooks/away-deny.js、hooks/wake-gate.js、hooks/carry.js、scripts/task.js（away / handover / preanswer）
- docs/90-agent/records/2026-11.md 與 records/task-2026112*/card.md、task-2026113*/card.md
- 逐字稿：上面那個目錄 mtime 11-20 以後的全部，加上找回的打包檔

## What counts as an answer

一個 pick；(1) 交棒停下、(2) 沒接著做 各列機制、路徑:行、次數與例子（逐字稿檔:行或 card 路徑）；一個先做的改動；等待提示行做不做。讀不到的就說讀不到。

## Answer shape

七個欄位，`ask human:` 最後；`## 白話` ≤600 字，繁體中文。

## Answer

pick: A（收緊版）— 交棒中的停下全是照設計的硬停，停的規則不動。先做一件事：交棒中「停下等你」的那一輪，最後一則訊息第一行固定寫「交棒暫停，等你｜為什麼停｜你要回的那一句」，缺了由 Stop hook 擋一次（`F:/ymlab/fankeel-dist/lib/stop.js:157` 現在安靜放行）。上一份的等待提示行照做，併成同一行的第二種狀態，排第二。
why: 找回 9 個交棒 session（11-14 至 11-30，含 bundle 裡的 11-25、11-28、11-29）：真的停下等人 6 次，全在設計內——verify 第二次 Back to 4 次（`hooks/gate.js:221`、`:308-311`）、land 被擋 2 次（`lib/guard.js:584`、`:1136`）。
  (2)「跑完沒接著做」找到 0 次：通知漏接 0（11-15 那份 17 個 session、11-30 三份都是 0）；`lib/stop.js:91`、`:102` 的 SendMessage 放行照算有 4 個回合，4 個都是在回答使用者。紀錄裡像 (2) 的是那 2 次 land 停下，另有等背景時使用者先打字 11 次（「還要多久」「好了沒」）。
  B 沒有案例：`task.js away` 呼叫 0 次、`gate.away` 是 off，所以 `hooks/gate.js:413` 的 HOLD 觸發 0 次；唯一非設計的是 Stop hook 在交棒後用錯判斷（away-18，`docs/90-agent/records/2026-11.md:3127-3131`），今天已修。
  17 次停下或等待裡，15 次最後一段已經用白話寫了在等誰，使用者仍答分不出來，所以缺的是固定位置、固定格式的訊號，不是內容。
  抽查不符兩處：t2 讀者把 10 月的行寫成 11 月（`84774b47…jsonl:110` 是 10-20、`e2d126e8…jsonl:1716` 是 10-15）；我給三位逐字稿讀者的 away 定義只認 `task.js away`，他們的 (a)=0 不算數，交棒次數是我自己用腳本重數的，沒有第二個人驗過。
would flip if: 今天上線的修正輪自查之後，交棒任務仍在 verify 第二次紅而停 → 改放寬上限（`hooks/gate.js:221` 的 `>= 1` 改 `>= 2`）；75b346b5 一個任務就被擋 3 次。
  找到「背景已回報完成、卻沒有新回合」的逐字稿 → 改選 C；11-16 至 11-24、11-26 的 session 這台電腦沒有檔案。
unread: 11-16 至 11-24（除 11-19、11-21 各一份）與 11-26 的 session 逐字稿，本機沒有 .jsonl 也沒有 bundle。Desktop session 事件（沒有工具）。子代理（sidechain）逐字稿。`hooks/carry.js` 派了讀者但沒有任何一行回來。`lib/registry.js:900` 我沒開。三張 card 的行（`task-20261120T223132/card.md:81`、`task-20261124T130719/card.md:49`、`task-20261125T124742/card.md:37`）是讀者報的，我的一次 grep 沒命中，未驗證。其他專案（SBIR-ProjectWorkspace 31 份等）沒讀，brief 只點名 fankeel。context.md 沒寫：判官不改檔，而且這個 session 的 task 目錄是另一個題目。
delegated: `docs/90-agent/judgements/` 八份 related（sonnet）；`hooks/gate.js`、`hooks/away-deny.js`、`lib/registry.js:860-940`（opus）；`hooks/stop.js`、`lib/stop.js`、`hooks/wake-gate.js`、`hooks/carry.js`、`scripts/task.js`（opus）；`docs/90-agent/records/2026-11.md`、57 張 card、`.fankeel/sessions/*.json`（sonnet）；`records/2026-11.md:3070-3100`、`scripts/record.js`、`.fankeel/bundles/` 三份 bundle、`~/.claude/fankeel/` 與 projects 目錄清單（sonnet）；`C:/Users/user/.claude/projects/*fankeel*/` 390 份 .jsonl 分三份（sonnet ×3）。
checklist: 1 上一份量了什麼、3 次沒被叫醒是什麼 — answered（1 次使用者先打字、2 次讀取時仍在等）。2 七份 related 的 pick 與修正 — answered（第 2 至 7 份只讀 pick／why 行）。3 gate.js 交棒中哪些分支硬停 — answered。4 pendingWork 怎麼算 — answered。5 站 agent 回來後誰叫醒主對話 — answered（await.js 的通知；carry.js 沒有回報）。6 月紀錄裡的交棒停下與打包位置 — answered（`.fankeel/bundles/`）。7 card 的停下原因 — 部分（只有 grep 命中，未驗證）。8 sessions 的 away 欄位 — answered（4 份有 preanswer，0 份有 awayAt 或 leavingAt）。9 找回打包的逐字稿 — answered（23 份 bundle）。10 逐字稿裡交棒中停下與沒接著做的次數 — 讀者照我給的錯定義回了 0，not answered；我用腳本重數，answered。cold read: 通過（讀者重述正確；之後只補了四個詞的解釋）。
ask human:
  - q: 交棒（你離開，讓它自己一個階段接一個階段做下去）之後，它停下來等你的時候，你通常是在哪裡發現的？又是在哪裡覺得分不出它是「停下等你」「還在等背景的工作（例如完整測試）跑完」還是「做完了」？
    option: 我會點進那個對話，看最後幾行字 (assumed)
      pro: 之後每一輪結束時，最後一則訊息的第一行都是同一種格式的一句話，寫明是停下等你（附原因和你要回的那一句）、還在等（等什麼、等了多久）、還是做完了，你看一行就知道。
      con: 你還是得點進那個對話才看得到，左邊的對話清單看起來不會變。
    option: 我只看桌面版左邊的對話清單，不會一個一個點進去看 → 先做的改動換成「它要停下等你時，直接跳出一題選項題（像平常每個階段結束時問你的那種），不再只寫一段字」
      pro: 那個對話會像平常在問你問題時一樣停在題目上，你按一個選項它就繼續，不用打字。
      con: 題目開著等你的這段時間，這個對話不會自動壓縮（壓縮是把很長的對話濃縮成摘要來省額度），你隔很久才回來按的那一下會比較花額度；而且「還在等背景」那種情況，清單上仍然看不出來。
    option: 我看 fankeel 的側邊面板（桌面版旁邊那一欄）或監控站（列出所有對話現況的那個網頁）上的那一列 → 先做的改動換成「把停下等你、還在等、做完這三種狀態顯示在面板和監控站的那一列上」，對話裡的文字不動
      pro: 你同時開好幾個對話時，在一個地方就看得到哪一個需要你。
      con: 這是畫面改動，要先畫給你看再做，會比加一行字晚上線。
    reason: 紀錄裡只有文字和時間。我看的 17 次停下或等待裡，有 15 次它最後一段已經寫了是在等你還是在等背景，你仍然說分不出來，所以問題是你看的那個地方沒有顯示出來；要改哪個地方，取決於你看的是哪裡，這只有你自己知道。

## 白話

先做一件事：交棒後它要停下來等你的那一輪，最後一則訊息的第一行固定寫「交棒暫停，等你｜為什麼停｜你要回哪一句」；停的規則不改。
這像外送員把東西放在門口卻沒按門鈴：東西和紙條都在，只是你不知道該去開門。我看的 17 次裡，有 15 次它最後一段其實寫了在等你還是在等背景，只是混在一段話裡。
找回 9 個交棒的對話（11-14 到 11-30），真的停下等你的有 6 次：4 次是檢查那一站第二次把成品退回去，照規定不自己再退；2 次是收尾要合併時被擋。全是設計好的停法，沒有找到故障。
「跑完卻沒接著做」找到 0 次。看起來像的，是那 2 次收尾停下，還有它在等測試時你先問「還要多久」「好了沒」的 11 次。
所以上一份建議的「在等什麼」那一行照做，跟這次的併成同一行的另一種狀態，排第二。
11-16 到 11-24、11-26 的對話紀錄這台電腦上沒有，讀不到。

## Summary

### brief 的前提要改兩處

- **「交棒＝`task.js away`／`gate.away` 預答」在這台電腦不成立。** 所有逐字稿裡 `task.js away` 的真正呼叫是 0 次，profile 的 `gate.away` 是 off。交棒都是在 Design→Build 或 Plan→Build 的 gate 選「Go to Build — 交棒，之後全部走 Recommended」進去的（例：`C:/Users/user/.claude/projects/F--ymlab-fankeel/27ffc78a-….jsonl:519`、`ba97e2ca-….jsonl:644`、`d8614157-….jsonl:366`）。
- **「11-27 至 11-29 是 0 份」可以找回一部分。** 收工或暫停時對話打包到 `F:/ymlab/fankeel/.fankeel/bundles/<日期>-<id8>.jsonl.gz`（`F:/ymlab/fankeel-dist/scripts/record.js:294`，抽查相符）。那裡有 23 份，包含 11-21 fa35a5b7、11-25 efc6564f、11-28 dcd8776b，以及早上那份判決引的 75b346b5（涵蓋 11-29 至 11-30）。

### 我怎麼數的，以及它的限制

三位逐字稿讀者拿到的定義是「`task.js away` 之後才算交棒」，那是我寫錯的，所以他們回報的「交棒中停下 0 次」不能用。我改用自己的腳本重數，跑了三輪：

- 範圍：12 個非 Temp 的 `*fankeel*` 專案目錄裡 212 份主對話 .jsonl（其中 `F--ymlab-fankeel` 191 份），加 23 份 bundle，依紀錄的 uuid 去重。
- 方法：直接比對各個 hook 拒絕訊息的原文（工具結果標了錯誤、長度 2500 字以內的才算），以及 Stop hook 的回饋原文。
- 限制：這是我一個人寫的腳本，沒有第二個人驗過。bundle 的行號是解壓後的行，第 1 行是清單。「人打的字」用 `origin.kind` 或開頭不是 `<` 判斷，有幾筆 system-reminder 混進來。

### (1) 交棒中停下：機制、次數、例子

9 個交棒 session、11 次交棒：27ffc78a（11-14）、c4ec5cd5（11-14、11-15 各一）、efc6564f（11-25）、dcd8776b（11-27）、75b346b5（11-29）、ba97e2ca、d8614157、d4f709ef、dcde5e34 兩次（都在 11-30）。

真的停下等人（背景沒有東西在跑，靠使用者打一行才動）共 6 次：

| 機制 | 路徑:行 | 拒絕次數 | 人打字放行 | 例子 |
|---|---|---|---|---|
| verify 第二次 Back to 不預答，改成暫停 | `hooks/gate.js:221`；拒絕訊息 `:301-311` | 5 | 4 | `27ffc78a…:1684` 拒絕，`:1754`「Back to Build」（隔 2 分）；bundle dcd8776b `:5473`，使用者「回 build 修」；bundle 75b346b5 `:6885` 後 `:6976`「回 build」（12 分）、`:7345` 後 `:7506`「會很重要嗎 不重要的話 先趕快跑完」（7 分） |
| land 的硬停被排進收工清單 | `lib/guard.js:584`（內建四類 push、delete、merge、launch）、`:907`、`:1136` | 31 | 2 | `c4ec5cd5…:4116`、`:4190` merge 被排隊，`:4235`「合併並發版」（隔 73 分，這是 11-16 修正之前）；bundle dcd8776b `:6443`、`:6698`、`:7061`，main 上有別人沒 commit 的 `app.css`，`:6717` 記了 stuck，使用者約 3 小時後回「app.css 丟掉了，繼續 land」 |

補充幾點：

- 5 次第二次 Back to 的拒絕裡，4 次的訊息是「the plan-gate handover is in force — the user has spoken since」（`hooks/gate.js:293-306`）。也就是使用者當時人在、交棒後說過話，題目仍照規定不問。
- 31 次排隊拒絕分別是 merge 19、delete 8、launch 2、push 1、rules 1，其中 20 次在 11-30。多數沒有讓 session 停下，模型換成允許的指令就過了。訊息寫明只有 `land.js merge --session <id>` 和 `git merge main` 放行。這是摩擦，不是停下，值得另開一張 TODO。
- dcd8776b 那兩句放行的話和「約 3 小時」來自 archive 讀者自己轉出的 md；我只驗了停下本身的那幾行。
- 這些全有註解、測試或文件寫明是設計：gate 讀者列了 `tests/gate-preanswer.test.js:183`、`tests/gate-handover.test.js:311`、`tests/away-stops.test.js:75`。
- 早上那份判決（`F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:68-74`）已經處理第二次 Back to 的根因（修正輪沒自查），修正今天才上線，還沒有上線後的資料。

沒有觸發的機制：`hooks/gate.js:413` 的 HOLD 0 次、非 gate 題的 away 拒絕 0 次、`hooks/away-deny.js` 的權限拒絕 0 次。

### (2) 沒接著做：找到的是什麼

- **背景做完、通知沒來、要打字才動：0 次。** 11-15 那份判決讀 17 個交棒 session，結論是「沒有一次是通知真的沒來」（`2026-11-15-away-handover-self-stop.md:111`、`:172`、`:272`，抽查相符）。上一份判決 11-30 三份逐字稿 26 次結束回合，是 23 次被叫醒、1 次使用者先打字、2 次讀取時仍在等（`2026-11-30-workflow-stops-itself.md:59-63`，抽查相符）。
- **選項 C 的漏洞在程式裡是真的，但沒有造成停下。** `lib/stop.js:91` 任何 SendMessage 都設 `sentAt`，`:102` 只要 `sentAt > notifiedAt` 就算有待回工作，沒有過期時間。我照同樣規則重算 11-14 以後的紀錄：SendMessage 141 次、被擋 4 次；只因 SendMessage 而放行的回合結束 4 次，全在 bundle dcde5e34（`:746`、`:1237`、`:1259`、`:1280`）。四次都是它在回答使用者或問使用者，1 至 9 分鐘內使用者接著問下一題。
- **紀錄裡看起來像 (2) 的有兩種。** 一是上表那 2 次 land 停下（工作做完了，合併等人打一行）。二是它還在等背景時使用者先打字，共 11 次：`c4ec5cd5…:1255`、`:1592`；efc6564f `:2883`、`:4055`；`ba97e2ca…:1179`「繼續，跑完直接 land」；75b346b5 `:8301`「還要多久」、`:8725`「好了沒」；d4f709ef `:1400`、`:1874`；dcde5e34 `:2956`、`:3989`。間隔 12 至 75 分鐘，都是完整測試排隊。這 11 次全發生在交棒 session 裡，所以使用者說的「交棒中停下」很可能也包含這些等待。

### 選項 B：有沒有非設計的漏洞

- Stop hook 在交棒後、使用者說過話時，用的是非交棒的那句「…is open and nothing in the background will wake this session」（`lib/stop.js:162`）。這句在交棒 session 裡出現 19 次（11-25 至 11-30），交棒專用的那句只出現 1 次（`d8614157…:917`）。這就是今天修掉的 away-18，它多催了幾次，我沒找到它讓哪一輪停下。
- 第二次 Back to 被拒後，3 次抽看都有照規定重問（SendMessage 給 verify agent，再跑 `await.js`），沒有「被拒後就不問了」。
- 站 agent 回來後主對話沒接著跑：10-22 那份判決是 76 次裡 0 次，之後有 `lib/stop.js:162` 擋著。

### 為什麼是 A，而且是「固定一行」

17 次停下或等待，我印出最後一段的結尾：6 次停下裡 5 次、11 次等待裡 10 次，已經寫了在等誰（例：「任務停在 verify，在等你決定，背景沒有東西在跑。」、「完整測試還在背景跑，跑完我再接著 merge 和發版」）。使用者第二題仍答分不出來。所以「說出為什麼停」已經有了，缺的是一眼認得出來的固定格式。另外 17 次裡有 6 次最後一段是英文。

做法：

- Stop hook 已經有一個現成的寫法：回覆缺了指定的幾行就擋一次（`F:/ymlab/fankeel-dist/hooks/stop.js:130-138`，判決回覆用的那條）。
- 交棒中、沒有背景工作、這一輪要結束的條件就是 `lib/stop.js:154-161`。在這裡要求最後一則訊息第一行是固定格式。它不靠桌面版顯示 hook 訊息，上一份判決擔心的那一點（`systemMessage` 沒實測）就繞開了。
- 等待提示行仍值得做：第二題的答案確認了它，而且 11 次「還要多久」「好了沒」都落在這裡。它是同一行的另一種狀態，但不該用「擋一次」的方式做，因為每次等待都多一輪主對話的花費，應該寫進等待規則裡。

還有一個發現跟問人那一題有關：模型在 3 次第二次 Back to 暫停後，都試過用桌面版的下一步框（`mcp__ccd_turn__wrap_up`）告訴使用者，並被 `hooks/wrap-up.js:25` 擋下（`27ffc78a…:1728`、dcd8776b `:5565`、75b346b5 `:6279`）。擋下的訊息自己寫著「the sidebar does not show the session as waiting」。如果使用者只看左邊清單，文字怎麼改都沒用，所以問了那一題。

### 各讀者回了什麼、抽查結果

- **prior（sonnet）**：八份判決的 pick 與修正 commit。抽查 `workflow-stops-itself.md:59-63` 與 `away-handover-self-stop.md:111` 相符。
- **gate（opus）**：四個分支都是設計；`:413` 只讀 `leavingAt` 和 `gate.station`。抽查 `gate.js:178-186`、`:301-311`、`:395-415` 相符。它另外指出 `:413` 沒有排除判官的題目，與 `:290-291` 的註解不符且沒有測試；我看到的程式確實如此，但這台電腦觸發 0 次。
- **stop（opus）**：pendingWork 的算法、SendMessage 漏洞、放行時不印任何字、交棒中擋兩次第三次記 stuck。抽查 `lib/stop.js:76-103`、`:152-165` 與 `hooks/stop.js:116-129` 相符。它的回報帶一則系統標記，內容只是它引用程式在比對的通知標籤，不是指令。
- **records（sonnet）**：月紀錄四筆、4 份 session 有 preanswer。抽查 `2026-11.md:3127-3131` 相符；三張 card 的行未驗證。
- **archive（sonnet）**：找到 bundle 目錄，讀了 11-21、11-25、11-28 三份。它把轉出的 md 留在 `F:/ymlab/fankeel/.fankeel/build/task-20261130T140059/scratch/`，行號是那些 md 的，不是原檔的。
- **t0、t1、t2（sonnet）**：各 130 份。`task.js away` 呼叫 0 次，與我重數相符。t1 說 27ffc78a、c4ec5cd5「有 `task.js away` 呼叫」不對，那兩份是 gate 上選交棒。t2 的日期錯月：`84774b47…:110` 實際是 2026-10-20，`e2d126e8…:1716` 是 2026-10-15。`a56e4d7a…:482`「繼續build」是 10-22，相符。這些 10 月的「現在呢」「繼續」都在 `lib/stop.js:162` 那條規則上線之前。

### 旁支，建議各開 TODO

- land 的 merge 一天被排隊 20 次（11-30），模型一再用不被放行的寫法。
- `hooks/gate.js:413` 的 HOLD 沒排除判官的題目，與註解不符，沒有測試。
- 交棒 session 的最後一段有 6 次是英文。
- `lib/stop.js:91` 的 SendMessage 沒有過期時間。

## 人類的回答

answered: 2026-11-30T14:48:55.405Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 交棒（你離開，讓它自己一個階段接一個階段做下去）之後，它停下來等你的時候，你通常是在哪裡發現的？又是在哪裡覺得分不出它是「停下等你」「還在等背景的工作（例如完整測試）跑完」還是「做完了」？ | 我會點進那個對話，看最後幾行字 | 我會點進那個對話，看最後幾行字 | 照 pick: |
decision: 照 pick:

