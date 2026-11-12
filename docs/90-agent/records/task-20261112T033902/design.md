# design — survey 漏模組：量漏、鄰居對帳、分站裁切、survey 改 opus

照判決 85 做三步加 survey 改 opus：`survey.js` 多兩個模式（`--miss` 量漏、`--neighbours` 列鄰居），`context.js` 蓋站名並由 `slice` 依站與檔案挑行，三個注入點改呼叫它，survey 的 dispatch 句加 `'survey'`。

| file | change | dispatch |
|---|---|---|
| scripts/survey.js | 加 `--miss`、`--neighbours`；`--check-report` 多查 `modules:` 缺列 | implementer, opus |
| scripts/context.js | `add` 蓋 `[stage]`；匯出 `slice(entries,{stage,paths})`、上游表、各站上限 | implementer, opus |
| lib/render.js | :701、:964 改用 `slice`，paths = claims | implementer, opus |
| scripts/ledger.js | `prefix()` 改用 `slice`，paths = 該組 `Files:` | implementer, opus |
| lib/stages.js | :791 加 `'survey'`；survey 規則 +`--neighbours`／`modules:`；audit 規則 +`--miss` | implementer, opus |
| tests/stages.test.js | :1239 預算迴圈擴到七站 | implementer, opus |
| tests/survey-miss、survey-neighbours、context-slice | 新測試 | implementer, opus |
| skills/fankeel-survey、fankeel-audit、fankeel-design SKILL.md | 模板與步驟；`added at gate:` | implementer, opus |
| docs/90-agent/reference/subagents.md:815、docs/01-guide/design.md:63 | 改寫 context.md 交接的說明 | implementer, opus |

（架構類任務，`dispatch.floor` 自動抬到 opus。）

proves it done: `tests/survey-miss.test.js` 用判決 84 例三的形狀（`skills/fankeel-land/SKILL.md` 改到、survey 沒列）斷言印出 `survey-miss: 1`，現在因為沒有 `--miss` 而失敗；`tests/context-slice.test.js` 斷言 build implementer 只拿到路徑在 `Files:` 裡的行，現在拿到整份，所以失敗。
against the map: docs/90-agent/reference/subagents.md:815（context.md 一節）會變成不成立，已列進改寫；其餘沒有衝突。
unverified: 「真的改到」靠任務的 claims；派出去的 implementer 改檔有沒有全部記進 claims 我沒查，沒記就會少算。
spec: docs/90-agent/plans/2026-11-12-survey-module-miss-design.md

另外：這個任務沒有自己的 worktree（開始時路線只有 survey），和另外三個 session 共用同一份 checkout。

```json gate
{
  "plain": {
    "done": "照判決 85 寫好設計：survey.js 加量漏與鄰居對帳兩個模式，context.js 蓋站名、按站和檔案挑行，三個注入點改用它，survey 改派 opus。",
    "result": "spec 在 docs/90-agent/plans/2026-11-12-survey-module-miss-design.md，共 6 節，要改 4 支程式、lib/stages.js、3 份 SKILL、2 頁文件，加 3 組測試。",
    "decide": "是否照這份設計進入 plan，以及這個任務要不要開自己的 worktree。",
    "risk": "量漏靠任務的 claims 判斷「真的改到」，派出去的 implementer 改的檔有沒有全記進去還沒查；這個任務和另外三個 session 共用同一份 checkout。"
  },
  "questions": [
    {
      "header": "Design→Plan",
      "question": "Design -> Plan | fankeel : survey 漏模組三步加 opus，照這份設計進 plan？",
      "options": [
        {
          "label": "Go to Plan (Recommended)",
          "description": "plan 照 spec 拆任務，依據判決 2026-11-12-survey-module-miss.md；留在共用 checkout，commit 只帶自己的檔。"
        },
        {
          "label": "Stay in Design — 開 worktree",
          "description": "先給這個任務開自己的 worktree（fk/ 分支），避開另外三個 session 在同一份 checkout 的 commit，再進 plan；落地時要在 main 上合併。"
        },
        {
          "label": "Stay in Design",
          "description": "設計有地方要改，例如上游表、各站上限或量漏的四個條件，用 Other 說要改哪裡。"
        },
        {
          "label": "暫停",
          "description": "先停在 design，之後再繼續。"
        }
      ],
      "multiSelect": false
    }
  ]
}
```
