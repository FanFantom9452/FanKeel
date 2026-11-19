# survey — TODO 全表盤點 + station 版面重新設計（從手機 /m 開始）

結論：6 條 Ready 在程式碼裡都還成立，全部 do now；「station｜等版面重新設計任務」等的就是這個任務，所以解除封鎖、一起做。重新設計還缺使用者的話：/m 哪一頁、哪個動作難用，以及 users.md（記錄誰用這個畫面、怎麼用的說明頁）要不要加 `nature: app`，這兩件在 gate 一起問。

> fankeel map — 3038 markdown files, 10 planned, not built, 771 retired, 956 undeclared（HEAD f411a6be3）

> fankeel survey — 4217 files, matching: m-away-sum, design.phone, handoffpath, commitpath, mobile
> source: git
> skipped: 2 over the size cap, 1580 with no pattern for their extension
> declarations: lib/handoff.js:158 handoffPath, lib/handoff.js:162 commitPath, lib/mobile.js:182 mobileModel, station-ui/src/components/Mobile.tsx:649 Mobile …（另 400 筆未列）

- do now：build 報告檔名｜平行組互蓋；Pane｜Desktop 實機沒點過；手機 /m 離開列｜305 寬破版；手機 /m 列｜列間距只有 4px；station 新 bundle｜沒重拍；設定頁｜design.phone 沒得改；station｜等版面重新設計任務

entries: 44 listed, 44 in TODO

## Ready

- build-20 build 報告檔名｜平行組互蓋 — 看了 lib/handoff.js:158：`handoffPath` 不帶計畫名，`commitPath`（:162）已帶；lib/render.js:757 組報告路徑時也沒傳計畫。還成立，do now
- pane-21 Pane｜Desktop 實機沒點過 — 程式修正已在 hooks/pane.ts 落地，剩實機點六個 tab、看 hover；agent 點不了 Desktop，要使用者在 verify 親手點。do now
- station-ui-10 手機 /m 離開列｜305 寬破版 — station-ui/src/components/Mobile.css:87 的換行清單仍沒有 `.m-away-sum`（它只在 :86 的字級清單）。還成立，do now
- station-ui-11 手機 /m 列｜列間距只有 4px — Mobile.css:28 仍是 `.m-rows { gap: 4px; }`。還成立，do now
- station-ui-12 station 新 bundle｜沒重拍 — 已裝的 fankeel-dist 0.244.0 的 assets/station-v2/app.js 和原始碼相同，28888 現在送的是新版；但這些頁還沒在新版上拍過。do now
- station-ui-13 設定頁｜design.phone 沒得改 — station-ui/src/lib/profile-setup.ts:64 的標籤表沒有 `design.phone`，lib/profile.js:46 有這個鍵。還成立，do now

## Needs a decision

- pane-30 Pane｜遠端 chip 沒反應 — hooks/pane.ts:755 `pressRemote` 被拒時只寫 log，畫面不說原因。needs the user（gate 第四題）

## Blocked

- station-103 station｜等版面重新設計任務 — 它等的任務就是這一個，條件成立；移到 Ready，do now
- audit-1 Trovara 文件｜等新機器再搬 — fankeel 功能還沒全部落地（版面重新設計正在做）。waiting on 功能全部落地、換新機器；重蓋日期
- build-17 knip｜未用 export 檢查關著 — 這輪沒上網查 knip 的新版。waiting on knip 上游支援；重蓋日期
- cache-2 閒置 agent｜等改版後重量 — b0efa8a07 是今天 02:28 的 commit，之後跑過扇出（一次派出多個子 agent）的完整 session 就是這個任務。waiting on 這個任務跑完後用 conversation.js --rewrites 重量
- cache-3 stage 等子｜逐個喚醒等重量 — 同 cache-2 的條件。waiting on 這個任務跑完後重量
- chartroom-1 chartroom｜改動還沒補回上游 — 使用者還沒說要把 chartroom 獨立出去。waiting on 使用者決定獨立；重蓋日期
- foreign-1 別專案試跑｜Trovara 試跑中 — 日期 11-26 還沒到。waiting on 11-26
- prose-1 報告寫法｜乙版試用兩個任務 — custom 寫法上線後只跑完一個任務，這是第二個。waiting on 這個任務 land
- test-19 測試｜整套太慢，等閒時重量 — 現在還有別的 session 在跑。waiting on 機器閒下來重量三次；重蓋日期

## Watch

所有 Watch 的日期都在 60 天內，沒有過期要問的。

- audit-10 測試｜serve 重啟測試偶發紅 — keep
- await-15 測試｜await 閘門頁偶發紅 — keep
- away-5 auto mode 硬停｜沒實測紀錄 — keep
- design-18 設計走查｜缺漏留言待量 — keep（這個任務有畫面，算一次）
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

## 重新設計的起點

- station-ui/src/components/Mobile.tsx:76 — /m 有四個分頁：現在、等你、遠端、完成；「現在」裡又分三張卡：卡你、額度、進度（:83）。
- docs/02-architecture/users.md:43 — 只有一個角色 guest，沒有 `## Screens` 段，也沒有 `nature:` 行；所以 app 的設計規則（lib/designtraits.js:67）不會載入。
- skills/fankeel-design/rules/mobile-web.md:7 — 手機頁的設計規則已經有了。

- modules: lib/render.js — touched
- modules: scripts/await.js — touched
- modules: skills/fankeel-build/SKILL.md — touched — :250 寫死 `review-<n>.txt`，審查檔名要改
- modules: agents/fankeel-brain.md — not checked
- modules: agents/fankeel-render-reviewer.md — not checked
- modules: skills/fankeel-design/SKILL.md — not checked
- modules: skills/fankeel-design/design-guide.md — not checked
- modules: skills/fankeel-survey/SKILL.md — not touched — 只說明 users.md 怎麼寫
- modules: skills/fankeel-verify/SKILL.md — not checked
- modules: skills/fankeel-design/rules/app.md — not checked
- modules: skills/fankeel-design/rules/saas.md — not touched — saas 不在建議的 nature 裡
- modules: skills/fankeel-design/rules/screen-jobs.md — not checked
- modules: docs/01-guide/tailscale-setup.md — not checked
- modules: hooks/agent-end.js — not checked
- modules: hooks/brief.js — not checked
- modules: hooks/budget.js — not checked
- modules: hooks/dispatch-gate.js — not checked
- modules: hooks/gate-write.js — not checked
- modules: hooks/gate.js — not checked
- modules: hooks/guard.js — not checked
- modules: hooks/inject.js — not checked
- modules: hooks/resume.js — not checked
- modules: hooks/wake-gate.js — not checked
- modules: lib/gatereport.js — not checked
- modules: lib/guard.js — not checked
- modules: lib/landlog.js — not checked
- modules: lib/migrate-pack.js — not checked
- modules: lib/plain.js — not checked
- modules: lib/scratch.js — not checked
- modules: lib/shelf.js — not checked
- modules: lib/stagegate.js — not checked
- modules: +13 more — not checked

planned, not built: 10 頁，都和這個任務無關（handover-land 與 patrol-a 的計畫、bench 範例、improvement-brief）
not found: 無；五個詞都對到
unknown: /m 和桌面 station 哪幾頁、哪個動作難用；users.md 的 `nature:`
skipped: 1580 個沒有宣告樣式的檔（多半是 markdown 與圖檔），2 個超過大小上限；這次要找的是 CSS、TSX 與 JS，這些都掃到了，所以不再派 reader
users: docs/02-architecture/users.md — 缺 `## Screens` 與 `nature:`，design 要補
considerations: stops=none; away=n; neighbours=none
branch: main，與 main 同步（ahead 0、behind 0）
class: 盤點路線 — 使用者開頭就定了 survey,design,plan,build,verify,land；/m 重新設計是改已有的畫面，路線已帶 plan 與 design，夠用。沒派 git 歷史的 reader，Mobile.tsx 為什麼長這樣留給 design 查
route: unchanged

reads:
.fankeel/build/task-20261119T031644/context.md — 這次已讀的事實與行號
station-ui/src/components/Mobile.tsx — /m 全部畫面，重新設計的對象
station-ui/src/components/Mobile.css — 列距與換行兩條修正都在這裡
docs/02-architecture/users.md — 要補 Screens 與 nature
skills/fankeel-design/rules/mobile-web.md — 手機頁設計規則
lib/handoff.js — 報告檔名要帶計畫名
station-ui/src/lib/profile-setup.ts — 設定頁標籤表，要加 design.phone

```json gate
{
  "plain": {
    "done": "我逐條查了 TODO 的 44 條，並在程式碼裡核對 6 條 Ready 和手機 /m 的現況。",
    "result": "6 條 Ready 都還成立；版面重新設計那條等的就是這個任務，所以一起做，共 7 條 do now。",
    "decide": "請你說 /m 哪裡難用、users.md 要不要加 app、Pane 遠端 chip 這次要不要一起修。",
    "risk": "Pane 的 Desktop 實機點擊要你親手做；knip 新版這輪沒上網查；沒查 Mobile.tsx 的 git 歷史。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : TODO 全表盤點 + station 版面重新設計（從手機 /m 開始），照這份盤點進 design？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Design (Recommended)", "description": "7 條照 do now 做：6 條 Ready 加上 /m 重新設計；design 先畫 /m 的新版面給你看，再補 users.md 的 Screens 段。" },
        { "label": "Stay in Survey", "description": "盤點結果有不對的地方，例如某條其實已做完或不想做，留在 survey 改。" },
        { "label": "暫停", "description": "先停在這裡，盤點結果留著，之後從 design 接著做。" }
      ]
    },
    {
      "header": "/m 難用處",
      "question": "手機 /m 最常卡住你的是哪一種？可多選；也可以在「其他」寫是哪一頁、哪個動作。",
      "multiSelect": true,
      "options": [
        { "label": "慢", "description": "資料要等很久才更新，或按下去要等才有反應。" },
        { "label": "找不到", "description": "想看的東西不知道在哪個分頁（現在、等你、遠端、完成）或哪張卡（卡你、額度、進度）。" },
        { "label": "點不到", "description": "按鈕太小、列太擠，常點錯或點不中。" },
        { "label": "看不懂", "description": "一列字太多、狀態看不出來，要讀很久才知道要做什麼。" }
      ]
    },
    {
      "header": "nature",
      "question": "users.md 的 nature 要寫成什麼？加了 app，design 和渲染審查才會套用 app 的設計規則。",
      "multiSelect": false,
      "options": [
        { "label": "tool, app (Recommended)", "description": "station 是本機工具，/m 是手機上當 app 用的頁面，兩套規則都套用。" },
        { "label": "只寫 tool", "description": "只套用工具頁的規則，手機版不照 app 的規則畫。" },
        { "label": "只寫 app", "description": "整個 station 都照 app 的規則畫，桌面版也一樣。" }
      ]
    },
    {
      "header": "遠端 chip",
      "question": "Pane 的遠端 chip 按了沒反應，這次要不要一起修成「被拒時顯示原因」？",
      "multiSelect": false,
      "options": [
        { "label": "這次一起做 (Recommended)", "description": "chip 被拒時直接顯示原因，例如 session 正在跑，請等它停下或打 /remote-control；加測試鎖住，實機在 verify 由你按一次。" },
        { "label": "留到下一輪", "description": "這次不動，條目留在待決定，下次盤點再問。" }
      ]
    }
  ],
  "next": "回到這個任務時從 survey 的 gate 接著回答，答完進 design 畫 /m 新版面。"
}
```
