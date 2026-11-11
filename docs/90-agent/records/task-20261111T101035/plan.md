docs/90-agent/plans/2026-11-11-todo-patrol-5.md — 5 tasks

1. 英文封存設定頁補 390 寬測試與真實畫面（station-94） — tests/station-settings-detail-fit.test.js, .fankeel/render.json, assets/station/settings-detail.css（390 失敗時才改）
2. 實測近期 build 的平行度並寫報告（speed-6） — docs/90-agent/reports/2026-11-11-build-parallelism.md, scratch/build-parallel.js
3. knip 用最新版重量，iPhone 驗證降為 Watch（build-17、phone-qr-2） — docs/90-agent/todo/build-17.md, docs/90-agent/todo/phone-qr-2.md
4. `sessions.js --waits` 等待報表（sessions-4） — scripts/sessions.js, tests/sessions-waits.test.js
5. 判官盤點近 200 個 session 的攔截（away-9，user 任務） — 判決檔, docs/90-agent/todo/away-9.md

survey 有一處判斷錯了：英文封存頁溢出的 CSS 修正其實已在 65abd4c86 落地，條目沒有關，是因為上一輪 verify 沒拍到真實畫面，390 寬也沒有測試。所以任務 1 只補這兩件事。派工方式：任務 1、3、4 用 sonnet。任務 2 用 opus，因為「哪些序列化是不必要的」要從數字推論。任務 1 到 4 會一起派出。任務 5 是 user 任務，因為 `/fankeel-ask` 只能由你親手打，所以排在最後。

constraints: 9 lines, from map.md, CONTRIBUTING.md, package.json
lint: fankeel ledger — lint: clean
reviewer: 5 gaps, fixed（一條 390 的 CSS 修法反而會讓說明框變寬，已改成貼齊問號並縮窄；其餘是 Files 漏列，以及 knip 版本號寫死）
intends: none
commit: 388d6b276..4906f2c19（計畫檔已提交）

reads:
docs/90-agent/plans/2026-11-11-todo-patrol-5.md — 五個任務的程式碼與步驟
.fankeel/build/task-20261110T211738/verify.md — 上一輪說英文封存頁哪裡沒驗到
scripts/sessions.js — 任務 4 要改的檔
docs/90-agent/judgements/2026-11-10-state-machines-time-waste.md — --waits 的分類規則（277-291 行）與完成條件（336 行）

```json gate
{
  "plain": {
    "done": "我寫好 5 個任務的計畫並已提交，lint 是 clean；reviewer 找出 5 個缺漏，我都已補上。",
    "result": "封存頁的 CSS 其實已經修好，所以任務 1 只補 390 寬的測試和真實畫面；另外四個任務是平行度報告、knip 重量加 iPhone 降為 Watch、--waits 報表，以及由你發起的判官盤點。",
    "decide": "核可這份計畫，開始 build。",
    "risk": "knip 的 npx 可能又被權限擋下，那時要由你來跑；判官掃 200 個 session 會用掉不少額度；390 寬會不會溢出，要等測試跑了才知道。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : TODO 全表盤點，照這 5 個任務開始 build？",
      "options": [
        {"label": "Go to Build (Recommended)", "description": "開工：任務 1 到 4 一起派出（任務 2 用 opus，其餘 sonnet），做完後再請你打 /fankeel-ask 跑判官。"},
        {"label": "Stay in Plan", "description": "計畫有要改的地方就留在這裡，例如任務 2 改用 sonnet，或把判官盤點移出本輪；改完再問一次。"},
        {"label": "暫停", "description": "先停在這裡，什麼都不動；計畫檔已提交，之後可直接從 build 接著做。"}
      ]
    }
  ],
  "next": "計畫已寫好並提交（5 個任務），等你核可後開始 build"
}
```
