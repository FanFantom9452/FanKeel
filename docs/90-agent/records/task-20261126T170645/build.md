# Build — design-31 scenes（無 plan，一個 implementer 做完 8 個檔）

- lib/designtraits.js +20 — `SCENES`、`KIND_SCENE`、`SCENE_WORDS`、`opts.scene`
- scripts/design-traits.js +17/-3 — `--scene`，未知詞印出並以 1 結束
- lib/plantasks.js +50 — `flowRows` 記住表頭；`sceneFindings` 三條流程表檢查
- skills/fankeel-design/scenes/README.md (new) — 詞表與卡片規則
- skills/fankeel-design/SKILL.md、agents/fankeel-render-reviewer.md、tests/render-walk.test.js — 表頭與旗標列；SKILL.md 22193 位元組（上限 22200）
- tests/design-scenes.test.js (new) — 每條檢查一條會失敗的測試

done: 7 of 7 — 檔案表七列，一個 commit 7ece3a32d（bf7ab47fc..7ece3a32d）
docs-check: 0 fixed and 0 left on this range（其餘為舊文件的 bare-code 提示，早於本次）
task-check: none
listed: none

整枝審查：一位 reviewer 回 clean；相關四組測試 23 全過。
未過：`tests/sources-doc.test.js` 紅，原因是 docs/90-agent/records/task-20261126T085711/card.md 被引用卻沒列入 CACHE-REWRITES-261126，屬另一個任務的紀錄，與本次 diff 無關；我沒修。fast suite 本身因登錄找不到本 worktree 的 session，只跑出這一個紅，其餘全套沒在此跑完，留給 verify。
未能確認：`--scene` 與 lint 路徑 reviewer 只讀程式與測試，沒手動執行；implementer 自述先寫程式後寫測試，沒親眼看測試先紅。
worktree F:/ymlab/fankeel/.claude/worktrees/agent-a762525488db128c9 仍留在磁碟，請 controller 清理。

reads:
F:/ymlab/fankeel/.fankeel/build/task-20261126T170645/design.md — 檔案表與要驗的條件
lib/plantasks.js — sceneFindings 與 flowRows
skills/fankeel-design/scenes/README.md — 詞表與卡片規則

```json gate
{
  "plain": {
    "done": "做了什麼：一個 sonnet implementer 改完 8 個檔，已提交；一位 reviewer 整枝審查回 clean。",
    "result": "結果：scenes 欄、詞表、--scene 與流程表檢查都已實作，相關 23 條測試通過，SKILL.md 沒超過上限。",
    "decide": "要你決定：照這樣進 verify，讓 verify 補跑完整測試。",
    "risk": "還沒驗過或有風險：sources-doc 測試因別的任務的紀錄而紅；完整 fast suite 沒在此跑完；--scene 沒手動執行。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : 流程表 scenes 欄已做完，進 verify 嗎？",
      "multiSelect": false,
      "options": [
        {"label": "Go to Verify (Recommended)", "description": "進 verify 跑完整測試並驗證各條檢查；sources-doc 的紅屬別的任務，會在那裡再確認。"},
        {"label": "Stay in Build", "description": "留在 build，先處理 sources-doc 的紅或手動跑 --scene；會多花一輪。"},
        {"label": "暫停 Build", "description": "先停在這裡；程式已提交，不再改動。"}
      ]
    }
  ],
  "next": "流程表 scenes 欄 build 完成，等你決定進 verify；sources-doc 紅屬另一任務。"
}
```
