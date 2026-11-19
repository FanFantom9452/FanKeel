# Design — 補派工量測

做法：把四項量測寫成只供量測用的新欄位（`measure.*`、`gates[].outcome/reason`）。既有的 `class` 不動，派工的模型下限也就不變；另外在 guard 加一個拒絕：fankeel 任務中派 general-purpose 沒帶 model 就擋下。

| file | change | dispatch |
|---|---|---|
| scripts/task.js | start／route／adopt 寫 `measure.tier`、`tierFrom`；intends 寫 `measure.planTasks`；land 寫 `measure.files`、`filesFrom` | implementer, opus |
| lib/gates.js | 每筆 gate 加 `outcome`（go/back/stay/other/typed）與 `reason` | implementer, opus |
| hooks/guard.js | 任務中 general-purpose／claude／未給型別且沒帶 model 就拒絕，`fork` 放行 | implementer, opus |
| docs/90-agent/reference/registry.md | 寫入新欄位的說明 | implementer, opus |

proves it done: 四組新測試 `measure-tier`、`gates-outcome`、`measure-size`、`guard-model` 現在失敗、做完後通過，條件寫在 spec 的「成功條件」段。
against the map: `.fankeel/map.md` 對 hooks/guard.js 的描述是「subagent dispatches 的 guard」，新的拒絕在這個範圍內，沒有牴觸；沒有 design-intent 頁講這四項。
unverified: Workflow 腳本裡的 `agent()` 會不會經過 PreToolUse 的 Agent hook。
spec: docs/90-agent/plans/2026-11-19-dispatch-measures-design.md

範圍決定（design 問過）：model 檢查只在 fankeel 任務進行中生效；沒說類別、帶 TODO 起的任務 measure.tier 記 patrol。

```json gate
{
  "plain": {
    "done": "照你選的規則改了 spec：帶 TODO 起的任務記 patrol，其餘照路線推，已 commit。",
    "result": "四項都只加新欄位，因為 class 決定派工的最低模型，推出來的難度另存在 measure.tier，所以不會讓巡查任務被抬成 opus。",
    "decide": "是否照這份 spec 進 plan，把四個檔拆成可平行的實作任務。",
    "risk": "Workflow 腳本內的 agent() 可能不經過 guard hook，那部分沒帶 model 的派工擋不到。"
  },
  "questions": [
    {
      "header": "Design→Plan",
      "question": "Design -> Plan | fankeel : 補派工量測，照這份 spec 進 plan？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Plan (Recommended)",
          "description": "核准 spec dispatch-measures-design.md（依判決 session-dispatch-efficacy）；plan 把四個檔拆成任務。"
        },
        {
          "label": "Stay in Design",
          "description": "沒有未決的設計問題了；選這個代表 spec 還有你想改的地方。"
        },
        {
          "label": "暫停",
          "description": "現在停下，next 設為「design 完成，spec 已 commit，待進 plan」。"
        }
      ]
    }
  ],
  "next": "design 完成，spec 已 commit；下一步進 plan 把四個檔拆成實作任務。"
}
```
