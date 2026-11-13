docs/90-agent/plans/2026-11-13-gate-first-try-index.md — 9 tasks（三組，build 順序 A → B → C）

1. intercepts 記放行與首次通過率 — lib/intercepts.js, lib/hook.js, scripts/sessions.js
2. 四行接題與剝四行的工具 — lib/plain.js, lib/gates.js, lib/replay.js
3. gate 機械修正與已答題剝四行 — lib/handoff.js
4. 四行接進題目卡片、放行記一筆 — hooks/gate.js
5. 機械差異代送與一次列完 — hooks/gate.js
6. 不再叫 controller 先印四行 — scripts/await.js, agents/fankeel-brain.md, docs/90-agent/reference/subagents.md
7. 注入字面的 option one 與 controller 規則 — lib/stages.js, lib/render.js, docs/02-architecture/pipeline.md
8. 說明文件改成 hook 代印 — enforcement.md, plain-language.md, docs/02-architecture/layout.md
9. 發版 0.217.0 與 Watch TODO — package.json, skills/fankeel/SKILL.md, docs/90-agent/todo/gate-first-try-rate.md

constraints: 各組從 map.md、package.json（node >=22.13，不加依賴）與 hook 必回 exit 0 的規則產生
lint: 索引 clean；B 組 clean；A 組與 C 組各列出的只有別組的承諾和設計 §0 的實測紀錄
reviewer: 三組各一位 fankeel-reviewer，共 12 項缺口，已修（另有四個測試檔與三處叫 controller 印四行的地方原本沒有任務）
commit: 77e9869be..a89578910

design 留下的未驗證項查過了。重問比對確實會漏：answer 檔的 key 變成含四行的題目句，0.8 的相似度門檻因此達不到。所以 Task 3 讓 `answeredOf` 剝掉四行，Task 4 讓 `repeatOf` 也剝。preanswer、監控站 pending 檔與離開題都改成以最後送出的題目為準。transcript 裡記的是原題還是改寫版沒有實測，所以 Task 2 讓查答案時兩種都對得上。

neighbour warn：「TODO 條目改寫」那件任務在 build，也在改 skills/fankeel/SKILL.md，Task 9 會碰到同一個檔。

reads:
docs/90-agent/plans/2026-11-13-gate-first-try-index.md — 共用介面與 build 順序
docs/90-agent/plans/2026-11-13-gate-first-try-a-lib.md — A 組 Task 1-3
docs/90-agent/plans/2026-11-13-gate-first-try-b-hook.md — B 組 Task 4-6
docs/90-agent/plans/2026-11-13-gate-first-try-c-rules.md — C 組 Task 7-9
docs/90-agent/plans/2026-11-13-gate-first-try-design.md — spec

```json gate
{
  "plain": {
    "done": "我把設計拆成三組共九個任務，每組請一位審查者看過，找到的十二項缺口都補進計畫了。",
    "result": "四行接進題目後，判斷重問的比對真的會漏，所以計畫加了剝掉四行再比對的步驟。",
    "decide": "你要決定是否照這份計畫進 build，以及之後各站要不要全部自動選建議選項。",
    "risk": "計畫裡的測試都還沒跑過；另一件任務也在改 fankeel 的 SKILL.md，最後發版時可能要合併。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : gate 一次寫對，照這份九個任務的計畫進 build 嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)",
          "description": "核准計畫，build 照 A、B、C 三組依序做；之後各站自動選建議選項，你不必每站回答。"
        },
        {
          "label": "Go to Build — 每站照問",
          "description": "核准計畫進 build，但之後每一站的 gate 仍然停下來問你。"
        },
        {
          "label": "Stay in Plan",
          "description": "留在 plan 改計畫，例如等另一件改 SKILL.md 的任務收工後再排發版任務。"
        },
        {
          "label": "暫停 Plan",
          "description": "先停，next 寫成從 build 接手 gate 一次寫對。"
        }
      ]
    }
  ],
  "next": "從 build 接手 gate 一次寫對：照 2026-11-13-gate-first-try-index.md 依 A、B、C 順序做九個任務"
}
```
