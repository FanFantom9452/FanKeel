docs/90-agent/plans/2026-11-25-todo-patrol-index.md — 12 組 32 個 task（commit 2d946ae6a）

1. A picks — 依 id 對應、do-now lint 要求 id、gate 先給網址 — hooks/pane-survey.ts, lib/handoff.js, hooks/gate.js, GatePage.tsx
2. B pane — 遠端 chip 原因、TODO 分頁其餘狀態、survey 開著不再空白、Desktop 實按（你動手）— hooks/pane.ts, hooks/pane-svg.ts, .fankeel/render.json
3. C station — 大字換行、/m 響聲、重建重拍到 ship — Shell.tsx, Mobile.tsx, assets/station-v2/
4. D ask — 判決頁收合、ask 一次多題、使用說明 — lib/judgepage.js, skills/fankeel-ask/SKILL.md, getting-started.md
5. E foreign — lib/foreign.js 傳輸、遮蔽與確認、foreign.* 開關 — lib/foreign.js, lib/profile.js
6. F preflight — 額度提醒、改道檢查 — hooks/dispatch-gate.js, scripts/task.js
7. G land — 收子孫程序、認 chore: release、retro 引文檢查 — lib/reap.js, scripts/land.js, scripts/cite-check.js
8. H guard — find 從根目錄要 -maxdepth、禁用寫法表 — lib/guard.js, scripts/ban-check.js
9. I borrow — stall 列可疑程序、compact 先量再排、eval feedback — lib/stall.js, lib/stall-report.js, hooks/compact.ts, lib/eval.js
10. J review — audit 記住 findings、build review 兩項檢查、一對規則請你判 — skills/fankeel-audit, scripts/memory-check.js, agents/fankeel-reviewer.md
11. K match — render.js --clip、scripts/mockup-match.js、verify 跑它 — scripts/render.js, scripts/mockup-match.js
12. L docs — design-2 改字、兩筆關檔 — design-2.md

build order: A B D E G H J L 同時；C、K 等 A B，F 等 E，I 等 G。
constraints: map.md（HEAD 2d946ae6a）
lint: index clean；每組只剩別組的 promise 列
reviewer: 12 個 reviewer，F、G clean；其餘 10 組的缺口已補，再 lint 乾淨。

這輪定下、你可以推翻的：
- ask skill 上限 14000 → 14400（D 擁有 tests/skill-size.test.js）。
- 「把重複規則找出來」那條這輪關不掉：slimmer 三分類、其他四對、fankeel-dist 段落比對留著。
- 禁用寫法表的 suite task 層要等所有組完成才加，那條也等那時關。
- shadow → on 的十次計數跟外部模型第三條一起做；這輪只寫進說明。
- mockup 比對的對照表放 .fankeel/mockup-match.json，不放 render.json。
- 兩個 task 要你動手：B Task 3（Desktop 按 chip）、J Task 3（判一對規則）。
- eval 真跑要花錢，verify 時再問你。
- 沒有 station 時 gate 只給桌機網址，手機網址要 station 起來才有。
- docs/90-agent/todo/.fankeel/ 是某次腳本用錯 root 留下的，我沒動，land 時一起清。

```json gate
{
  "plain": {
    "done": "做了什麼：我把 31 筆和 mockup 比對拆成 12 組 32 個 task，每組派一個 reviewer 對過 spec，缺的都補了。",
    "result": "結果：index lint 乾淨，plan 已 commit；第一批八組可以同時開工，Pane 點不開那組排第一批。",
    "decide": "要你決定：照這份進 build，交棒後全部走 Recommended，或每站照問。",
    "risk": "還沒驗過或有風險：測試都還沒跑；程式碼 task 用 opus，花費高；兩個 task 要你親手按。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : TODO 全表盤點，照這份 plan 開工？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)", "description": "核可 2026-11-25-todo-patrol-index.md 12 組 32 task，A 組 Pane 點不開先做；不刪任何檔；要你動手的兩個 task 留到收工清單。" },
        { "label": "Go to Build — 每站照問", "description": "同一份 plan 開工，但 build、verify、land 每個 gate 都停下來問你。" },
        { "label": "Stay in Plan", "description": "還開著的決定：ask 上限改 14400、重複規則那條這輪不關、shadow 計數延後，你要改哪一條。" },
        { "label": "暫停 Plan", "description": "停在 plan。next 會寫「回來看 todo-patrol-index.md，決定進 build」。" }
      ]
    }
  ],
  "next": "回來看 todo-patrol-index.md，決定進 build"
}
```
