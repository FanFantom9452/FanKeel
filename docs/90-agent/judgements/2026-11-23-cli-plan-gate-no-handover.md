---
judged: 2026-11-23T15:56:47.208Z
model: fable 5.2
agent: fankeel-judge
task: ""
session: ac20971e-88f5-4a50-80c5-063ef6dc0b45
stage: ask
human: no
---

# 109 — 為什麼 CLI session 在 plan gate 常常沒有「交棒（離開）」選項，Desktop 卻有

## Question

# 109 — 為什麼 CLI session 在 plan gate 常常沒有「交棒（離開）」選項，Desktop 卻有

## Question

使用者的原話：「為甚麼 CLI 到 PLAN GATE 之後要進入 BUILD 選項 ASK 都沒有 AWAY 選項？但是 DESKTOP 都會遵循問使用者要不要設置 AWAY。去分析最近的 SESSION 大概 50 個。」

要判的是：plan gate 少了交棒選項（`Go to Build — 交棒，之後全部走 Recommended (Recommended)`）的真正原因是什麼、是不是真的跟 CLI／Desktop 有關，以及該改哪裡讓它不再漏。

## Options

A. **跟入口無關，是規則只說一次、gate 不檢查。** `HANDOVER_ASK` 只在進站時由 `task.js` openingLines 印一次（`lib/stages.js:673-725` 的 `preanswerRule`），不在每輪注入的 rules 裡；`hooks/gate.js` 只在交棒選項已經出現時檢查 `Delete:` 路徑（`lib/stagegate.js:11-18`、`hooks/gate.js:242-247`），選項整個沒出現不會被拒。所以只要那一行在 context 裡被擠掉（compaction、多次重問、站 agent）就漏。修法：gate.js 在 handover 站的 gate 缺四個固定選項時拒絕並說出四個 label。
B. **真的跟 CLI 有關。** CLI 的某條路（版本、hook 沒跑、stage 進法不同、SBIR 專案的設定）讓規則沒印或被蓋掉。修法依找到的差異而定。
C. **使用者把兩件事混在一起。** Desktop 上看到的是別的「離開」題（`gate.away = ask` 的 `接下來要離開超過 1 小時嗎？`，`lib/context.js:204-214`、`hooks/gate.js:441-451`），或 Desktop App 自己的東西；CLI 上缺的是 plan-gate 交棒選項。兩邊比的不是同一題。
D. 其他（說明）。

## Background

- 交棒功能：`docs/99-archive/2026-11-11-plan-handover-design.md`，約 2026-11-11/12 落地。四個固定選項由 `handoverLabels`（`lib/stages.js:688-700`）產生；`hooks/resume.js:96-103` 在選到交棒 label 時寫 pre-answers 和 handoverAt。
- 另一個離開題是 profile `gate.away`（`lib/profile.js:84`，builtin `hint`；只有 `ask` 才多加一題，而且只在 context 超過 200k 時）。fankeel 專案 profile 設 `off`；SBIR-ProjectWorkspace 的 profile 沒設（= builtin hint，不會加題）。
- `task.js` openingLines 每站還印 `AWAY_RULE`（`lib/stages.js:707-713`）：使用者說要離開時跑 `task.js away`。
- **主控已先掃過一輪**（node 腳本，掃 `C:/Users/user/.claude/projects/*/*.jsonl`，2026-10-25 之後、含 fankeel 且碰過 plan 站的 session，共 cli 63、claude-desktop 229、sdk-cli 3）。抓每個 session 裡選項含 `Go to Build`／`Stay in Plan` 的 AskUserQuestion。結果在：
  - `F:/ymlab/fankeel/.fankeel/build/ask/fkscan-gates.json`（每個 session：`ep` 入口、`ver` CLI 版本、`ruleSeen` = transcript 裡出現 `This gate is the handover` 的次數、`planGates` plan gate 次數、`withHandover` 其中有交棒選項的次數、`last` 最後一次 gate 的選項）
  - `F:/ymlab/fankeel/.fankeel/build/ask/fkscan-rows.json`（每個 session 的 transcript 完整路徑）
  - 摘要：有 plan gate 的 session，cli 28 個（13 有交棒、15 沒有），desktop 10 個（3 有、7 沒有）。2026-11-11 之前的全部 `ruleSeen=0`，選項是舊的三選一 `Go to Build (Recommended) / Stay in Plan / 暫停`（功能還沒落地）。2026-11-12 之後幾乎都有交棒；**唯一明顯的反例是 `577255d7`（cli 2.1.330，SBIR-ProjectWorkspace，2026-11-23）：`ruleSeen=2` 但 3 次 plan gate 都是舊三選一**。`0b135ec3`（cli）3 次 gate 只有 1 次有交棒；`ba3ce0db`（cli）6 次 gate 2 次有。
  - 這個掃描用字串比對，可能誤判（例如把引用規則的文字算進 ruleSeen、把 build 站 gate 算成 plan gate）；請抽查。
- 本 session 的 env：`CLAUDE_CODE_ENTRYPOINT=claude-desktop`；transcript 的 `"entrypoint"` 欄位分 `cli` 與 `claude-desktop`。fankeel 的 hooks 程式碼裡沒有依 entrypoint 分支的地方（grep `entrypoint` 只在 station/mobile 顯示用）。
- why.js / seen.js：本題不是外部來源；why.js `away` 只回 away-13 等舊 TODO，無直接相關。

## Paths to read

- `F:/ymlab/fankeel-dist/lib/stages.js:660-760`（gateReportRule、HANDOVER_ASK、preanswerRule、handoverLabels）
- `F:/ymlab/fankeel-dist/scripts/task.js` 的 openingLines（preanswerRule 何時印、站 agent 下是否轉進 brain 的 prompt）
- `F:/ymlab/fankeel-dist/hooks/gate.js`（main、emit、242-247 的 handover 檢查、441-451 gate.away）、`lib/stagegate.js`、`hooks/resume.js:60-110`
- `F:/ymlab/fankeel-dist/hooks/inject.js`（每輪注入什麼；是否重講 handover）
- 掃描結果兩個 json；**`577255d7` 的 transcript 要讀**（路徑在 fkscan-rows.json）：plan 站怎麼進的、HANDOVER_ASK 有沒有印出來、gate 前有沒有 compaction、gate 被 hook 怎麼處理、為什麼三次都沒有交棒。再抽 2-3 個有交棒的 cli session（如 `a4375540`、`a4852488`）和 desktop 的 `01cefc76`、`c4ec5cd5` 對照。
- 可再擴大到最近約 50 個 session（使用者要的數量）：用 fkscan-gates.json 裡 2026-11-12 之後的全部，加上 SBIR 專案 `F--ymlab-SBIR-ProjectWorkspace` 目錄下最新的 session。

## What counts as an answer

- 指出漏掉交棒選項的機制，附 transcript 的行或時間點與程式碼 path:line 作證；說清楚「CLI vs Desktop」這個差異在資料上成不成立（附比例）。
- 若使用者看到的「Desktop 會問 away」其實是另一題，說出是哪一題、證據在哪。
- 給一個改法（改哪個檔、加什麼檢查或重注入），能在測試裡失敗的那種。

## Answer shape

七欄（`pick:` 為 A/B/C/D 之一，`ask human:` 最後，不問就 `nothing`），然後 `## 白話`（≤600 字，繁體中文），然後 `## Summary`（含一張 session 對照表：id、入口、版本、日期、plan gate 次數、有交棒次數、漏的原因）。

## Answer

pick: A — 跟入口無關：交棒規則只在進站時印一次，gate hook 不檢查四個固定選項；實際漏的路徑有三條（compaction 壓掉、`| head -30` 截掉、短 route 根本沒有交棒關）。
why: 1) `hooks/gate.js:269` handoverGap 在沒有任何選項帶交棒 label 時回 null，全檔沒有「缺四個 label 就拒絕」的檢查；577255d7:2301 的舊三選一就這樣放行。
2) 規則只由 `scripts/task.js:895-896` 印一次，每輪注入不重講；每輪規則 `lib/stages.js:125` 反而寫「3 at least…Option one `{{NEXT_LABEL}}`」。
3) 577255d7：規則在 :630（05:48），:1714 自動 compaction 316k→54k，摘要 :1719 沒留四個 label，06:51 三次都問三選一。0b135ec3：:939 `task.js stage plan … | head -30` 把 `preanswer:` 行切掉（:940），:1225 問三選一。
4) 11-12 上線後有 plan gate 的 session：CLI 14 個中 12 個每次都有交棒，Desktop 3 個全有；CLI 全在 SBIR、Desktop 全在 fankeel，hooks 沒有依 entrypoint 分支。
5) `接下來要離開超過 1 小時嗎？` 自 10-25 起 0 次，Desktop 看到的就是同一個交棒選項，所以 C 不成立。
would flip if: 使用者說的 Desktop「問 AWAY」是 Desktop App 自己的畫面（transcript 看不到），C 會部分成立，但 plan gate 漏選項的機制仍是 A。
若找到只在 CLI 才發生、且 Desktop 不會的規則遺失路徑則轉 B；目前 compaction 與 head 截斷兩條在兩種入口都有。
unread: 具名路徑全數交給讀者，無遺漏。讀者自述沒讀：`lib/handoff.js` 的 gate-check 細節、`hooks/carry.js` 全文、各 session 當時的 dist 版本。我自己腳本數到的 ac20971e:124（Desktop，本 session）只計數、沒打開那一行。`docs/90-agent/reference/plain-language.md` 沒讀。
delegated: `lib/stages.js:640-770` + `scripts/task.js` openingLines（sonnet）；`hooks/gate.js`、`lib/stagegate.js`、`hooks/resume.js:50-120`、`lib/context.js:195-220`、`lib/profile.js:75-95`（sonnet）；`hooks/inject.js` + skills/agents/hooks/lib/scripts grep（sonnet）；`docs/99-archive/2026-11-11-plan-handover-design.md`、`tests/gate-handover.test.js`、todo/records、git log（sonnet）；577255d7 transcript（opus）；0b135ec3、ba3ce0db（sonnet）；a4375540、a4852488、01cefc76、c4ec5cd5（sonnet）；10-25 之後全部 transcript 的離開類問題 + profile.json 歷史（sonnet）；SBIR 最新 20 個 transcript、installed_plugins.json、SBIR 設定（sonnet）；fkscan 兩個 json + 38 個有 gate 的 transcript 重掃（sonnet）。
checklist: 1 規則何時印、往哪去 — answered；2 gate 是否擋缺交棒的 plan gate、gate.away 題、entrypoint 分支 — answered；3 inject 是否重講、skill 是否還寫三選一 — answered；4 設計文件、測試位置、TODO、落地日期 — answered；5 掃描表與比例 — answered（讀者名額因指令長度限制合併，這一行由我用 node 直接數 fkscan-gates.json）；6 577255d7 — answered；7 0b135ec3、ba3ce0db — answered；8 CLI 對照 a4375540、a4852488 — answered；9 Desktop 對照 01cefc76、c4ec5cd5 — answered；10 Desktop 實際問的是哪一題 — answered；11 SBIR 與 CLI 的 plugin、profile、hook — answered；12 重掃約 50 個 session — answered，但有 plan gate 的只有 38 個，已全掃。cold read: 未派，ask human 為 nothing，沒有題目可讀。
ask human: nothing

## 白話
跟 CLI 或 Desktop 無關：交棒選項會漏，是因為「這一關要給四個選項」這句話只在進 plan 站時講一次，之後沒人再提，守門的腳本也不檢查。
就像交班時只口頭交代一次「記得問客人要不要代收」，接班的人忙了一小時就忘了，櫃台也沒有檢查表會攔。
實際漏的兩次都找到原因：一次是對話太長被自動濃縮成摘要，那句話沒被留下；一次是進站指令的輸出只取前 30 行，那句話排在後面被切掉。另外，沒有 plan 也沒有 design 的短流程，本來就沒有交棒這一關。
功能 11/12 上線後，CLI 14 個 session 有 12 個每次都有交棒，Desktop 3 個全有；CLI 全在 SBIR、Desktop 全在 fankeel，SBIR 的對話長、短流程多，所以看起來像只有 CLI 會漏。Desktop 上你看到的就是同一個交棒選項，不是另一題。
改法：plan 關少了四個固定選項時，守門腳本直接擋下並把四個選項名稱講出來；再把那句話放進每回合的提醒，並移到進站輸出的最前面。

## Summary

### 1. 機制（程式碼，行號我都開過）
- 四個 label 由 `F:/ymlab/fankeel-dist/lib/stages.js:688-700` 產生，規則文字是 `:705` 的 HANDOVER_ASK。
- `preanswerRule`（`lib/stages.js:714-725`）只在 plan 站、或 route 沒有 plan 時的 design 站回這段文字（`:720`）；record 上已有 preanswer 物件時回 null（`:722`）。
- 唯一的印出點是 `scripts/task.js:895-896`，排在站規則和 gate report 之後、`away:` 行之前。所以輸出被截短時它最先被切掉。
- 每輪注入不含這段（inject 讀者：`hooks/inject.js` 只在 UserPromptSubmit 跑，`lib/render.js` 裡 grep 不到 HANDOVER_ASK）。每輪會出現的是 `lib/stages.js:125`：「AskUserQuestion, 3 at least … Option one is the approval: `{{NEXT_LABEL}}` … Label: `Stay in This`」，形狀正好是舊三選一。
- `hooks/gate.js:244-248` 的 handoverOptions 只挑「已經帶交棒 label」的選項；`:269` 沒有就回 null；`:385-391` 只在缺 `Delete:` 路徑時拒絕。沒有任何一處因為缺四個 label 而拒絕。
- `tests/gate-handover.test.js:257-261` 現有測試還明文斷言「沒有選項帶交棒 label 的 gate 不會被擋」。
- 設計文件沒把 hook 強制列入範圍，也沒排除（design 讀者，`docs/99-archive/2026-11-11-plan-handover-design.md:47` 只要求 isGate 認得 label）。
- 沒有依 entrypoint 分支的 hook 或規則（gate 讀者：命中都在 station、mobile 的顯示碼）。

### 2. 真正漏掉的兩個 session，加一個沒有交棒關的
- **577255d7（cli 2.1.330，SBIR，11-23）— compaction。**
  - :629 `task.js stage plan`（沒有 head），:630 的結果有完整規則和四個 label（長 5602）。
  - :1714 自動 compaction，preTokens 316459 → postTokens 53795。
  - 摘要 :1719 只剩「a json gate in the handover format. Option one lists every Delete: path」，沒有 label。
  - :2272、:2291、:2301（06:51）三次都是 `Go to Build (Recommended)` / `Stay in Plan` / `暫停`。前兩次被擋是因為白話欄位（plain.done、plain.risk），第三次放行。
  - :2304 使用者只好手打「GO TO BUILD AND 交棒」。之後模型把交棒誤當成 `--handoff`，使用者再說「設置成 AWAY」才跑 `task.js away`（t577 讀者，:2350、:2383，我沒開這兩行）。
  - 掃描的 ruleSeen=2 是同一筆 :630 被數兩次。
- **0b135ec3（cli 2.1.327，SBIR，11-18）— 輸出被截。**
  - :935 使用者在 Design→Plan 的 gate 選了 `Go to Plan — 交棒，之後全部走 Recommended (Recommended)`。
  - `hooks/resume.js:103` 只在交棒站、且答案與 `labels.handover` 一字不差時才登記，所以這次沒有交棒（由程式推得；partial 讀者也看到後面的 gate 仍由使用者回答）。
  - :939 `task.js stage plan … | head -30`，:940 結果長 2584，停在「then AskUserQuestion」，沒有 `preanswer:` 也沒有 `away:` 行。
  - :1225 plan gate 是 `Go to Build (Recommended)` / `Stay in Plan` / `暫停 Plan`，:1234 使用者 12 分鐘後自己選。
  - 同 session 後來 :2538 用 `head -40`，規則有印到，:3553 的 gate 就有交棒（partial 讀者）。
- **931ba548（cli 2.1.330，SBIR，11-23 14:12-14:59，使用者提問前一刻）— route 沒有交棒關。**
  - :71 `task.js start … --route "survey,build,verify,land"`。
  - 依 `lib/stages.js:720`，這條 route 沒有任何一站會印交棒規則。
  - :159 Survey→Build、:353 Build→Verify、:579/:655 Verify→Land 全是三選一，每關都等使用者（:161 等 11 分鐘、:664 等 17 分鐘）。
  - 這不是「漏」，是設計上沒有；但使用者看到的同樣是「Go to Build 沒有 away 選項」。

### 3. CLI vs Desktop 的數字
- 掃描檔 151 個 session，有 plan gate 的 38 個（cli 28、desktop 10），我用 node 直接數過。
- 11-12 之前 21 個（cli 14、desktop 7）：全部 ruleSeen=0、withHandover=0。功能還沒落地（design 讀者：commit 6844255f3，2026-11-12，第一個版本 0.210.0）。
- 11-12 之後 17 個：
  - cli 14 個，12 個每個真正的 plan gate 都有交棒，2 個有漏（577255d7、0b135ec3）。
  - desktop 3 個，全有。
- 2/14 對 0/3 分不出入口效應：就算漏的機率一樣，3 個全中的機會仍有六成多。
- 入口和專案完全重疊（CLI 全是 SBIR，Desktop 全是 fankeel 或其 worktree），資料無法把兩者拆開。能確定的是程式沒有入口分支，兩邊進 plan 的方式和看到的規則相同（controls 讀者）。
- 我另外數了 11-12 之後的 `task.js stage plan`：
  - cli 11 次，8 次接了 head/tail，1 次規則被切掉（0b135ec3:939）。
  - desktop 7 次，5 次接了 head/tail，1 次規則沒出現（ac20971e:124，就是發問的這個 session；只計數、沒開那一行）。
  - 截斷習慣兩邊都有。
- 沒有 plan 也沒有 design 的 route：cli 4 次 start（931ba548、a0dfbcf7 兩次、54c9a49d 只有 survey），desktop 2 次（b5377fbe 只有 survey，同一筆重複）。帶 build 卻沒有交棒關的只出現在 SBIR。
- SBIR 與 fankeel 用同一份 plugin：`C:/Users/user/.claude/plugins/installed_plugins.json:54-60`，user scope，0.250.0。SBIR 的 `.claude/settings.json` 沒有停用 fankeel，hook 確實有跑（577255d7:2272 的拒絕訊息）。B 找不到依據。

### 4. Desktop 的「問 AWAY」是哪一題
- away 讀者掃了 5594 個 jsonl（10-25 之後）：`接下來要離開超過 1 小時嗎？` 出現 0 次。
- 唯一的離開類題目是 gate 上的交棒選項，共 46 次：desktop/fankeel 7、desktop worktree 1、cli/SBIR 38。
- 我開了 27ffc78a:371（desktop，11-13）：四個選項齊全。
- c4ec5cd5 在 Design gate 也給了交棒選項（controls 讀者）。
- fankeel 專案的 `gate.away`：我的 `git log -S` 只看得到 f8b20a788（10-19 設為 ask）；10-30 改成 off 是讀者報的，-S 看不到值的改動，我沒另外驗。
- 結論：兩邊是同一題，C 不成立。

### 5. Session 對照表（11-12 之後；gate 次數以重掃讀者為準，括號是主控掃描的數字）
| id | 入口 | 版本 | 日期 | plan gate | 有交棒 | 漏的原因 |
|---|---|---|---|---|---|---|
| 01cefc76 | desktop | 2.1.326 | 11-23 | 1 | 1 | 無 |
| 577255d7 | cli | 2.1.330 | 11-23 | 1 關問 3 次 | 0 | compaction 壓掉規則，hook 放行三選一 |
| 931ba548 | cli | 2.1.330 | 11-23 | 0 | 不適用 | route 無 plan/design，沒有交棒關（不在主控的有 gate 名單內） |
| a4375540 | cli | 2.1.330 | 11-22 | 1 | 1 | 無（0 次 compaction） |
| a4852488 | cli | 2.1.330 | 11-21 | 1 關問 3 次 | 3 | 無；2 次 compaction，但摘要 :1768 把四個 label 留下來 |
| a53bdce9 | cli | 2.1.328 | 11-19 | 3 | 3 | 無 |
| 0b135ec3 | cli | 2.1.327 | 11-18/19 | 2（掃描 3） | 1 | :939 `head -30` 切掉規則；design gate 選的交棒沒被登記 |
| b06e32ff | cli | 2.1.326 | 11-18 | 1 | 1 | 無 |
| 0adb003f | cli | 2.1.326 | 11-18 | 1 | 1 | 無 |
| 76d145a9 | cli | 2.1.326 | 11-17 | 2 | 2 | 無 |
| 0c9c1b49 | cli | 2.1.325 | 11-16 | 2 | 2 | 無 |
| c4ec5cd5 | desktop | 2.1.325 | 11-15 | 1 | 1 | 無 |
| a0a6c369 | cli | 2.1.325 | 11-14 | 1 | 1 | 無 |
| 27ffc78a | desktop | 2.1.321 | 11-13/14 | 2 | 2 | 無 |
| 2d6b7219 | cli | 2.1.325 | 11-13 | 1 | 1 | 無 |
| 54c9a49d | cli | 2.1.323 | 11-13 | 2 | 2 | 無 |
| ba3ce0db | cli | 2.1.322 | 11-12 | 2（掃描 6） | 2 | 無；掃描把 build、verify、land 的 gate 算進去 |
| 8708f4c6 | cli | 2.1.322 | 11-12 | 2 | 2 | 無 |
| 另 21 個 | cli 14、desktop 7 | 2.1.309-322 | 10-30 至 11-11 | 各 1-3 | 0 | 功能尚未落地 |

### 6. 改法（測試今天會失敗）
1. **gate 檢查（主修）。**
   - 位置：`hooks/gate.js` 的 emit，緊鄰 `:385-391` 的 handoverGap。
   - 條件：這站是 `handoverLabels(route).stage`、問的是站 gate、`labels.next` 存在，選項卻缺四個固定 label。
   - 動作：refuse，理由把四個 label 原文列出。compaction 或截斷後，模型在被擋的那一刻重新拿到規則。
   - 豁免（gate 讀者列的）：已交棒或 away 生效、已有 pre-answer、judged 題、Back to 的 gate、handover 站之後沒有下一站。
   - 測試：放 `tests/gate-handover.test.js` 的 :246 旁，用 `planSeed()` 加三選一 gate，期待 `permissionDecision === 'deny'` 且理由含 `Go to Build — 交棒，之後全部走 Recommended (Recommended)`。現在這個 gate 會放行（577255d7:2301 就是實例）。
   - :257-261 那個 `[每站照問, Back to Design, Stay, 暫停]` 的案例要一併決定算不算豁免。
   - stage agent 寫的 gate 走另一條路，`lib/stagegate.js:61` 的 gateErrors 也要同一個檢查（讀者指出，我沒開這行）。
2. **讓規則不會掉（配套，省掉一次被擋的來回）。**
   - 在交棒站，`rulesLines` 把四個 label 放進每輪規則，取代 `lib/stages.js:125` 的 `{{NEXT_LABEL}}` 三選一說法。測試：plan 站的 rulesLines 輸出含 `labels.handover`。
   - `scripts/task.js:895-896` 的 `preanswer:` 行移到 openingLines 最前面。測試：`task.js stage plan` 輸出的前幾行含 `preanswer:`。
3. **題外、但同一個症狀的兩個缺口。**
   - 非交棒站的 gate 帶了 `— 交棒` label，hook 照放、選了卻什麼都沒登記（0b135ec3:935、`hooks/resume.js:103`）。應擋下或照辦。
   - 有 build 卻沒有 plan/design 的 route 沒有交棒關（931ba548）。要不要讓這種 route 的第一個 gate 帶交棒，是設計決定。

### 7. 抽查與讀者之間的出入
- 每位讀者各抽一處以上，引文都對得上：`lib/stages.js:705/720/722/125`、`hooks/gate.js:244-269/385-391`、`hooks/resume.js:103`、`scripts/task.js:895-896`、`tests/gate-handover.test.js:246-261`、577255d7 的八行、0b135ec3 的五行、a4852488:1768、27ffc78a:371、`installed_plugins.json:54-60`。
- 重掃讀者說 0b135ec3:1225「合理，因為 :258 已交棒」，與那一行不符：:258 是同 session 前一個任務；:1225 是真的三選一、由使用者作答。以 partial 讀者為準。
- SBIR 讀者說 577255d7 在規則和 gate 之間有「兩次 compaction」，實際是一次（:1713/:1718 是同一次的邊界和摘要）。
- SBIR 讀者把 931ba548 算成「1 個 plan gate、0 交棒」，實際是 Survey→Build，route 沒有 plan。
- 重掃讀者說 11-12 前有 22 個，我數是 21 個。

### 8. 過程說明
- fanout 的 heredoc 在這台機器上超過約 8k 字元會失敗：第一次 ENAMETOOLONG，第二次在第 8 行語法錯誤，縮到約 7k 才成功。
- 因此讀者從 12 位併成 10 位，提示改成指向 brief。掃描表那一行和「head 截斷、短 route」的計數由我自己用 node 跑，不是讀者。
- 我寫入的檔案只有 workflow 腳本，以及 `F:/ymlab/fankeel/.fankeel/build/task-20261123T150044/context.md` 的三條事實（gate.js:269、task.js:896、stages.js:720）。
- 讀者的腳本與輸出留在 `F:/ymlab/fankeel/.fankeel/build/task-20261123T150044/scratch/`。
