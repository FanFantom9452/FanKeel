# Design：TODO 大批次

做法：照 spec 九節，在既有流程上逐條修正、補三個 station 畫面（任務卡分頁、verify gate 的 schema 紅線與 ERD、流程圖鑽入），並跑兩項各 $15 上限的實驗。

| file | change | dispatch |
|---|---|---|
| lib/registry.js、lib/queued.js | `later` 專屬欄、交棒後排隊不截斷 | implementer, sonnet |
| scripts/drive.js | 答交棒時呼叫 `registry.handover` | implementer, sonnet |
| lib/guard.js | scratch 的 Windows 絕對路徑 rm 放行；補唯讀 git 測試 | implementer, sonnet |
| lib/plantasks.js、scripts/ledger.js、skills/fankeel-plan | 字面值不造相依；分組上限 3 任務/800 行、檔案不重疊、index 共用介面 | implementer, sonnet |
| scripts/task.js、scripts/record.js、lib/taskcard.js、lib/gatepage.js、assets/station/session-page.js | 留存回答檔與 land/context、card.md、任務卡分頁 | implementer, opus |
| lib/schema-redline.js（新）、lib/gatereport.js、assets/station/gate-tab.js、lib/board.js、lib/chartroom | 快照 diff、紅線、board `table` 形狀與欄位接邊、ERD | implementer, opus |
| lib/flows.js、scripts/flows.js（新）、scripts/docs-audit.js、assets/station/diagram.js、docs/02-architecture/pipeline.md 等 | 四張生成圖、標記區、防漂移、鑽入 | implementer, opus |
| scripts/bench.js、bench/ | 有/無規則 arm；brain 兩臂對照 | in-session — 付費實驗要逐輪看花費與上限 |
| docs/90-agent/todo/*.md | 結案與 Watch 補註 | implementer, sonnet |

proves it done: spec 每節列的測試（例：排隊 21 筆收工清單列全部；改 `CLASSES` 一個 route 後 docs-audit 報 defect、`flows.js gen` 後轉綠；card.md 不含 `HH:MM`；80 表 ERD 在時限內出 SVG），現在都失敗或不存在。
against the map: docs/02-architecture/pipeline.md（current）的手畫圖會被生成區取代，屬更新不是矛盾；map 列的 6 頁 design-intent 無一相關。
unverified: board 的 A* 在 80 表 ERD 上能否在時限內排出；排不出時退成無連線格線。
spec: docs/90-agent/plans/2026-11-12-todo-batch-design.md（160b0ae11）
mockup: .fankeel/build/2026-11-12-todo-batch/mockup.html — http://127.0.0.1:7819/.fankeel/build/2026-11-12-todo-batch/mockup.html
quality: polish → 已修一輪 — .fankeel/build/task-20261111T232250/mockup-review.md

審查（5 個模組 reviewer + 1 render reviewer）：合併清單 .fankeel/build/task-20261111T232250/mockup-fixes.md，使用者選全部一次送修，已修；design-lint clean，1280/390 × 典型/極端 無 overflow/clipped/overlap，a11y contrast 0 錯。不修：導覽 6 項、深色邊框實色（station 既有）、RTL。

```json gate
{
  "plain": {
    "done": "我依你的 13 個決定寫了 spec 並提交，畫了三個畫面的 mockup，6 個審查找出的問題已修一輪。",
    "result": "spec 共九節，每節都有現在會失敗的測試；mockup 的 lint、版面與對比檢查都過了。",
    "decide": "是否照這份 spec 與 mockup 進 plan，拆成可平行的組。",
    "risk": "80 表的 ERD 能否在時限內排出還沒驗；觸控 44px 與 hover 狀態只看了 CSS，沒有實機量。"
  },
  "questions": [
    {
      "header": "Design→Plan",
      "question": "Design -> Plan | fankeel : TODO 大批次：設計類、小決定、修正與 Watch 共 35 條，照這份 spec 與 mockup 拆 plan 嗎？",
      "options": [
        {
          "label": "Go to Plan (Recommended)",
          "description": "核准 spec 九節（docs/90-agent/plans/2026-11-12-todo-batch-design.md）與修過的 mockup；plan 照新分組規則拆組。"
        },
        {
          "label": "Stay in Design",
          "description": "沒有懸而未決的決定；選這個代表你想再調 mockup 某個 block 或改 spec 某節，說哪裡就好。"
        },
        {
          "label": "暫停",
          "description": "停在 design；next 設為「design 待核准 spec 與 mockup，核准後進 plan」。"
        }
      ],
      "multiSelect": false
    }
  ]
}
```
