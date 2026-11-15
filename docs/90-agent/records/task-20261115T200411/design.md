# Design — 參照 Lauren Tan〈All Code Is Slop〉：任務交件聯鎖

判決：docs/90-agent/judgements/2026-11-15-all-code-is-slop-pyramid.md（第一份）、docs/90-agent/judgements/2026-11-15-all-code-is-slop-rejudge.md（重問，§5 是規格）。

**做法**：在 `.fankeel/suite.json` 加一層 `task` 檢查。build 每個任務提交後、派 reviewer 之前，由程式跑這層檢查並分級數出新加的跳過檢查註解。紅了就退回 implementer，`ledger.js complete` 沒有這個 sha 的綠紀錄就拒絕。

| file | change | dispatch |
|---|---|---|
| `lib/suite.js`、`scripts/suite.js` | `TIERS` 加 `task`：只跑改到的 `dir`、全部跑完、180 秒時限、起點紅「行數不准變多」、不拿鎖 | implementer, sonnet |
| `lib/lenses.js`、`scripts/lenses.js` | 新增行的跳過註解分四級：擋或列 | implementer, sonnet |
| `lib/ledger.js`、`scripts/ledger.js` | `complete` 新增拒絕；brief 尾端列出檢查指令 | implementer, sonnet |
| `skills/fankeel-build/SKILL.md`、`skills/fankeel-verify/SKILL.md`、`agents/fankeel-implementer.md`、`agents/fankeel-reviewer.md` | 跑基準、新增一步、五輪上限的例外、reviewer「不報」的例外 | in-session（文字規則） |
| `docs/01-guide/development.md`、`docs/90-agent/reference/enforcement.md`、新決定紀錄、`docs/90-agent/todo/verify-10.md` | 文件 | fankeel-writer |
| Trovara `.fankeel/suite.json` | 五條檢查：前端 lint、typecheck、check:tokens；後端 ruff、mypy | in-session |

- 定案的兩題（使用者請判官推薦）：第 1 題選擋。起點是綠、任務後變紅就擋；起點就紅的不准行數變多；五輪還紅就留成未完成，交到 build gate；單項逾時 180 秒只列出不擋。第 3 題選分級。整檔關掉、沒指名規則、沒寫理由、改到計畫沒點名的設定檔，這四種擋；單行、指名規則又帶理由的列在 gate 上。
- proves it done：在暫存 repo 放一條 `node -e "process.exit(1)"` 檢查，`ledger.js --range <BASE>..<sha> complete 1` 要非零結束，現在這步會成功。另外在 Trovara 做一個會讓 `tsc -b` 出錯的任務，它在 build 這站就要標不了完成。
- against the map：`lib/suite.js`、`lib/ledger.js` 這兩個模組在 `.fankeel/map.md` 有列，沒有衝突。
- unverified：Trovara 後端在 Windows 下要設 `UV_PROJECT_ENVIRONMENT=.venv-uv`，`run` 字串的寫法還沒跑過。鄰座的分支任務正在改 `skills/`，可能和 build skill 撞檔。
- mockup：這次沒有改到畫面，所以不畫。

spec: docs/90-agent/plans/2026-11-16-task-check-design.md

```json gate
{
  "plain": {
    "done": "我把兩份判決整理成一份設計檔。設計檔和判決都 commit 了。",
    "result": "設計檔列了做法、要動的檔、Trovara 的五條清單。它也列了七條會失敗的成功條件。路線已改成五站。",
    "decide": "你要決定這份設計能不能照著進 plan。",
    "risk": "鄰座任務正在改 skills，所以 build 前要確認它已 land。Trovara 後端的環境變數寫法沒跑過。"
  },
  "questions": [
    {
      "header": "Design→Plan",
      "question": "Design -> Plan | fankeel : 任務交件聯鎖，照 docs/90-agent/plans/2026-11-16-task-check-design.md 進 plan？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Plan (Recommended)",
          "description": "照 2026-11-16-task-check-design.md 拆計畫組；build 前先確認鄰座的分支管理任務已 land，或沒有改到同一批檔。"
        },
        {
          "label": "Stay in Design",
          "description": "要改某條邊界時選這個，例如 180 秒時限、起點就紅的處理、註解分級的第 3 級。"
        },
        {
          "label": "暫停",
          "description": "設計檔已經 commit，下次接手從 plan 開始。"
        }
      ]
    }
  ],
  "next": "照 2026-11-16-task-check-design.md 進 plan"
}
```
