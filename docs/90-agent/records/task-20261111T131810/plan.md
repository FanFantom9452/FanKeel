docs/90-agent/plans/2026-11-11-plan-handover-index.md — 19 tasks，分三份計畫（已提交為 commit f63ced56c）

A 組，日誌、誤判、交棒（docs/90-agent/plans/2026-11-11-plan-handover-a-core.md，12 個任務）
1. 攔截日誌的寫、讀與彙總 — lib/intercepts.js, tests/intercepts.test.js
2. 掛上共同出口 — lib/hook.js, hooks/guard.js, hooks/stop.js
3. sessions.js --intercepts — scripts/sessions.js, tests/sessions-intercepts.test.js
4. guard 誤判清理 — lib/guard.js, tests/guard-false-positives.test.js
5. plain 檢查一次過 — hooks/gate.js, lib/plain.js, lib/stages.js
6. 判決回覆只查歸檔那一回合 — lib/askreply.js, hooks/stop.js
7. plan 關卡的交棒選項 — lib/stages.js, lib/render.js
8. 答交棒就寫 handoverAt 與預答 — hooks/resume.js, lib/registry.js
9. task.js stage 擋錯序換站 — scripts/task.js, lib/registry.js, 13 個 fixture 測試
10. 交棒後排隊、唯讀 agent 寫自己的 scratch — hooks/guard.js, lib/guard.js
11. 收工清單在 land 前寫成 queued.sh — lib/queued.js, scripts/task.js
12. 交棒後的站內題由 gate 代答 — hooks/gate.js, skills/fankeel-build/SKILL.md

B 組，station 攔截摘要（-b-station.md，4 個任務）
13. session model 與今日攔截數 — lib/station.js
14. 經過分頁的攔截區塊 — assets/station/session-page.js, .css
15. 等你回答卡片的今日攔截列 — assets/station/live-page.js, .css
16. 端到端與 CLI 總數比對 — tests/station-intercepts.test.js

C 組，決定頁與規則頁（-c-docs.md，3 個任務）
17. 新決定頁與索引 — docs/03-decisions/2026-11-11-plan-handover.md, docs/README.md
18. 三張舊決定頁的修訂連結 — docs/03-decisions/
19. enforcement.md 的換站順序 — docs/90-agent/reference/enforcement.md

constraints: A 9 行、B 11 行、C 14 行，取自 map.md、CLAUDE.md 與既有測試
lint: A clean；B 16 行、C 15 行，全是別組的 promise
reviewer: 三位 fankeel-reviewer（sonnet）各審一組，A 9 處、B 3 處、C 2 處缺口，都已交回 planner 修好
intends: none（沒有鄰居撞檔）

派出去的人：3 位 fankeel-planner（opus）各寫一組。A 組第一位寫到 316k token 被預算擋下，第二位接手寫完；之後再派 3 位修審查意見。每個任務的 Dispatch 都是 `implementer, opus, high`，因為這個任務的類別是 architectural，地板自動抬到 opus 加 high。

沒驗過的：沒有跑任何測試。換站順序檢查會讓 14 個測試檔、50 條測試要補作答紀錄，這是 planner 量出的數字，計畫已把修正併進第 9 個任務，但清單外的 fixture 要等 fast suite 才會現形。`$S` 在前一次呼叫設定的刪除指令仍會被攔。PREANSWER_HOLD 變長之後，規則區塊 2400 字的上限沒有確認。

reads:
docs/90-agent/plans/2026-11-11-plan-handover-index.md — 三組的介面與 build 順序
docs/90-agent/plans/2026-11-11-plan-handover-a-core.md — 先跑的 A 組 12 個任務
docs/90-agent/plans/2026-11-11-plan-handover-b-station.md — A 的第一個任務完成後可並行
docs/90-agent/plans/2026-11-11-plan-handover-c-docs.md — A 全部完成後才跑

```json gate
{
  "plain": {
    "done": "我把 spec 拆成三份計畫共 19 個任務，派三位 planner 各寫一組，再派三位 reviewer 各審一組，找到的 14 處缺口都修好了。",
    "result": "A 組 12 個任務做日誌、誤判與交棒，B 組 4 個做 station 攔截摘要，C 組 3 個寫決定頁；lint 只剩別組的項目，沒有鄰居撞檔。",
    "decide": "是否照這三份計畫進 build，由 opus 加 high 的實作者一個任務一個任務做。",
    "risk": "沒有跑任何測試；換站順序檢查要改 14 個測試檔，清單外的 fixture 要等 fast suite 才知道，規則區塊長度上限也還沒確認。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : 離開後工作流強化：攔截盤點與預答規則，照三份計畫的 19 個任務開始實作可以嗎？",
      "options": [
        {
          "label": "Go to Build (Recommended)",
          "description": "核准計畫並開始 build：先跑 A 組的日誌任務，完成後 B 組並行，C 組最後，每個任務派 opus 加 high 的實作者。"
        },
        {
          "label": "Stay in Plan",
          "description": "計畫還要調，例如任務拆法、A 組 12 個任務太長，或第 9 個任務的 fixture 修法，先留在 plan 改。"
        },
        {
          "label": "暫停 Plan",
          "description": "先停在這裡，計畫已提交到 commit f63ced56c，之後回來直接進 build。"
        }
      ],
      "multiSelect": false
    }
  ],
  "next": "進 build，先派 A 組第一個任務 lib/intercepts.js 的實作者。"
}
```
