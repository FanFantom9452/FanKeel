> fankeel map — 2973 markdown files, 10 planned, not built, 749 retired, 927 undeclared（快照於 HEAD e440fe243）

> fankeel survey — 4197 files, matching: toneof, durof, median, spendtoday
> source: git
> skipped: 2 over the size cap, 1579 with no pattern for their extension
> declarations: station-ui/src/components/Mobile.tsx:59 durOf、Mobile.tsx:249 toneOf、Now.tsx:41 toneOf、Now.tsx:190 mediansOf、Projects.tsx:33 median、Session.tsx:37 medianOf、station-ui/src/lib/sessions.ts:149 median、station-ui/src/lib/model.js:167 spendToday

## 你問 station 的看法

我同意新版比較難讀，但我是從樣式檔推的，還沒把新舊兩版的截圖並排看過，所以這是推論，不是量到的。11-17 起的重做（從 c27819601 開始，station-ui/src 改了 83 個檔、加了一萬八千行）把首頁改成儀表板：四塊數字磚（數字 32px）、三張卡片，任務進度每個任務一列全部列出（design 寫明這是「最多 5 列」的例外）。卡片內文是 14px，說明和中位數那類小字是 12px 而且是灰色（`station-ui/src/index.css` 的 .sd-kt-m、.sd-card-f）。一個畫面塞的東西變多、字變小變淡，所以掃一眼能抓到的重點反而變少。

我的建議是這一輪不動版面，把「新舊哪個好讀」交給已經在等的「station｜等版面重新設計任務」那一條：那個任務一開始先把重做前（f95aebc3a，11-17）和現在的每一頁截圖並排，你逐頁挑，再決定是回到舊的版面、還是只把字級和密度調回去。因為版面可能改回去，這輪先擱下兩條只調新版外觀的小修（手機分頁間距、Docs 搜尋列專案名被截），免得做了又被換掉；其餘 station 的修正（死碼、停止鈕的中文、時長 helper、按鈕點擊區、Blocked 文案）不論版面怎麼改都留得住，照做。

## 你上一輪的回答已經納入

等子喚醒你選了這輪就做，所以 route 加了 design：`task.js route` 印出 `now: survey → design → plan → build → verify → land`。額度色調照桌面 20/50 做成共用函式。報告寫法你挑了乙，乙是候選的白話寫法（頁面裡的對照註記寫在 `prose-compare.html:155`），所以 build 會把候選草稿寫進 `.fankeel/prose.md`、把 prose.style 設成 custom，並把結果補進判決檔。

- do now：UI 樣式｜13 個死 class；station 文件｜引用行號過期；Mobile 審查｜等重判；`render-main.tsx`｜import 壞；停止鈕｜英文 reason 原樣顯示；時長 helper｜四處各寫一份；station 死程式碼｜重做後沒清；按鈕搜尋框｜點擊區焦點環缺；`Spend.tsx`｜連結缺 title；專案頁 chip｜Blocked 夾雜；測試｜兩條 @slow 偶發紅；報告寫法｜白話版待並排比較；stage 等子｜逐個喚醒無檢查；額度色調｜手機桌面門檻不同

entries: 52 listed, 52 in TODO

## Ready

- css-1 UI 樣式｜13 個死 class — 跑 `css-dead.js station-ui/src`，只剩 4 個 dead（`station-ui/src/components/Settings.css:61` st-steps、Weekly.css:23–24、`station-ui/src/index.css:148`），另外 9 個已被刪；條目要改寫成 4 個 — do now
- docs-20 station 文件｜引用行號過期 — docs-check 對 `docs/90-agent/reference/station.md` 仍報 56 行 moved/gone，第一筆在 :228 指向已刪的 Live.tsx — do now
- render-8 Mobile 審查｜等重判 — `.fankeel/build/task-20261118T051205/render-mobile.txt:1` 仍是 brain 自裁 ship，第二輪 reviewer 判的 fix/polish 沒有獨立重判 — do now
- station-105 `render-main.tsx`｜import 壞 — `station-ui/src/render-main.tsx:1` 自稱 TEMPORARY render harness、從未提交，仍 import 已刪的 Live；沒有任何進行中的任務擁有它，該刪 — do now
- station-106 停止鈕｜英文 reason 原樣顯示 — 一半成立：`Mobile.tsx:478` 的 403 已有中文，409 仍把英文 reason 接在「停不了：」後面；`Session.tsx:130` 仍顯示原文 reason 或「回 403」 — do now
- station-107 時長 helper｜四處各寫一份 — 仍成立，而且 median 比條目寫的多兩份（`Session.tsx:37` medianOf、`Now.tsx:190` mediansOf） — do now
- station-108 station 死程式碼｜重做後沒清 — `live.ts:23` groupsOf、`live.ts:75` acctNames、`route.ts:7` OldKey 仍在；`model.js:167` spendToday 唯一的使用者是要刪的 render-main.tsx，所以要排在它後面 — do now
- station-ui-1 按鈕搜尋框｜點擊區焦點環缺 — `button.tsx:23` 仍是 h-9、只有 pointer-coarse 升到 h-11；`Docs.tsx:415` 的 input 仍沒有 focus-visible — do now
- station-ui-2 `Spend.tsx`｜連結缺 title — `Spend.tsx:223` 的連結仍沒有 title — do now
- station-ui-3 專案頁 chip｜Blocked 夾雜 — `Projects.tsx:159` 仍寫「Blocked N 天」 — do now
- station-ui-4 手機 /m 分頁｜間距只有 4px — `Mobile.css:16` 與 `:110` 的 gap 仍是 4px，但這是新版外觀的微調，版面可能改回去，所以移到 Blocked — waiting on station 版面重新設計的任務決定新舊版
- station-ui-5 Docs 搜尋列｜專案名被截 — `Docs.css:48` 的 .dk-mid-h 仍是 flex-shrink: 10000，同樣是新版外觀的微調，移到 Blocked — waiting on station 版面重新設計的任務決定新舊版
- test-27 測試｜兩條 @slow 偶發紅 — `docs/01-guide/troubleshooting.md` 沒有 render-max 或 EADDRINUSE 的說明，原因仍沒查 — do now
- prose-1 報告寫法｜白話版待並排比較 — 你挑了乙，也就是候選寫法；build 寫 `.fankeel/prose.md`、設 prose.style custom、補判決檔 — do now
- foreign-1 別專案試跑｜本地 Trovara — 要你在 Trovara 用 fankeel 跑滿一週的真任務，這個 session 做不了；Trovara 的 `.fankeel/` 在 — needs the user
- pane-21 Pane｜Desktop 實機沒點過 — 要你在真的 Desktop 點六個 tab，上一輪 land 也沒點；可以在 plan 排成你親手做的一步 — needs the user
- cache-2 閒置 agent｜子代理回來仍重寫 — 等背景指令那一半已經落地成 `scripts/await.js` 的 resume:／wake: 行；另一半由這輪的等子喚醒處理，做完才能用 `conversation.js --rewrites` 重量，所以移到 Blocked — waiting on 這輪落地後重量

## Needs a decision

- cache-3 stage 等子｜逐個喚醒無檢查 — 你選了這輪就做；`lib/children.js:52` 仍只叫 brain 結束回合等，design 要定 brain 長等前怎麼交回、主控怎麼看子 agent — do now
- station-104 額度色調｜手機桌面門檻不同 — 你選了桌面 20/50；`Mobile.tsx:249` 改用和 `Now.tsx:41` 同一個函式 — do now

## Blocked

- audit-1 Trovara 文件｜等新機器再搬 — Trovara 的 `.fankeel/docs.json` 仍是 preset phased，你還沒換新機器；重蓋今天日期 — waiting on 你換到新機器測試
- build-17 knip｜未用 export 檢查關著 — `npm view knip version` 是 6.45.1，和 11-11 量的同一版，沒有新版可試；重蓋今天日期 — waiting on knip 認得 CJS namespace 的新版
- chartroom-1 chartroom｜改動還沒補回上游 — 你 11-09 決定先用好這份再拉出去，沒有新的決定；重蓋今天日期 — waiting on chartroom 獨立拉出去的時候
- station-103 station｜等版面重新設計任務 — registry 裡沒有 station 版面重新設計的任務；條目要補上你這次說「以前的版本比較好讀」，以及先並排新舊截圖的做法 — waiting on 那個任務開出並做完
- test-19 測試｜整套太慢，等閒時重量 — 現在機器上有 11 個 node.exe，門檻是個位數，所以沒量；重蓋今天日期 — waiting on node.exe 降到 9 以下

## Watch

都還沒滿 60 天（orient 印 0 stale），所以都照留，不問。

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

- modules: docs/01-guide/tailscale-setup.md — not touched — 只在 source_of_truth 列 Mobile.tsx
- modules: station-ui/src/lib/answer.js — not touched — 只 import model.js 的 RECOMMENDED、bareLabel
- modules: station-ui/src/lib/palette.js — not touched — 寫死 '#/docs'，不 import route.ts
- modules: station-ui/src/lib/poll.js — not touched — 只 import parseStation
- modules: docs/01-guide/getting-started.md — not touched — 只連到 station.md
- modules: docs/01-guide/profile.md — not touched — 只在 source_of_truth 列 station.md
- modules: docs/01-guide/station.md — not checked
- modules: skills/fankeel-station/SKILL.md — not touched — 只連到 station.md
- modules: skills/fankeel/SKILL.md — not touched — 只連到 station.md

planned, not built: 10 頁，都是計畫檔與 bench 範例（例如 `docs/90-agent/plans/2026-11-16-handover-land-index.md`），沒有一頁管 station-ui
not found: none
unknown: 新舊 station 哪個好讀只從樣式檔推，沒有截圖並排；Watch 條目只看了標題與 orient 的 stale 數，沒有逐條讀內文
skipped: 1579 個沒有宣告樣式的檔（json、css 等）沒開，因為這次的 term 都是 tsx/js 函式名，掃描已經找到；2 個超過大小上限的檔不相關
users: docs/02-architecture/users.md — 這次盤點沒有對程式重核
considerations: stops=none; away=n; neighbours=none
branch: main（ahead 0、behind 0）
class: architectural — 等子喚醒要改 brain 與主控之間的交接，是別的程式依賴的介面
route: now: survey → design → plan → build → verify → land

reads:
.fankeel/build/task-20261118T155556/context.md — 本次查到的行號與現況，後面的站不必重讀
docs/90-agent/todo/cache-3.md — design 要定的交接方式與完成條件
docs/99-archive/2026-11-18-station-rework-c-cache-notes.md — 上一輪為什麼做不到等子 agent 那一半
lib/children.js — 子 agent 還沒回來時擋住交回的地方（:52）
docs/90-agent/todo/station-104.md — 額度色調，照桌面 20/50
docs/90-agent/todo/prose-1.md — 挑乙之後要寫的設定與判決檔
docs/90-agent/todo/css-1.md — 條目寫 13 個，現在只剩 4 個
docs/90-agent/todo/station-103.md — 要補上你對新舊版的看法

```json gate
{
  "plain": {
    "done": "我照你的三個選擇改了清單，也回答了你問的 station 新舊版。",
    "result": "do now 變成 14 條，route 加了 design；兩條新版外觀小修先擱，等版面重新設計的任務。",
    "decide": "你要決定 14 條 do now 是否進 design，以及你說的以前的版本是哪一版。",
    "risk": "我說新版比較難讀只是從樣式檔推的，還沒拿新舊截圖並排比過，所以可能看錯原因。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : TODO 全表盤點，14 條 do now 進 design 嗎？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Design (Recommended)", "description": "design 只定等子喚醒的交接方式，其餘 13 條直接進 plan；版面新舊交給 station 重新設計的任務。" },
        { "label": "Stay in Survey", "description": "留在 survey 改清單，例如兩條外觀小修也照做，或把新舊版面比較排進這一輪。" },
        { "label": "暫停", "description": "清單和你的三個選擇都留在報告裡，什麼都不動；下次回來從這裡接著走。" }
      ]
    },
    {
      "header": "舊版指哪版",
      "question": "你說以前的 station 比較好讀，指的是哪一版？",
      "multiSelect": false,
      "options": [
        { "label": "11-17 重做前的版本 (Recommended)", "description": "版面重新設計的任務就拿 11-17 重做開始前最後一個 commit 的畫面和現在的逐頁截圖並排給你挑。" },
        { "label": "更早的非 React 頁", "description": "那個任務改從 assets/station/ 留下的舊頁找出可比的畫面，再並排。" },
        { "label": "說不上來", "description": "那個任務先拍幾個時間點的版本並排，你看了再指哪一版。" }
      ]
    }
  ],
  "next": "盤點已照你的選擇改好：14 條 do now 待進 design，舊版指哪版待你說。"
}
```
