docs/90-agent/plans/2026-11-28-gate-report-index.md — 12 tasks, 5 groups (build order: B, D, E 同時；A 等 E；C 等 B)

A links — docs/90-agent/plans/2026-11-28-gate-report-a-links.md
1. await 印 gate page:／phone:，沒開印啟動提示 — scripts/await.js, skills/fankeel-land/SKILL.md, skills/fankeel-ask/SKILL.md
2. 規則只印連結，station.link 預設七站 — lib/stages.js, lib/profile.js, docs/01-guide/profile.md
3. survey skill 改句、gate.js 註解 — skills/fankeel-survey/SKILL.md, hooks/gate.js

B renderer — docs/90-agent/plans/2026-11-28-gate-report-b-renderer.md
4. mdToHtml 搬進 lib/mdhtml.js — lib/mdhtml.js, lib/judgepage.js
5. reportHtml：排版、目錄、截斷 — lib/mdhtml.js, tests/mdhtml.test.js
6. gate 回應與 v3 gateFrom 帶 html — lib/gatereport.js, lib/station-v3-card.js

C page — docs/90-agent/plans/2026-11-28-gate-report-c-page.md
7. gate 頁摺疊顯示 html、跳到、看原稿、退回 — station-ui/src/components/GatePage.tsx, GatePage.css, GatePage.test.tsx
8. v3 gate 頁有 html 就顯示 — station-ui/src/v3/task/GatePage.tsx
9. 重建 station v2、v3 bundle — assets/station-v2/, assets/station-v3/

D pane — docs/90-agent/plans/2026-11-28-gate-report-d-pane.md
10. planOf 不要求 ledger — hooks/pane.ts
11. SVG build 進度列（總覽、tasks 分頁） — hooks/pane-svg.ts, hooks/pane-status.ts

E inject — docs/90-agent/plans/2026-11-28-gate-report-e-inject.md
12. 每站注入 gate 連結、brief 句改字 — lib/render.js, tests/brief.test.js, tests/gate-links.test.js

constraints: 每組 Global Constraints 4–7 行，from map.md 與 tests（BLOCK_CAP 2400、skill-size 上限、pane 高度 512）
lint: index — fankeel ledger — lint: clean（單組 lint 只剩別組的 promise，index 全部覆蓋）
reviewer: 5 reviewers（一組一個，sonnet high），A 5 項、C 5 項、E 2 項，fixed；B、D clean
dispatch: 12 個 implementer 全部 opus high（architectural 下限；A、D、E 原寫 sonnet，已抬）
risk: build renderResume 2384 → 約 2395（上限 2400，只剩 5）；ask skill 14,394 B（上限 14400，只剩 6）；v3 gate 卡沒在瀏覽器看過

```json gate
{
  "plain": {
    "done": "把 spec 拆成 5 組共 12 個任務，每組請一位 reviewer 審，A、C、E 三組挑出的 12 項都改了。",
    "result": "index lint 乾淨；連結、渲染器、Pane 三組可以同時開工，gate 頁等渲染器、await 等注入；12 個 implementer 都用 opus high，不刪任何檔。",
    "decide": "照這份計畫進 Build，之後的關卡都走 Recommended 嗎？",
    "risk": "注入區塊只剩 5 字、ask skill 只剩 6 B 就碰上限，超過時要縮句；v3 的 gate 卡還沒在瀏覽器看過。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : gate 只印連結＋共用渲染器、Pane SVG 進度條，照這份計畫進 Build 嗎？",
      "options": [
        {
          "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)",
          "description": "核准 index 與 5 份組計畫共 12 任務，B、D、E 先做；不刪任何檔；之後各站自動走 Recommended。"
        },
        {
          "label": "Go to Build — 每站照問",
          "description": "同樣照這份計畫開工，但 build、verify、audit、land 每站結束都停下來問你。"
        },
        {
          "label": "Stay in Plan",
          "description": "沒有懸而未決的計畫問題；選這個代表你想改拆組或任務內容，請在備註寫要改哪裡。"
        },
        {
          "label": "暫停 Plan",
          "description": "先停在這裡，next 設成「plan gate：照 gate-report index 進 Build」，下次從這個關卡接著問。"
        }
      ]
    }
  ],
  "next": "進 Build：B、D、E 三組同時開工，A 等 E、C 等 B"
}
```
