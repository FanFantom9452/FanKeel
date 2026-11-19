# Plan — 補派工量測

docs/90-agent/plans/2026-11-19-dispatch-measures-index.md — 5 tasks in 4 groups

1. A1 measure.tier（start／route／adopt／task）— scripts/task.js, tests/measure-tier.test.js
2. A2 measure.files 與 planTasks（land／intends）— scripts/task.js, tests/measure-size.test.js
3. B1 gate outcome 與 reason — lib/gates.js, tests/gates-outcome.test.js, tests/leave.test.js
4. C1 拒絕沒帶 model 的 general-purpose — hooks/guard.js, tests/guard-model.test.js, tests/guard.test.js
5. D1 registry.md 寫入新欄位 — docs/90-agent/reference/registry.md

build order: A、B、C 同時；A 的兩個 task 同改 scripts/task.js，所以先後做；D 等三組都完成。
dispatch: 每個 task 一個 implementer，opus、effort high（architectural 的下限）。
constraints: 各組 plan 的 Global Constraints 由各自的 planner 從 map.js 與 package.json 取。
lint: index clean；各組只剩別組的承諾（允許）。
reviewer: 4 位，各找到 1 個缺口，都已修正：
- A：`task.js task` 換任務時沒清 `measure` → Task 1 補重設與兩個測試。
- B：`tests/leave.test.js:301` 會變紅 → 改成 B 負責並在 Task 1 修。
- C：`tests/guard.test.js:721` 會變紅 → 改成 C 負責並在 Task 1 修。
- D：連到未 commit 的判決、欄位計數差一、多餘的 Read → 改成 code span、修計數與範例紀錄。

留給 audit：`docs/90-agent/reference/subagents.md:92-103` 說 Agent guard 只擋 fankeel-brain，C 做完後不再成立（mockup 早已讓它過時）。

不刪任何檔。

```json gate
{
  "plain": {
    "done": "四個 planner 寫了四組 plan，四個 reviewer 各找到一個缺口，四個都修好並 commit 了。",
    "result": "共 5 個 task，因為 A、B、C 改的檔互不重疊，所以三組可同時做，D 的文件最後寫。",
    "decide": "是否交棒讓 build 之後每站自動走建議選項，或每站照問。",
    "risk": "plan 裡的測試都還沒跑過，A 的 land 測試依賴 --root 與暫存目錄一致，planner 列為風險。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : 補派工量測，照 5 個 task 進 build？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)",
          "description": "核准 dispatch-measures-index.md 的 5 個 task；之後每站自動選建議項，push、merge 等排進收工清單。不刪任何檔。"
        },
        {
          "label": "Go to Build — 每站照問",
          "description": "核准同樣 5 個 task，但 build 之後每一站的 gate 都停下來問你。"
        },
        {
          "label": "Stay in Plan",
          "description": "沒有未決的計畫問題；選這個代表你想改 plan 的拆法或測試。"
        },
        {
          "label": "暫停 Plan",
          "description": "現在停下，next 設為「plan 完成並 commit，待進 build」。"
        }
      ]
    }
  ],
  "next": "plan 完成並 commit；下一步 build 依 index 的順序派 implementer。"
}
```
