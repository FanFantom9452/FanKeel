- do now：多題一次收進 /fankeel-ask；巡檢記住上次找到什麼；build review 補兩項檢查；濃縮保留使用者糾正；規則文字段落級去重；design-2 的 F1 F2 改成 TODO 分頁；說明一次研究很多題的指南段；評測問哪裡難用；外部模型傳輸加逾時；外部模型開關 foreign.*；週額度快滿派工前提醒；連線被改道檢查；guard 擋 find 全碟掃描；判決 HTML 頁把全文收起來；land 收掉自己開的程序；發版檢查認得 chore: release；Pane TODO 其餘畫面；截圖可以放大局部；回顧證據引句核對；stall 報告列孤兒程序；Shell.tsx 大字溢出；station 新 bundle 重拍；盤點五頁面 render 到 ship；tune done 巢狀請求回滾；遠端桌面卡頓那筆關檔；檔案頁語法色那筆關檔；gate 開出時手機收不到；禁用寫法表自己先開 task 層；Pane 遠端 chip 沒反應；Pane TODO survey 開著卻空白

結論：你問「gate 開著，TODO 分頁為什麼沒東西」，那是 Pane 的 bug。我查到了原因，記成新待辦 pane-34，放進這一輪做。原因是 hooks/pane.ts:834 在 survey 站只有看到 survey-pending.json 才畫清單，而 hooks/gate.js:147-166 只在 gate.station 設成秒數時才寫這個檔。這個專案的 gate.station 是 off（lib/profile.js:55），所以 gate 在終端機問的時候，TODO 分頁一律空白。你另外三題的答案我都收進清單了：手機用 /m 頁輪詢加聲音，禁用寫法表先做 task 層，遠端 chip 被拒時顯示原因幾秒。現在 30 筆這一輪可以做（其中 2 筆只是關檔），2 筆要你親手做，14 筆在等別的事，30 筆觀察項照留。路線含 design。

> fankeel map — 3451 markdown files, 44 planned, not built, 876 retired, 1149 undeclared（HEAD 624f1e3b8）

> fankeel survey — 4406 files, matching: todo, patrol
> source: git
> skipped: 3 over the size cap, 1584 with no pattern for their extension

8 個 `fankeel:fankeel-reader`（sonnet）各查一組條目，一次扇出跑完。我抽開了 10 個引用的 path:line，內容都和 reader 說的一致。扇出前後 `git status` 一樣，reader 沒有寫入任何檔案。pane-34 是我自己讀 hooks/pane.ts:834、hooks/gate.js:147-166 查到的，由 `fankeel:fankeel-todo-writer`（sonnet）記成待辦。

entries: 76 listed, 76 in TODO（多的一筆是這次新記的 pane-34）

## Ready

- ask-4 ask 截圖事後查不回 — 查了 lib/profile.js:47、scripts/judge.js:197：`judge.images` 和三種模式都已做好，只剩用真截圖跑一次三種模式 — waiting on 一次真截圖驗證
- ask-5 ask 一次只收一題 — 查了 skills/fankeel-ask/SKILL.md:36：規則仍寫一次一題，多題收件沒做；使用者已選調度台做法 — do now（先設計）
- ask-6 一批判決沒有對照頁 — 查了 lib/judgepage.js:294-306：頁面一次只畫一份判決 — waiting on ask-5 落地
- audit-15 巡檢不記上次找到什麼 — 查了 skills/fankeel-audit/SKILL.md:53-57：audit.json 只記日期 — do now
- build-22 build review 漏兩項檢查 — grep 過 build skill 與 reviewer：兩項檢查都沒寫 — do now（補句子和釘住它的測試）
- compact-9 濃縮不保留使用者糾正 — 查了 hooks/compact.ts:48-57：保留清單沒有糾正這一行 — do now（先量）
- dedup-1 規則文字去重只比整份記憶檔 — 查了 scripts/memory-check.js:67-81：只比整份檔 — do now
- design-20 F1 F2 寫錯分頁 — 查了 docs/90-agent/records/task-20261125T080438/design-2.md:29-30：仍寫「切到 tasks 分頁」 — do now
- docs-23 一次研究很多題沒有說明 — grep 過 docs/01-guide：沒有這一段 — do now
- eval-4 評測不問哪裡難用 — 查了 lib/eval.js:134-141：評分只回 pass 和 detail — do now
- foreign-model-1 外部模型傳輸沒有逾時 — 查了 scripts/security-local.js:60：post() 沒有逾時 — do now（2、3 都要用它）
- foreign-model-2 外部模型開關還沒有 — 查了 lib/profile.js:110：沒有 foreign.* 鍵 — do now
- foreign-model-3 外部模型量測只認 Claude — 查了 lib/bench.js:537：arm 只認 Claude — waiting on foreign-model-1、foreign-model-2 和這台裝好 ollama
- foreign-model-6 週額度快滿派工前沒提醒 — 查了 hooks/dispatch-gate.js:166：沒有讀額度 — do now
- foreign-model-7 連線被改道沒有檢查 — 查了 scripts/task.js:2339：沒有查 ANTHROPIC_BASE_URL — do now
- guard-20 find -name 放行全碟 — 查了 lib/guard.js:1223：帶 -name 就算有範圍而放行 — do now
- judge-9 判決 HTML 頁打開看不懂 — 查了 lib/judgepage.js:294-306：全文直接攤開，沒有收起來 — do now
- land-21 land 自己開的程序沒收 — 查了 scripts/land.js:59-75：只收 node.exe 且只比路徑 — do now（先設計 PID 清單做法）
- land-22 發版檢查漏認 release — 查了 scripts/version.js:103：只認 `chore: x.y.z` — do now
- notify-3 gate 開出時手機收不到 — 查了 scripts/station.js:113：沒有推播；送達的路你選了 /m 頁輪詢加聲音 — do now（/m 頁輪詢加聲音）
- pane-21 Pane Desktop 實機沒點過 — 查了 docs/90-agent/todo/pane-21.md:15：第 5 項要人在 Desktop 上親手點 — needs the user（親手點一次）
- pane-33 Pane TODO 其餘畫面沒畫 — 查了 .fankeel/render.json:30：沒有 states — do now
- pane-34 Pane TODO survey 開著卻空白 — 查了 hooks/pane.ts:834 和 hooks/gate.js:147-166：gate.station 為 off 時沒有 pending 檔，TODO 分頁就不畫 — do now
- render-12 截圖不能放大局部 — 查了 scripts/render.js:255-259：只拍整頁 — do now
- retro-3 回顧證據引句沒人核對 — 查了 scripts/cite-check.js:7-43：不查 turn 引句 — do now
- stall-3 stall 報告漏看孤兒程序 — 查了 lib/stall.js:26、:92：沒有孤兒程序段 — do now
- station-117 Shell.tsx 大字溢出 — 查了 station-ui/src/components/Shell.tsx:130：固定高度又不換行 — do now
- station-ui-10 手機 /m 離開列 305 寬破版 — 查了 station-ui/src/components/Mobile.css:61：修正已在 — waiting on 盤點五頁面的重拍
- station-ui-12 station 新 bundle 沒重拍 — 查了 git log e780470f5、d2a8f95b8：和盤點五頁面是同一次重拍 — do now（併入盤點五頁面）
- station-ui-21 k-ready 計畫第三項沒做 — 查了 agents/fankeel-brain.md:134、docs/02-architecture/users.md:11：只剩在 Desktop 按遠端 chip — needs the user（親手按一次）
- station-ui-24 盤點五頁面 render 沒到 ship — 查了 d2a8f95b8、dbe4b61ca：修正已落地，沒有 ship 紀錄 — do now
- survey-8 盤點 gate 只給 md 無頁 — 查了 lib/stages.js:896：連結規則已在 — waiting on 盤點五頁面 ship 和一次真 survey
- tune-11 tune done 巢狀請求整頁回滾 — 查了 scripts/tune.js:499-518：只比一個請求的快照 — do now
- verify-11 禁用寫法表自己先開 task 層 — 查了 .fankeel/suite.json：沒有 task 層；你選先做 task 層 — do now（先做 task 層，放 writeSession( 和 renameSync(）

## Needs a decision

- land-23 任務卡格式、架構圖、分層 — 查了 scripts/land.js:290-298：你已經定了做法，要等看板任務 — waiting on task-20261125T045906 落地
- pane-30 Pane 遠端 chip 沒反應 — 查了 hooks/pane.ts:1044：被拒時只寫紀錄；你選顯示原因幾秒 — do now（顯示原因幾秒）
- stall-2 遠端桌面卡頓三因待處理 — 查了 docs/90-agent/todo/stall-2.md 最後一筆：元凶是孤兒 find，已經處理 — do now（關檔）
- station-ui-17 檔案頁語法色深色看不清 — 查了 station-ui/src/components/FileViewer.tsx:60-80 和 8fdcc775d：深淺兩套色已做 — do now（關檔）

## Blocked

- audit-1 Trovara 文件等新機器 — 查了條目和 git：還沒換機器 — waiting on 換新機器（改記今天）
- build-17 knip 未用 export 檢查關著 — 本機沒裝 knip，網路沒查 — waiting on knip 認得 CJS namespace（改記今天）
- cache-2 閒置 agent 等重量 — 查了 b0efa8a07、lib/children.js:58：改版已在，沒有重量紀錄 — waiting on 一次 --rewrites 重量
- cache-3 stage 等子逐個喚醒 — 和上一筆是同一次重量 — waiting on 同一次 --rewrites 重量
- chartroom-1 改動還沒補回上游 — 上游 HEAD 仍是 77bef70 — waiting on 你決定要不要把 chartroom 拉出去（改記今天）
- foreign-1 Trovara 試跑中 — 量具 d6310a807 已在，期限 11-26 — waiting on 2026-11-26
- station-103 等版面重新設計 — 手機版已 merge，沒有三步實測紀錄 — waiting on 你在手機上做三步實測（改記今天）
- test-19 整套太慢等閒時重量 — 現在有 8 個 node.exe，可是其中有這輪的 reader，build 一開也會滿 — waiting on 真正閒置時（改記今天）

## Watch

沒有一筆滿六十天，所以這次不問要不要留。
- audit-10 — keep
- await-15 — keep
- away-5 — keep
- away-14 — keep
- design-18 — keep
- entry-1 — keep
- entry-4 — keep
- explain-2 — keep
- flaky-1 — keep
- flaky-3 — keep
- flaky-4 — keep
- flaky-5 — keep
- flaky-6 — keep
- foreign-model-4 — keep
- foreign-model-5 — keep
- model-3 — keep
- pane-18 — keep
- ponytail-1 — keep
- record-7 — keep
- record-8 — keep
- render-2 — keep
- stage-agents-10 — keep
- stall-1 — keep
- station-99 — keep
- survey-1 — keep
- survey-2 — keep
- test-1 — keep
- test-8 — keep
- test-14 — keep
- tour-2 — keep

- modules: 47 個鄰居（scripts/upgrade.js、skills/fankeel-land/SKILL.md、hooks/guard.js、hooks/gate.js、lib/render.js 等）— not checked — 30 筆分散在很多檔案，plan 每個任務要自己列它的鄰居

planned, not built: 44 頁 design-intent，這次沒有逐頁對照
not found: none
unknown: compact.ts:143 的 instructions 是補在內建提示後面還是取代它；28888 現場狀態；Desktop chip 被拒時的實際提示文字
skipped: 1584 個沒有宣告樣式的檔和 3 個太大的檔，scanner 都沒有打開；這次是逐筆讀條目，不靠 scanner 的命中
users: docs/02-architecture/users.md（這次沒有重核，本輪不改角色）
scale: none — 盤點不畫新畫面
considerations: stops=none; away=n; neighbours=47 個，見上
branch: main
class: architectural — 30 筆裡有新的流程（ask 一次收多題、外部模型開關），而且碰到很多別處依賴的介面
route: 6 stages: survey → design → plan → build → verify → land

reads:
docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md — 判決 108：judge.images 設定鍵，ask 截圖那筆照它驗
docs/90-agent/judgements/2026-11-23-ask-image-retention.md — 判決 107：被 108 取代的原判，看圖怎麼抽
docs/90-agent/judgements/2026-11-25-orca-parallel-agents.md — ask 一次收多題的調度台做法
docs/90-agent/judgements/2026-11-25-model-relay-adopt-risk.md — 判決 113：週額度提醒與連線改道檢查的出處
docs/90-agent/judgements/2026-11-25-other-model-experiment.md — 判決 114：foreign.mode 開關與傳輸腳本
docs/90-agent/judgements/2026-11-25-other-cli-subscription.md — 判決 115：改走 Codex CLI 子行程，拿掉另一個 Claude 帳號
docs/90-agent/judgements/2026-11-25-claude-cookbook-borrow.md — 五筆借鏡（濃縮、回顧、截圖、評測、巡檢）的出處
docs/90-agent/judgements/2026-11-25-semantic-dedup-rules.md — 規則文字去重做到多大

```json gate
{
  "plain": {
    "done": "我查出 TODO 分頁空白的原因，記成新待辦「Pane TODO survey 開著卻空白」，並把你選的三個答案放進清單。",
    "result": "30 筆這一輪可以做，2 筆要你親手做，14 筆在等別的事，30 筆照留。",
    "decide": "你要決定這 30 筆是不是都進設計，或是先只修 TODO 分頁空白。",
    "risk": "這一輪筆數多，所以 plan 會拆很多組；拍 28888 現場要你同意；分支是 main。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : TODO 全表盤點，30 筆「do now」都進設計嗎？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Design (Recommended)", "description": "30 筆全進設計，「Pane TODO survey 開著卻空白」也在裡面。design 先定 ask 一次收多題和 land 收程序，plan 再分組。" },
        { "label": "Stay in Survey", "description": "留在 survey。你可以說要拿掉哪幾筆，或改哪一筆的處置，我照你說的重寫清單。" },
        { "label": "先只修 TODO 分頁", "description": "這一輪只做「Pane TODO survey 開著卻空白」，讓下一個 survey gate 的 TODO 分頁有清單；其餘 29 筆等下一輪盤點。" },
        { "label": "暫停", "description": "先停在這裡，清單留在 survey.md，下次回來從這裡接。" }
      ]
    }
  ],
  "next": "回來時看 survey.md 的 do now 清單，選要不要進 design"
}
```
