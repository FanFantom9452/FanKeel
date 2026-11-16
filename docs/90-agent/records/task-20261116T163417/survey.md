# Survey：TODO 全表盤點

> fankeel map — 2722 markdown files, 10 planned, not built, 634 retired, 850 undeclared（HEAD 6058b3478）

> fankeel survey — 4288 files, matching: dirfor, max_later_len, newestplan, retitle
> source: git
> skipped: 1 over the size cap, 1576 with no pattern for their extension
> declarations: lib/handoff.js:44 dirFor；lib/registry.js:46 MAX_LATER_LEN = 120；lib/render.js:633 newestPlan；lib/title.js:215 retitle

結論先說：這次做 18 條，路線含 design。你更正了範圍：station 是把舊的 vanilla 頁（assets/station/）整套搬到 React 版（station-ui/，React 19.3.1 加 vite），每一頁做到功能對等，不是只補幾頁；Pane 與 Band 則是先定義各自的角色，也就是哪個管什麼資訊，再談版面。這兩件在 design 處理：先列出舊頁的全部功能與 React 版缺的部分，再寫出 Pane 與 Band 的角色定義給你確認。land 的留分支選擇照你選的用腳本把關，所以那條也改成 do now。

站 agent 的模型改成每站一個 profile 鍵；鉤子不讀 profile 那條關掉，對照表另開一條小 TODO。其餘 13 條是小修，直接在 plan 排。

- do now：報告｜交棒代答寫成使用者答；第二個 await｜被拒仍重開；guard｜核准刪除仍被擋；build 目錄｜同秒撞名；收工清單｜筆記在stash@{截斷；station v2｜全套功能還沒移植；todo-check｜多repo找不到也過；托盤｜不能拖也不會 @元素；await｜已交回仍逾時叫醒；build 檔名｜平行計畫互蓋；title 鉤子｜派工送兩次；TODO 說明｜裸路徑紅整套；測試｜整套太慢，等閒時重量；額度｜站 agent 新設定待驗收；Pane 版面｜角色重分與收合；stage agent｜模型不能設；profile｜hook不讀profile；land｜站agent沒跑land stay

entries: 65 listed, 65 in TODO

## Ready

- answered-by-1 報告｜交棒代答寫成使用者答 — 查 hooks/gate.js、lib/stages.js，`answeredBy` 出現 0 次 — do now
- await-25 第二個 await｜被拒仍重開 — hooks/guard.js:208 仍是同一句 `already awaiting` 拒絕 — do now
- guard-delete-1 guard｜核准刪除仍被擋 — 11-10 以來沒有相關修正；cd 相對路徑漏判要先重現 — do now
- handoff-4 build 目錄｜同秒撞名 — lib/handoff.js:46 目錄名只取到秒 — do now
- later-trunc-1 收工清單｜筆記在stash@{截斷 — lib/registry.js:46 與 :1084，筆記被 `MAX_LATER_LEN = 120` 截斷，多半不是大括號的問題（推論，未實跑）— do now
- pane-21 Pane｜Desktop 實機沒點過 — 要真人在 Desktop 點六個分頁；Pane 這次會重排，所以等新版做完再點 — needs the user
- prose-1 報告寫法｜白話版待並排比較 — 要使用者看並排頁選一邊 — needs the user
- station-101 station v2｜全套功能還沒移植 — station-ui/src/components/Home.tsx:92 仍連舊的 `/#/s/`；你要舊頁整套搬到 React，design 先盤功能清單 — do now
- todo-check-root-1 todo-check｜多repo找不到也過 — lib/todo.js:617 沒有 TODO.md 就當成沒有 TODO — do now
- tune-10 托盤｜不能拖也不會 @元素 — assets/tune/overlay.js 找不到拖曳或 @ 的程式；完成後由 agent 開真瀏覽器檢查 — do now

## Needs a decision

- archive-plan-1 計畫歸檔｜有延後步驟沒例外 — lib/stages.js:418 歸檔規則沒有延後步驟的例外 — needs the user
- await-26 await｜已交回仍逾時叫醒 — scripts/await.js:306 只把逾時改說 stale（abb16b4e8，10-21），這條是 11-16 才記下的，等待者沒被丟掉；條目寫明要做成什麼，是 bug — do now
- build-19 build 檔名｜平行計畫互蓋 — lib/render.js:758 commit 檔名取 `newestPlan` 而不是點名的那份計畫 — do now
- cache-1 閒置 agent｜續派重寫快取 — 續派前沒有閒置時間的檢查 — needs the user
- down-land-1 收工｜沒整合紀錄也放行 — scripts/task.js:1502 `cmdDown` 只看等待者，不看 land 紀錄；與 land 那題同源，等那題定案 — needs the user
- entry-6 任務交件聯鎖｜五處防護缺口 — scripts/suite.js:436 只核到第一處，其餘四處未查 — needs the user
- entry-7 limits login 欄位｜沒人讀 — hooks/pane.ts:195 仍寫入 `login`，沒找到讀它的地方 — needs the user
- entry-8 進行中帳號｜與花費頁不同 — lib/station.js:596 `accountFor` 不讀 registry 紀錄 — needs the user
- handover-hands-1 交棒｜親手做步驟說法不一 — lib/stages.js:675 交棒規則仍一律答 (Recommended) — needs the user
- land-stay-1 land｜站agent沒跑land stay — scripts/task.js:1860 `cmdLand` 在，沒有檢查要求站 agent 記下選擇；你選腳本把關：站 agent 交回前跑 `task.js land stay`，land 的 gate 檢查在少了 `branch:` 與 `push:` 時拒絕 — do now
- model-7 stage agent｜模型不能設 — lib/stages.js:855 寫死；你選每站一個 profile 鍵 — do now
- pane-25 Pane 版面｜角色重分與收合 — hooks/pane-status.ts:393；你要先定義 Pane 與 Band 各管什麼，進 design — do now
- profile-4 profile｜hook不讀profile — lib/guard.js:931 已讀 `land.integration`（1777a3ce5）；你選關掉、對照表另開一條小 TODO — do now
- suite-6 suite｜紅了整套重跑 — scripts/suite.js:22 只有 flaky-8 的卡頓判斷，沒有單檔重跑 — needs the user
- title-6 title 鉤子｜派工送兩次 — hooks/title.js:50 與 lib/title.js:215，`retitle` 先剝掉舊前綴再加回，所以描述已帶前綴時仍會改寫 — do now
- todo-9 TODO 說明｜裸路徑紅整套 — scripts/todo.js 沒用到 `PATHISH`，`todo.js new` 仍能寫入裸路徑 — do now

## Blocked

- audit-1 Trovara 文件｜等新機器再搬 — 沒有換機跡象 — waiting on 新機器
- build-17 knip｜未用 export 檢查關著 — `npm view knip version` 仍是 6.45.1，與 11-11 量的同一版 — waiting on knip 新版
- chartroom-1 chartroom｜改動還沒補回上游 — 沒有拆出去的 commit — waiting on 使用者決定拉出去
- foreign-1 別專案試跑｜等 RH 環境備妥 — F:/ymlab/RH 已 clone，但沒有 `.fankeel/`，registry 也沒有 RH 的 session — waiting on RH 跑滿一週
- phone-qr-1 iPhone 配對｜等真機驗證才關 — 它等的 Watch 條目仍未發生 — waiting on 真 iPhone 掃 QR
- security-1 資安審查｜清單等另一專案定案 — sec-test 最後 commit 仍是 2026-09-02 — waiting on 另一專案定案
- test-19 測試｜整套太慢，等閒時重量 — 我量 node.exe 為 5 個，條件成立，移到 Ready — do now

## Watch

- agent-2 Agent Teams｜判定暫不採用 — 沒見到每次派工可選的官方說明 — keep
- audit-10 測試｜serve 重啟測試偶發紅 — 與已放棄的 serve.test 條目、flaky-5 同一支測試；11-12 後沒再紅 — keep
- await-15 測試｜await 閘門頁偶發紅 — 沒再紅的紀錄 — keep
- away-5 auto mode 硬停｜沒實測紀錄 — 沒有實測 — keep
- away-6 外部事件叫醒｜五前提未成立 — 前提仍未成立 — keep
- design-18 設計走查｜缺漏留言待量 — 沒數到三個有畫面的任務（未逐一數）— keep
- entry-1 多平台交付｜等第二平台再定 — 沒有 Gemini、Codex 的使用者 — keep
- entry-4 station 圖｜gate 標記未實測 — records/task-20261111T232250/verify.md:32 記明沒跑 — keep
- explain-2 講解影片｜等發版需要時再做 — 沒人要 — keep
- flaky-1 測試｜reviewcheck 偶發紅 — 沒再紅 — keep
- flaky-3 測試｜inject 髒檔偶發紅 — 沒再紅 — keep
- flaky-4 測試｜task-worktree 偶發紅 — 沒再紅 — keep
- flaky-5 測試｜serve 整套下偶發紅 — 沒再紅 — keep
- flaky-6 station｜加入測試偶發紅 — 沒再紅 — keep
- model-3 主控 agent｜模型沒對照過 — 沒有回合偏高的觀察 — keep
- notify-3 通知｜gate 開出時手機收不到 — 沒有推播工作 — keep
- pane-18 Pane｜monitor、workflow 沒列 — 官方 API 沒出現 — keep
- phone-qr-2 iPhone 配對｜真機還沒掃過 QR — 沒有真機紀錄 — keep
- ponytail-1 Ponytail 借鏡｜兩項還沒收 — 沒有事故 — keep
- quota-4 額度｜站 agent 新設定待驗收 — 條件寫「11-18 之後，或」plan 10 筆、audit 4 筆；reader 數到約 24 筆 plan、11 筆 audit 的 session（是 session 不是任務，粗估），所以事件已到，移到 Ready — do now
- record-7 機器層設定｜換電腦時帶不走 — 沒換電腦 — keep
- record-8 跨專案習慣｜記在單一專案 — 沒新事例 — keep
- render-2 渲染審查｜UI-TARS 還沒試成 — 花費沒成瓶頸 — keep
- stage-agents-10 權限｜auto 模式偶爾擋下寫檔 — 最近的 `no verdict` 是 10 月 — keep
- stall-1 整機卡頓｜同步監看暫存檔 — 11-16 的卡住是 land 卡住，不是整機 — keep
- station-99 跨電腦讀檔｜沒指南沒實測 — 沒試 Tailscale — keep
- survey-1 survey｜只認得內建的幾種語言 — 沒有第十一種語言 — keep
- survey-2 survey｜graphify 還不能接 — 沒需要 — keep
- test-1 測試｜整套偶有重跑就好的紅 — 沒再紅 — keep
- test-8 測試｜三個失敗原因未查明 — 沒再出現 VirtualAlloc — keep
- test-14 測試｜整套才紅的兩個測試偶發 — 沒再紅 — keep
- tour-2 station 導覽｜已移除待重做 — 沒有展示需求 — keep

Watch 的戳記最舊是 2026-11-07，離今天 10 天，沒有一條到 60 天，所以 gate 不問要不要留。其餘 needs the user 的條目留到下次巡查。

- modules: hooks/agent-end.js — not checked
- modules: hooks/brief.js — not checked
- modules: hooks/budget.js — not checked
- modules: hooks/dispatch-gate.js — not checked
- modules: hooks/gate-write.js — not checked
- modules: hooks/inject.js — not checked
- modules: hooks/resume.js — not checked
- modules: lib/gatereport.js — not checked
- modules: lib/guard.js — touched
- modules: lib/landlog.js — not checked
- modules: lib/migrate-pack.js — not checked
- modules: lib/plain.js — not checked
- modules: lib/scratch.js — not checked
- modules: lib/shelf.js — not checked
- modules: lib/stagegate.js — not checked
- modules: lib/stages.js — touched
- modules: lib/station.js — touched
- modules: lib/suite.js — not checked
- modules: lib/taskcard.js — not checked
- modules: scripts/context.js — not checked
- modules: +83 more — not checked

planned, not built: docs/90-agent/plans/2026-11-03-patrol-a-worktree.md、2026-11-03-patrol-index.md、2026-11-16-handover-land-a 到 d 與 index、docs/90-agent/reference/improvement-brief.md，另有 bench 的兩份範例計畫
not found: none
unknown: 交件聯鎖的其餘四處缺口；guard 刪除漏判的確切路徑；quota-4 的確切筆數；station v2 還缺哪些頁（design 要先盤）
skipped: 1576 個沒有宣告樣式的檔（多為 JSON、HTML 與授權檔），與這次的 TODO 無關，沒有派人讀；1 個超過大小上限，沒開
users: docs/02-architecture/users.md（這次沒有拿它對照程式碼；Pane 與 Band 重分時 design 要更新它）
considerations: stops=none; away=n; neighbours=none
branch: main（ahead 0、behind 0）
class: architectural — station 整套搬到 React 並重新定義 Pane 與 Band 的角色，是新的前端結構，不是既有流程上的小修
route: fankeel — route: survey → plan → build → verify → land；now: survey → design → plan → build → verify → land（audit 省略，因為巡查路線本來就不含 audit，verify 已核對每條）

reads:
docs/90-agent/todo/station-101.md — station v2 移植的範圍與完成條件
docs/90-agent/todo/pane-25.md — Pane 與 Band 角色重分的四個部分
station-ui/src/components/Home.tsx — 仍連到舊 station 的入口
hooks/pane-status.ts — Pane 的區塊與 `todoBlock` 收合
docs/02-architecture/users.md — 角色地圖，重分後要更新
lib/stages.js — 站 agent 模型寫死之處（每站一個鍵）
.fankeel/build/task-20261116T163417/survey.md — 其餘 do now 的查證位置

```json gate
{
  "plain": {
    "done": "我照你的更正，把範圍改成 station 整套搬到 React，以及先定義 Pane 與 Band 各管什麼。",
    "result": "這次做 18 條：兩件前端工作先進 design，land 留分支改用腳本把關，其餘 15 條在 plan 排成小修。",
    "decide": "要不要照這個範圍進 design。",
    "risk": "舊 station 有多少功能還沒盤點，所以工作量未知；reader 只讀不跑，截斷與刪除漏判都還沒重現；分支是 main。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : TODO 全表盤點，照「station 整套搬到 React、Pane 與 Band 定角色」進 design？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "design 先列出舊 station 每頁功能與 React 版的缺口，再寫 Pane、Band 的角色定義給你確認；小修在 plan 一起排。"
        },
        {
          "label": "Stay in Survey",
          "description": "範圍還要再改（例如 station 分兩次搬，或角色定義之外也要改版面），留在 survey 重寫。"
        },
        {
          "label": "暫停",
          "description": "清單、你的兩次答案與路線都已存下，下次從這份 survey 接著進 design。"
        }
      ]
    }
  ],
  "next": "接著進 design：盤舊 station 功能清單、寫 Pane 與 Band 角色定義。"
}
```
