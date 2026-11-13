# design：gate 一次寫對

hook 把報告檔 json gate 當唯一原稿：四行接進題目卡片、機械差異與抄走樣用 `updatedInput` 代送、非退不可時一次列完、放行記一筆算首次通過率。

| file | change | dispatch |
|---|---|---|
| hooks/gate.js | 刪 plainUnprinted 一族；四行接進 question；大小寫／header 修正與 controlled 代送；退件合併；放行記 pass | implementer, opus |
| lib/handoff.js | 匯出 `gateHeader`、`stageWord`，加機械修正函式 | implementer, opus |
| lib/intercepts.js, scripts/sessions.js | `pass` 不進 total；`gates.firstTry`；多印一行 | implementer, sonnet |
| lib/stages.js, lib/render.js | 注入字面 `Go to Plan`；拿掉「先印四行」 | implementer, sonnet |
| skills/fankeel/SKILL.md, docs/90-agent/reference/enforcement.md, plain-language.md, .fankeel/map.md | 規則文字改成 hook 代印、代送 | implementer, sonnet |
| tests/gate-plain, gate-format, gate, intercepts, sessions-intercepts | 先寫會失敗的測試 | 同上各列 |

proves it done: gate-plain 測「沒印四行也放行且 question 以四行結尾」、gate-format 測「Go to plan 被改成 Go to Plan」「缺區塊與 header 錯同一封退件」、intercepts 測 pass 不進 total 與首次通過率；現行程式全部失敗。
against the map: .fankeel/map.md:55 說 gate.js 只驗證，要跟著改；沒有衝突的 current 頁。
unverified: 四行接進題目後，`answeredOf` 的重問比對（REPEAT_THRESHOLD）會不會因題目變長而失準，plan 要查。
spec: docs/90-agent/plans/2026-11-13-gate-first-try-design.md

```json gate
{
  "plain": {
    "done": "我實測了程式改題目和印提示行，再照結果寫好設計檔，四件改動各列了檔案和會失敗的測試。",
    "result": "程式改題目在 auto 模式也有效；提示行在桌面 app 看不到，所以四行改由程式接在題目下面。",
    "decide": "你要決定是否照這份設計進 plan；首次通過率只在指令輸出看得到，監控站不顯示。",
    "risk": "四行接進題目後，判斷「這題已經問過」的比對可能變不準，我還沒查，所以留給 plan 查。"
  },
  "questions": [
    {
      "header": "Design→Plan",
      "question": "Design -> Plan | fankeel : gate 一次寫對，照這份設計進 plan 嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Plan (Recommended)",
          "description": "核准 2026-11-13-gate-first-try-design.md：四行接進題目、代送、一次列完、記放行；通過率只在 sessions.js 看。"
        },
        {
          "label": "Stay in Design",
          "description": "留下加一項：監控站的 session 卡片也顯示首次通過率，不只 sessions.js 印。"
        },
        {
          "label": "暫停 Design",
          "description": "先停，next 寫成「從 plan 接手 gate 一次寫對」。"
        }
      ]
    }
  ],
  "next": "從 plan 接手 gate 一次寫對：依 2026-11-13-gate-first-try-design.md 拆任務"
}
```
