# build 收尾 — 架構圖精緻化第 2 項：標題換行不變副標

- lib/diagram/wrap.js +7/-2 — wrapDoc 在第一行被自動換行時記下 titleRows
- lib/chartroom/geometry/scene.js +1 — node item 帶 titleRows
- lib/chartroom/geometry/shapes.js +20/-9 — 續行用標題樣式畫，副標跟節點字色（fill-opacity 0.75）
- tests/board-title-wrap.test.js (new) — 5 個測試守住三件事

done: 1 of 1 — ledger complete 1，範圍 9296ee588..bd05b9c15（commit bd05b9c15）
docs-check: 0 fixed and 約 12 條 moved 留下，全在 docs/90-agent/reference/subagents.md 與 todo/model-3.md 指向 hooks/guard.js、lib/profile.js、lib/stages.js、lib/render.js 的舊行號；這次 commit 沒碰這些檔，所以不是本次造成的，我沒有改。

快速 suite：7571 通過、2 失敗。第一次在帶有 CLAUDE_CODE_CHILD_SESSION 的終端跑，有 104 條失敗，清掉該變數後只剩 2 條：tests/agents.test.js 的「the implementer keeps scratch files out of the tree」（要求 fankeel-weekly 的 SKILL 含 `<scratch>` 說明）與 tests/source.test.js 的「no frontmatter key nothing reads…」（docs/90-agent/todo/worktree-2.md 的 description 路徑）。兩條都與本次四個檔無關，是別的工作留下的；我沒有在這個 task 裡修。tests/board-title-wrap.test.js、diagram-wrap、chartroom-vendor、map-reading-order 共 20 條全過。

整枝審查：只有這一個 task，已由一個 reviewer 在同一範圍回 clean，沒有再派第二個。沒有跑 render reviewer（ledger 未要求 --render）。瀏覽器內改名重畫不經 wrapDoc，仍是舊樣子（plan 已列風險）。

reads:
- lib/chartroom/geometry/shapes.js — 續行與副標的新畫法
- tests/board-title-wrap.test.js — 新測試
- .fankeel/build/task-20261110T174410/suite.json — 兩條無關失敗的名稱

```json gate
{
  "plain": {
    "done": "我確認標題換行那項改動已 commit 並在 ledger 記為完成，跑了快速 suite 與 docs-check。",
    "result": "長標題自動換行後每行都用標題樣式，副標跟節點字色；新測試與相關測試共 20 條全過，快速 suite 7571 通過、2 失敗。",
    "decide": "要不要進 verify。",
    "risk": "快速 suite 的 2 條失敗（agents.test.js 的 scratch 說明、source.test.js 對一頁待辦說明裡路徑的檢查）不在本次改動的檔案裡，但還是紅的；瀏覽器內改名重畫不經換行，仍是舊樣子；沒跑 render reviewer。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : 標題換行不變副標已完成並 commit，進 verify？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify 驗收：task 已完成、相關測試全過；快速 suite 剩 2 條與本次無關的紅燈會在 verify 時一併看到。"
        },
        {
          "label": "Stay in Build",
          "description": "沒有還開著的決定；若要先修那 2 條無關的紅燈，留在 build 處理。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡；next 設為「build 已完成，待進 verify」。"
        }
      ]
    }
  ],
  "next": "build 已完成並 commit，待進 verify 驗收。"
}
```
