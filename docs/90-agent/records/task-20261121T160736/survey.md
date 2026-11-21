# Survey — TODO 全表盤點

這輪可以直接做的有 5 條，要你在 Desktop 親手做或決定的有 4 條，5 條還在等，Watch 28 條全部留著。可做的 5 條裡，3 條程式早已改好，只差截圖；上一輪也是卡在同一處，因為 `render.js` 開拍前檢查時 28888 到 28891 這四個測試 station 沒有起來。

> fankeel map — 3227 markdown files, 29 planned, not built, 822 retired, 1047 undeclared（snapshot of HEAD 070a084a3）

> fankeel survey — 4306 files, matching: m-away-sum, highlightstyle, pressremote, remote_command
> source: git
> skipped: 3 over the size cap, 1584 with no pattern for their extension
> hooks/pane.ts:907  const REMOTE_COMMAND = 'remote-control'
> hooks/pane.ts:920  async function pressRemote($: EngineInterface, state: State): Promise<void> {
> station-ui/src/components/Mobile.css:50  .m-away-sum { display: block; min-inline-size: 0; overflow-wrap: anywhere; ...

- do now：手機 /m 離開列｜305 寬破版；station 新 bundle｜沒重拍；檔案頁語法色｜深色看不清；閒置 agent｜等改版後重量；stage 等子｜逐個喚醒等重量

entries: 42 listed, 42 in TODO

## Ready

- pane-21 Pane｜Desktop 實機沒點過 — 程式的前四點已修；`docs/90-agent/records/2026-11.md:2693` 記著實機十步延到收工清單，還沒人點 — needs the user
- station-ui-10 手機 /m 離開列｜305 寬破版 — `station-ui/src/components/Mobile.css:50` 的 .m-away-sum 已經會斷行，只差 305 與 412 寬的 render 審查 — do now
- station-ui-12 station 新 bundle｜沒重拍 — bundle 在 12b2d2da7 重建過，但 28888 的重拍沒做，因為上一輪 28888 到 28891 沒起（`.fankeel/build/task-20261121T100802/land.md:16`） — do now
- station-ui-21 k-ready 計畫｜第三項沒做 — 審查檔名（`agents/fankeel-brain.md:134`）與 users.md 的 nature、Screens（`docs/02-architecture/users.md:11`、`:53`）已做；剩你在 Desktop 按遠端 chip，再封存計畫 — needs the user

## Needs a decision

- pane-30 Pane｜遠端 chip 沒反應 — `hooks/pane.ts:920` 的 pressRemote 被拒時會用 toast 說原因（9deeda8a8），不用再選做法；剩你在 session 閒置與跑 turn 時各按一次 — needs the user
- station-ui-17 檔案頁語法色｜深色看不清 — `station-ui/src/components/FileViewer.tsx:64` 已有深淺兩套調色盤，不用再選配色；剩深淺主題各拍一次再關檔 — do now

## Blocked

- audit-1 Trovara 文件｜等新機器再搬 — 沒找到換機器的紀錄 — waiting on 換新機器，重蓋日期
- build-17 knip｜未用 export 檢查關著 — `npm view knip version` 今天仍是 6.47.0，跟上一輪一樣 — waiting on knip 新版，重蓋日期
- cache-2 閒置 agent｜等改版後重量 — 條件成立：b0efa8a07 之後的 session 539ef61c 有 transcript，`conversation.js --rewrites` 回「4 transcripts read, 0 at ×1.5 or more」；移回 Ready，照完成條件記錄後關檔 — do now
- cache-3 stage 等子｜逐個喚醒等重量 — 跟上一條用同一次量測，重寫同樣是 0；移回 Ready 一起關 — do now
- chartroom-1 chartroom｜改動還沒補回上游 — 上游 Chartroom 的 HEAD 仍是 77bef70 — waiting on 你決定把 chartroom 獨立出去，重蓋日期
- foreign-1 別專案試跑｜Trovara 試跑中 — 今天 11-22，還沒到 11-26 — waiting on 11-26
- station-103 station｜等版面重新設計任務 — 版面重新設計的任務已在 11-20 land（`task.js show --all`），條件成立；上一輪你選了這次不排，所以還缺你說出手機版哪裡難用 — needs the user
- test-19 測試｜整套太慢，等閒時重量 — 現在 node.exe 有 12 個，門檻是 9 以下 — waiting on 機器閒下來，重蓋日期

## Watch

Watch 有 28 條。`orient.js` 報 0 條過期（沒有一條超過 60 天），所以全部留著，這次不問。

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

- modules: docs/01-guide/profile.md — not touched — 這輪不改設定
- modules: docs/01-guide/what-runs.md — not touched — 沒有 hook 行為變動
- modules: agents/fankeel-render-reviewer.md — not touched — 只是照它拍
- modules: skills/fankeel-build/SKILL.md — not touched — 規則不變
- modules: skills/fankeel-design/SKILL.md — not touched — 這輪不走 design
- modules: skills/fankeel-design/design-guide.md — not touched — 這輪不走 design
- modules: skills/fankeel-survey/SKILL.md — not touched — 只照它做盤點
- modules: skills/fankeel-verify/SKILL.md — not touched — 規則不變

planned, not built: `docs/90-agent/plans/2026-11-19-station-redesign-k-ready.md` 與 `-l-bundle.md` 還沒封存，因為兩份都在等 Desktop 實點
not found: none
unknown: 我不確定 session 539ef61c 的 stage agent 有沒有真的等過子 agent；如果沒等過，量到的 0 證明不了 cache 那兩條已修好，build 要先確認這點
skipped: 1584 個沒有解析規則的檔（json、yml、授權檔），跟這幾條無關；條目檔我直接打開讀
users: docs/02-architecture/users.md — 只核對了 nature 與 Screens，沒有逐列跟程式比對
considerations: stops=none; away=n; neighbours=8 lines above
branch: main，ahead 0；工作樹有別人沒提交的改動（profile.json、evidence 檔）
class: patrol — 這輪都是既有流程的收尾，路線已經含 plan 與 verify，不用升級
route: unchanged

reads:
.fankeel/build/task-20261121T100802/land.md — 上一輪三條截圖沒拍成的原因與步驟
.fankeel/render.json — files、m-* 頁的拍攝設定
docs/90-agent/todo/cache-2.md — 完成條件與要記錄的量測
docs/90-agent/records/2026-11.md — Pane 實機十步與延後的三項收尾

```json gate
{
  "plain": {
    "done": "我查完 TODO 的 42 條，每條都打開程式、紀錄或 git 對過。",
    "result": "5 條這次可以做，4 條要你在 Desktop 親手做或說明，5 條還在等，28 條 Watch 留著。",
    "decide": "你要決定照這份清單進 plan，也要決定這次排不排 Desktop 實按，以及手機版難用點。",
    "risk": "三條截圖要先起 28888 到 28891 四個 station，上一輪就卡在這裡；cache 兩條的量測我不確定有沒有量到等子 agent；工作樹有別人沒提交的改動。"
  },
  "questions": [
    {
      "header": "Survey→Plan",
      "question": "Survey -> Plan | fankeel : TODO 全表盤點，照這份清單進 plan 嗎？",
      "options": [
        { "label": "Go to Plan (Recommended)", "description": "plan 會排兩組工作：先起四個測試 station，補拍手機離開列、新 bundle 與檔案頁深淺色三條的截圖；再寫下 cache 兩條的量測，然後關掉這兩條。" },
        { "label": "Stay in Survey", "description": "留在 survey，改某條的處置，例如把某條延到下次。" },
        { "label": "暫停", "description": "先停在這裡，下次從 plan 接著做。" }
      ]
    },
    {
      "header": "Desktop 實按",
      "question": "「Pane｜Desktop 實機沒點過」「Pane｜遠端 chip 沒反應」「k-ready 計畫｜第三項沒做」這三條都要你在 Desktop 照十步清單親手點，這次要排嗎？",
      "options": [
        { "label": "這次排進 build (Recommended)", "description": "build 收尾時我列出十步，你一次點完；點過就補 users.md 那句，並封存 k-ready 與 l-bundle 兩份計畫。" },
        { "label": "這次不排", "description": "三條留在 TODO，下次盤點再問；兩份計畫繼續開著。" }
      ]
    },
    {
      "header": "手機版難用點",
      "question": "station 版面重新設計已經 land，「station｜等版面重新設計任務」這條要怎麼處理？",
      "options": [
        { "label": "我來說哪裡難用 (Recommended)", "description": "你選 Stay in Survey 後說出哪幾頁、哪個動作難用，每一點各寫成一個能重做的步驟，再排進這輪。" },
        { "label": "已經不難用，關掉", "description": "這條照完成條件關檔，在條目裡記下你的說法。" },
        { "label": "這次不談", "description": "條目改回等待，下次盤點再問。" }
      ]
    }
  ],
  "next": "下次從 plan 接著做：補拍三條截圖、寫下 cache 兩條的量測，並問 Desktop 實按排不排。"
}
```
