# Survey：TODO 全表盤點

> fankeel map — 2403 markdown files, 5 planned, not built, 571 retired, 658 undeclared（HEAD dee65fa3d）

> fankeel survey — 4140 files, matching: iscomposing, supersedes, planned at, seen.js, projects.json, cite-check, agentspend
> source: git
> skipped: 1 over the size cap, 1552 with no pattern for their extension
> declarations: hooks/pane-agents.ts:143 `export function agentSpend`；其餘只命中 lib/rcseen.js（名字相近，與本次無關）

結論先說：57 條全看過，11 條可以這一輪直接做，5 條要你決定，其餘 41 條還在等各自的條件。五個 sonnet 的 `fankeel-reader` 分組讀過條目和它連到的程式；我自己再開過 agents/fankeel-reviewer.md:146、scripts/ledger.js:855、三個 Enter 處理檔的 grep、gate-first-try-rate.md:12 和 `sessions.js --intercepts` 的輸出，跟 reader 說的一致。

- do now：工作區模式｜沒寫成一種選擇；判決修正｜留記號；計畫｜缺版本章；reader 引用｜逐字核對；專案清單｜沒有宣告的路徑地圖；主控花費｜沒逐模型列出；安全 lens｜沒交代看了什麼；Enter 選字防護｜三處缺；看過的外部來源｜索引未做；waiter 測試｜缺三項；gate 首次通過率｜等上線量

entries: 57 listed, 57 in TODO

## Ready

- audit-13 audit｜被拒的刪減會重提：skills/fankeel-audit/SKILL.md 沒有記錄被拒提案的地方，但也還沒看到重提發生過，所以要你選做或關 — needs the user
- docs-17 工作區模式｜沒寫成一種選擇：lib/registry.js:70-85 與 docs/01-guide/concepts.md:81 只講專案內的 registry，`task.js start` 也不提示上層 registry — do now
- judge-8 判決修正｜留記號：scripts/why.js:160-170 只按日期排，judge.js 沒有 `--supersedes` — do now
- land-16 收尾｜worktree 新順序沒走過：文件已修（1681daf29）且有 tests/worktree-land-order.test.js，只差一次真的 fk/ worktree 收尾 — waiting on 下一個從 fk/<id8> worktree 收尾的任務
- land-17 land 紀錄｜原狀存檔續跑：scripts/land.js:85-100 沒有逐步紀錄，條目自己說要先併同鎖的問題再設計 — needs the user
- plan-4 計畫｜缺版本章：skills/fankeel-plan/SKILL.md 沒有 `Planned at`，scripts/ledger.js:855 的 lint 只查 `## Risks` — do now
- reader-1 reader 引用｜逐字核對：agents/fankeel-reader.md 沒有逐字核對的要求，lib/refs.js:30 的 `resolveRef` 可以重用 — do now
- record-6 專案清單｜沒有宣告的路徑地圖：lib/docs.js:322-333 把專案外的絕對路徑丟掉，沒有任何專案清單檔 — do now
- spend-7 主控花費｜沒逐模型列出：hooks/pane-status.ts 只有 agent 列，hooks/pane-agents.ts:143 的 `agentSpend` 可重用 — do now
- stage-agents-19 安全 lens｜沒交代看了什麼：agents/fankeel-reviewer.md:146 仍允許只回一個 `none` — do now
- station-96 station｜四項沒在瀏覽器看過：.fankeel/render.json:47 有格子但沒截圖，verify 會跳過 @slow — needs the user
- station-98 Enter 選字防護｜三處缺：只有 assets/station/board-edit.js:720 有防護，station.js、days-page.js、assets/tune/overlay.js 的 Enter 都沒有 — do now
- survey-7 看過的外部來源｜索引未做：lib/seen.js、scripts/seen.js 都不存在，整件沒做 — do now
- wait-1 waiter 測試｜缺三項：tests/wait.test.js:133 沒有 `is gone` 的情況，tests/task-waiters.test.js:42 的 waitingFor 是手寫的 — do now
- why-2 跨專案查｜一次只查一個專案：scripts/why.js 只查目前目錄，要靠專案清單的那份清單 — waiting on 專案清單｜沒有宣告的路徑地圖 先做完

## Needs a decision

- design-17 設計階段與Mockup｜待討論：條目 2026-11-13 的紀錄已經選定四步驟（流程表、三個點走查、plan lint、並行畫圖），只差開實作任務並關掉條目 — needs the user

## Blocked

- audit-1 Trovara 文件｜等新機器再搬：Trovara/.fankeel/docs.json:2 仍是 phased，還沒換機器 — waiting on 新機器（重蓋日期）
- build-17 knip｜未用 export 檢查關著：`npm view knip version` 仍是 6.45.1，就是上次試過的版本 — waiting on knip 新版（重蓋日期）
- chartroom-1 chartroom｜改動還沒補回上游：Chartroom 最新 commit 仍是 77bef70（10-08） — waiting on 你把 chartroom 獨立拉出（重蓋日期）
- design-16 design 模型｜等用量重置比較：skills/fankeel-design/SKILL.md 的規則看來已改完，但用量有沒有重置從 repo 看不到 — needs the user
- foreign-1 別專案試跑｜等 RH 環境備妥：F:/ymlab/RH 沒有 .fankeel — waiting on RH 裝好再跑一週（重蓋日期）
- phone-qr-1 iPhone 配對｜等真機驗證才關：iPhone 配對｜真機還沒掃過 QR 那條仍無驗證紀錄 — waiting on 真機掃碼（重蓋日期）
- security-1 資安審查｜清單等另一專案定案：sec-test 最新 commit 仍是 9bc8d8e（09-02） — waiting on 那份清單定案（重蓋日期）
- test-19 測試｜整套太慢，等閒時重量：目前 11 個 node.exe，不是個位數 — waiting on 機器閒下來（重蓋日期）

## Watch

- gate-first-try-rate gate 首次通過率｜等上線量：`sessions.js --intercepts --since 2026-11-13` 印出 30 個 gate、22 個一次過，低於 24 的門檻；條目說先手對那幾筆被退的再決定開修正條目，這件事 agent 能做 — do now
- agent-2 Agent Teams｜判定暫不採用：開放條件沒出現 — keep
- audit-10 測試｜serve 重啟測試偶發紅：02c71c72d（11-11）可能已修，再觀察 — keep
- await-15 測試｜await 閘門頁偶發紅：tests/await.test.js 沒有修正型 commit — keep
- away-5 auto mode 硬停｜沒實測紀錄：事件沒來 — keep
- away-6 外部事件叫醒｜五前提未成立：事件沒來 — keep
- entry-1 多平台交付｜等第二平台再定：事件沒來 — keep
- entry-4 station 圖｜gate 標記未實測：11-12 計畫在某次 verify 標記，結果沒寫回 — keep
- explain-2 講解影片｜等發版需要時再做：事件沒來 — keep
- flaky-1 測試｜reviewcheck 偶發紅：測試檔最新 12f85d66a（10-16） — keep
- flaky-3 測試｜inject 髒檔偶發紅：測試檔最新 25bfbc625（11-05） — keep
- flaky-4 測試｜task-worktree 偶發紅：測試檔最新 9b7ae79d5（11-11） — keep
- flaky-5 測試｜serve 整套下偶發紅：712e8d0ac 與 02c71c72d 兩次時序修正，可能已修 — keep
- flaky-6 station｜加入測試偶發紅：測試檔最新 a1c23d330（10-22） — keep
- test-1 測試｜整套偶有重跑就好的紅：測試檔最新 e8971b21f（10-21） — keep
- model-3 主控 agent｜模型沒對照過：事件沒來 — keep
- notify-3 通知｜gate 開出時手機收不到：事件沒來 — keep
- pane-18 Pane｜monitor、workflow 沒列：hooks/ 與 lib/ 沒用到背景清單 API — keep
- phone-qr-2 iPhone 配對｜真機還沒掃過 QR：事件沒來 — keep
- ponytail-1 Ponytail 借鏡｜兩項還沒收：兩項已落地（5728c7a6、bf34b68d），下一個借鏡還沒出現 — keep
- quota-4 額度｜站 agent 新設定待驗收：條件日 11-18 還沒到 — keep
- record-7 機器層設定｜換電腦時帶不走：昨天才建，事件沒來 — keep
- record-8 跨專案習慣｜記在單一專案：昨天才建，事件沒來 — keep
- render-2 渲染審查｜UI-TARS 還沒試成：事件沒來 — keep
- stage-agents-10 權限｜auto 模式偶爾擋下寫檔：11-02 說 2.1.316 重跑不再發生就關，還沒重跑 — keep
- stall-1 整機卡頓｜同步監看暫存檔：事件沒來 — keep
- station-99 跨電腦讀檔｜沒指南沒實測：昨天才建，事件沒來 — keep
- survey-1 survey｜只認得內建的幾種語言：事件沒來 — keep
- survey-2 survey｜graphify 還不能接：事件沒來 — keep
- test-8 測試｜三個失敗原因未查明：事件沒來 — keep
- test-14 測試｜整套才紅的兩個測試偶發：測試檔最新 286c7899b（10-27） — keep
- tour-2 station 導覽｜已移除待重做：事件沒來 — keep
- verify-10 專案 lint｜verify 前先跑：事件沒來 — keep

## 其他

- modules: scripts/record.js — not checked
- modules: skills/fankeel-ask/SKILL.md — touched — 看過的外部來源｜索引未做 要加一條規則
- modules: skills/fankeel-survey/SKILL.md — not touched — 只把 why.js 當指令提到
- modules: agents/fankeel-brain.md — not checked
- modules: agents/fankeel-implementer.md — not checked
- modules: agents/fankeel-planner.md — not checked
- modules: skills/fankeel-build/SKILL.md — not checked
- modules: skills/fankeel-plan/SKILL.md — touched — 計畫｜缺版本章 改計畫表頭
- modules: skills/fankeel-verify/SKILL.md — touched — 安全 lens｜沒交代看了什麼 要加指引
- modules: agents/fankeel-judge.md — not checked
- modules: docs/01-guide/design.md — not checked
- modules: docs/01-guide/development.md — not checked
- modules: docs/01-guide/getting-started.md — not checked
- modules: docs/01-guide/profile.md — not checked
- modules: docs/01-guide/scanners.md — not checked
- modules: docs/01-guide/station.md — not checked
- modules: docs/01-guide/tailscale-setup.md — not checked
- modules: docs/01-guide/troubleshooting.md — not checked
- modules: docs/01-guide/what-runs.md — not checked
- modules: skills/fankeel-init/SKILL.md — not checked
- modules: +28 more — not checked

planned, not built: docs/90-agent/plans/2026-11-03-patrol-a-worktree.md、docs/90-agent/plans/2026-11-03-patrol-index.md、docs/90-agent/reference/improvement-brief.md（另兩頁在 bench/ 範例裡）
not found: `Planned at`、`supersedes`、`isComposing`（三個 station 檔）、`seen.js`、`projects.json`、`cite-check` 都沒命中，正好證明那幾條還沒做
unknown: 專案清單的檔名與格式條目沒定，plan 要先定；主控花費要的 effort 有沒有被記錄，reader 沒查到
skipped: 1552 個沒有宣告樣式的檔（json、html、授權檔等）與 1 個超過大小上限的檔沒掃；這輪的證據都靠 reader 直接開檔，所以不影響結論
users: docs/02-architecture/users.md — 這輪盤點沒改任何畫面，沒有拿它重新對程式
considerations: stops=none; away=n; neighbours=none
class: architectural — 路線是盤點固定的 survey,plan,build,verify,land；裡面有跨專案清單和新的索引這類新子系統，所以不往下調
route: unchanged

reads:
.fankeel/build/task-20261113T200112/context.md — 這輪記下的每條事實和行號
docs/90-agent/todo/record-6.md — 最大的一條，格式要 plan 先定
docs/90-agent/todo/survey-7.md — 第二大，可能要拆
docs/90-agent/todo/spend-7.md — 分兩段做
docs/90-agent/todo/gate-first-try-rate.md — 先手對被退的那幾筆

```json gate
{
  "plain": {
    "done": "我派五個 reader 把 TODO 的 57 條全部對過程式與 git 紀錄，再自己抽查五處。",
    "result": "11 條可以這輪直接做，5 條要你決定，其餘 41 條還在等條件，Blocked 的八條都會重蓋今天日期。",
    "decide": "你要決定這輪做哪些，以及設計階段、land 紀錄、station 瀏覽器檢查三條怎麼處理。",
    "risk": "Watch 裡的偶發紅只看了 git 紀錄沒重跑測試，所以有幾條可能其實已修好。"
  },
  "questions": [
    {
      "header": "Survey→Plan",
      "question": "Survey -> Plan | fankeel : TODO 全表盤點，這輪要做哪些條目？",
      "options": [
        { "label": "Go to Plan (Recommended)", "description": "報告列的 11 條 do now 全部進 plan；專案清單與外部來源索引較大，plan 可能拆成幾組。" },
        { "label": "Stay in Survey", "description": "留在這一步改清單或某條的判斷，例如要我重跑偶發紅的測試再決定要不要關。" },
        { "label": "只做小的八條", "description": "先不做專案清單、外部來源索引、主控花費這三條大的，其餘八條進 plan；三條大的留在 Ready 等下一輪。" },
        { "label": "暫停", "description": "先停在這裡，盤點結果留在檔案裡，之後從 Survey 的 gate 接著回答。" }
      ]
    },
    {
      "header": "設計階段",
      "question": "設計階段與Mockup 那條已在 11-13 選定四步驟，要怎麼處理？",
      "options": [
        { "label": "另開實作任務 (Recommended)", "description": "條目標成已決定並關掉，另開一個任務做四步驟（流程表、走查、plan lint、並行畫圖）；skill 大小上限只剩很少空間，那個任務要一起調。" },
        { "label": "併進這一輪", "description": "把它加進這次的 plan 一起做，這輪會明顯變大。" },
        { "label": "維持待決", "description": "什麼都不動，下次盤點再問。" }
      ]
    },
    {
      "header": "land 紀錄",
      "question": "land 紀錄｜原狀存檔續跑 那條要怎麼做？",
      "options": [
        { "label": "先開設計任務 (Recommended)", "description": "照條目自己的說法，和平行 session 的鎖問題併在一起先設計，再實作逐步紀錄。" },
        { "label": "只做可重跑", "description": "不做逐步紀錄，只讓版本號和紀錄寫入在重跑時不會重複，範圍小。" },
        { "label": "關掉等再發生", "description": "目前沒有新的中斷事件，關掉這條，真的再發生才重開。" }
      ]
    },
    {
      "header": "瀏覽器檢查",
      "question": "station｜四項沒在瀏覽器看過 那條要怎麼驗？",
      "options": [
        { "label": "agent 截圖你確認 (Recommended)", "description": "這輪 verify 用 Chrome 跑 render.js 把四格截圖，你只看圖簽收。" },
        { "label": "你自己開瀏覽器看", "description": "你在瀏覽器手動操作那四項，結果回報後關條目。" },
        { "label": "只靠測試就關", "description": "接受現有測試，不再看畫面，直接關掉。" }
      ]
    }
  ],
  "next": "盤點完成：11 條可做、5 條待你決定；回來從 Survey 的 gate 選這輪範圍即可接著走。"
}
```
