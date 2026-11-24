---
judged: 2026-11-24T12:43:13.732Z
model: fable 5.2
agent: fankeel-judge
task: ""
session: c0702a43-56de-423a-a80e-d643fc089bec
stage: ask
human: yes
---

# 判官 brief：fankeel 的工作流做出來的東西沒人想用——要從哪裡改

## Question

# 判官 brief：fankeel 的工作流做出來的東西沒人想用——要從哪裡改

## Question

fankeel 的 design → plan → build → verify 流程，做出來的前端（以 Station 為代表）一改再改仍然不好用。使用者說：「自動化做出來的東西完全不能用，那自動化本身就沒有意義。」要讓工作流穩定、好用，**下一件要做的改動應該是哪一組、範圍多大、先後順序為何**？

請在下列選項中選一個（可改良或混搭，但要收斂成一個 `pick:`）：

- **A. 使用者故事當必填產物**：每個產品一份真正的使用者頁（角色、從哪進來、要完成的 3 件事、不要看的、成功標準：幾秒幾下），跨 session 先讀；design 每次寫 3～5 條 user story（身為…我想…以便…）加驗收條件與資料量級；plan 每個 task 引用一條 story；verify 逐條判 pass/fail、用最大資料量測首屏。
- **B. 規則分段注入**：先把注入縮短——每一站、每一步只給那一步要判斷的規則（情境、方向、細修各一段），長規則改成按需讀；問題數上限固定（只在幾個點問產品題，流程題沒疑問自動往下）。
- **C. A＋B 一起做，但分兩個任務**：先做哪一個、各自的完成條件。
- **D. 其他**：判官認為根因不在上述，提出替代。

## Background

### 使用者在這場對話說的（c0702a43，2026-11-24，原文）
- 「為甚麼我覺得妳沒有按照系統開發方法去前進阿? 例如快捷法（＝敏捷開發）就是你去設計一個系統的時候都沒有考慮使用者 就只是隨便拚拚湊湊的感覺 我們 SKILL 要修正這個問題」
- 「系統開發有軟體導向 但是這個軟體導向框架 其實 AI LLM 都可以做好 因為她有標準答案 但是 使用者流程 會根據 產品 會根據場景 角色 更多變化 當然它有方法可以做」
- 「我一直說 我們 SKILL 注入要縮短 不是每次都把長串規則弄進來 我希望拆的詳細 然後分段給 LLM 做判斷 但是又不能太多輪 因為 長 SESSION 堆疊費用又會貴 但是不多問 又會做一個沒有人想用的東西 你看我們 STATION 都改多少版本了」
- 「現在 STATION 更加難用 網頁版的 桌面板 你甚至沒有做 優化 就是如果資料量過大 你要做 分區 不要全部讀取 怎麼都沒有做 不是用 REACT 了嗎?」
- 「希望我們這工作流趕快把它穩定 然後要好用 不然我們現在這個自動化本身是沒有意義的因為做出來的東西 完全不能用」

### 已經查到的
- 41 個改 Station 前端的 session 的對話回顧：`docs/90-agent/reports/2026-11-24-station-history.md`（**必讀**，有時間線、六個反覆問題、根本原因與建議）。重點：沒有跨 session 的使用者故事；813 題 gate 約 541 題選 Recommended，產品題都在畫面之後才出現；資料量（2.7 MB）從沒被當成設計條件；長規則注入使用者提了三次；首頁改 5 次、設定頁 v1–v9；39 個 session 有 19 個是 TODO 盤點。
- `skills/fankeel-design/SKILL.md` 全文沒有 user story、驗收條件、使用者旅程；只有 `rules/saas.md` 提過兩次。已有的相關機制：`## Situation`（11-18 加，`SKILL.md:50`）、`direction:` 一行（11-19 判決 `docs/90-agent/judgements/2026-11-19-design-diverge-first.md`）、畫面前固定問兩題（`docs/90-agent/judgements/2026-11-19-design-entry-gate.md`）、`## Use` 流程列與 `walk F<n>`（`SKILL.md:302`）。**有了這些為什麼還是沒用**，是這題的核心。
- `docs/02-architecture/users.md` 名為 Users，內容卻是框架、元件、外框（React 版本、Shell、Pane 分頁），沒有角色要完成什麼、成功標準、資料量。
- 大小：`skills/fankeel-design/SKILL.md` 21445 bytes、`skills/fankeel-plan/SKILL.md` 23609、`skills/fankeel-verify/SKILL.md` 19902、`lib/stages.js`（每站注入的規則）64751；`skills/fankeel-land/SKILL.md` 已卡在 33400 上限。
- 費用：這一個任務（worktree gc，architectural）花了 $58.73、4 小時 42 分、85 個 subagent。

### 限制
- 使用者是唯一的使用者，同時開很多 session，從 chat 的連結跳進 Station 審 plan，用手機回 gate。
- 問太多輪會讓長 session 費用變貴；問太少會做出沒人要的東西。
- 改動本身也要走 fankeel 流程，所以第一步要小到能穩定落地。

## Paths to read
- `docs/90-agent/reports/2026-11-24-station-history.md`
- `skills/fankeel-design/SKILL.md`（`## Situation`、`direction:`、`## Use`、success criterion 一節）
- `skills/fankeel-plan/SKILL.md`、`skills/fankeel-verify/SKILL.md`（有沒有對回使用者條件）
- `lib/stages.js`（design、plan、verify 的 `rules` 與 `ALWAYS`，算各站注入多少字）
- `docs/02-architecture/users.md`
- `docs/90-agent/judgements/2026-11-19-design-diverge-first.md`、`docs/90-agent/judgements/2026-11-19-design-entry-gate.md`
- `docs/03-decisions/2026-11-18-station-rework.md`

## What counts as an answer
- 一個 `pick:`，說明要改哪幾個檔、先做哪一件、各自的完成條件（能失敗的）。
- 說明為什麼 11-18 的 Situation、11-19 的 direction 和兩題入口沒擋住問題——是規則沒被照做、照做了但問錯東西、還是根本沒有「使用者頁」可讀。
- 估計每站注入可以縮到多少，以及產品題固定在哪幾個點問、最多幾題。
- 開放題：把名詞換成動詞，再從另一個領域借一兩個做法（例如 UX research 的 JTBD、產品管理的 PRD 與驗收、醫療的 checklist），說明借的是哪個實作，不是角色扮演。

## Answer shape
fankeel-judge 的七個欄位（`ask human:` 最後），接 `## 白話`（600 字內），再 `## Summary`。

## Answer

pick: 兩件都做、分成兩個任務（brief 第三個選項的改良版），前面加一個只改文件的小步：第 0 步補 Station 的使用者頁；任務一把「資料量、載入預算」變成畫畫面前的必填行，並讓驗收的尾端會失敗；任務二只拆 design 一站的畫面步驟並量效果。不新增 user story 產物，因為 `## Use`、flow 表、`**Flows:**`、`walk F<n>` 已經是那條鏈。
why: 規則有照做，但問錯東西。11-18、11-19 的 design 檔有 `## Situation`、`## Use` 和 flow 表（.fankeel/build/task-20261119T031644/design.md:3-27、:46-52）；資料表的 many 卻寫 12 列（:59），實際首屏一包約 10 MB、每 3 秒重抓（scripts/station.js:758-760；station-ui/src/lib/poll.js:13）。
  畫圖前那三題問的是畫幾張、要不要手機、草圖多細（skills/fankeel-design/direction.md:23-51）；guard 只看標題和 `confirmed:`（lib/situation.js:30-31），沒有一處問資料量或載入預算。
  使用者頁存在，但缺欄位、也不會自動送進 session：只有一列 guest、一件事「回 gate」，沒有秒數和資料量（docs/02-architecture/users.md:49）；design 只在 survey 報告帶 `users:` 行時才去讀（skills/fankeel-design/SKILL.md:91）。
  驗收的尾端不會失敗：程式只在回報裡有 `stuck:` 時退件，漏走的 flow 照過（lib/shots.js:213-232），沒有任何時間或 payload 檢查。
  規則拆短省不了多少錢：每回合注入上限 2640 字元（lib/render.js:843），SKILL.md 每站只讀一次。但 design、plan、verify 三份只剩 55、91、98 bytes（tests/skill-size.test.js:23-25），新規則只能放步驟檔和 guard 訊息，這正是分段的做法。
would flip if: 第 0 步和任務一落地後，接下來兩個 Station 畫面任務仍在挑定方向後被整張否定 → 病因不在缺頁與缺資料量，改回加強動筆前的提問。
  量出來 Station 慢的主因不是那一包 10 MB，或 design 搬出畫面步驟後 eval 變差 → 資料量門檻不是槓桿；任務二停在 design，不往 plan、verify 推。
unread: brief 點名的八條路徑都由 reader 讀過。沒查的：`hooks/gate.js` 全文；`scripts/orient.js` 只讀開頭加 grep；`scripts/render.js` 能不能量載入時間；render fixture 各有幾列；survey skill 使用者地圖段落的原文；`tests/render.test.js` 545 行以後；11-15 到 11-23 的對話紀錄硬碟上沒有。第一次送出的 17 個 reader 因指令超過約 8,000 字元被截斷，合併成 14 個；使用者記憶筆記只讀了兩份（mockup-before-design-questions、app-design-how-user-wants-it）。沒有跑 `context.js add`：這些事實屬於下一個任務，不屬於目前在 land 的任務。
delegated: docs/90-agent/reports/2026-11-24-station-history.md（opus）；skills/fankeel-design/SKILL.md、skills/fankeel-design/direction.md、lib/situation.js、lib/plantasks.js（sonnet）；skills/fankeel-plan/SKILL.md、skills/fankeel-verify/SKILL.md（sonnet）；lib/stages.js、hooks/inject.js、lib/render.js 局部、tests/skill-size.test.js、tests/render.test.js:537-545、.claude-plugin/plugin.json（sonnet）；docs/02-architecture/users.md、docs/03-decisions/2026-11-18-station-rework.md、lib/designtraits.js（sonnet）；docs/90-agent/judgements/2026-11-19-design-diverge-first.md、2026-11-19-design-entry-gate.md（sonnet）；.fankeel/build/task-20261118T051205/design.md、task-20261119T031644/design.md、task-20261120T223132/design.md、docs/90-agent/plans/2026-11-19-station-redesign-design.md、docs/99-archive/2026-11-23-mobile-station-design.md（sonnet）；station-ui/src/lib/poll.js、scripts/station.js、station-ui/vite.config.ts、tests/station-bundle-size.test.js、tests/station-data-gzip.test.js（sonnet）；lib/shots.js、lib/ledger.js、hooks/guard.js、agents/fankeel-render-reviewer.md、agents/fankeel-mockup.md、.fankeel/render.json、lib/probes/stress.js、tests/render-walk.test.js（sonnet）；docs/03-decisions 與 docs/90-agent/judgements、todo 裡關於注入與成本的頁（sonnet，多數只讀 grep 命中的行）；lib/stages.js 的關卡與 class、skills/*/SKILL.md 的提問點、lib/profile.js（sonnet）；scripts/orient.js、hooks/carry.js、hooks/brief.js、lib/facts.js、lib/handoff.js、.fankeel/docs.json（sonnet）；docs/90-agent/reference/plain-language.md、skills/fankeel-design/rules/saas.md、兩份記憶筆記（sonnet）；網路研究（researcher，sonnet）寫在 F:/ymlab/fankeel/.fankeel/build/research/2026-11-24-user-recording-mechanisms.md，開了 14 個來源、2 個沒開成。
checklist: 1 回顧報告的六個問題、原因、建議、11-19 之後幾個 session — answered（之後只有 3 個 session，11-15 到 11-23 沒有紀錄）
  2 design skill 各段實際要求什麼 — answered
  3 plan、verify 有沒有對回使用者條件 — answered（有 flow 認領與逐列走查，沒有資料量與時間）
  4 每站注入多少、何時注入、上限 — answered
  5 users.md 與 11-18 決策頁 — answered
  6 兩份 11-19 判決 — answered
  7 11-18 之後的 Station design 檔有沒有照寫 — answered（找到 6 份，不是 8 份）
  8 Station 有沒有分段讀取 — answered（部分屬實：首屏那一包沒有分段，今天量到 10.1 MB、gzip 後 3.0 MB）
  9 哪些段落由程式檢查 — answered
  10 以前縮短注入做過什麼、成本怎麼分 — answered（沒找到「注入規則占多少錢」的量測）
  11 現在在哪幾點問使用者 — answered
  12 session 開始時拿到什麼產品知識 — answered（沒有任何一段自動送進來）
  13 白話規則與 saas.md — answered
  14 使用者記憶筆記 — 部分（五份讀了兩份）
  15 mockup 與截圖用什麼資料 — 部分（fixture 列數沒數）
  16 class 與路線 — 部分（class 是 reader 推論，沒有每個 class 的花費紀錄）
  17 網路研究 — answered（兩個醫學來源沒開成，沒有來源在 LLM 工作流上驗證過）
  cold read: 通過（依冷讀結果補了兩個詞的說明）
ask human:
  - q: 兩件改動要先做哪一件？一件是讓每個有畫面的任務動工前，先讀到「這個產品給誰用、從哪裡進來、資料有多大」。另一件是把每一站一開始讀進來的長規則拆短。
    option: 先做使用者頁和資料量，再拆短規則 (assumed)
      pro: 下一個 Station 任務開始前，你會先看到一頁寫著你從哪裡進來、要做完哪三件事、資料有多大，之後的畫面照這一頁做。
      con: 規則暫時一樣長，你提過三次的「注入太長」要再等一個任務才會動。
    option: 先拆短規則，再做使用者頁和資料量 → 順序對調：先把 design 這一站的畫面步驟搬到「用到那一步才讀」的檔，量過開頭少讀多少字；之後才補使用者頁、資料量和做完後的檢查。
      pro: 你會先看到 design 這一站開頭讀的字變少，沒有畫面的任務不再讀畫面規則。
      con: Station 一次載入整包資料、畫面不好用的問題，會晚一個任務才開始修。
    reason: 兩種順序在檔案和測試上都做得到。哪一個痛點你更急，只有你自己知道，專案裡沒有紀錄。

## 白話

先補使用者頁和資料量這一關，再拆短規則，分成兩個任務做。
這像裝潢：設計師有問誰住、怎麼走動，卻沒人量過東西有多少，所以櫃子做好才發現放不下。
查到的是：11 月 18、19 日以後的設計檔有寫誰用、要做完什麼。但資料表寫「最多 12 列」，實際首頁一次抓約 10 MB，每 3 秒重抓一次。
驗收也擋不住。程式只在審查員寫「卡住」時退件，漏走的流程照樣通過，也沒有人量載入時間。
規則拆短排第二。每回合注入已壓在 2640 字元以內，省不了多少錢；它的好處是騰出空間、讓模型更照做，要量過才算數。
不新增「user story」文件，也不多問你問題。資料量由 session 自己量，寫進你本來就要確認的那一題。

## Summary

### 一、brief 的前提有四處要修正

1. **「design skill 沒有 user story」只對了一半。** 字面上沒有這個詞，但 `## Use` 就是工作故事的格式：`When <situation>, <who> wants to <verb>, so that <outcome>`（skills/fankeel-design/SKILL.md:89-91）。它後面接 flow 表，每列有 `done when`（:95-101）。plan 的畫面任務要寫 `**Flows:** F1, F3`，沒人認領的 flow 會被 lint 報出來（skills/fankeel-plan/SKILL.md:256-259）。verify 每個 flow 一列證據（skills/fankeel-verify/SKILL.md:284-286）。所以「故事 → task 引用 → 逐條驗收」這條鏈已經在。再加一份 user story 只是換名字重複一次。
2. **「users.md 沒有角色要完成什麼」也只對一半。** 它有 `## Roles`，一列 guest，寫了他來解決什麼、先看到哪三樣、最常做的事是「回 gate」和步數（docs/02-architecture/users.md:45-49）。缺的是：從 chat 連結跳進來審 plan 這件事、不要看的東西、秒數、資料量。
3. **「2.7 MB」是舊數字。** reader 在這台機器離線跑 `lib/station.js` 的 gather 與 serialize：未壓縮 10,131,018 bytes，gzip 後 3,018,020 bytes。伺服器自己的註解寫 11 MB（scripts/station.js:760）。首屏只抓 `/station/station-data.js` 一個網址，每 3 秒一次，`no-store`，每次整包重建、整包解析；沒有分頁、cursor、ETag。其他資料已經分開（搜尋最多 20 筆、review 一次一訪、session 細節按需抓、手機端點幾 KB），編輯器與 review 的 bundle 也是延後載入。所以「沒有分區」對首屏那一包屬實，對其餘不屬實。
4. **「11-18、11-19 的機制沒擋住」的證據很薄。** 回顧報告裡 11-19 當天與之後只有 3 個 session（兩個在 11-19，一個是 11-24 的這一場），11-15 到 11-23 的對話紀錄硬碟上沒有（docs/90-agent/reports/2026-11-24-station-history.md:39，reader 引述）。這些機制上線才五天。11-24 的抱怨落在沒有任何機制管的地方：資料量、桌面版。

### 二、為什麼 Situation、direction、畫圖前那幾題沒擋住

brief 給了三種可能。判定如下。

| 可能 | 判定 | 證據 |
|---|---|---|
| 規則沒被照做 | 大任務有照做，小任務漏 | 6 份 Station design 檔裡，兩份大的（task-20261118T051205、task-20261119T031644）有誰、有情境、有 Use 列、有 flow 表、有會失敗的條件。task-20261120T223132 只有 10 行，沒有 `## Use`、沒有成功條件，也沒被擋。11-23 手機版那份引用的 design.md 已經不在。 |
| 照做了但問錯東西 | 是，這是主因 | 資料表欄位是「typical / extreme / 0-1-many」，來源寫「from the seed, fixtures or tests, else made up」（skills/fankeel-design/SKILL.md:102-104）。它量的是版面會不會撐破，不是資料有多大。11-19 那份寫 session 最多 12 列、完成列 20 列（design.md:59、:66）。畫圖前那一關（`direction.md` 的 `gate A`）三題是畫面草圖、手機版、草圖粗細，附 token 花費。兩份 11-19 判決加的都是版面方向，沒有一題問使用者的工作或資料量。 |
| 沒有使用者頁可讀 | 有頁，但缺欄位、又不會自動送到 | users.md 缺入口、缺秒數、缺資料量。11-18 決策頁寫的「同時跑好幾個任務、抽空看 30 秒的 PM」留在決策頁（docs/03-decisions/2026-11-18-station-rework.md:8），沒進 users.md。session 開始時沒有任何一段自動帶入產品使用者；subagent 的 brief 只指到 `.fankeel/map.md`（lib/render.js:1020）。 |

另外有第四個原因，brief 沒列：**鏈的兩端都只檢查「有沒有」，不檢查內容，尾端也不會失敗。**

- guard 只擋 mockup 派工，只看 `## Situation` 標題和 `confirmed:` 開頭的一行（lib/situation.js:28-33，我開檔核對過）。誰、情境、`Q1` 那些列都不檢查。
- `## Use` 沒有任何程式檢查。design.md 沒有 flow 表時，plan lint 什麼都不問（lib/plantasks.js:681-683，reader 引述）。
- verify 這端，程式只在回報有 `stuck:` 行時退件（lib/shots.js:213-232，我開檔核對過）。回報裡完全沒有 `walk F<n>` 也會通過。
- render 審查員的格子是 yes 或 no，看的是截圖。截圖用的是 fixture 伺服器。壓力測試只把字變長，不加列數（lib/probes/stress.js:1-5）。沒有任何一處量點擊數、時間、payload。

回顧報告自己列的五個根本原因（:110-114，我開檔核對過）和這個判定對得上：產品知識只在 gate 的自由填寫裡；需求從 TODO 盤點進來；流程題用掉回答次數；資料量不是必填；verify 沒用大量資料走一遍。

### 三、pick 的內容：三步、改哪些檔、怎樣算失敗

**第 0 步：補 Station 的使用者頁（只改文件）**

- 檔案：`docs/02-architecture/users.md`。
- 加新的小節，不改 `## Roles` 表的欄位，因為 `lib/designtraits.js` 和 render 審查員都讀那張表。
- 內容：從哪裡進來（chat 連結到桌面審 plan；手機到 `/m` 回 gate）；要做完的三件事，有順序；不要看的東西；成功標準，寫秒數或點擊數；`## Scale` 三個數字（現在幾筆、一年後幾筆、首屏 payload），每個數字後面寫怎麼量的。
- 草稿來源：回顧報告 :110 與 :79 列的那幾場對話、11-18 決策頁的 PM 情境、11-19 design 檔的四條 Use 列。session 起草，使用者確認一題。這一題是文字題沒問題：它問的是事實，不是版面方向。
- 會失敗的完成條件：把這一頁單獨交給一個沒看過專案的 reader，它要答得出三件事、入口、首頁要撐幾筆；答不出就重寫。`docs-check` 要過。users.md:16 寫四個分頁、11-18 決策頁寫五項導覽，兩處要收斂成一個（這個矛盾是 reader 指出的，我沒有開 users.md:16 核對）。
- 為什麼先做：它最小；它是回顧報告的第一條建議（:118）；任務一的檢查需要一頁真的資料來測；等著做的 Station 分段讀取任務馬上用得到。

**任務一：資料量與預算必填，驗收尾端會失敗**

| 檔案 | 改什麼 | 會失敗的完成條件 |
|---|---|---|
| `skills/fankeel-design/direction.md` | 畫圖前那一關之前，session 在 `## Situation` 的 `confirmed:` 上方寫 `volume:`（現在、一年後、首屏 payload，各附怎麼量）和 `budget:`（首屏幾毫秒、payload 上限）。超過門檻就要有 `## Loading` 一節，寫怎麼分段和 API 形狀。數字先取 users.md 的 `## Scale`，沒有就跑指令量。 | 由下一列的程式把關 |
| `lib/situation.js` 的 `entryProblem`，加測試 | 沒有格式正確的 `volume:` 行就拒絕派 mockup；超過門檻又沒有 `## Loading` 也拒絕。寫法比照 `mockup:` 行的 regex（lib/situation.js:44）。拒絕訊息本身寫出規則。 | 測試：有 `confirmed:` 沒有 `volume:` 的 design.md 被拒；先紅後綠；拿掉新檢查測試要紅 |
| `lib/plantasks.js` 的 lint，加測試 | 有 `## Situation` 卻沒有 flow 表，報一條；有 `budget:` 卻沒有 task 認領，報一條 | 兩種情況各一支測試 |
| `lib/shots.js` 的 `renderFileRefusal`，加 `tests/render-walk.test.js` 的案例 | plan 認領的每個 flow 都要有 `walk F<n>: ok`，缺一條就退件。plan 的路徑已經在同一條指令上（skills/fankeel-verify/SKILL.md:291）。 | 測試：只寫 `walk F1: ok`、漏 `F2` 的回報被退 |
| 預算測試 | 每個超過門檻的畫面任務在自己的 plan 裡帶一支：灌最大資料量，斷言首屏 payload 與時間。比照 `tests/station-bundle-size.test.js:15` 對 bundle 位元組設上限的寫法。 | 這是那個任務自己的「現在紅、做完綠」 |
| 不動的 | 三份 SKILL.md 的 byte 上限、每回合注入區塊 | `tests/skill-size.test.js` 的數字沒被調高 |

- 門檻起始值用回顧報告的例子：200 筆或 500 KB（:119）。
- 實地驗收：下一個 Station 任務（首屏那一包改成分段讀取）的 design.md 出現量出來的 `volume:` 與 `## Loading`，plan 裡有預算測試。
- 大小：不碰 `lib/stages.js`，不碰 SKILL.md。如果 survey 仍判成 architectural，就拆成兩個：前兩列一個、後兩列一個。class 怎麼判是 reader 的推論，沒有檔案明寫。
- 不加新題：`volume:` 和 `budget:` 寫在使用者本來就要確認的情境裡。量不到時才問。

**任務二：只拆 design 一站，量過再說**

- `skills/fankeel-design/SKILL.md` 的第 3 步「The mockup — frontend work only」整段搬到一個步驟檔，SKILL.md 留一行指標。做法同 11-19 把畫圖前那一關搬去 `direction.md`（tests/skill-size.test.js:25 的註解記了那次降上限）。
- `tests/skill-size.test.js` 的 `fankeel-design` 上限在同一個變更裡降下來。
- 斷言 skill 文字的測試改讀新檔。
- 會失敗的完成條件：SKILL.md 不超過新上限；一個沒有畫面的 design 任務，對話紀錄裡沒有讀那個步驟檔；eval 前後不變差（11-05 那次瘦身的量法是 7 過 7 敗變 8 過 6 敗）；suite 綠。
- 量完才決定 plan、verify 要不要跟。eval 沒進步就停，寫進紀錄。

### 四、每站可以縮到多少

進站時讀一次的 SKILL.md，各段位元組是我用指令量的：

| 站 | 現在 | 可以搬出去的條件式段落 | 估計剩下 |
|---|---|---|---|
| design | 21,445 | 第 3 步畫面 9,764（占 45.5%） | 約 11,900，少 45% |
| plan | 23,609 | 「Splitting a plan that will not fit」3,671 | 約 20,000，少 15% |
| verify | 19,902 | 「Documentation verification」3,142；畫面審查那段約 1,600（估） | 約 15,200，少 24% |

「剩下」是估計：還要加回指標行，也沒算搬動後要補的銜接句。

每回合注入的區塊：

- 上限 2,640 字元（lib/render.js:843）；受控站的區塊另有 2,400 的測試（tests/render.test.js:801-825）。reader 報的 2,400 與 11-19 判決寫的 2,640 是兩個不同的數，都是真的。
- design 的規則是 1,488 字元：四條常駐 781，加本站七條 706（reader 用 node 量的）。
- 「進站讀 skill」「Output 格式」這類講一次就夠的規則，可以改成進站印一次；`scripts/task.js` 的 `openingLines` 已經有這條路（lib/stages.js:664-675，reader 引述）。估計區塊可到 1,900 到 2,000 字元，少 15% 到 20%。這個數沒量過。
- 省的錢很小。整個區塊約七百 token；10-19 那週的拆帳是主 session 67.7%、agent 32.3%，主 session 在平均 19 到 24 萬 token 的 context 上重讀前綴花掉 28.2%（docs/90-agent/judgements/2026-10-19-weekly-token-composition.md，reader 只讀了 grep 命中的行）。沒有任何一頁量過「注入規則占多少錢」。
- 所以規則拆短的理由不是省錢，是兩件事：騰出位元組上限的空間（land 的 SKILL.md 已經是 0）；指令少，模型照做的比例高。後者有兩篇論文支持（下面第六節），但沒有在 fankeel 上量過。11-19 判決也因為沒有量測而否決了「整份逐條重拆」，skills-6 那張壓到 30000 的 TODO 已放棄。這是任務二只做一站、先量的原因。

### 五、產品題固定在哪幾點、最多幾題

| 時機 | 問什麼 | 題數 | 現況 |
|---|---|---|---|
| 每個產品一次，survey 關卡 | 使用者頁對不對 | 1 | 已有：第一個選項列出使用者地圖（skills/fankeel-survey/SKILL.md:279，reader 引述）。改成頁是新的或改過才列。 |
| 每個畫面任務，動筆前一次呼叫 | 情境確認（誰、何時、要做完什麼、資料量、預算）、畫面草圖、手機版、草圖粗細 | 最多 4 | 已有（direction.md:16-51）。4 題是一次呼叫的上限。 |
| 選了先看四個方向時 | 挑方向，帶圖 | 1 | 已有（direction.md:171-181） |
| design 關卡 | 核准做法與 mockup | 1 | 已有 |

- 合計：每個畫面任務最多 3 次呼叫、6 題。這次不加任何新題，只改第一次呼叫裡情境確認的內容。
- 這和使用者記憶筆記相符：版面方向的題要先有圖再問；設計前先想真實的規模（幾個專案、幾台機器、幾個 session）；不要一套固定配方到處套。所以不採「每次先問 3 到 5 條文字故事」。
- 流程題：architectural 路線有 7 個關卡。plan 關卡選交棒後，後面全走 Recommended（lib/stages.js:695-705，reader 引述）。交棒前必問的流程關卡剩 survey、design、plan 三個。
- 「沒有問題的站自動往下走」是回顧報告的建議（:120），值得做，但它改的是預設行為，不放進這次。
- 順帶發現一個可能的不一致，沒有核對：`hooks/gate.js:228` 的註解說多題的呼叫不會被離開模式自動回答，`direction.md:66` 卻寫離開時每題取第一個選項。建議開一張 TODO。

### 六、開放題：名詞換成動詞，再借別的領域

名詞換成動詞之後，四件事變成四個動作：

- 「使用者故事」是：寫下誰、在什麼時候、要做完什麼。
- 「資料量」是：先數有幾筆、量有多大。
- 「驗收」是：照著走一遍、量一次。
- 「注入」是：走到那一步，才把那一步的規則交給它。

借三個實作，都對到上面的檔案：

1. **手術安全查核表的「停頓點」，加上「做完再對」的讀法。** 借的是實作：WHO 的表是 19 項分三個停頓點，整組人停下來對一張寫好的卡。對到 fankeel 是三個已經存在的邊界，每個只放歷史上最常漏的兩三項，而且由程式對，不靠模型讀：動筆前（`lib/situation.js`：有沒有 `volume:`、超過門檻有沒有 `## Loading`）；動工前（plan lint：flow 都有人認領嗎、預算有人認領嗎）；出貨前（`lib/shots.js`：每個 flow 都走了嗎）。證據要打折：Haynes 2009 是前後對照、沒有對照組，研究員只讀到評論文章；Urbach 2014 在強制推行後沒看到效果，研究員只看到搜尋摘要、沒開成。可轉用的教訓是：查核表被敷衍就沒用，所以項目要少、要由程式擋。
2. **網頁效能預算。** 借的是實作：一個數字加一個指名的條件，在 build 裡把關（web.dev 的 performance budgets）。對到 `budget:` 那一行和預算測試。Given/When/Then 的 Given 帶資料量，例如「Given 600 個 session，when 打開首頁，then 幾毫秒內看到在等你的 gate」，就是那支測試的形狀。
3. **工作故事加上「誰」。** Intercom 的 job story 有「何時」沒有「誰」，Cohn 的 user story 有「誰」沒有「何時」，兩者合起來就是現在的 `## Use` 格式。這一項已經借了，不必再借。

不借的：Spec Kit 與 Kiro 的整套檔案。Fowler 那篇實測寫到 Kiro 把一個小 bug 變成 4 條故事、16 條條件，Spec Kit 的 markdown 冗長、審起來累。指令越多照做率越低也有兩篇支持：EMNLP 2025 那篇說同時指令變多準確率穩定下降；IFScale 預印本說 500 條時最好的模型只有 68%，而且前面的指令比較被遵守。

研究的缺口要講明：沒有任何一個開過的來源在 LLM 工作流上驗證這些做法，排序是類推。研究檔在 F:/ymlab/fankeel/.fankeel/build/research/2026-11-24-user-recording-mechanisms.md，我開檔核對過來源表與分析段。

### 七、抽查結果

每個 reader 引的行我各開了一處，共 16 處。

- 相符：回顧報告 :77-131；design skill :43-107；verify skill :279-292；plan skill :256-259；tests/skill-size.test.js:17-35；users.md:45-66；11-19 第一份判決 :73-80；task-20261119T031644/design.md:1-68；lib/situation.js:28-38；lib/shots.js:208-233；lib/stages.js:255-288；lib/facts.js:14-47；plain-language.md:7-49；11-05 重判 :62-63；研究檔全文。
- 一處行號偏差：reader 說 `station.serialize(...)` 在 scripts/station.js:756，實際在 :758；:756 是讀 `cleared` 參數那一行。內容沒錯，11 MB 的註解在 :760。
- 一處要補充：reader 說每回合區塊上限是 2,400，那是測試對受控站的斷言；程式裡的常數是 2,640（lib/render.js:843）。

### 八、不確定與沒做的

- 6 份 Station design 檔的分類是 reader 讀後判的，我只開了其中一份核對。
- 「一個沒有畫面的任務省 45%」假設第 3 步整段都只跟畫面有關；第 8 步自我檢查裡也有畫面相關的句子，沒有細分。
- `scripts/render.js` 能不能直接量首屏時間沒查。預算測試先用一般測試量 payload 位元組最穩；量時間可能要另寫。
- 首屏慢到底是傳輸、解析還是每 3 秒重建，沒有量。reader 只推論瀏覽器每次要解開並解析整包 10 MB。
- 這次沒有畫 chartroom 的圖板。

## 人類的回答

answered: 2026-11-24T12:44:25.135Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 兩件改動要先做哪一件？一件是讓每個有畫面的任務動工前，先讀到「這個產品給誰用、從哪裡進來、資料有多大」。另一件是把每一站一開始讀進來的長規則拆短。 | 先做使用者頁和資料量，再拆短規則 | 先做使用者頁和資料量，再拆短規則 | 照 pick: |
decision: 照 pick:

