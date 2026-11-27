---
judged: 2026-11-27T20:03:44.619Z
model: fable 5.2
agent: fankeel-judge
task: ""
session: dcd8776b-55b5-4194-9ffb-5c9a7a807f21
stage: ask
human: yes
---

# 每一關 gate 不再印 md 報告路徑，只給 station gate 頁、整份報告在網頁讀，要怎麼做、gate 渲染器要補什麼？

## Question

每一關 gate 不再印 md 報告路徑，只給 station gate 頁、整份報告在網頁讀，要怎麼做、gate 渲染器要補什麼？
related: docs/90-agent/judgements/2026-11-13-gate-first-try.md, docs/90-agent/judgements/2026-11-26-gate-diagram-explain-rejudge.md, docs/90-agent/judgements/2026-10-18-gate-report-fields.md, docs/90-agent/judgements/2026-11-05-gate-json-by-script.md, docs/90-agent/judgements/2026-10-29-gate-question-custom.md

## Question

使用者原話：「每個 GATE 不是都會 OUTPUT MD FILE 嗎 我現在希望不要OUTPUT MD FILE PATH 了 改成 都 OUTPUT STATION GATE 直接都在網頁上面看 因為 MD 也不好閱讀 我們要做好我們的 GATE 渲染器」

要答：
1. 現在每一關（survey、design、plan、build、verify、audit、land，以及 controlled / brain 交接、away、handover、判決 `/fankeel-ask` 的 record 輸出）在 gate 前到底印了哪些東西給使用者：handoff md 路徑、`page:` 連結、`phone:`、報告全文？逐一列出由哪段程式／規則產生。
2. 要做到「使用者只看到 station gate 頁連結（桌機一行、手機一行），不看到 md 路徑」，需要改哪裡；md 檔本身仍是原稿（`json gate` 是唯一原稿，2026-11-13 判決）可以留著，只是不對人印。station 沒開、沒有 `page:` 時要怎麼退（現在 `station.link` 的說明是「照樣印報告」）。
3. station 的 gate 頁渲染器（`station-ui/src/v3/task/GatePage.tsx`、`GateAnswer.tsx`、`gate.css`、`station-ui/src/v3/gates.ts`、`GateDrawer.tsx`，以及 server 端把 handoff md 轉成頁面資料的程式）現在能把報告的哪些部分畫好、哪些畫壞或沒畫（表格、程式碼塊、path:line 連結、mermaid / board 圖、`found:` 清單、長報告的分段與目錄、手機寬度）？要「做好我們的 gate 渲染器」，第一刀該補哪幾件、依什麼順序。

## Options

- A — 只改輸出：把 `station.link` 的語意從「印交接路徑＋page:」改成「只印 page:/phone:」，路徑只在 station 沒開時印；渲染器暫不動。
- B — A 再加渲染器第一刀：列出報告裡最常出現、現在畫不好的 2–4 種區塊，先補它們，並加一個「md 原稿」的摺疊或下載入口給要看原檔的人。
- C — 不靠 handoff md 渲染，改成 stage 直接寫結構化資料（json）給 station 畫，md 退成匯出物。
- D — 其他。

## Background

- `lib/stages.js:668` GATE_REPORT_RULE：每站 gate 前把報告寫到 `{{HANDOFF}}`，以 `json gate` 塊結尾，「the station's gate page reads it」；`:891-908` `LINK_RULE` / `REPORT_RULE` / `linked()`；`:939` controller 規則「Print a returned path + LINK_RULE...」。
- `lib/profile.js:63` `station.link` 預設 `survey,design,plan,build,verify,land`（audit 不在內），說明「主控只印交接路徑與 station 頁連結（page:），不印報告全文」——所以「路徑」本來就會印，這就是使用者不要的那一行。
- `lib/profile.js:55` `gate.station`（等監控站作答幾秒）。
- `scripts/await.js` 印 handoff 路徑與 `page:`（`:6`、`:134-189`）；`hooks/gate.js` 加 `plain` 行到 AskUserQuestion 卡片；`lib/handoff.js` `readGate`。
- 使用者的記憶：gate 連結要印在 AskUserQuestion 之前、不放選項裡；URL 自己一行（CJK 標點會被吃進連結）；盡量視覺化，改畫面前先給新舊並排。
- 判決 HTML 也是 md→html（`lib/judgepage.js`），可能可共用渲染。
- station 前端在 `station-ui/`（React + vite），server 在 `scripts/station.js` 與 `lib/` 下；參考頁 `docs/90-agent/reference/station.md`。
- 拿幾份真的 handoff 當樣本：`.fankeel/build/task-*/` 下的 `survey.md`、`design.md`、`plan.md`、`build*.md`、`verify*.md`、`land.md`（挑最近幾個 task）。

## Paths to read

- lib/stages.js（:620-680, :826-990）, lib/profile.js（:50-70, station.link 解析）, lib/handoff.js（readGate 與 gate 檢查）, hooks/gate.js, scripts/await.js
- scripts/station.js 與它載入、把 handoff 轉成 gate 頁資料的 lib 檔（自己追）
- station-ui/src/v3/task/GatePage.tsx, GateAnswer.tsx, gate.css, station-ui/src/v3/gates.ts, station-ui/src/v3/GateDrawer.tsx, station-ui/src/v3/pages.ts
- lib/judgepage.js
- docs/90-agent/reference/station.md
- 最近 3–5 個 task 的 `.fankeel/build/task-*/` handoff md（樣本，數一數各種區塊出現頻率）
- skills/fankeel*/SKILL.md 中叫 controller 印路徑的句子（grep `page:`、`handoff`、`report path`）

## What counts as an answer

（1）一張「現在 gate 前印什麼、誰印的」表，每列 path:line；（2）改成只印 station 連結要動的檔與句子；（3）渲染器現況：真實樣本裡每種區塊的出現次數與目前畫得好／壞／沒畫，附 path:line；第一刀範圍與順序。

這題是開放題：先把名詞換成動詞（「gate 報告」→「讓人在一關結束時看懂發生了什麼並做決定」，「渲染器」→「把原稿變成可掃讀的頁」），再從別的領域借一到兩個做法當候選（例如 code review 工具的 PR 頁：摘要在上、diff 摺疊；或醫院交班單 SBAR 的固定區塊順序），寫明借的是哪個做法，最後收斂成一個 `pick:`。

## Answer shape

pick: 一句，A/B/C/D 加第一刀範圍
why: 三到六行，每行一個 path:line 證據
其餘照 judge 固定欄位；`ask human:` 只在版面或範圍要使用者拍板時才問（例如第一刀先補哪幾種區塊）。

## Answer

pick: B — gate 前對人只印 station 連結（`page:` 桌機一行、`phone:` 手機一行，七站含 audit，由 await.js 代印；md 留作原稿但路徑不印），同一個任務做渲染器第一刀：lib/ 裡一套 md→HTML（由 judgepage 的 mdToHtml 長出來，現行版頁與 v3 頁共用），依序補 ①報告本文排版上頁 ②條列一層巢狀與 `key: value` 欄位行 ③`path:line` 可點 ④長報告目錄、分段摺疊、作答區固定可見 ⑤寬表格橫向捲動與手機寬度 ⑥「原稿」摺疊入口。
why: 路徑那一行出自 `lib/stages.js:939`「Print a returned path」＋`:891` LINK_RULE 與 `scripts/await.js:366`「print this path」；`phone:` 只有 survey 有（`lib/stages.js:900`），audit 不在 `station.link` 預設（`lib/profile.js:63`）所以印全文。
  只改輸出（A）會變差：`page:` 實際開的是現行版頁（`scripts/station.js:1089` 轉到 `/#/s/<id>/gate`），那頁的報告是收在摺疊裡的原文 `<pre>`（`station-ui/src/components/GatePage.tsx:165-168`）；v3 gate 頁根本沒收到報告本文（`lib/station-v3-card.js:305-319`、`station-ui/src/v3/task/GatePage.tsx:38-45`）。
  不選 C：`json gate` 是唯一原稿（`docs/90-agent/judgements/2026-11-13-gate-first-try.md:73`），而最近 5 個 task 的 72 份 handoff 區塊種類很少——條列 708、path:line 159、超過 200 字的行 87、標題 85、表格 13（最寬 9 欄，`.fankeel/build/task-20261127T172551/design.md:10`）、mermaid/chartroom 0——把 md 排好比改寫七站的寫法便宜。
  渲染器已有兩套手寫、沒有函式庫：`lib/judgepage.js:66` mdToHtml（無巢狀清單、無 path:line 連結）與 `station-ui/src/components/Docs.tsx:36` md()（有行號錨點與表格外框）；合成一套放 lib/，現行版頁、v3 頁、判決頁共用。
  抽查十一位讀者各一行，九處相符、兩處差一行：`lib/gatereport.js` 的 return 在 :502（讀者寫 :503）、skills 讀者把 LINK_RULE 寫成 :890（實為 :891）；另外 `docs/90-agent/reference/station.md:500-502` 引的 `await.js:351`、`station.js:989` 已過期（實為 :414、:1089）。
would flip if: handoff 開始帶圖或 md 表達不了的結構（mermaid/chartroom 圍欄現在 72 份 0 個），報告本文才值得改成 stage 直接寫資料（C）。
  新版 /v3 若在這個任務落地前就取代現行版，渲染器只需裝在 v3。
unread: `station-ui/src/v3/pages.ts`（派了，但讀者引的是 `route.ts:28` 與 `GatePage.tsx:52`，沒有證據它讀了 pages.ts）；`lib/handoff.js`、`hooks/gate.js` 只讀了 readGate、finalOf、surveyLinks 三段；away 與 handover 的腳本沒有讀（只 grep 過 skill 與 agent 檔，沒找到印路徑的句子）；audit、init、retro-all、stall、explain 五份 SKILL.md 未讀；手機連結開的 `/m` 關卡頁（MobileAsk）未讀；現行版 `station-ui/src/components/GatePage.tsx` 只看了 :120-171 與幾行 grep。
delegated: `lib/stages.js`、`lib/profile.js`（sonnet）；`tests/await.test.js`、`tests/survey-gate-url.test.js`、`tests/brief.test.js`、station-ui 測試、`.fankeel/render.json`、`docs/90-agent/plans/2026-11-27-station-v3-*.md`、TODO 清單、git log 與 worktree（sonnet）；`scripts/await.js`、`lib/handoff.js`、`hooks/gate.js`、`lib/render.js`、`lib/plain.js`（sonnet）；`scripts/station.js`、`lib/station.js`、`lib/gatereport.js`、`lib/station-v3-card.js`、`lib/gatepage.js`、`scripts/docs-health.js`（opus）；`station-ui/src/v3/task/GatePage.tsx`、`GateAnswer.tsx`、`gate.css`、`station-ui/src/v3/types.ts`、`gates.ts`（opus）；`station-ui/src/v3/gates.ts`、`GateDrawer.tsx`、`route.ts`、`api.ts`、`station-ui/package.json`、`docs/90-agent/reference/station.md`（sonnet）；`lib/judgepage.js`、`station-ui/src/components/Docs.tsx`、`scripts/judge.js`（sonnet）；最近 5 個 task 目錄的 72 份 handoff md（sonnet，腳本計數）；`task-20261127T011637` 的 survey.md、design.md、plan-2.md、build-3.md、verify-3.md、land-2.md（sonnet）；`skills/fankeel*/SKILL.md`、`agents/fankeel-brain.md`（sonnet）；五份 related 判決與 `docs/90-agent/judgements/` 的 grep（sonnet）。
checklist: 1 stages.js 規則叫主控印什麼 — answered；2 `station.link` 語意與預設 — answered；3 await.js 印哪幾行、readGate 讀什麼 — answered；4 hook 加什麼、有沒有印連結 — answered（部分讀）；5 server 怎麼把 handoff 變成 gate 資料 — answered；6 v3 gate 頁各區塊畫得如何 — answered（沒在瀏覽器驗）；7 gate 型別、網址樣式、md 函式庫、哪一版是預設 — answered（pages.ts 未確認）；8 judgepage 能否共用、有幾套渲染 — answered；9 station.md 的承諾 — answered；10 樣本區塊次數 — answered（只有總數，沒有逐檔表；`key: value` 欄位行沒計數）；11 skill 與 agent 的句子 — answered（五份 SKILL.md 未讀）；12 related 判決的限制 — answered；13 judge.js record、away、handover — record answered，away 與 handover not answered（腳本沒讀）；14 在途工作 — answered（`fk/fa24b020` 的 diff 沒看）；15 釘住輸出的測試與 render.json — answered；16 報告順序與難畫的寫法 — answered（只看一個 task）；cold read: 通過（兩題與六個選項都重述正確；依它指出的含糊處改了五處用字，沒有再冷讀一次）。
ask human:
  - q: gate 連結點下去，要開哪一版 station 的關卡頁？（station 現在有兩套頁面：打開首頁看到的「現行版」，和網址要加 /v3 才看得到的「新版」。）
    option: 連結照舊開現行版，新版也同時裝上同一套報告排版 (assumed)
      pro: 連結一點開就是排好版的整份報告，現行版關卡頁已有的其他區塊（例如盤點時列出這輪要做哪些 TODO 的清單）都還在。
      con: 兩版頁面都要各調一次外觀，做的時間比只做一版長。
    option: 只做新版，連結改開新版 → 先把新版關卡頁補到能顯示每一題與這輪 TODO 清單，再裝報告排版，最後才把連結換過去
      pro: 之後只剩一套頁面要顧，不用回頭再搬一次。
      con: 新版關卡頁現在只顯示第一題、沒有這輪 TODO 清單，補齊之前連結不能換，你會比較晚才看到成果。
    option: 只做現行版，新版先不動 → 報告排版只裝在現行版關卡頁，新版等它取代現行版時再做
      pro: 最快看到成果。
      con: 你在新版的關卡頁仍然只看得到四行白話摘要（做了什麼、結果、要你決定、風險），看不到整份報告。
    reason: 你平常實際開哪一版、打算什麼時候讓新版取代現行版，專案的檔案裡沒有寫（新版的設計文件只說它「放在現行版旁邊」）。
  - q: station 沒有在跑的時候，gate 前要給你什麼？（現在這種時候印的是 md 檔路徑加報告全文。）
    option: 只印一行「station 沒開」和啟動它的指令，不印 md 檔路徑、也不印報告全文 (assumed)
      pro: 終端永遠乾淨，終端裡的提問卡片上照樣有四行白話摘要可以先決定；想看整份就把 station 開起來。
      con: station 開不起來的時候，你要自己叫 session 把報告內容說給你聽。
    option: 另外產生一份可以直接用瀏覽器打開的單一網頁檔 → 這一輪多做一份離線網頁，station 沒開時印它的位置
      pro: 沒開 station 也看得到排好版的報告。
      con: 那一頁不能直接作答，要回終端選；任務資料夾會多一個檔。
    option: 維持把報告全文直接印在終端，只拿掉路徑那一行 → station 沒開時照舊印全文，其餘不變
      pro: 不用開任何東西就看得到全部內容。
      con: 看到的就是你說不好讀的 md 原文。
    reason: 這取決於你的閱讀習慣，以及你那台機器上 station 多常沒開，檔案裡查不到。

## 白話

建議兩件事一起做：gate 前只印 station 的兩行網址（桌機一行、手機一行），不再印 md 路徑；同時把 gate 頁的報告排版做好。
只改網址不夠：現在連結點進去，報告是一整塊沒排版的原文收在摺疊裡；新版 /v3 的關卡頁只有四行白話，整份報告根本沒送到頁面上。光拿掉路徑，你能看的反而變少。
做法像 GitHub 的 PR 頁：摘要和「要你決定什麼」在最上面、作答區一直看得到，細節分段摺疊、檔名點得開；每一關照同一個順序排，像醫院交班單。
第一刀照真實報告裡最常出現的東西排：先讓整份報告排好版出現在頁上，再來條列與欄位、檔名加行號可點、長報告的目錄與摺疊、寬表格橫向捲動，最後留「原稿」入口。圖表先不做，最近 72 份報告裡一張都沒有。
要你拍板兩件事：連結開現行版還是新版頁面；station 沒開時給你什麼。動畫面之前會先畫新舊並排給你看。

## Summary

### 怎麼讀的

十六條清單併成十一位讀者（九位 sonnet、兩位 opus），用 workflow 一次送出。第一次送出的指令太長被截斷，所以每位讀者的說明縮短過，away／handover 那一條併進 skill 讀者，結果那兩個腳本沒有被讀到（見 unread）。回來後我每位讀者抽一行，另外自己補看了五處：現行版關卡頁的報告區、`Docs.tsx` 的 md()、v3 的 `gate.css`、TODO survey-8、v3 設計文件裡關於關卡頁與 v2 的句子。四個之後會再用到的事實已寫進這個 task 的 context.md。

抽查結果：stages（`lib/stages.js:891,892,900,904,939`）、pins（`tests/await.test.js:558-559`）、await（`scripts/await.js:366,414`）、server（`scripts/station.js:985,1089`）、page（`station-ui/src/v3/task/GatePage.tsx:34-47`）、data（`scripts/station.js:761,776`）、judge（`lib/judgepage.js:66-110`）、count（`design.md:10` 確是 9 欄表）、shape（`build-3.md:10`）、skills（`agents/fankeel-brain.md:175`）、related（`2026-11-13-gate-first-try.md:73`）都對得上。兩處行號差一：`lib/gatereport.js` 的 return 在 :502 不是 :503；skills 讀者寫的 LINK_RULE :890、REPORT_RULE :891 實際是 :891、:892。

### (1) 現在 gate 前印什麼、誰印的

| 場合 | 使用者看到 | 由誰產生 |
|---|---|---|
| 受控站（brain 做完交回主控），站在 `station.link` 內，station 有回應 | handoff md 路徑＋`page:` 一行；不印全文 | `scripts/await.js:366`（handoff 行寫「print this path」）；`scripts/await.js:414`（`page:` 行，probe 通了才有）；`lib/stages.js:939` 接 `:891` LINK_RULE |
| 同上，station 沒回應 | 路徑＋報告全文 | `lib/stages.js:891`「else the report」；`lib/profile.js:63` 的說明 |
| survey 另外加 | `phone:` 一行；沒有 `page:` 時印 `gate page:` 再印 `phone:` | `lib/stages.js:900`、`:940`；網址由 `lib/render.js:299-307` gateLinks 組；盤點的 survey gate 沒印就被 `hooks/gate.js:606-657` 退一次 |
| audit，或被移出 `station.link` 的站 | 路徑＋任何 `page:`＋報告全文 | `lib/stages.js:892` REPORT_RULE；`lib/profile.js:63` 預設是 survey,design,plan,build,verify,land，沒有 audit |
| 不受控的站（session 自己跑） | session 自己把報告寫到 handoff，照 skill 的句子印報告 | `lib/stages.js:668` GATE_REPORT_RULE；`skills/fankeel-survey/SKILL.md:416`、`skills/fankeel-land/SKILL.md:566` |
| brain 交接 | brain 只把 handoff 路徑回給主控，主控再照上面幾列印 | `agents/fankeel-brain.md:175`；`lib/render.js:759` |
| 提問卡片 | 第一題下方四行白話；沒有路徑也沒有連結 | `hooks/gate.js:322-328`、`lib/plain.js:273-279` |
| away、handover | grep skill 與 agent 檔沒找到印 md 路徑、`page:`、`phone:` 的句子；腳本沒讀 | 未確認 |
| `/fankeel-ask` 的 record | `judgement filed: <md 路徑>`、`html:`（一定有）、`page:`（有 ask human 時）、`station:`（可有）、reply 區塊的 `filed:` 與 `html:` | `scripts/judge.js:390`、`:403`、`:402`、`:405`、`:316-320` |

兩個容易漏掉的事實。`scripts/await.js` 從不印 `phone:`，所以 design 到 land 目前沒有手機那一行。`page:` 的網址是 `<station 網址>f/<session>/gate`，server 把它轉到現行版的 `/#/s/<id>/gate`（`scripts/station.js:1085-1089`，註解指向 `docs/03-decisions/2026-11-17-station-react-cutover.md`，這份決定頁不在 brief 的 related 裡，我沒有打開它）；v3 的關卡頁在 `/v3#/gate/<id>`（`station-ui/src/v3/route.ts:28`），現在沒有任何連結會帶人過去。

### (2) 改成只印 station 連結要動的地方

1. `scripts/await.js:414` 的 pageLine 改用 `lib/render.js:299` gateLinks 那組網址，一次印 `page:` 與 `phone:`（有 tailnet 網址才有 `phone:`），七站都印。`:366` 的「print this path」改成「讀它的 gate，對人只印下面兩行」，`:407` PAGE_OPEN 同步。主控仍然拿得到路徑去讀 gate 塊，只是不對人印。
2. `lib/stages.js:891` LINK_RULE 與 `:939` 的「Print a returned path」改成只印連結行。`:900` SURVEY_LINKS_RULE（227 字）可以刪，因為 await 已經代印；survey 控制塊現在是 2392/2400（`lib/stages.js:899`），上限由 `tests/render.test.js:568-569` 釘住，刪掉反而騰出空間。
3. `lib/profile.js:63`：說明改成「只印 station 頁連結，不印路徑也不印全文」，預設加上 audit（使用者說的是「每個 gate」）。
4. `hooks/gate.js:606-657` surveyLinks：不受控的站沒有 await，連結只能靠 hook 給。把「只管盤點的 survey」放寬到每一站，或比照 2026-11-13 判決由 hook 自己用 systemMessage 印。
5. 句子：`lib/render.js:759`（brain 的說明）、`skills/fankeel-survey/SKILL.md:396,416`、`skills/fankeel-land/SKILL.md:566-572`。SKILL.md 是手寫的，不是由 stages.js 產生，要各自改。
6. `/fankeel-ask`：`scripts/judge.js:390` 與 reply 區塊的 `filed:`（`:316-320`）不再對人印 md 路徑，只留 `html:` 與 `station:`；`skills/fankeel-ask/SKILL.md:164,167`。
7. 測試：`tests/await.test.js:540,558,559,575` 與 :532 起那幾條 doesNotMatch；`tests/survey-gate-url.test.js:37,49,51`；`tests/brief.test.js:567`；`tests/stages.test.js`（釘住路徑規則的字句，見 `lib/stages.js:898` 的註解）。
8. 文件：`docs/90-agent/reference/station.md:500-502`（順便更正過期行號）與 `:603`。
9. station 沒開時怎麼退：ask human 第二題。假設是只印一行提醒與啟動指令；`hooks/gate.js:622,645,653` 對盤點 gate 已經是這個做法。

### (3) 渲染器現況

server 端：`lib/gatereport.js:502` 回 `{stage, path, text, gate, parts}`，`text` 是 md 原文，`parts` 是用 regex 抓出的幾種行，只有 design 的表格被解析（`lib/gatereport.js:136`）。沒有任何 md 轉 HTML。v3 的 payload 把 `text` 與 `parts` 都丟掉（`lib/station-v3-card.js:305-319`）。

樣本是最近 5 個 task 目錄的 72 個檔，其中帶 gate 塊的是 29 個（其餘是 build-*、verify-*、answer、commit.done 這類小檔），共 3580 行。

| 區塊 | 出現次數 | 現行版頁（連結現在開的） | v3 關卡頁 |
|---|---|---|---|
| 四行白話 | 29 個 gate 塊 | 畫好，`<dl>`（`components/GatePage.tsx:159-163`） | 畫好，`<dl>`（`v3/task/GatePage.tsx:39`） |
| 題目與選項 | 29 | 有（沒細讀） | 只畫第一題（`lib/station-v3-card.js:300`） |
| 條列 | 708，巢狀 28 | 原文 `<pre>` | 沒送到 |
| path:line | 159 | 原文，不可點 | 沒送到；依據檔是不可點的 `<code>`（`v3/task/GatePage.tsx:43`） |
| 超過 200 字的行 | 87 | 在 `<pre>` 裡，是否換行沒在瀏覽器看 | 沒送到 |
| 標題 | 85 | 原文；盤點的 survey 另有「這輪 TODO」分組（`components/GatePage.tsx:239,490-492`） | 沒送到，無目錄 |
| 沒標語言的程式碼塊 | 20 | 原文 | 沒送到 |
| 表格 | 13，最寬 9 欄 | 原文的直線符號 | 沒送到 |
| `key: value` 欄位行 | 沒計數；build、verify、land、plan 都有（例 `build-3.md:10`） | 原文 | 沒送到 |
| mermaid、chartroom | 0 | 不適用 | 不適用 |
| `found:` 行 | 0（只找行首 `found:`，別的寫法會漏） | 不適用 | 不適用 |
| 原稿入口 | 不適用 | 有：「報告全文 N 行」摺疊與路徑（`components/GatePage.tsx:157,165-169`） | 沒有 |
| 長報告 | 最長 251 行；一份 240 行的 survey，gate 塊在第 218 行 | 無目錄 | 無目錄；作答區是自己捲動的第二欄（`gate.css:49-51`） |
| 手機寬度 | 不適用 | 手機連結開的是另一套 `/m` 頁，沒讀 | 只有一個 720px 斷點（`gate.css:50`）；外框 `overflow: hidden`（`gate.css:39`），窄螢幕變成上下兩個各自捲動的區塊，沒在瀏覽器驗 |

現有兩套手寫渲染、沒有任何 md 函式庫（`station-ui/package.json` 只有 CodeMirror）。`lib/judgepage.js:66` mdToHtml：標題到四級（:82）、程式碼塊且 chartroom 塊換成圖（:78）、表格（:88）、單層清單（:96）、段落；沒有巢狀清單、引用塊、path:line 連結。`station-ui/src/components/Docs.tsx:36` md()：標題到六級（:59）、分隔線、程式碼塊、帶外框的表格（:75）、清單、每塊的行號錨點（:53）；連結只是 `<span>`（:33）。

### 借來的做法與收斂

先把名詞換成動詞：gate 報告是「讓人在一關結束時看懂發生了什麼並做決定」，渲染器是「把原稿變成可以掃讀的頁」。

- 借 code review 工具的 PR 頁：摘要與決定在最上面，作答區一直看得到，細節依檔案摺疊，每個檔名可點，旁邊有跳轉目錄。對應到第一刀的 ③④。
- 借醫院交班單 SBAR：每張單固定四塊、固定順序，讀的人不用找。四行白話已經是這種固定塊；延伸成每一關都照同一個順序：四行白話、要你決定、依據、報告本文、原稿。

第一刀與順序，照樣本次數排：

0. 設計階段先畫新舊並排（使用者的規則：改畫面前先給看）。
1. 一套渲染器放 lib/，由 judgepage 的 mdToHtml 抽出，補上 Docs.tsx 已有的行號錨點、表格外框、五六級標題、引用塊。server 把報告本文（去掉結尾的 gate 塊，它已經畫成題目）轉好放進 gate 資料；現行版頁把 `<pre>` 換成它，v3 的 payload 加上它。放 server 端的理由是判決頁、station 沒開時的離線頁都能用同一套，也符合 2026-11-26 判決「圖由 server 畫」。
2. 條列的一層巢狀，與 `key: value` 欄位行排成兩欄。
3. path:line 變成連結，點了開 station 的檔案檢視並定位到那一行。
4. 長報告：標題目錄、分段摺疊、作答區固定可見。
5. 寬表格橫向捲動、長行換行，並補一張手機寬度的截圖（`.fankeel/render.json:76` 的 v3-gate 只有 1440×900，survey gate 沒有 412 寬的圖）。
6. 「原稿」摺疊入口，現行版已有，v3 補上。

不做：mermaid 與 chartroom（0 次）、語法上色、圖片。

### 為什麼不是 A、不是 C

A 單獨做，使用者少了終端裡的全文，連結點過去卻是沒排版的原文或只有四行，等於更難讀。C 要推翻三份判決：2026-11-13（gate 塊是唯一原稿）、2026-10-18（範本只加 build 的 `fixes:`，其餘欄位由 station 從 md 推，且各站規則塊貼著 2400 字上限）、2026-11-05（寫的人照舊）。樣本顯示報告本文就是條列、檔名行號、欄位行、幾張表，md 夠用。

### 會撞到的在途工作

station v3 的一組計畫正在做（`docs/90-agent/plans/2026-11-27-station-v3-*.md`，`…-v3-index.md:97` 的 G 組就是關卡頁；v3 設計 `…-v3-design.md:79` 寫明關卡頁只有題目、選項、白話、依據、作答，沒有報告本文）。`docs/90-agent/plans/2026-11-28-todo-patrol-6-g-station.md:46,530` 會重拍 f-gate-survey 與 m-ask。TODO survey-8（watch，`docs/90-agent/todo/survey-8.md`）是同一個抱怨的 survey 版，已經做了 survey 的連結與頁上 TODO 清單，這次是把它推到每一站。worktree `fk/fa24b020` 還活著，沒看它改了什麼。

### 沒查到的

沒有在瀏覽器實看任何一頁。手機的 `/m` 關卡頁沒讀。現行版關卡頁除了報告區以外的區塊沒細讀，所以「現行版能不能顯示多題」沒有證據，ask human 的選項已避開這個說法。away 與 handover 的腳本沒讀。樣本只有總數，`key: value` 欄位行沒有計數。報告順序只看了一個 task 的六個檔。

相關檔案（絕對路徑）：
- F:\ymlab\fankeel\lib\stages.js
- F:\ymlab\fankeel\scripts\await.js
- F:\ymlab\fankeel\lib\render.js
- F:\ymlab\fankeel\lib\profile.js
- F:\ymlab\fankeel\hooks\gate.js
- F:\ymlab\fankeel\scripts\station.js
- F:\ymlab\fankeel\lib\gatereport.js
- F:\ymlab\fankeel\lib\station-v3-card.js
- F:\ymlab\fankeel\lib\judgepage.js
- F:\ymlab\fankeel\scripts\judge.js
- F:\ymlab\fankeel\station-ui\src\components\GatePage.tsx
- F:\ymlab\fankeel\station-ui\src\components\Docs.tsx
- F:\ymlab\fankeel\station-ui\src\v3\task\GatePage.tsx
- F:\ymlab\fankeel\station-ui\src\v3\task\gate.css
- F:\ymlab\fankeel\docs\90-agent\reference\station.md
- F:\ymlab\fankeel\docs\90-agent\todo\survey-8.md
- F:\ymlab\fankeel\.fankeel\build\task-20261127T194302\context.md

## 人類的回答

answered: 2026-11-27T20:10:09.543Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| gate 連結點下去，要開哪一版 station 的關卡頁？（station 現在有兩套頁面：打開首頁看到的「現行版」，和網址要加 /v3 才看得到的「新版」。） | 連結照舊開現行版，新版也同時裝上同一套報告排版 | 連結照舊開現行版，新版也同時裝上同一套報告排版 | 照 pick: |
| station 沒有在跑的時候，gate 前要給你什麼？（現在這種時候印的是 md 檔路徑加報告全文。） | 只印一行「station 沒開」和啟動它的指令，不印 md 檔路徑、也不印報告全文 | 只印一行「station 沒開」和啟動它的指令，不印 md 檔路徑、也不印報告全文 | 照 pick: |
decision: 照 pick:

