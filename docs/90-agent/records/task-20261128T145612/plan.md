# Plan — TODO 驗收三段與 script 擋繞過

docs/90-agent/plans/2026-11-28-todo-acceptance-index.md — 7 組，16 tasks（worktree，145f19c00）

1. A lint（2）— lib/todolint.js, tests/todolint.test.js
2. B done（2）— lib/todo.js, tests/todo-done-verify.test.js
3. C cli（3）— scripts/todo.js, scripts/todo-check.js, scripts/record.js, docs/90-agent/reference/todo.md, agents/fankeel-todo-writer.md, 13 支 todo 測試
4. D negations（1）— lib/upstream.js, tests/upstream-negation.test.js
5. E entries（2）— docs/90-agent/todo/（72 條重寫）
6. F unowned（3）— 6 份 skill、registry.md、14 支既有測試
7. G surfaces（3）— lib/stages.js, scripts/station.js, hooks/pane-survey.ts 與三支測試

build order: A、D；B 等 A；C 等 A、B；E、F、G 等 C、D

constraints: 各組計畫的 Global Constraints，取自 map.js（HEAD 259f4d72d）
lint: index clean；各組只剩他組承諾的 promise-with-no-task，E 兩條目錄 Modify 刻意保留（72 檔塞不進檔數上限，改 glob 等於繞 lint）
reviewer: 9 gaps — 8 fixed，1 kept（mutation 由 verify 站的 mutator 做）

計畫中實跑過的：A 的程式在 scratch 組起來 33 測試全過，六條檢查各拿掉一次各紅一個；D 的程式 7 測試過、tests/upstream.test.js 32 過。B、C、E、F、G 的程式依賴 A／B 尚未存在，沒跑。

設計改動（plan 站量到後改的）：§5 誤抓只降到 8 與 10 條，不是「只剩真正的不採用行」；設計稿已照實改寫，剩下的記成 TODO。

found:
- negations 仍誤報判決的引用與選項行（8／10 條） — upstream-1
- station 新增 TODO 的表單沒顯示三段格式 — station-ui-28
- Pane TODO 詳情的驗收欄仍標「完成條件：」 — pane-39

風險：
- B 的 `heard` 要求你的話「單獨出現」（前後是開頭、結尾、空白或標點），「放棄回答功能」不算說了「回答功能」；故意寫嚴。
- PM station 任務（f063967d）也寫 docs/90-agent/todo/；E 重寫時要避開它新增的條目。
- scripts/station.js 可能被鄰座認領；G 只改 :404-428。

```json gate
{
  "plain": {
    "done": "我把設計拆成七組 16 個 task，派一個 reviewer 對設計和計畫，找到 9 個問題修了 8 個，另外記了 3 條範圍外的 TODO。",
    "result": "A 和 D 的程式在暫存區跑過，測試全過；其他五組要等 A、B 的程式寫出來才能跑。",
    "decide": "你要決定照這份計畫開始 build；land 時會刪主 checkout 裡三條注入分段 TODO 的未追蹤舊檔（worktree 已有副本）。",
    "risk": "判決誤抓只降到 8 和 10 條；比對你說的話的規則寫得很嚴；PM station 任務也在寫 TODO 目錄。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : TODO 驗收三段與 script 擋繞過，照七組計畫開始 build？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)", "description": "核准 16 個 task 並交棒，之後自動走 Recommended。刪除：F:/ymlab/fankeel/docs/90-agent/todo/inject-8.md、-9、-10。" },
        { "label": "Go to Build — 每站照問", "description": "核准同一份計畫，但 build 之後每一關都停下來問你。" },
        { "label": "Stay in Plan", "description": "沒有待決的事；留下只能再改計畫的拆法。" },
        { "label": "暫停 Plan", "description": "先停在這裡；next 記成 plan 待核准。" }
      ]
    }
  ],
  "next": "plan 待核准：七組 16 個 task"
}
```
