# Survey：TODO 全表盤點

結論：52 條全部查過，12 條這次做（其中 4 條程式早已改好，只差關檔），5 條要你決定或親手做，7 條還在等，28 條 Watch 留著。隔壁 session 鎖住的 scripts/tune.js 與 tests/tune-queue-page.test.js，沒有一條要改到，所以沒有條目因此延後。

> fankeel map — 3191 markdown files, 27 planned, not built, 817 retired, 1019 undeclared（HEAD bd20b2e69）

> fankeel survey — 4310 files, matching: tabcounts, plannamedin, renderscope
> source: git
> skipped: 3 over the size cap, 1584 with no pattern for their extension
> declarations:
>   hooks/pane-svg.ts:863  export function tabCounts(...)
>   lib/shots.js:303  function renderScope(root, cwd, exec)
>   lib/stages.js:736  function planNamedIn(report)

上一輪盤點留下的計畫還沒做完：D 組 0/3、F 組 1/3、G 組 2/3、I 組 0/3（docs/90-agent/plans/2026-11-21-todo-patrol-index.md）。K 組的 ledger（記錄每組做到第幾個 task 的進度檔）寫 0/2，但 8fdcc775d、f38ee517a 已經做完。plan 階段要接著這些計畫做，不必重寫。

- do now：Pane 任務膠囊｜多組沒數字；plan 報告｜路徑在後行讀不到；render 判定｜算到別人 commit；station 註解｜講舊頁名；手機 /m 離開列｜305 寬破版；station 新 bundle｜沒重拍；app.css｜重建與提交不一致；station 舊頁｜死碼進 bundle；mockup auto｜說明會變錯；`ui.landing`｜存了但沒人讀；檔案頁語法色｜深色看不清；手機 peer｜停不了看不到檔

entries: 52 listed, 52 in TODO

## Ready

- pane-21 Pane｜Desktop 實機沒點過 — 前四點已修，第 5 點要在 Desktop 實機點，即 G 組 task 3 — needs the user
- pane-32 Pane 任務膠囊｜多組沒數字 — hooks/pane-svg.ts:863 的 tabCounts 仍只讀 input.plan — do now
- plan-5 plan 報告｜路徑在後行讀不到 — lib/stages.js:736 的 planNamedIn 仍只看第一行 — do now
- station-111 手機 peer｜停不了看不到檔 — f34a2fdc8、5ca14c6a9 已做 peer 停止與變更檔，MobileSession.tsx:355 的 GatePin 對 peer 也畫；build 確認 gate 轉送後關檔 — do now
- station-115 station 註解｜講舊頁名 — lib/station.js:1182 仍寫 Projects.tsx，station-ui/src/lib/phoneWhy.ts:23 仍寫「到 Sessions」；review.ts 已沒有 — do now
- station-ui-10 手機 /m 離開列｜305 寬破版 — Mobile.css:50 已有 overflow-wrap，測試在 Mobile.test.tsx:778；剩 305 與 412 寬的 render 審查（F 組 task 3）— do now
- station-ui-12 station 新 bundle｜沒重拍 — 重拍 28888 的工作還沒做（F 組 task 3）— do now
- station-ui-14 mockup auto｜說明會變錯 — 3fe1aec91 已改，src 與 app.js 都找不到「不問就畫」；條目檔還沒進 git，只要關檔 — do now
- station-ui-16 app.css｜重建與提交不一致 — 8c44f9d48 已把掃描限在 src（station-ui/src/index.css:1）；剩建兩次比對位元組再關檔 — do now
- station-ui-19 station 舊頁｜死碼進 bundle — App.tsx 的 LEGACY 已刪（50cedfcb7），但 Sessions、Projects、Project、List 四組檔仍在，Mobile.tsx:62、:252 與 spend.ts:166、:171、:216 的未用 export 也還在（D 組 task 3、I 組）— do now
- station-ui-21 k-ready 計畫｜第三項沒做 — 審查檔名與 users.md 已由 d4ed3e981 做完；剩你在 Desktop 按遠端 chip 並記下 toast，再封存計畫 — needs the user
- task-5 render 判定｜算到別人 commit — scripts/task.js:953 仍用 git log --since 掃整個 HEAD；這檔不在隔壁的鎖定清單裡 — do now

## Needs a decision

- pane-30 Pane｜遠端 chip 沒反應 — 9deeda8a8 已讓 chip 說出被拒原因；剩你在閒置與跑 turn 時各按一次 — needs the user
- station-ui-15 `ui.landing`｜存了但沒人讀 — 3b15f0f2f 已刪掉這個鍵，不用再選；只要關檔 — do now
- station-ui-17 檔案頁語法色｜深色看不清 — FileViewer.tsx:64 已有深淺兩套色（8fdcc775d、f38ee517a、1391f2972）；只要關檔 — do now

## Blocked

- audit-1 Trovara 文件｜等新機器再搬 — 沒有換機器的紀錄 — waiting on 換新機器，重蓋日期
- build-17 knip｜未用 export 檢查關著 — npm 上最新是 6.47.0，跑 `npx knip@6.47.0 --trace-export clearBadge` 仍是 (no imports found) — waiting on knip 新版，重蓋日期
- cache-2 閒置 agent｜等改版後重量 — 用 conversation.js --rewrites 量了：69d3790a 是 0 次；271dac13 在 b0efa8a07 之後開始，main 有 1 次等子 agent 的重寫 — waiting on 再量一個 session，重蓋日期
- cache-3 stage 等子｜逐個喚醒等重量 — 跟上一條是同一次量測，結果也一樣 — waiting on 同一次重量，重蓋日期
- chartroom-1 chartroom｜改動還沒補回上游 — 上游 F:/ymlab/Latex/production/Chartroom 的 HEAD 仍是 77bef70 — waiting on 你決定把 chartroom 獨立出去，重蓋日期
- foreign-1 別專案試跑｜Trovara 試跑中 — 今天 11-21，還沒到 11-26 — waiting on 11-26
- prose-1 報告寫法｜乙版試用兩個任務 — 改成 custom 之後已跑完三個任務（task-20261119T031644、task-20261119T094337、task-20261120T223132），條件成立 — needs the user
- station-103 station｜等版面重新設計任務 — 版面重新設計的任務（task-20261119T031644）已經 land，條件成立；剩你指出還難用的地方，跟 Desktop 實按同一次做 — needs the user
- test-19 測試｜整套太慢，等閒時重量 — 現在 node.exe 有 20 個，門檻是 9 以下 — waiting on 機器閒下來，重蓋日期

## Watch

Watch 有 28 條，沒有一條的日期超過 60 天，所以全部保留。

- audit-10 測試｜serve 重啟測試偶發紅 — keep
- await-15 測試｜await 閘門頁偶發紅 — keep
- away-5 auto mode 硬停｜沒實測紀錄 — keep
- design-18 設計走查｜缺漏留言待量 — keep
- entry-1 多平台交付｜等第二平台再定 — keep
- entry-4 station 圖｜gate 標記未實測 — keep
- explain-2 講解影片｜等發版需要時再做 — keep
- flaky-1 測試｜reviewcheck 偶發紅 — keep
- flaky-3 測試｜inject 髒檔偶發紅 — keep
- flaky-4 測試｜task-worktree 偶發紅 — keep
- flaky-5 測試｜serve 整套下偶發紅 — keep
- flaky-6 station｜加入測試偶發紅 — keep
- model-3 主控 agent｜模型沒對照過 — keep
- notify-3 通知｜gate 開出時手機收不到 — keep
- pane-18 Pane｜monitor、workflow 沒列 — keep
- ponytail-1 Ponytail 借鏡｜兩項還沒收 — keep
- record-7 機器層設定｜換電腦時帶不走 — keep
- record-8 跨專案習慣｜記在單一專案 — keep
- render-2 渲染審查｜UI-TARS 還沒試成 — keep
- stage-agents-10 權限｜auto 模式偶爾擋下寫檔 — keep
- stall-1 整機卡頓｜同步監看暫存檔 — keep
- station-99 跨電腦讀檔｜沒指南沒實測 — keep
- survey-1 survey｜只認得內建的幾種語言 — keep
- survey-2 survey｜graphify 還不能接 — keep
- test-1 測試｜整套偶有重跑就好的紅 — keep
- test-8 測試｜三個失敗原因未查明 — keep
- test-14 測試｜整套才紅的兩個測試偶發 — keep
- tour-2 station 導覽｜已移除待重做 — keep

- modules: docs/01-guide/profile.md — not touched — 只有 ui.landing 相關，鍵已刪
- modules: hooks/brief.js — not checked
- modules: hooks/gate-write.js — not checked
- modules: hooks/gate.js — not checked
- modules: hooks/guard.js — not checked
- modules: hooks/inject.js — not checked
- modules: hooks/resume.js — not checked
- modules: lib/detail.js — not checked
- modules: lib/flows.js — not checked
- modules: lib/profile.js — not checked
- modules: lib/render.js — not checked
- modules: lib/settingsuggest.js — not checked
- modules: lib/stage-registry.js — not checked
- modules: lib/stagegate.js — not checked
- modules: scripts/drive.js — not checked
- modules: scripts/flows.js — not checked
- modules: scripts/judge.js — not checked
- modules: scripts/land.js — not checked
- modules: scripts/ledger.js — not checked
- modules: agents/fankeel-implementer.md — not checked
- modules: +40 more — not checked

planned, not built: map.md 列了 27 頁；我沒有逐頁讀，這次的條目沒有一條指向它們
not found: none
unknown: station-111 的 gate 轉送有沒有測試鎖住，要在 build 時確認
skipped: 1584 個檔案沒有對應副檔名的解析規則，3 個超過大小上限；這次的條目都用 path:line 直接打開檢查，所以沒有派 reader 去讀它們
users: docs/02-architecture/users.md — 這次沒有拿它重新比對程式
considerations: stops=none; away=n; neighbours=fa35a5b7（scripts/tune.js、tests/tune-queue-page.test.js）
branch: main；工作樹有別人留下沒提交的改動（.fankeel/profile.json 的 stage.agents 與 prose.style、兩個未追蹤的 .fankeel/ 資料夾、rows2.json）
class: architectural — 這是盤點，route 一開始就是 survey,plan,build,verify,land
route: unchanged

reads:
docs/90-agent/plans/2026-11-21-todo-patrol-index.md — 上一輪還沒做完的 D、F、G、I、K 組
.fankeel/build/task-20261121T050038/context.md — 這次查到的 path:line
hooks/pane-svg.ts — tabCounts 在 863 行
lib/stages.js — planNamedIn 在 736 行
scripts/task.js — render 判定在 940 到 965 行
lib/shots.js — renderScope 在 303 行

```json gate
{
  "plain": {
    "done": "我查完 TODO 的 52 條，每條都打開程式或紀錄對過。",
    "result": "12 條這次可以做，其中 4 條程式早已改好、只差關檔；5 條要你決定或親手按；7 條還在等；28 條 Watch 留著。",
    "decide": "要不要照這份清單進 plan，報告寫法要不要留 custom，以及這次要不要排你在 Desktop 親手按。",
    "risk": "我沒有重新比對 users.md；隔壁 session 跟我們共用 main，它的 commit 會落在同一條分支上。"
  },
  "questions": [
    {
      "header": "Survey→Plan",
      "question": "Survey -> Plan | fankeel : TODO 全表盤點，照這份清單進 plan 嗎？",
      "options": [
        {"label": "Go to Plan (Recommended)", "description": "plan 接著上一輪沒做完的 D、F、G、I、K 組，排進這次 12 條要做的事：4 條直接關檔，其餘補測試再改；隔壁鎖住的兩個檔一律不碰。"},
        {"label": "Stay in Survey", "description": "留在 survey，改某條的處置，例如把某條要做的事延到下次。"},
        {"label": "暫停", "description": "先停在這裡，下次從 plan 接著做。"}
      ],
      "multiSelect": false
    },
    {
      "header": "報告寫法",
      "question": "報告寫法改成 custom 之後已跑完三個任務，要留著嗎？",
      "options": [
        {"label": "留著 custom (Recommended)", "description": "結果記進判決檔，把 .fankeel/profile.json 的 prose.style 一起提交，然後關掉這條。"},
        {"label": "換回預設", "description": "prose.style 改回原本的寫法，草稿 .fankeel/prose.md 留著當紀錄。"},
        {"label": "再試兩個任務", "description": "暫時不決定，這條重蓋日期，再跑兩個任務後再問。"}
      ],
      "multiSelect": false
    },
    {
      "header": "Desktop實按",
      "question": "這次要排你在 Desktop 親手按 Pane 的六個 tab 和遠端 chip，並指出新版面還難用的地方嗎？",
      "options": [
        {"label": "排進這次 (Recommended)", "description": "build 的最後一項交給你親手做：按 tab 和 chip、記下 toast 寫的字、說出難用的地方；做完封存 l-bundle 與 k-ready 兩份計畫。"},
        {"label": "下次再說", "description": "這四條都留著不動，這次只做程式上的部分。"}
      ],
      "multiSelect": false
    }
  ],
  "next": "survey 已盤完 52 條，下一步進 plan，接著上一輪沒做完的 D F G I K 組"
}
```
