docs/90-agent/plans/2026-11-15-todo-sweep-index.md — 10 tasks，分四組

這一輪有十一條，超過一份 plan 三個 task 的上限，所以切成四組，A、C、D 同時做，B 等 A。

A Pane 畫法（docs/90-agent/plans/2026-11-15-todo-sweep-a-pane-draw.md）
1. 叫法統一、「開啟中…」與空 tab 文字 — hooks/pane-lang.ts, hooks/pane-status.ts
2. 圓盤不論 route 列在哪都畫出 — hooks/pane-svg.ts, tests/pane-svg.test.js
3. 照 mockup A 畫四種狀態與對比修正 — hooks/pane-svg.ts, tests/pane-svg.test.js

B Pane 互動（...-b-pane-input.md）
4. Hit 層滑過、只收左鍵、記成 Mark — hooks/pane-tabs.ts, hooks/pane.ts
5. 「開啟中…」Desktop 與終端共用，終端對等測試 — hooks/pane.ts, tests/pane.test.js

C 測試與被拒紀錄（...-c-suite-reject.md）
6. rejected.js 與 slimmer 接線 — scripts/rejected.js, agents/fankeel-slimmer.md, skills/fankeel-init/SKILL.md
7. retro 接線（land 與 retro-all） — agents/fankeel-retro.md, skills/fankeel-land/SKILL.md, skills/fankeel-retro-all/SKILL.md
8. suite.js 認出逾時成片紅 — scripts/suite.js, tests/suite-stall.test.js

D 報告與判決（...-d-reports.md）
9. Trovara 分支報告 — docs/90-agent/reports/2026-11-15-trovara-branches.md
10. 三張盲測結果寫進判決 84 — docs/90-agent/judgements/2026-11-12-design-ux-thinking-weak.md

你在 plan 期間加的「CLI 互動上完全相同就好」由第 1、5 項承接：終端的 Open station 按鈕一樣顯示「開啟中…」最多 5 秒，叫法一起改。B 組列了終端沒有對應的項目和原因：終端沒有 tab 列（`hooks/pane.ts:1053` 傳 `tab: undefined`），所以沒有 tab 跳轉和空 tab 文字；圓盤、hover、邊框對比只畫在 Svg 上。

每個 task 都派 opus、effort high，因為這個任務是 architectural 類，`lib/profile.js:461` 把下限抬到這裡。

constraints: 14、14、14、10 lines，from map.md、CONTRIBUTING.md、package.json（repo 沒有 CLAUDE.md）
lint: index clean；A clean；B 6、C 10、D 5 條都是別組的 promise 與 flow
reviewer: 4 個 fankeel-reviewer，8 gaps, fixed（空 Spend 卡對比、終端 todo 鍵、retro-all 沒接線、Files 漏列）

reads:
docs/90-agent/plans/2026-11-15-todo-sweep-index.md — 組別、共用介面、build 順序
docs/90-agent/plans/2026-11-15-todo-sweep-a-pane-draw.md — A 組三個 task
docs/90-agent/plans/2026-11-15-todo-sweep-b-pane-input.md — B 組與終端對等表
docs/90-agent/plans/2026-11-15-todo-sweep-c-suite-reject.md — C 組與 retro-all 大小上限
docs/90-agent/plans/2026-11-15-todo-sweep-d-reports.md — D 組
.fankeel/build/2026-11-15-pane-states/mockup-a.html — 使用者挑定的 Pane 樣子

```json gate
{
  "plain": {
    "done": "我把十一條拆成四組十個 task，派四個 planner 寫組計畫，再派四個 reviewer 審，審出的八個缺口都補了。",
    "result": "Pane 分畫法和互動兩組，終端照你的規則有同樣的「開啟中…」與叫法；suite 逾時、被拒紀錄、Trovara 報告和判決 84 各自成組。",
    "decide": "你要決定是否照這份計畫開始 build，以及之後要不要每站都問你。",
    "risk": "計畫裡的測試碼都沒跑過；淺色主題在 Desktop 會不會生效、hover 會不會送到點擊層，要你在 verify 親手試。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : TODO 全表盤點：Ready 五項，照四組十個 task 開始 build 嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)",
          "description": "核准計畫並開始 build：A、C、D 三組同時做，B 等 A 完成；之後每站都自動選 Recommended，不再停下來問。"
        },
        {
          "label": "Go to Build — 每站照問",
          "description": "核准計畫並開始 build，但 build、verify、land 每一站結束時仍停下來問你。"
        },
        {
          "label": "Stay in Plan",
          "description": "留在 plan 改計畫，例如調整分組、拿掉某一項，或改某個 task 派的模型。"
        },
        {
          "label": "暫停 Plan",
          "description": "停在 plan，四份組計畫都已寫好，下次從 build 接著做。"
        }
      ]
    }
  ],
  "next": "下次從 build 接著做：A、C、D 三組同時開工，B 等 A 完成。"
}
```
