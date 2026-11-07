# Plan：TODO 全表盤點 11-08

docs/90-agent/plans/2026-11-08-patrol-index.md — 9 組，34 tasks

- A 桌面站骨架屏（3）— `assets/station/session-talk.js`、`assets/station/session-body.js`、`assets/station/session-talk.css`
- B 手機頁：間距、主按鈕、轉發 gate 頁（7）— `assets/station/mobile.css`、`assets/station/mobile.js`、`scripts/station.js`、`lib/gatepage.js`
- C gate 版面重新設計（4）— `docs/90-agent/reference/gate-layout.md`、`assets/station/gate-frame.*`、`lib/stages.js`、`lib/handoff.js`
- D board 好用（5）— `lib/diagram/labels.js`、`lib/diagram/loops.js`、board 渲染與編輯
- E CLI 2.1.319 花費（3）— `lib/hookusage.js`、`lib/station.js`
- F 拆最長測試檔（5）— `tests/bench-projects.test.js` 拆檔
- G 整套裡紅的三個 station 測試（3）— 三個 station 測試檔
- H 主 skill 瘦身設計（1）— `docs/90-agent/plans/2026-11-08-skill-slim-detail-design.md`
- I 實測與重量（3）— 新紀錄、`docs/90-agent/todo/build-17.md`、`docs/03-decisions/2026-11-05-away-entrance.md`

build order: B、C、D、E、F、G 先並行；A 等 B；H 等 C；I 的 iPhone `user` 任務等 B。

constraints: 104 lines across 9 group plans, each from `map.js`（HEAD cbe611029）、CONTRIBUTING.md、package.json
lint: 9 × `fankeel ledger — lint: clean`
reviewer: 9 reviewers, 27 gaps, fixed (the `Create:` suggestions kept as `Modify:` per fankeel-plan); C gained a task for the AskUserQuestion shape
intends: 60 paths, neighbours none
需要你動手的 `user` 任務：A、B、C、D、E 各一個看畫面確認，I 有 auto mode 硬停（找不到紀錄時）與 iPhone 掃配對 QR。

```json gate
{
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : TODO 全表盤點 11-08，九組 34 項開工？",
      "options": [
        {"label": "Go to Build (Recommended)", "description": "核准索引與九份 plan（34 項，lint 全乾淨、review 的 27 處已修），依 build order 開工：B、C、D、E、F、G 先並行，A 等 B，H 等 C；各組要你看畫面的 user 任務在該組最後當場做。"},
        {"label": "Stay in Plan", "description": "手機轉發 gate 頁上的 tune overlay 預設只能檢視、不能調整；若要在手機上也能調，留在 plan 改 B 組。"},
        {"label": "暫停", "description": "先不開工，next 設為「plan 已寫完待核准，九組 34 項」，之後再接。"}
      ]
    }
  ]
}
```
