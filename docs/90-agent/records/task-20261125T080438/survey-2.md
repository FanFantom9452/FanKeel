兩刀要改的地方都已經存在，判決的 reader 也都定位過，所以這是 bounded（範圍明確、改既有流程），路線不變，下一站是 design。

> fankeel map — 3426 markdown files, 44 planned, not built, 870 retired, 1138 undeclared（HEAD cf88537bb）

> fankeel survey — 4394 files, matching: flowrows, picksline, renderfilerefusal, parsereport, readsof, pane-survey
> source: git
> skipped: 3 over the size cap, 1584 with no pattern for their extension
> declarations: hooks/pane-status.ts:541 picksLine; lib/gatereport.js:61 parseReport; lib/handoff.js:831 readsOf; lib/plantasks.js:701 flowRows; lib/shots.js:235 renderFileRefusal

- lib/plantasks.js:701 — `flowRows` 是流程表唯一的解析器，只留編號與任務兩格（:719），題 A 的檢查加在這裡和 `lint`。
- scripts/ledger.js:1049 — `ledger.js lint` 呼叫 `plantasks.lint`，有發現就以 1 結束。
- skills/fankeel-plan/SKILL.md:256 — plan skill 已寫「沒有 task 認領的流程會被 lint 列出」，新規則的說明放在它旁邊。
- skills/fankeel-design/SKILL.md:96 — 流程表表頭，`entry screen` 沒有格式規定。
- agents/fankeel-render-reviewer.md:110 — reviewer 自己讀入口文字決定從哪頁走。
- lib/shots.js:93 — render.json 每頁都要有 `url`，所以還沒蓋的頁只能寫 `new:<name>`。
- hooks/pane.ts:1005 — Pane 在 task 目錄裡只讀待答 gate 檔，不讀任何報告。
- hooks/pane-status.ts:541 — 總覽 task 塊裡的 `picksLine` 是「多加一行」的先例。
- lib/gatereport.js:76 — 報告的結論取第一句散文，`class`、`route` 取最後一行；Pane 不能載入 lib，要在 Pane 這邊重寫並用測試釘住（hooks/pane-gate.ts:2）。
- modules: lib/detail.js — not checked
- modules: lib/planindex.js — not checked
- modules: lib/stages.js — not checked
- modules: scripts/ledger.js — not touched — 只呼叫 plantasks.lint，簽名不變
- modules: scripts/suite.js — not checked
- modules: scripts/task.js — not checked
- modules: docs/01-guide/design.md — not checked
- modules: skills/fankeel-build/SKILL.md — not checked
- modules: skills/fankeel-plan/SKILL.md — touched — exports: none, a skill page; 加入口格規則的一段
- modules: docs/01-guide/profile.md — not checked
- modules: docs/01-guide/what-runs.md — not checked
- modules: agents/fankeel-mockup.md — not checked
- modules: agents/fankeel-brain.md — not checked
- modules: agents/fankeel-implementer.md — not checked
- modules: agents/fankeel-planner.md — not checked
- modules: skills/fankeel-survey/SKILL.md — not touched — 判決把「讀之前先寫清單」留到後續刀
- modules: skills/fankeel-verify/SKILL.md — not checked
- modules: scripts/render.js — not touched — 第一刀不加用頁名選頁的旗標
- modules: scripts/verify-map.js — not checked
- modules: skills/fankeel-design/direction.md — not checked
- modules: lib/mobile.js — not checked
- modules: lib/station.js — not checked

planned, not built: 沒有跟這件事有關的頁；名字含 render 的兩份 plan 是 TODO 盤點的打包計畫，我沒打開。
not found: `pane-survey`（要新建的測試檔，目前不存在）。
unknown: 現有 render.json 的專案裡，還沒照新格式寫入口格的舊設計會不會被新 lint 擋下，要在 design 決定怎麼處理；plan 階段是哪一條規定「lint 不乾淨就不能出 gate」，判決也沒查；`hooks/pane-svg.ts` 要不要畫新那一行，沒人讀過。
skipped: 1584 個沒有宣告樣式的檔多半是 json 和設定檔；其中跟這件事有關的只有 `.fankeel/render.json`，判決的 reader 已經讀過。3 個超過大小上限的檔不在這次的範圍。
users: docs/02-architecture/users.md（角色只有 guest，:52 寫 `roles ↔ render.json: match`；這次沒有對照程式重新檢查）
scale: | Pane overview | 1 session | 1 session | 0 B over the network — the mod reads this machine's files |（docs/02-architecture/users.md:122）
considerations: stops=bounded; away=n; neighbours=none
branch: main
class: bounded — 流程表 lint 和 Pane 的 tasks 分頁都已經在 repo 裡，這次是在兩個既有流程上各加一條規則、一個區塊。
route: unchanged

reads:
docs/90-agent/judgements/2026-11-25-flow-entry-route-pane-survey.md — 判決的 pick 與 Summary，兩刀的做法、行數與測試名
.fankeel/build/task-20261125T080438/context.md — 已經記下的事實，不必再開它引的行
lib/plantasks.js — flowRows 與 lint，題 A 的落點（700 行起）
hooks/pane-status.ts — picksBlock 503-537、picksLine 541-549，題 B 的落點
hooks/pane.ts — 1005-1010 讀 task 目錄的地方，加讀 survey 報告
tests/pane-picks.test.js — 新測試 pane-survey.test.js 要仿的樣子
tests/plantasks-flow-budget.test.js — 題 A 測試要仿的 :57 那條
skills/fankeel-design/SKILL.md — 96-101 流程表規則要改的文字

```json gate
{
  "plain": {
    "done": "我讀了 map、跑了掃描和相鄰檔清單，確認判決點名的位置都還在原處。",
    "result": "兩刀都是在既有流程上加東西，所以我把它分成 bounded，路線維持 survey 到 land 不變。",
    "decide": "你要決定是否接受 bounded，讓 design 接著定兩刀的細節。",
    "risk": "我沒有跑測試；新 lint 可能擋下入口格還是舊寫法的設計，pane-svg.ts 也沒人讀過，所以這兩點留給 design 處理。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : 流程表入口綁 render.json 頁名＋Pane 顯示 survey，接受 bounded 並進 design 嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受 bounded，design 接著定兩刀的細節。也確認使用者地圖：guest：哪個 session 需要我 / 等在 gate 的 session、任務與站、倒數浮窗 / 回答 gate。"
        },
        {
          "label": "Stay in Survey",
          "description": "留在 survey：分類改成 architectural，或使用者地圖的 guest 那一列要改。請說要改哪裡。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，報告留著，下次從 design 的決定繼續。"
        }
      ]
    }
  ],
  "next": "回來後決定是否接受 bounded，再進 design 定兩刀的細節。"
}
```
