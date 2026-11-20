> fankeel map — 3153 markdown files, 20 planned, not built, 809 retired, 1000 undeclared（HEAD 8a2ab4114）

> fankeel survey — 4293 files, matching: todo, patrol
> source: git
> skipped: 3 over the size cap, 1584 with no pattern for their extension

這次盤點結論：62 條開著的 TODO 有 20 條可以現在做，3 條要你決定，11 條還在等，28 條 Watch 留著。8 個 `fankeel-reader`（sonnet）各讀一組條目；我再親自打開其中 15 個 `path:line`，內容都和 reader 說的一致。

- do now：派工分頁｜完成 agent 算在跑；手機 peer｜停不了看不到檔；上傳與配對路由｜沒擋跨站；手機 session｜缺交還電腦鈕；station 靜態頁｜少複製檔；手機 /m 離開列｜305 寬破版；station 新 bundle｜沒重拍；mockup auto｜說明會變錯；app.css｜重建與提交不一致；station 舊網址｜落到空頁；station 舊頁｜死碼進 bundle；工作頁｜沒有清掉鈕；k-ready 計畫｜第三項沒做；Pane｜多組 build 沒進度花費；手機寫 profile｜無鍵白名單；build 報告檔名｜平行組互蓋；plan 階段｜沒列會被擋的指令；離開模式｜子 agent 詢問懸著；渲染審查｜量尺沒先給實作；render 檔案格｜網址寫死路徑

entries: 62 listed, 62 in TODO

## Ready

- station-110 派工分頁｜完成 agent 算在跑 — lib/replay.js:248 判斷「完成」時不認 SubagentHandback — do now
- station-111 手機 peer｜停不了看不到檔 — station-ui/src/components/MobileSession.tsx:327 遠端機器的檔案鈕仍被藏起來 — do now（要改代理轉送、介面和測試，可能不只一個 session）
- station-112 上傳與配對路由｜沒擋跨站 — scripts/station.js:1319 `/phone/upload` 只查 nonce，沒呼叫 foreign() — do now
- station-113 手機 session｜缺交還電腦鈕 — MobileSession.tsx:328 附著後沒有交還鈕；伺服器有沒有 detach 端點沒查 — do now
- station-114 station 靜態頁｜少複製檔 — lib/station.js:1488 只複製三個檔，scripts/station.js:96 卻列七個 — do now
- station-ui-10 手機 /m 離開列｜305 寬破版 — station-ui/src/components/Mobile.css:50 已經有 `overflow-wrap: anywhere`，但還沒在 305 寬實拍 — do now（拍一張確認就關檔）
- station-ui-12 station 新 bundle｜沒重拍 — 0.248.0 換了外殼，28888 上的頁還沒重拍 — do now
- station-ui-14 mockup auto｜說明會變錯 — station-ui/src/lib/profile-setup.ts:58 還寫「不問就畫」，它等的設計關卡分支已在 503e40543 合進來 — do now
- station-ui-16 app.css｜重建與提交不一致 — station-ui/.fankeel/ 這個未追蹤的目錄可能被 Tailwind 掃進去，原因還沒證實 — do now
- station-ui-18 station 舊網址｜落到空頁 — station-ui/src/components/Work.tsx:317 仍顯示「這個分頁還沒有做好。」 — do now
- station-ui-19 station 舊頁｜死碼進 bundle — station-ui/src/App.tsx:35 的 LEGACY 表仍把舊頁打包進去 — do now
- station-ui-20 工作頁｜沒有清掉鈕 — station-ui/src/components/Now.tsx:214 說工作頁有「仍然清掉」，Work.tsx 卻沒有這顆鈕 — do now
- station-ui-21 k-ready 計畫｜第三項沒做 — 計畫 :548 的 Task 3 沒做；兩處文件可以現在改，遠端 chip 要你在 Desktop 實按，併進 Pane Desktop 那條 — do now
- pane-31 Pane｜多組 build 沒進度花費 — hooks/pane.ts:315 的 planOf 只讀一份 progress.md — do now
- remote-1 手機寫 profile｜無鍵白名單 — lib/remote.js:31 沒有限制手機能寫哪些設定鍵 — do now
- build-20 build 報告檔名｜平行組互蓋 — scripts/await.js:493 的檔名仍是 build-g<N>.md，不帶計畫名 — do now
- build-21 plan 階段｜沒列會被擋的指令 — lib/planindex.js:119 的 lintIndex 不查會被 hook 擋下的指令 — do now
- away-13 離開模式｜子 agent 詢問懸著 — scripts/await.js:253 的訊息沒點出卡住的子 agent；先查是哪一層發出權限詢問 — do now
- render-9 渲染審查｜量尺沒先給實作 — skills/fankeel-build/SKILL.md:455 沒先把 44px、8px 等量尺交給實作者 — do now
- render-10 render 檔案格｜網址寫死路徑 — .fankeel/render.json:3 寫死本機路徑，也沒有測試擋 — do now
- pane-21 Pane｜Desktop 實機沒點過 — 前四項已修好，只剩你在 Desktop 實際點過 — waiting on 你在 Desktop 實按（交給 build 結束後的實按清單）

## Needs a decision

- station-ui-15 `ui.landing`｜存了但沒人讀 — lib/profile.js:927 還留著這個鍵，外殼卻不讀它 — needs the user
- station-ui-17 檔案頁語法色｜深色看不清 — station-ui/src/components/FileViewer.tsx:71 只用淺色的 defaultHighlightStyle — needs the user
- pane-30 Pane｜遠端 chip 沒反應 — 9deeda8a8 已讓 chip 說明被拒的原因，只剩 Desktop 實按 — waiting on 和 Desktop 實機那條一起實按

## Blocked

- station-103 station｜等版面重新設計任務 — 4dcc379f1 讓重新設計上線了，等的事已發生 — needs the user（解除封鎖）
- cache-2 閒置 agent｜等改版後重量 — lib/children.js:58 的改動已上線，還沒用 conversation.js --rewrites 量 — waiting on 一次扇出 session 的重量（和下一條是同一次量測）
- cache-3 stage 等子｜逐個喚醒等重量 — 同一次 --rewrites 量測 — waiting on 和閒置 agent 那條同一次重量
- test-19 測試｜整套太慢，等閒時重量 — 機器上有 13 個 node.exe，條件是少於 10 個 — waiting on 機器閒下來
- audit-1 Trovara 文件｜等新機器再搬 — 沒有換機器的跡象 — waiting on 換新機器
- foreign-1 別專案試跑｜Trovara 試跑中 — 今天 11-21，試跑一週到 11-26 才結束 — waiting on 2026-11-26
- chartroom-1 chartroom｜改動還沒補回上游 — 上游 77bef70 沒動 — waiting on 決定要不要把 chartroom 抽出去
- build-17 knip｜未用 export 檢查關著 — 沒能上網查新版 — waiting on knip 上游支援 CJS namespace
- prose-1 報告寫法｜乙版試用兩個任務 — .fankeel/profile.json:27 已設成 custom，兩個試用任務還沒跑完 — waiting on 兩個用新寫法的任務

## Watch（全部的 stamp 都是 2026-11-07 以後，沒有一條滿 60 天，所以這次不問要不要留）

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
- docs-21 station 文件｜寫著已死的區塊 — waiting on 先刪掉舊頁死碼那條（station.md:1222 那一句現在就能先改）

重複的條目：閒置 agent 那條和 stage 等子那條要的是同一次量測。flaky-1、3、4、5 都歸在整套偶有重跑就好的紅那條底下。

- modules: hooks/leave.js — not checked
- modules: lib/detail.js — touched — 派工分頁那條要把 VERSION 往上加
- modules: bench/station-gather.js — not checked
- modules: hooks/inject.js — not checked
- modules: lib/docsearch.js — not checked
- modules: lib/mobile.js — not checked
- modules: lib/serve.js — not checked
- modules: scripts/spend.js — not checked
- modules: scripts/task.js — not checked
- modules: scripts/weekly.js — not checked
- modules: docs/01-guide/station.md — not checked
- modules: skills/fankeel-plan/SKILL.md — touched — plan 階段那條要列會被擋的指令
- modules: docs/01-guide/getting-started.md — not checked
- modules: docs/01-guide/tailscale-setup.md — not checked
- modules: skills/fankeel-station/SKILL.md — not checked
- modules: docs/01-guide/profile.md — not checked
- modules: docs/01-guide/what-runs.md — not checked
- modules: lib/peers.js — touched — 手機 peer 那條要讓轉送放行
- modules: lib/stages.js — not checked
- modules: scripts/ledger.js — not checked
- modules: +31 more — not checked

planned, not built: 這次盤點不談，這次的條目沒有一條依賴 20 份 design-intent 頁
not found: none
unknown: 伺服器有沒有 detach 端點；app.css 不一致的原因；這台機器上的 Claude Code 版本；網路上的 knip 和 graphify 現況（我沒上網查）
skipped: 1584 個檔案的副檔名沒有宣告樣式可掃，3 個超過大小上限；這次只讀 TODO 條目，所以不另外派 reader 去讀它們
users: docs/02-architecture/users.md — 這次盤點沒有重新核對
considerations: stops=none; away=n; neighbours=none
branch: main
class: architectural — 這次是盤點路線（survey,plan,build,verify,land），要的結果是 62 條條目各有去處、可做的條目進到 plan
route: unchanged

reads:
.fankeel/build/task-20261120T223132/survey.md — 每條 do now 條目的位置和理由
.fankeel/build/task-20261120T223132/context.md — 這次查過的 11 個 path:line
docs/90-agent/todo/station-111.md — 範圍最大的一條，可能要拆開
docs/90-agent/todo/station-ui-21.md — Task 3 的完成條件
docs/90-agent/plans/2026-11-19-station-redesign-k-ready.md — Task 3 的原文在 :548

```json gate
{
  "plain": {
    "done": "我派 8 個 reader 讀完 62 條 TODO，再親自打開其中 15 處程式碼確認。",
    "result": "20 條可以現在做，3 條要你決定，11 條還在等，28 條 Watch 留著。",
    "decide": "你要決定 20 條要不要全部進 plan，以及 ui.landing、檔案頁深色語法色、station 版面那條怎麼收。",
    "risk": "伺服器的 detach 端點和 app.css 不一致的原因都還沒查證，所以這兩條的範圍可能會變大。"
  },
  "questions": [
    {
      "header": "Survey→Plan",
      "question": "Survey -> Plan | fankeel : TODO 全表盤點，20 條可以現在做的要進 plan 嗎？",
      "options": [
        {"label": "Go to Plan (Recommended)", "description": "plan 會把 20 條可以現在做的條目分組寫成計畫；要在 Desktop 實按的幾條留到 build 結束後給你按。"},
        {"label": "Stay in Survey", "description": "先在這裡改某一條的去處，例如把手機 peer 那條拆小，或從 20 條裡拿掉幾條，再往下走。"},
        {"label": "暫停", "description": "盤點結果留在報告裡，之後接回來直接從 plan 開始。"}
      ],
      "multiSelect": false
    },
    {
      "header": "ui.landing",
      "question": "設定鍵 ui.landing 存了但外殼不讀它，要怎麼處理？",
      "options": [
        {"label": "刪掉這個鍵 (Recommended)", "description": "四頁外殼沒有「起始頁」這個選擇，所以把 lib/profile.js 的這一列和 profile.md 的說明一起拿掉。"},
        {"label": "讓外殼讀它", "description": "打開 station 而網址沒指定頁時，就照這個鍵選頁。"},
        {"label": "留著並寫明沒用", "description": "不改程式，只在文件寫明這個鍵目前沒人讀。"}
      ],
      "multiSelect": false
    },
    {
      "header": "深色語法色",
      "question": "檔案頁的程式碼語法色在深色底看不清，要用哪種配色？",
      "options": [
        {"label": "照頁面色票配兩套 (Recommended)", "description": "淺色和深色各配一套，都從頁面現有的色票算出；深色那套以 oneDark 類的配色當起點。"},
        {"label": "裝現成的深色主題", "description": "裝一個現成的 CodeMirror 深色主題套件，所以多一個依賴。"},
        {"label": "只把底色調深", "description": "語法色不動，只改背景。改得最少，但有些字的對比可能還是不夠。"}
      ],
      "multiSelect": false
    },
    {
      "header": "版面那條",
      "question": "station 版面重新設計已上線，「等版面重新設計任務」那條要怎麼收？",
      "options": [
        {"label": "你列出還難用的地方 (Recommended)", "description": "你在新外殼上指出還難用的地方，每一處各開一條附量測的新條目，然後關掉這條。"},
        {"label": "當作 0.248.0 已做完", "description": "直接關檔，不另外開條目。"},
        {"label": "繼續擋著", "description": "等輪詢和 SSE 怎麼推送的決定出來再說。"}
      ],
      "multiSelect": false
    }
  ],
  "next": "接回來從 plan 開始，把 20 條可以現在做的條目分組，再回答 ui.landing、深色語法色和版面那條。"
}
```
