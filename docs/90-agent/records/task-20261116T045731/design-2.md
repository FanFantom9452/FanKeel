# Design：dispatch.workflow

profile 打開時，survey、verify、audit 的站 agent 與判官把 reader 清單交給新的 `scripts/fanout.js`，由它寫出依 `dispatch.inflight` 分批的 Workflow script；主對話沿用 build 現有的 `workflow:` 交接去跑它。

| file | change | dispatch |
|---|---|---|
| lib/profile.js、docs/01-guide/profile.md | 加 `dispatch.workflow` 布林鍵，重產表格 | implementer, opus |
| lib/fanout.js、scripts/fanout.js、tests/fanout.test.js | 產生分批的 Workflow script，寫檔並印 `workflow:` | implementer, opus |
| lib/render.js | 開關打開時，survey／verify／audit 的 brief 改用 fanout.js | implementer, opus |
| agents/fankeel-judge.md、hooks/brief.js、skills/fankeel-ask/SKILL.md | 判官交 script、主控跑完交回結果 | implementer, opus |
| skills/fankeel/SKILL.md | 寫明 profile 打開就是使用者的常備要求 | implementer, opus |

proves it done: `fanoutScript` 給 7 個 item、`inflight: 3`，在 stub 下最多同時 3 個、分 3 批、回傳 7 筆；開關打開時 survey brief 含 `scripts/fanout.js`。今天兩者都失敗。開關沒設時所有 brief 逐字不變。
against the map: 沒有衝突，map 只列了一份舊判決 `2026-10-10-workflow-gaps.md`。
unverified: 宿主會不會把「profile 打開＋skill 文字要求」當成開法，要到 verify 實跑一次 `/fankeel-ask` 才知道。
spec: docs/90-agent/plans/2026-11-16-dispatch-workflow-design.md

```json gate
{
  "plain": {
    "done": "我讀了交接、script 產生器與 profile 的寫法，寫好 spec，範圍照你選的四類扇出。",
    "result": "開關打開時，四類 reader 扇出改成一支 Workflow script，主對話跑完再把結果交回；同時跑幾個照 dispatch.inflight 分批。",
    "decide": "要不要照這份 spec 進 plan。",
    "risk": "宿主會不會因為 profile 打開就允許開 Workflow，要到 verify 實跑才知道；Workflow 不能設同時上限，所以只能在 script 裡分批。"
  },
  "questions": [
    {
      "header": "Design→Plan",
      "question": "Design -> Plan | fankeel : dispatch.workflow，照這份 spec 進 plan 嗎？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Plan (Recommended)", "description": "照 spec 拆成 plan task：profile 鍵、fanout.js、站 agent brief、判官交接、skill 文字；開關沒設時行為逐字不變。" },
        { "label": "Stay in Design", "description": "判官那段的交接方式要改時選這個，例如判官不改、只做三個站。" },
        { "label": "暫停 Design", "description": "停在 design，spec 留著，回來從 plan 接著做。" }
      ]
    }
  ]
}
```
