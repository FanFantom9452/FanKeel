# plan — TODO 全表盤點

docs/90-agent/plans/2026-11-28-todo-patrol-6-index.md — 12 組、34 tasks

build order: A、B、C、F、H、I 同時；L 等 B；D 等 C；E 等 D；G 等 A、B、L；J 等 A；K 等 E

1. A pane — hooks/pane-svg.ts、hooks/pane-status.ts、hooks/pane.ts、tests/pane-v3-overview.test.js、docs/01-guide/development.md（Pane 回上一版圖形＋v3 關卡區；額度區照舊版 `limitsSvg`：auto-compact 線、5h/7d 配速刻度、7d 偏差；區塊間分隔線；mod-2 型別警告）
2. B card — lib/taskcard.js、station-ui/src/v3/task/（ChangeMap.tsx、TaskPage.tsx、task.css）、tests/taskcard*.test.js（worktree 任務的 commit、改動地圖）
3. C design-sources — docs/90-agent/reference/design-sources.md 與 design-sources/、tests/design-sources*.test.js
4. D design-rules — skills/fankeel-design/rules/、mockup.md（先並排給你看的規則）、ui-guide.md、designmotionhq-precise.md、tests/design-rules*.test.js
5. E design-cards — skills/fankeel-design/scenes/、lib/designtraits.js、tests
6. F away — hooks/away-deny.js、.claude-plugin/plugin.json、away-stops.md、records/2026-11-28-build-verify-loops.md（Task 3 是你的 Desktop 實測）
7. G station — scripts/station.js、station-ui/src/v3/Shell.tsx、now/、assets/station-v3/（重啟橫幅、重建 bundle、重拍）
8. H suite — scripts/suite.js、tests、records/2026-11-28-land-test-gaps.md
9. I start — scripts/task.js、lib/live.js、lib/onboard.js、scripts/onboard.js、agents/fankeel-init-scout.md、skills/fankeel-init/SKILL.md
10. J await — scripts/await.js、hooks/pane-agents.ts、hooks/agent-end.js、stop.js、title.js、registry.md、subagents.md（Task 3 是你的互動實測）
11. K components — docs/90-agent/reference/components/、lib/plantasks.js、scripts/ledger.js、agents/fankeel-planner.md、tests/brief-components.test.js
12. L card-wire — lib/station-v3-card.js、station-ui/src/v3/types.ts、tests/station-v3-card.test.js

constraints: 6 lines, from map.md
lint: index clean；12 組 group lint 只剩「流程 F1/F2 由別組認領」提示
reviewer: 12 組各一，4 clean，8 組共 18 gaps，全部 fixed（補任務、Files 對齊，或標 struck 並記收工後續）
intends: 60 paths，鄰居衝突 none
Delete: 不刪任何檔

Dispatch: user（交棒時變收工清單＋TODO）：F Task 3 Desktop 實測 away-deny、J Task 3 互動量測。

收工後續（land 開 TODO 或補）：pane-33 剩餘、mod-2 進套件、Pane stalled 接線（pane.ts:640-670）、a11y.md:13 與 motion.md:26 回寫、ux_dose 7 條對帳、census 44/49、design-23 兩列、suite-11 blocker、suite-12 1–4、init-5 seen 與條件 7、away-16 Watch、patrol-5 封存、docs/README.md 三列（設計來源、元件卡、land-test-gaps）、design-sources.md 連 designmotionhq-precise.md。

```json gate
{
  "plain": {
    "done": "做了什麼：我把 24 條 TODO 和兩張圖拆成 12 組 34 個任務，每組一個 reviewer 審過，找到的 18 個缺口都補了或標成收工後續。",
    "result": "結果：Pane 這組照你要的放回舊版額度區、auto-compact 線、配速刻度和分隔線；任務卡分成 B 畫圖、L 接線、G 重建三組。",
    "decide": "要你決定：要不要照這份計畫進 build，以及之後要不要交棒讓它自己跑完。",
    "risk": "還沒驗過或有風險：Pane 加回額度區後剛好塞滿 512 高，圓環縮到 80px；兩個要你親手做的實測會排到收工清單。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : TODO 全表盤點，照 12 組 34 個任務進 build？",
      "short": "照 34 個任務進 build",
      "multiSelect": false,
      "options": [
        { "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)", "description": "核可 12 組 34 個任務照 build order 跑，之後每站自己走 Recommended；不刪任何檔；F、J 兩個要你親手做的實測進收工清單。" },
        { "label": "Go to Build — 每站照問", "description": "核可同一份計畫進 build，但 build、verify、land 每站結束都停下來問你。" },
        { "label": "Stay in Plan", "description": "留在 plan 改，例如 Pane 圓環不想縮、或想把某組拿掉。" },
        { "label": "暫停 Plan", "description": "現在停下，next 設成「plan gate：核可 12 組 34 個任務進 build」。" }
      ]
    }
  ],
  "next": "plan gate：核可 12 組 34 個任務進 build。"
}
```
