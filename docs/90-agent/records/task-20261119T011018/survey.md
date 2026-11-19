# TODO 全表盤點 — survey

> fankeel map — F:\ymlab\fankeel\.fankeel\map.md
> 3009 markdown files, 10 planned, not built, 758 retired, 946 undeclared

> fankeel survey — 4209 files, matching: mainrow, pressremote, sname, since
> source: git
> skipped: 2 over the size cap, 1580 with no pattern for their extension
> hooks/pane-status.ts:343  function mainRow(...)
> hooks/pane.ts:755  async function pressRemote(...)

結論：48 條全看過，10 條這輪可以做，3 條要你決定，7 條還在等，28 條 Watch 留著。

- do now：Pane｜main 列多餘；Mobile 審查｜等重判；停了沒收卡｜時長顯示 —；手機 /m 分頁｜間距只有 4px；Docs 搜尋列｜專案名被截；TODO 卡片｜Blocked 英文殘留；手機問答框｜選項框僅20px；過渡 re-export｜沒人刪；Pane｜Desktop 實機沒點過；knip｜未用 export 檢查關著

entries: 48 listed, 48 in TODO

## Ready
- pane-29 Pane｜main 列多餘 — `hooks/pane-status.ts:343` 的 mainRow 還在畫 main 列 — do now
- render-8 Mobile 審查｜等重判 — `render-mobile-r1.txt:1` 原判 fix/polish，`render-mobile.txt:1` 的 ship 是 brain 自己裁的 — do now
- station-109 停了沒收卡｜時長顯示 — — `Sessions.tsx:326` 仍是 `since(k.oldest ?? NaN) ?? '—'`，原因未查 — do now
- station-ui-4 手機 /m 分頁｜間距只有 4px — `Mobile.css:113` 的 .m-seg 仍是 gap: 4px — do now
- station-ui-5 Docs 搜尋列｜專案名被截 — `Docs.css:49` 的 .dk-mid-h 仍是 flex-shrink: 10000 — do now
- station-ui-6 TODO 卡片｜Blocked 英文殘留 — `TodoPanel.tsx:15` 與 `:67` 仍寫 Blocked — do now
- station-ui-9 手機問答框｜選項框僅20px — `Mobile.css:60` 的選項 input 仍是 20px — do now
- station-ui-7 過渡 re-export｜沒人刪 — 已由 commit 245d69055 刪掉，`sessions.ts:5` 改從 format 匯入；只剩關檔 — do now
- pane-21 Pane｜Desktop 實機沒點過 — 要人在 Desktop 上點六個 tab，agent 做不到；plan 排成你親手做的一步 — do now
- cache-2 閒置 agent｜子代理回來仍重寫 — 交回改走 fanout（commit b0efa8a07）已落地，只剩用 `conversation.js --rewrites` 重量 — waiting on 一個改版後的 session 重量，移到 Blocked
- prose-1 報告寫法｜白話版待並排比較 — 判決檔末尾記你選了乙，`.fankeel/prose.md` 已是候選，`prose.style` 已是 custom — waiting on 再跑兩個任務後問要不要留，移到 Blocked
- foreign-1 別專案試跑｜本地 Trovara — Trovara 的 .fankeel 在，但一週試跑還沒開始 — needs the user

## Needs a decision
- pane-30 Pane｜遠端 chip 沒反應 — `hooks/pane.ts:771` 被拒只寫 logOnce — needs the user
- station-ui-8 專案Sessions頁｜點擊區不足 — `Projects.tsx:262` 的區間按鈕仍低於 44px — needs the user
- cache-3 stage 等子｜逐個喚醒無檢查 — `lib/children.js:56` 已改成把扇出交給主控，只剩重量 — waiting on 同 cache-2 的重量，移到 Blocked

## Blocked
- build-17 knip｜未用 export 檢查關著 — `npm view knip version` 是 6.46.1，比上次量的 6.45.1 新 — do now：build 用新版重量一次，survey 不能跑 npx
- test-19 測試｜整套太慢，等閒時重量 — 現在 node.exe 有 9 個，條目要「降到 9 以下」 — waiting on 機器更閒，重蓋日期
- station-103 station｜等版面重新設計任務 — registry 裡沒有版面重新設計的任務 — waiting on 那個任務開出，重蓋日期
- chartroom-1 chartroom｜改動還沒補回上游 — 上游 Chartroom HEAD 仍是 77bef70 — waiting on 要獨立拉出去時，重蓋日期
- audit-1 Trovara 文件｜等新機器再搬 — 沒有換機器的紀錄 — waiting on 新機器，重蓋日期

## Watch（0 條超過 60 天，全部 keep）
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

- modules: docs/01-guide/profile.md — touched — 它描述 Pane 各列，拿掉 main 列時要一起改
- modules: docs/01-guide/what-runs.md — not touched — 只把 hooks/pane.ts 列為來源
- modules: docs/01-guide/tailscale-setup.md — not touched — 只把 Mobile.tsx 列為來源

planned, not built: 有 10 頁，沒有一頁跟這輪的條目有關
not found: none
unknown: station-109 時長顯示 — 的原因（k.oldest 是 null，還是 since 回 null）要 build 去查
skipped: 1580 個檔沒有宣告樣式（大多是 md、css、json），這輪靠直接打開條目指的行，不靠掃描
users: none — 這輪只修 station 既有頁面，不改角色地圖
considerations: stops=none; away=n; neighbours=none
branch: main, ahead 0；另外 `.fankeel/profile.json` 有沒 commit 的改動，我誤跑 map.js 又多了 `docs/90-agent/todo/.fankeel/`，可以刪
class: 照開始時的 route — TODO 全表盤點固定走 survey,plan,build,verify,land
route: unchanged

reads:
.fankeel/build/task-20261119T011018/context.md — 這輪查過的行都記在這
docs/90-agent/todo/station-109.md — 唯一原因未查的條目
.fankeel/build/task-20261118T051205/render-mobile-r1.txt — 手機頁要重判的四項
docs/90-agent/todo/pane-21.md — 實機要點的五件事

```json gate
{
  "plain": {
    "done": "我看完 TODO 的 48 條，每條都打開它指的程式行、registry 或上游版本核對過。",
    "result": "10 條這輪可以做，多半是 station 與 Pane 的小修；7 條還在等；28 條 Watch 都沒過期，全部留著。",
    "decide": "你要決定三件事：Trovara 一週試跑何時開始、遠端 chip 被拒時怎麼辦、兩頁的點擊區要不要加大。",
    "risk": "我沒跑 knip 新版，也沒在 Desktop 點過 Pane，因為 survey 不能跑 npx，也沒有手；另外 profile.json 還有沒 commit 的改動。"
  },
  "questions": [
    {
      "header": "Survey→Plan",
      "question": "Survey -> Plan | fankeel : TODO 全表盤點，照這份分類進 plan 嗎？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Plan (Recommended)", "description": "plan 排 10 條 do now，多半是 station 與 Pane 的小修，其中一步要你在 Desktop 親手點 Pane；另外 7 條改成等待並重蓋日期。" },
        { "label": "Stay in Survey", "description": "你覺得哪條分錯了，就留在 survey 改分類，再問一次。" },
        { "label": "暫停", "description": "先停在這裡，分類照寫在報告裡，下次從 plan 接著做。" }
      ]
    },
    {
      "header": "Trovara 試跑",
      "question": "別專案試跑：Trovara 一週試跑要從今天開始嗎？",
      "multiSelect": false,
      "options": [
        { "label": "今天開始 (Recommended)", "description": "從 11-19 起 Trovara 的任務都走 fankeel，11-26 跑 sessions.js --breakdowns 寫報告；條目改成等到 11-26。" },
        { "label": "再延後", "description": "條目改成等待，等你說開始再算一週。" }
      ]
    },
    {
      "header": "遠端 chip",
      "question": "Pane 遠端 chip 被拒時要怎麼處理？",
      "multiSelect": false,
      "options": [
        { "label": "顯示原因 (Recommended)", "description": "被拒時 chip 寫「session 在跑，等它停下或打 /remote-control」，並加測試鎖住；之後在 Desktop 實測閒置與跑 turn 兩種情況。" },
        { "label": "拿掉 chip", "description": "Pane 不再放這顆按鈕，你改用 /remote-control。" },
        { "label": "先不動", "description": "條目留在待決定，下次盤點再問。" }
      ]
    },
    {
      "header": "點擊區",
      "question": "專案頁與 Sessions 頁的按鈕不到 44px，要加大還是記成只給桌面用？",
      "multiSelect": false,
      "options": [
        { "label": "加大到 44px (Recommended)", "description": "build 把兩頁的按鈕加高或擴大點擊區，render 的 a11y 檢查就不再報。" },
        { "label": "記成只給桌面", "description": "不改樣式，在文件記下這兩頁只給滑鼠用；a11y 檢查仍會報，要另外讓它略過。" },
        { "label": "先不動", "description": "條目留在待決定，下次盤點再問。" }
      ]
    }
  ],
  "next": "照 survey 的分類進 plan，排 10 條 do now，先答三個決定。"
}
```
