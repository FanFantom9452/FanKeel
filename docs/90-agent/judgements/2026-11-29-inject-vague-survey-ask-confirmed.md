---
judged: 2026-11-29T09:19:26.751Z
model: fable 5.2
agent: fankeel-judge
task: "第二批每輪注入縮減：刪改 reader 判為模糊原則的注入文字（站規則、ALWAYS、表頭），前後各跑 eval"
session: 728e91cb-db68-4771-a7ae-8ae037ccd3a0
stage: design
human: no
---

# survey 站「Get the one-line ask confirmed.」刪、改寫或留？

## Question

survey 站「Get the one-line ask confirmed.」刪、改寫或留？
related: docs/90-agent/judgements/2026-11-26-todo-skill-injection.md, docs/90-agent/judgements/2026-11-29-inject-verdicts.md, docs/90-agent/judgements/2026-11-29-inject-cut-or-segment.md, docs/90-agent/judgements/2026-11-29-inject-regression-eval.md

## Question

lib/stages.js:229，survey 站本站規則。survey 是受控站：只進 fankeel-brain 的 brief。約 31 bytes。

選項：刪／改寫（附新文字）／留。共通背景、語料、答案條件與格式在 F:/ymlab/fankeel/.fankeel/build/ask/vague-common.md，先讀。

## Background

- enforcement.md survey.4：none — prose only，備註「The confirmation is a gate answer like any other.」
- 第二載體：skills/fankeel-survey/ 裡沒找到同義句；survey gate 的 option one 批准的是「the picture of what is already there」（skills/fankeel/SKILL.md 的 after 表），不是 ask 本身。
- 要從語料查：survey 結束時使用者有沒有被問到「要求是不是這一句」；有沒有任務做到後面才發現 ask 理解錯（使用者「不是這個意思」類糾正），以及那時 survey 有沒有寫出 one-line ask。

## Paths to read

- F:/ymlab/fankeel/.fankeel/build/ask/vague-common.md
- F:/ymlab/fankeel/.fankeel/worktrees/728e91cb/lib/stages.js
- F:/ymlab/fankeel/.fankeel/worktrees/728e91cb/skills/fankeel-survey/SKILL.md
- F:/ymlab/fankeel/.fankeel/build/ask/corpus-500.tsv、corpus-subagents.tsv

## Answer

pick: 刪 — 拿掉 lib/stages.js:229 的 `Get the one-line ask confirmed.`；enforcement.md 的 survey.4 列一起刪，survey.5–7 改號成 survey.4–6。
why: 這句只進 survey brain 的 brief（lib/render.js:872），而 brain 不能問使用者（lib/render.js:800；reader 報 ~:862，行號有誤、內容相符）；受控 survey 的主 session 看不到它。
  帶這句的 brain survey brief 有 49–68 份（兩個 reader 算法不同），0 份提到或照做；361 份 survey.md 只有 4 份寫了標明的一句話需求。主 session 自己跑 survey、這句在每輪注入裡的 3 個抽樣（51ecc91d、614f0280、43239d26）也 0 個照做。
  287 個主 session（不足 500）裡使用者真糾正 8 次，0 次是 fankeel 任務的原始要求被讀錯，0 次能靠確認一句話擋下；唯一的範圍更正（614f0280:236）是使用者在 survey gate 上自己講的。
  功能另有載體：skills/fankeel-survey/SKILL.md:288-293 要求把 ask 改寫成一句結果寫在 `class:` 後（brain 49 次有 44 次讀 skill），gate 題目帶任務名、選 Go 就是確認（enforcement.md:34 備註）。design.md:21「沒有第二載體」只對一半。
  reader 說「339 份 survey-answer 只有 1 份確認需求」偏低：抽查另見 task-20261119T094337/survey.md:122 與 SBIR task-20261118T185931/survey-answer.md:4 的 gate 也在確認要求，只是用字不同。
would flip if: 找到關鍵字沒掃到的案例（任務原始要求被讀錯、做到後面才發現）→ 改寫成模板一格 `ask: <the request as one result line>`（37 bytes，放 `class:` 前），不是留原句。
  eval 前後比較變差且能歸因到這句（目前沒有 grader 對應它，eval 其實測不到）。
unread: nothing（語料是掃描加抽樣，不是全讀；docs/99-archive、5 份 survey-failed.md、另外 33 個有 survey gate 的 session 沒看，見 Summary）
delegated: worktree lib/stages.js、lib/render.js、agents/fankeel-brain.md、task.js profile show（sonnet）；worktree skills/fankeel-survey/SKILL.md、skills/fankeel/SKILL.md、docs/90-agent/reference/enforcement.md、tests/*.test.js（sonnet）；F:/ymlab/fankeel 的 git log -S、四份 related 判決、task-20261129T081904/design.md（sonnet）；corpus-500.tsv 與 corpus-subagents.tsv 計數（sonnet）；corpus-500.tsv 1–144 列與 145–287 列各抽 12 個 survey（sonnet ×2）；corpus-500.tsv 兩半的使用者糾正（opus ×2）；F:/ymlab/*/.fankeel/build/task-*/survey.md 361 份與 survey-answer.md 339 份（sonnet）；corpus-subagents.tsv 的 brain survey 執行 69 份、抽 10（sonnet）
checklist: 1 stages.js 規則與模板 — answered；2 render.js／brain／profile：誰收到、能不能確認 — answered；3 skill 第二載體與 after 表 — answered；4 enforcement 與測試連動 — answered（enforcement.md 前言裡的數字沒查）；5 先前判決與 design.md — answered；6 git 歷史與受控站日期 — answered；7 語料計數 — answered（brain survey 數 49 對 68 沒對齊；11-03 前的舊句字串沒計數）；8 survey 抽樣 24 個 — answered；9 使用者糾正 — answered（關鍵字搜尋，用別的說法的糾正掃不到）；10 skill 載入次數 — answered；11 survey.md 產出 — answered；12 brain 拿到這句後做了什麼 — answered；每個 reader 各抽查一處 — 全部相符（兩處偏差已寫在 why）；cold read: 無題，未派（ask human: nothing）
ask human: nothing

## 白話

建議把這句刪掉。
它像貼在倉庫盤點員桌上的「記得跟客人確認訂單」：盤點員根本見不到客人，只能把盤點單交給櫃台，由櫃台去問。這句現在只送給負責盤點的那個助手，而它沒辦法向你發問。
實際紀錄也是這樣：它拿到這句 49 到 68 次，沒有一次提到或照做；361 份盤點報告只有 4 份寫了「一句話需求」。
另一邊，287 個對話（這台機器沒有 500 個）裡你糾正過 8 次，沒有一次是任務一開始的要求被聽錯。
你真正在確認的地方是盤點結束那一題：題目上就寫著任務名，你選「進下一站」就是確認；唯一一次範圍弄錯，也是你在那一題上直接講出來的。
刪掉後要一起改一張對照表的編號，其他不用動。

## Summary

### 結論怎麼來的

三件事合起來指向刪：這句送不到能照做的人手上、送到的地方沒有留下任何照做的痕跡、它要防的事在語料裡沒發生過。

### 1. 這句送到誰手上

- 原文在 F:/ymlab/fankeel/.fankeel/worktrees/728e91cb/lib/stages.js:229，是 survey 八條規則的第五條（:224-233）。survey 的輸出模板（:234-252）沒有 ask 欄位，最接近的是 :243 `unknown:` 和 :249 `class: <class> — <why>`。
- 這位使用者的 profile：`stage.agents = survey,build,verify`，survey 是受控站。
- 受控時主 session 只收主控規則（lib/stages.js:903-919：派 brain、等、照 handoff 的 gate 逐字問），裡面沒有提到 ask。
- brain 的 brief 用 `rulesLines(data, profile, null)` 帶整組 survey 規則（lib/render.js:872），這是 :229 唯一到得了的地方。
- 同一份 brief 寫明 `You cannot call AskUserQuestion`（lib/render.js:800）；agents/fankeel-brain.md:168 也寫它沒有這個工具。brain 對使用者唯一的通道是站尾的 `json gate`。
- 所以收到這句的人不能「確認」任何事；能問使用者的主 session 沒收到這句。

### 2. 語料數字

語料：主 session 287 個（10 月 56、11 月 231，不足 500）；子 agent transcript 7898 個。機器上沒有 rg，reader 都改用 grep。

規則在 context 的次數：
- 主 session 含這句字串：8／287，全在 11 月。其中每輪注入的是 51ecc91d:87、af69b84f:200（抽查 51ecc91d 第 87 行確為 hook_additional_context）；其餘是工具結果、讀檔或討論（3eb3d06f:327、43239d26:75 與 :113、20dc4607:2795、本任務 728e91cb）；614f0280、6e217f8d 兩個沒分類。
- 有跑 survey 的主 session：用每輪表頭「@ survey」算是 173 個；用「Survey ->」gate 字串算是 57 個（新半 21、舊半 36）。兩個標記不同，沒對齊。
- 子 agent 含這句：74／7898（11-03 到 11-29）。brain 的有 67–69 個；其中 survey brain，一個 reader 用 description 算是 49 個，另一個用 brief 開頭算是 68 個。這個差距我沒有再查。
- 限制：這個字串是 11-03（ea28ecd02）才改成現在的寫法；08-21 到 11-03 的舊句 `State the ask in one line and have it confirmed before designing anything.` 沒有另外計數，所以 10 月的數字是 0 不代表當時沒有這條規則。

照做或違反：
- brain 69 份：呼叫 AskUserQuestion 0 次；自己的文字提到 one-line ask／ask confirmed 0 次；63 份寫了 gate 的報告裡，用 regex 掃到「確認 ask」的 gate 0 個。抽 10 份逐題讀，也是 0。
- 磁碟上的 survey.md 361 份（fankeel 356、其他專案 5）：標明的一句話需求 4 份（task-20260929T060741/survey.md:5、task-20260930T012409/survey.md:4、task-20261007T040520/survey.md:9、task-20261128T145612/survey.md:10），另 1 份存疑。約 1%。
- gate 明講要確認那一句的：task-20261128T145612（「需求與七站路線可以嗎？」）與 task-20261119T094337（survey.md:122「你要確認這次的目標那一句話」）。兩次使用者都直接選 Go。
- reader 報「339 份 survey-answer.md 只有 1 份」是窄 regex 的結果，偏低：SBIR 的 task-20261118T185931/survey-answer.md:4 也在問「這次的『轉換匯入』是不是指…」。用別的話確認範圍的 gate 沒有逐一計數。
- 主 session 自己跑 survey、這句確實在每輪注入裡的抽樣 3 個（51ecc91d、614f0280、43239d26）：沒寫一句話 ask，也沒問。
- 兩半各抽 12 個 survey（共 24）：寫出一句話 ask 0／24；專門問「是不是這一句」0／24（69d3790a 一題把目標句和分類綁在一起問）。22 個由 brain 跑，2 個由主 session 跑。

使用者糾正：
- 新半 144 個 session：只掃使用者親手打的字（404 則加 901 則排隊訊息），25 個詞，原始命中 6、真糾正 4：577255d7:2350 與 :2410（離開模式的操作）、8e505921:1169（gate 答案被讀錯）、891a990d:279（不是 fankeel 任務，比較像目標改了）。
- 舊半 143 個 session：原始命中 9、真糾正 4：0b135ec3:2110、54c9a49d:3462 與 :4058、b5e1cc5a:607，全是 land 時追加的要求。其中 0b135ec3 和 54c9a49d 的 survey gate 其實已經確認過要求，後面還是出現新需求。
- 合計 8 次真糾正，原始要求被讀錯 0 次，能靠 survey 確認一句話擋下的 0 次。
- survey 站上唯一的範圍更正是 614f0280:236：使用者在 survey gate 的回答裡寫「DEMO 不會展示 AI 功能」。那次規則在 context、沒寫一句話 ask，是 gate 本身接住的。
- 限制：這是關鍵字搜尋，換個說法的糾正掃不到；先前判決也說過搜尋很淺。

第二載體被讀到的次數：
- skills/fankeel-survey/SKILL.md：主 session 2／173（約 1%）；brain survey 44／49 用 Read 讀了（約 90%）。
- 內容：:280「The user confirms the map at this stage's gate」（確認的是地圖）；:288-293 要求把步驟型的 ask 改寫成一句結果、寫在 `class:` 後、用 context.js add 帶到 design。沒有「向使用者確認 ask」的同義句。
- 本任務自己的 survey.md:61 就照 :288-293 做了（`class: bounded — …結果是「每輪注入少掉沒有判準的句子，eval 不變差」`），gate 在 :85。
- skills/fankeel/SKILL.md:211：survey 選項一批准的是「the picture of what is already there」。

### 3. 歷史與先前判決

- a2930da39（08-21）初版規則就有舊句，沒有事故；ea28ecd02（11-03）為了省空間縮成現在這句；1c48567c3、9d9d376b9（11-07）一縮一還原。全是字數調整。
- stage.agents 在 8494b895e（09-20）加入；99f7bb1a5（10-02）的預設把 survey、build、verify 交給站 agent。
- 四份 related 判決都沒有單獨判過 survey 4：inject-verdicts.md:184 說 survey 4、5、6 沒重查；inject-cut-or-segment.md:147 的「不能直接刪」清單不含它；inject-regression-eval.md:154 沒有 grader 對應；todo-skill-injection.md:207 是通則（搬走要有第二載體）。
- 那條通則防的是「每輪規則有在做事、搬去 skill 就漏」。這句在每輪注入時也沒被照做，刪掉不會丟掉正在運作的行為。
- brief 沒列、但提到這句的兩頁：docs/90-agent/judgements/2026-10-26-karpathy-skills.md:89（把舊句算作涵蓋「說出假設、不確定就問」）、2026-11-08-ambition-articles-borrow.md:111 與 :153（拿它當掛點，提議的段落看起來就是現在的 SKILL.md:288-293）。兩頁是歷史紀錄，不用改；刪掉後「說出假設」靠模板 `unknown:` 與 skill 第 5 步。

### 4. 刪的時候要連動的地方

- lib/stages.js:229 整行拿掉。注入時是 36 bytes（含前綴與換行）。在這位使用者的 profile 下省的是 brain 的 survey brief，不是主 session 每輪；只有 survey 不在 stage.agents 的 profile 才是每輪省。
- docs/90-agent/reference/enforcement.md:34 的 survey.4 列刪掉，:35-37 的 survey.5–7 改號成 survey.4–6。tests/enforcement.test.js:27 用「站名.索引」加前五個字當鍵，:43-49 逐列比對，不改號會紅。
- tests/stages.test.js:46-47（每站至少 3 條、每條超過 20 字）仍過，剩 7 條；:396 釘的是 survey[1]，不受影響。
- 沒查：enforcement.md 前言或 docs/README.md 裡若寫了列數（例如 prose-only 53 列），要跟著減一。
- task-20261129T081904/design.md:21 的「不動」要把這句移出，理由改成本判決。

### 5. 如果日後要翻案

改寫的文字先備著：模板在 `class:` 前加一行 `ask: <the request as one result line>`（37 bytes），gate 的 decide 點名它，像 task-20261128T145612 那樣。這一格可以被腳本檢查。現在不加，因為它是增加字數去防一件語料裡 0 次的事。

### 沒查到或做不到的

- 另外 33 個有「Survey ->」的 session 沒逐一讀；docs/99-archive 沒搜；5 份 survey-failed.md 沒看。
- brain 的 thinking 區塊可能沒存檔，只掃了文字。
- 第一次寫 fan-out 腳本失敗：Bash 指令在約 7.6 KB 處被截斷，改用精簡提示重寫後成功，所以 reader 是 10 個而不是原訂的 12 個（合併了兩組）。
- 兩個 corrections reader 在 F:/ymlab/fankeel/.fankeel/build/task-20261129T081904/scratch/ 留了掃描腳本與結果（r7scan3.js、r7ctx.js、scan7b.js、hits7b.tsv、hits7.tsv）。
- 已寫進 context.md 兩條（13／40、14／40）：這句只到 brain 且無人照做（lib/stages.js:229）；刪 survey 規則要改 enforcement 列號（tests/enforcement.test.js:27）。
