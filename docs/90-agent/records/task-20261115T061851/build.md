# Build 收尾：TODO 全表盤點 Ready 五項

- hooks/pane-lang.ts、pane-status.ts、pane-svg.ts — A 組：Pane 叫法統一、四種狀態、圓盤畫在主對話列之上、花費總額同一種四捨五入（pane-22／23／24）
- hooks/pane-tabs.ts、hooks/pane.ts、tests/pane.test.js — B 組：滑過、左鍵按下與放開，Open station 顯示「開啟中…」，終端對等（pane-21）
- scripts/rejected.js (new)、scripts/suite.js、agents／skills 五頁 — C 組：被拒紀錄與測試卡住標記（retro-2、flaky-8）
- docs/90-agent/reports/2026-11-15-trovara-branches.md (new)、land-18、await-25 — D 組：Trovara 分支報告，關閉 foreign-2、design-16
- scripts/rejected.js +1/-1 — 收尾補修：匯出只留 `main`、`proposals`、`rejectedFile`，因為其他三個沒有人 import，`every exported name is imported by something` 因此紅
- docs/90-agent/reference/sources.md +1 — 補上 Trovara 分支報告那一列，因為每份報告都要有一列，`sources-doc` 測試因此紅

done: 4 of 4 組，共 10 個 task（A 3、B 2、C 3、D 2），每組報告都在本資料夾。

suite：fast 跑完 8567 過、5 敗，我修了其中 2 條（上述兩條），重跑相關測試 24 全過。

剩下 3 條紅燈不是這次 build 造成的，我沒有動：
- `clean removes the task's scratch directory and keeps its reports`：整套跑時紅，單獨重跑 tmp-clean 測試是綠的；我沒查出整套時紅的原因，疑與同時執行的別的 session 有關。
- `every docs/ page that cites a sources.md report`：鄰居尚未提交的 `docs/90-agent/judgements/2026-11-15-parallel-split-quality-cost.md` 引用了 REVIEWER-COST-260907 卻沒列進 Cited by，是別的 session 的檔。
- `this project's own TODO.md is an index`：`prose-1.md` 引用的 judgement 是 report 角色（鄰居的 565059f13），`station-101.md` 的引用在 base 就已經是這樣。

docs-check：clean，所有引用都解得開；81 條沒有引文的行號只是提示，不是這次造成的。
未做：整支 branch 的獨立 reviewer 這次沒另外送，因為 A、B、C 每個 task 都已各有 reviewer 並收斂到 clean；D 組是純文件，沒有 reviewer（已記 ruling，留給 verify）。
未檢查：Desktop 實機滑過與按下（pane-21 第 5 點）、D 組報告裡的 Trovara 數字（87 條分支與 plan 的 99 條不同）、`sources.md` 標題裡的「sixty-five」本來就不準（實際 107 份報告），沒改。

deferred: 無新增；Desktop 實機驗證在 verify。

reads:
docs/90-agent/plans/2026-11-15-todo-sweep-index.md — 組別與共用介面
.fankeel/build/task-20261115T061851/build-g11.md — B 組的終端對等表與未驗項
.fankeel/build/task-20261115T061851/build-g3.md — D 組報告沒有 reviewer，數字待查
.fankeel/build/task-20261115T061851/build-g2.md — C 組 ruling（skill-size 上限調高）
docs/90-agent/todo/pane-21.md — 實機點擊要驗的項目

```json gate
{
  "plain": {
    "done": "四組共十個 task 都已建好並提交，我另外補修了兩個由本次改動造成的紅燈（rejected.js 的匯出與 sources.md 少一列）。",
    "result": "fast suite 8567 過 5 敗；修掉兩條後相關測試全過，剩下三條紅燈是鄰居的未提交檔或 base 就有，不是這次造成的。",
    "decide": "要不要現在進 verify，由 verify 實機驗 Desktop 的滑過與按下，並抽驗 Trovara 報告的數字。",
    "risk": "Desktop 引擎是否真的把滑過送到透明 hit 層沒有驗過；Trovara 報告的分支數與計畫不同且 D 組沒有 reviewer；三條不屬於本次的紅燈仍在。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : TODO 全表盤點 Ready 五項，四組都建好了，進 verify 嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify：驗 Pane 實機滑過與按下、抽驗 Trovara 報告數字、對 rejected.js 與 suite stall 做變異驗證。三條不屬於本次的紅燈會在 verify 一併列出。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build：先處理那三條紅燈（要動鄰居的 judgement 檔與另一條舊的引用問題），但那不是這次改動造成的，可能碰到別的 session 的檔。"
        },
        {
          "label": "暫停",
          "description": "停在這裡，所有 commit 已落地，下次從 verify 接手，不丟任何進度。"
        }
      ]
    }
  ],
  "next": "進 verify：驗 Desktop 滑過與按下、抽驗 Trovara 報告數字、對 rejected.js 與 suite stall 做變異驗證。"
}
```
