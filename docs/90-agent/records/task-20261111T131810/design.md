# Design — 離開後工作流強化：攔截盤點與預答規則

先加攔截日誌（每行帶 task）與 station 攔截摘要，再修判官找到的誤判，最後讓 plan 關卡成為唯一的交棒點：交棒後各站關卡與站內題走 (Recommended)，收不回來的動作一律排進收工清單，換站順序由 `task.js stage` 擋。完結任務卡另開 TODO「完結任務卡與可重開歷程」。

| file | change | dispatch |
|---|---|---|
| lib/intercepts.js（新）、lib/hook.js、hooks/guard.js、hooks/gate.js、hooks/stop.js、scripts/sessions.js | 每次攔截記一行 jsonl（含 task）；`summary()`；`sessions.js --intercepts` | implementer, sonnet |
| lib/station.js、assets/station/session-page.js、station 的 live 頁與文字表、樣式 | session model 的 `intercepts`；經過分頁 `intercepts` 區塊；等你回答卡片 `today-intercepts` 一列 | implementer, sonnet |
| lib/guard.js、hooks/guard.js、hooks/gate.js、lib/stages.js、lib/askreply.js | 11 種誤判；plain 檢查等落盤＋字首寫進規則；stop 判決回覆只查歸檔那一回合 | implementer, sonnet |
| lib/stages.js、lib/render.js、hooks/gate.js、hooks/resume.js、lib/registry.js、hooks/guard.js、lib/queued.js、scripts/task.js、skills/fankeel-build/SKILL.md | plan 關卡交棒、handoverAt、排隊、站內題代答、hands 加 Recommended、換站順序 | implementer, sonnet |
| docs/03-decisions/2026-11-11-plan-handover.md（新）、三張舊決定頁、docs/90-agent/reference/enforcement.md | 決定頁與換站順序規則 | implementer, sonnet |

proves it done: `tests/task-stage-order.test.js` 未答關卡就 `stage build` 被拒；`tests/guard-split.test.js` 只有 handoverAt 時 push 回 queued；`tests/intercepts.test.js` 攔一次多一行且帶 task；`tests/station-intercepts.test.js` 兩個 session 的日誌只算到被問的那個。全部現在不存在。
against the map: 動到 map 列的 hooks/gate.js、hooks/guard.js、lib/guard.js 的行為說明；與 current 頁 docs/03-decisions/2026-10-19-no-unattended-gate.md 前半句衝突，spec 已寫要修訂。
unverified: 現有測試中連跑 `task.js stage` 的 fixture 有多少會被換站順序檢查擋下，沒數。
quality: polish — .fankeel/build/task-20261111T131810/mockup-review.md（polish 一輪已修，修後沒重拍）
spec: .fankeel/build/2026-11-11-plan-handover/mockup.html ；文字 spec docs/90-agent/plans/2026-11-11-plan-handover-design.md

```json gate
{
  "plain": {
    "done": "我照兩份判決改了 spec、新增「完結任務卡與可重開歷程」TODO，派 opus 畫了攔截摘要 mockup，五個規則審查加 render 審查找到的問題已修一輪。",
    "result": "這次做四塊：攔截日誌、station 攔截摘要、修誤判、plan 關卡交棒；完結任務卡排在這次之後另做。",
    "decide": "是否照 mockup 與 spec 進 plan 拆任務。",
    "risk": "mockup 修完後沒重拍；換站順序檢查可能讓很多既有測試的 fixture 要補作答紀錄，數量沒數。"
  },
  "questions": [
    {
      "header": "Design→Plan",
      "question": "Design -> Plan | fankeel : 離開後工作流強化：攔截盤點與預答規則，照 mockup 與 spec 拆任務可以嗎？",
      "options": [
        {
          "label": "Go to Plan (Recommended)",
          "description": "照 mockup 與 docs/90-agent/plans/2026-11-11-plan-handover-design.md 拆任務：日誌、攔截摘要、誤判、交棒。"
        },
        {
          "label": "Stay in Design",
          "description": "mockup 或 spec 還要改，先在 design 再調。"
        },
        {
          "label": "暫停 Design",
          "description": "先停在這裡，spec 與 mockup 都已存檔，之後再回來。"
        }
      ],
      "multiSelect": false
    }
  ],
  "next": "進 plan，把四塊拆成可以交給 implementer 的任務。"
}
```
