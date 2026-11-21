# Survey：TODO 全表盤點（第三輪）

結論：45 條全部查過。6 條這次可以做，4 條要你在 Desktop 親手按，7 條還在等，28 條 Watch 留著。上一輪留下的 D、F、I、K、N 組計畫還沒做完，plan 接著做就好，不必重寫。

> fankeel map — 3209 markdown files, 29 planned, not built, 819 retired, 1032 undeclared（HEAD 379406f85）

> fankeel survey — 4306 files, matching: docs.js, roleof, bucketof, root_reference
> source: git
> skipped: 3 over the size cap, 1584 with no pattern for their extension
> declarations:
>   lib/docs.js:112  const ROOT_REFERENCE = ['README.md', 'CLAUDE.md', ...]
>   lib/docs.js:214  function roleOf(tree, rel) {
>   lib/docs.js:235  function bucketOf(tree, rel) {

- do now：docs bucket｜單檔路徑對不上；station 註解｜講舊頁名；手機 /m 離開列｜305 寬破版；station 新 bundle｜沒重拍；station 舊頁｜死碼進 bundle；檔案頁語法色｜深色看不清

entries: 45 listed, 45 in TODO

## Ready

- docs-22 docs bucket｜單檔路徑對不上 — lib/docs.js:221 與 :239 遇到 `p === b.path` 就跳過，所以單檔 bucket 永遠對不上；條目檔還沒進 git — do now
- pane-21 Pane｜Desktop 實機沒點過 — 前四點已修，剩第 5 點要你在 Desktop 點六個 tab，l-bundle 的 ledger 只完成 1、2 — needs the user
- station-115 station 註解｜講舊頁名 — lib/station.js 與 phoneWhy.ts 已改好，只剩 station-ui/src/lib/review.ts:84 寫「舊 Sessions 比較」 — do now
- station-ui-10 手機 /m 離開列｜305 寬破版 — Mobile.css:50 的 .m-away-sum 已會斷行；剩 305 與 412 寬的 render 審查（F 組 Task 3） — do now
- station-ui-12 station 新 bundle｜沒重拍 — 28888 現在送的是 fankeel-dist 0.249.2 的 bundle，但重拍還沒做（F 組 Task 3） — do now
- station-ui-19 station 舊頁｜死碼進 bundle — 四組舊頁的 tsx 已刪，但 Projects.css、Sessions.css 還在，Mobile.tsx:62、:236、:238、:252 與 spend.ts:22、:166、:171、:216 的未用 export 也還在（I 組，ledger 是 nothing yet） — do now
- station-ui-21 k-ready 計畫｜第三項沒做 — 審查檔名與 users.md 已做完；剩你在 Desktop 按遠端 chip 並記下 toast，再封存計畫 — needs the user

## Needs a decision

- pane-30 Pane｜遠端 chip 沒反應 — 9deeda8a8 已讓 chip 說出被拒原因；剩你在閒置與跑 turn 時各按一次 — needs the user
- station-ui-17 檔案頁語法色｜深色看不清 — FileViewer.tsx:68 已用 HighlightStyle.define 依調色盤做兩套色，不用再選；剩深淺兩種主題各拍一次再關檔（K 組） — do now

## Blocked

- audit-1 Trovara 文件｜等新機器再搬 — 沒有換機器的紀錄 — waiting on 換新機器，重蓋日期
- build-17 knip｜未用 export 檢查關著 — `npm view knip version` 仍是 6.47.0，跟上一輪一樣 — waiting on knip 新版，重蓋日期
- cache-2 閒置 agent｜等改版後重量 — 上一輪的 session 0b3f8979 跑過扇出，但 conversation.js 找不到它的 transcript，所以量不到 — waiting on 下一個有 transcript 的扇出 session，重蓋日期
- cache-3 stage 等子｜逐個喚醒等重量 — 跟上一條是同一次量測，同樣量不到 — waiting on 同一次重量，重蓋日期
- chartroom-1 chartroom｜改動還沒補回上游 — 上游 Chartroom 的 HEAD 仍是 77bef70 — waiting on 你決定把 chartroom 獨立出去，重蓋日期
- foreign-1 別專案試跑｜Trovara 試跑中 — 今天 11-21，還沒到 11-26 — waiting on 11-26
- station-103 station｜等版面重新設計任務 — 版面重新設計的任務（task-20261119T031644）已經 land，條件成立；剩你指出手機版還難用的地方 — needs the user
- test-19 測試｜整套太慢，等閒時重量 — 現在 node.exe 有 12 個，門檻是 9 以下 — waiting on 機器閒下來，重蓋日期

## Watch

Watch 有 28 條，最舊的日期是 11-07，沒有一條超過 60 天，所以全部保留。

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

- modules: lib/onboard.js — not checked（docs bucket 那條的完成條件靠它驗）
- modules: lib/askhuman.js — not checked
- modules: lib/detail.js — not checked
- modules: lib/docsearch.js — not checked
- modules: lib/eval.js — not checked
- modules: lib/gatepage.js — not checked
- modules: lib/map.js — not checked
- modules: lib/profile.js — not checked
- modules: lib/render.js — not checked
- modules: lib/seen.js — not checked
- modules: lib/taskcard.js — not checked
- modules: lib/title.js — not checked
- modules: lib/todo.js — not checked
- modules: lib/weekly-collect.js — not checked
- modules: scripts/archive.js — not checked
- modules: scripts/context.js — not checked
- modules: scripts/docs-audit.js — not checked
- modules: scripts/docs-check.js — not checked
- modules: scripts/docs-move.js — not checked
- modules: scripts/judge.js — not checked
- modules: +13 more — not checked

planned, not built: map.md 列了 29 頁；這次的條目沒有一條指向它們，我沒有逐頁讀
not found: none
unknown: docs/90-agent/todo/.fankeel/map.md 是一個不該在 todo 資料夾裡的檔，來源沒查；D 組刪檔已落地但 ledger 仍寫 nothing yet
skipped: 1584 個檔案沒有對應副檔名的解析規則，3 個超過大小上限；每條都直接打開 path:line 檢查，所以沒派 reader
users: docs/02-architecture/users.md — 這次沒有拿它重新比對程式
considerations: stops=none; away=n; neighbours=none
branch: main；工作樹有別人留下沒提交的改動（.fankeel/profile.json、evidence 摘要、tiktok-sources.md、rows2.json）
class: architectural — 盤點的 route 一開始就是 survey,plan,build,verify,land
route: unchanged

reads:
docs/90-agent/plans/2026-11-21-todo-patrol-index.md — 上一輪還沒做完的 D、F、I、K、N 組
.fankeel/build/task-20261121T100802/context.md — 這次查到的 path:line
.fankeel/build/task-20261121T050038/land.md — 上一輪「還剩什麼」清單
lib/docs.js — roleOf 在 214 行、bucketOf 在 235 行
docs/90-agent/todo/docs-22.md — 新條目，還沒進 git

```json gate
{
  "plain": {
    "done": "我查完 TODO 的 45 條，每條都打開程式或紀錄對過。",
    "result": "6 條這次可以做，4 條要你在 Desktop 親手按，7 條還在等，28 條 Watch 留著。",
    "decide": "要不要照這份清單進 plan，以及這次要不要排你在 Desktop 親手按的四條。",
    "risk": "我沒有重新比對 users.md；cache 那兩條量不到，因為上一輪 session 沒有 transcript；工作樹有別人沒提交的改動。"
  },
  "questions": [
    {
      "header": "Survey→Plan",
      "question": "Survey -> Plan | fankeel : TODO 全表盤點，照這份清單進 plan 嗎？",
      "options": [
        {"label": "Go to Plan (Recommended)", "description": "plan 接著上一輪的 F、I、K 組，另為 docs bucket 單檔比對寫一組新的：先補測試再改 lib/docs.js；其餘幾條只差重拍或刪死碼。"},
        {"label": "Stay in Survey", "description": "留在 survey，改某條的處置，例如把某條要做的事延到下次。"},
        {"label": "暫停", "description": "先停在這裡，下次從 plan 接著做。"}
      ],
      "multiSelect": false
    },
    {
      "header": "Desktop 實按",
      "question": "Pane 實機點 tab、遠端 chip 實按、k-ready 第三項、手機版難用點，這四條要你在 Desktop 親手做，這次要排嗎？",
      "options": [
        {"label": "這次排進 build (Recommended)", "description": "build 收尾時列出步驟，你一次按完四條；按完就封存 k-ready 與 l-bundle 兩份計畫。"},
        {"label": "這次不排", "description": "四條留在 TODO，下次盤點再問；兩份計畫繼續開著。"}
      ],
      "multiSelect": false
    }
  ],
  "next": "survey 報告已寫好，從 Survey→Plan 關卡接著問"
}
```
