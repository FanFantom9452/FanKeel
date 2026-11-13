# Survey：TODO 全表盤點

> fankeel map — 2430 markdown files, 5 planned, not built, 581 retired, 668 undeclared（HEAD 83f463766）

> fankeel survey — 4185 files, matching: pkeyof, pkeyfor, dg-crumb, readprojects
> source: git
> skipped: 1 over the size cap, 1576 with no pattern for their extension
> declarations: lib/projects.js:31 `readProjects`；lib/station.js:873 `pkeyFor`；lib/station.js:896 `pkeyOf`；assets/station/diagram.css:46 `.dg-crumb`

結論先說：47 條全部看過，5 條可以這輪直接做，2 條要你決定，其餘 40 條還在等各自的條件。上一輪盤點（task-20261113T200112）才隔幾小時，所以我沒派 reader，自己逐條開了條目、它連到的程式、registry 和 git log；變動的只有三處：專案清單已做完（所以跨專案查可以動工）、一個 fk/ worktree 任務已照新順序收尾、機器上的 node 行程降到 9 個。

- do now：監控站｜清單專案的鍵；跨專案查｜一次只查一個專案；收尾｜worktree 新順序沒走過；station｜四項沒在瀏覽器看過；測試｜整套太慢，等閒時重量

entries: 47 listed, 47 in TODO

## Ready

- station-100 監控站｜清單專案的鍵：lib/station.js:896 的 `pkeyOf`、:1176 的 session 頁鍵、:1379 的隱藏判斷都還是 `root + '/' + project`，沒經過 :873 的 `pkeyFor` — do now
- why-2 跨專案查｜一次只查一個專案：它等的專案清單（record-6）已是 `state: done`，lib/projects.js:31 有 `readProjects` 可用，scripts/why.js 還沒用它 — do now
- land-16 收尾｜worktree 新順序沒走過：等的事件來了，task-20261113T134726 在 fk/3e073ad0 做完，11-14 00:03 合進 main（2d445bcb3），registry 記錄停在 land 且 `active:false`；要做的是拿它的收尾步驟對文件，一致就關 — do now
- station-96 station｜四項沒在瀏覽器看過：上一輪 verify 用 Chrome 拍到任務卡分頁正常，但兩個鑽入格在點了節點後找不到 `.dg-crumb[data-dg-go="top"]`（.fankeel/build/task-20261113T200112/verify.md:10），而 assets/station/diagram.js:219 確實會畫它，所以是點擊沒進到鑽入或 act 寫錯，要查清再拍 Esc 與 412 寬 — do now
- audit-13 audit｜被拒的刪減會重提：skills/fankeel-audit/SKILL.md 仍沒有被拒提議的紀錄，但也還沒有重提發生過的證據，條目自己標優先序低 — needs the user
- land-17 land 紀錄｜原狀存檔續跑：scripts/land.js 仍沒有逐步紀錄；你 11-14 選了「下次從 design 開始，和版號鎖的問題併成一份設計」，這輪路線沒有 design，加不加要你定 — needs the user

## Needs a decision

（沒有條目）

## Blocked

- test-19 測試｜整套太慢，等閒時重量：條件是 node.exe 個位數，`tasklist` 現在數到 9 個，orient 只有本 session 活著，所以條件成立，移到 Ready；量測時不能有 implementer 同時跑，要排在 verify 單獨跑三次 — do now
- design-16 design 模型｜等用量重置比較：規則那一半已落地（4694b7297），每週用量有沒有重置從 repo 看不到 — waiting on 每週用量重置（重蓋日期）
- audit-1 Trovara 文件｜等新機器再搬：Trovara 的 .fankeel/docs.json 仍是 phased，沒換機器 — waiting on 新機器（重蓋日期）
- build-17 knip｜未用 export 檢查關著：`npm view knip version` 仍是 6.45.1 — waiting on knip 新版（重蓋日期）
- chartroom-1 chartroom｜改動還沒補回上游：上游 Chartroom 仍停在 77bef70（10-08） — waiting on 你決定把 chartroom 獨立拉出（重蓋日期）
- foreign-1 別專案試跑｜等 RH 環境備妥：F:/ymlab/RH 沒有 .fankeel — waiting on RH 裝好並跑滿一週（重蓋日期）
- phone-qr-1 iPhone 配對｜等真機驗證才關：它等的 iPhone 配對｜真機還沒掃過 QR 那條仍在 Watch — waiting on 真機掃碼（重蓋日期）
- security-1 資安審查｜清單等另一專案定案：sec-test 仍停在 9bc8d8e（09-02） — waiting on 那份清單定案（重蓋日期）

## Watch

沒有一條超過 60 天，所以這輪不問留不留；每條都對過條件與相關檔的 git log，事件都還沒來。

- agent-2 Agent Teams｜判定暫不採用：開放條件沒出現 — keep
- audit-10 測試｜serve 重啟測試偶發紅：上次整套（b7c53e2a1）的兩個紅不是 serve — keep
- await-15 測試｜await 閘門頁偶發紅：上次整套沒紅 — keep
- away-5 auto mode 硬停｜沒實測紀錄：事件沒來 — keep
- away-6 外部事件叫醒｜五前提未成立：事件沒來 — keep
- design-18 設計走查｜缺漏留言待量：今天才建，有畫面的任務還沒完成三個 — keep
- entry-1 多平台交付｜等第二平台再定：事件沒來 — keep
- entry-4 station 圖｜gate 標記未實測：事件沒來 — keep
- explain-2 講解影片｜等發版需要時再做：事件沒來 — keep
- flaky-1 測試｜reviewcheck 偶發紅：上次整套沒紅 — keep
- flaky-3 測試｜inject 髒檔偶發紅：上次整套沒紅 — keep
- flaky-4 測試｜task-worktree 偶發紅：上次整套沒紅 — keep
- flaky-5 測試｜serve 整套下偶發紅：上次整套沒紅 — keep
- flaky-6 station｜加入測試偶發紅：上次整套沒紅 — keep
- test-1 測試｜整套偶有重跑就好的紅：上次的兩個紅都不是重跑會消失的那種 — keep
- test-8 測試｜三個失敗原因未查明：沒再出現那三種錯誤碼 — keep
- test-14 測試｜整套才紅的兩個測試偶發：上次整套沒紅 — keep
- model-3 主控 agent｜模型沒對照過：事件沒來 — keep
- notify-3 通知｜gate 開出時手機收不到：事件沒來 — keep
- pane-18 Pane｜monitor、workflow 沒列：背景清單 API 沒出現 — keep
- phone-qr-2 iPhone 配對｜真機還沒掃過 QR：事件沒來 — keep
- ponytail-1 Ponytail 借鏡｜兩項還沒收：下一個借鏡沒出現 — keep
- quota-4 額度｜站 agent 新設定待驗收：條件日 11-18 還沒到 — keep
- record-7 機器層設定｜換電腦時帶不走：事件沒來 — keep
- record-8 跨專案習慣｜記在單一專案：事件沒來 — keep
- render-2 渲染審查｜UI-TARS 還沒試成：事件沒來 — keep
- stage-agents-10 權限｜auto 模式偶爾擋下寫檔：no verdict 沒再發生 — keep
- stall-1 整機卡頓｜同步監看暫存檔：事件沒來 — keep
- station-99 跨電腦讀檔｜沒指南沒實測：事件沒來 — keep
- survey-1 survey｜只認得內建的幾種語言：事件沒來 — keep
- survey-2 survey｜graphify 還不能接：事件沒來 — keep
- tour-2 station 導覽｜已移除待重做：事件沒來 — keep
- verify-10 專案 lint｜verify 前先跑：事件沒來 — keep

## 其他

- modules: lib/station.js — touched — 監控站頁鍵要改
- modules: scripts/why.js — touched — 加跨專案旗標
- modules: bench/station-gather.js — not checked
- modules: hooks/inject.js — not checked
- modules: hooks/leave.js — not checked
- modules: lib/docsearch.js — not checked
- modules: lib/mobile.js — not touched — 手機頁不組 session 頁鍵（未開檔確認）
- modules: lib/serve.js — not checked
- modules: scripts/spend.js — not checked
- modules: scripts/station.js — not checked
- modules: scripts/task.js — not touched — start 已會對清單檢查 --project（cc7cac33d）
- modules: scripts/weekly.js — not checked
- modules: docs/01-guide/station.md — not checked
- modules: skills/fankeel-plan/SKILL.md — not checked
- modules: skills/fankeel-ask/SKILL.md — not checked
- modules: skills/fankeel-survey/SKILL.md — not touched — 只把 why.js 當指令提到
- modules: lib/docs.js — not checked
- modules: assets/station/mobile.js — not checked
- modules: docs/01-guide/development.md — touched — 收尾順序對完可能要改

planned, not built: docs/90-agent/plans/2026-11-03-patrol-a-worktree.md、docs/90-agent/plans/2026-11-03-patrol-index.md、docs/90-agent/reference/improvement-brief.md（另兩頁在 bench/ 範例裡），都和這輪條目無關
not found: 沒有未命中的詞；`pkeyOf` 只在 lib/station.js，證明 station-100 還沒做
unknown: main 上整套有一個不在 TODO 的紅測試「a held port rejects well inside 60s and names EADDRINUSE」，上一輪 build 和 waiter 任務都碰過，判為環境問題但沒在乾淨機器驗過；每週用量重置與否 repo 看不到
skipped: 1576 個沒有宣告樣式的檔（json、html、授權檔）和 1 個超過大小上限的檔沒掃；這輪的證據都是直接開檔，所以不影響結論
users: docs/02-architecture/users.md — 這輪不改畫面流程，沒有拿它重新對程式
considerations: stops=none; away=n; neighbours=none
class: architectural — 盤點固定走 survey,plan,build,verify,land；跨專案查要碰登記簿清單這個共用介面，所以不往下調
route: unchanged

reads:
.fankeel/build/task-20261113T220349/context.md — 這輪記下的事實和行號
lib/station.js — 監控站頁鍵三處（873、896、1176、1379）
lib/projects.js — 專案清單的讀法，跨專案查要用
.fankeel/build/task-20261113T200112/verify.md — 上次鑽入格失敗的那一步
docs/90-agent/todo/test-19.md — 量整套的條件和要量的數字

```json gate
{
  "plain": {
    "done": "我把 TODO 的 47 條逐條對過程式、registry 和 git log，這輪沒有派 reader。",
    "result": "5 條可以這輪直接做，2 條要你決定，其餘 40 條還在等條件，Blocked 裡沒成立的 7 條會重蓋今天日期。",
    "decide": "你要決定這輪做哪些，以及被拒刪減紀錄和 land 逐步紀錄兩條怎麼處理。",
    "risk": "整套量速要機器閒著才準，因為 build 期間會有 implementer 在跑；main 上還有一個不在 TODO 的 port 紅測試沒查。"
  },
  "questions": [
    {
      "question": "Survey -> Plan | fankeel : TODO 全表盤點，這輪要做哪些條目？",
      "header": "Survey→Plan",
      "options": [
        {
          "label": "Go to Plan (Recommended)",
          "description": "五條 do now 全部進 plan：監控站頁鍵、跨專案查、worktree 收尾對文件、鑽入格查修再拍、整套量速（排在 verify 單獨跑三次，約多 40 分鐘）。"
        },
        {
          "label": "Stay in Survey",
          "description": "留在這一步改清單或某條的判斷，例如要我先查 main 上那個 port 紅測試要不要開成新條目。"
        },
        {
          "label": "不量整套速度",
          "description": "其餘四條進 plan，整套量速留在 Blocked 重蓋日期，等你確定機器整段空著再量，這輪少約 40 分鐘。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，盤點結果留在檔案裡，之後從 Survey 的 gate 接著回答。"
        }
      ],
      "multiSelect": false
    },
    {
      "question": "audit｜被拒的刪減會重提 那條要怎麼處理？目前沒有重提發生過的證據。",
      "header": "被拒刪減",
      "options": [
        {
          "label": "關掉等再發生 (Recommended)",
          "description": "沒有證據顯示 audit 真的重提過同一條，先關掉，真的重提時再開。"
        },
        {
          "label": "這輪一起做",
          "description": "加一份被拒提議的紀錄檔，audit 先讀它再提案，並加測試；這輪多一組小工作。"
        },
        {
          "label": "維持 Ready",
          "description": "什麼都不動，下次盤點再問。"
        }
      ],
      "multiSelect": false
    },
    {
      "question": "land 紀錄｜原狀存檔續跑 那條你上次選了先設計，這輪要怎麼處理？",
      "header": "land 紀錄",
      "options": [
        {
          "label": "另開單獨任務 (Recommended)",
          "description": "它要和版號鎖併成一份設計，範圍大，另開一個從 design 開始的任務，不拖慢這輪。"
        },
        {
          "label": "這輪加 design",
          "description": "路線加上 design，這輪一起設計並實作逐步紀錄，這輪會明顯變長。"
        },
        {
          "label": "維持 Ready",
          "description": "什麼都不動，下次盤點再問。"
        }
      ],
      "multiSelect": false
    }
  ],
  "next": "Survey gate：選這輪要做的 TODO 條目，並決定被拒刪減紀錄和 land 逐步紀錄兩條"
}
```
