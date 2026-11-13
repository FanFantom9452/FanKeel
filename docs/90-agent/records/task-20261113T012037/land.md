# Land：gate 一次寫對 — 停在套件紅燈

f017962ea docs: archive gate first-try plans, gate.js sentence in subagents

suite: 8372 pass, 3 fail @ f017962e（`suite.js --check`：suite is red at f017962e (3 fail) — land stops）

- 紅一：`a held port rejects well inside 60s and names EADDRINUSE`（tests/fixture-start.test.js）— 單獨重跑過。
- 紅二：`@slow --max 1 stops a single-page screenshot of a page that never answers`（tests/render-max.test.js）— 單獨重跑過。
- 紅三：`tests/sources-doc.test.js` — 分支起點 a85fd6073 早於 main 3154e14a3 的修正；要先把 main 合進分支才會綠。
- 前一次全套件跑在高負載下，368 敗幾乎全是 git／node 子程序 ETIMEDOUT；機器閒下來後重跑剩上面三個。

已做：
- 五份 gate first-try 計畫歸檔到 docs/99-archive（status current），程式與 TODO 的引用改指歸檔路徑。
- subagents.md 那句「gate.js only checks the copy」改成會補四行、會代送修好的複本。
- 收工清單第 1 條（拿掉 repeat 檢查的 mutation）我自己在本 worktree 跑過：兩個測試轉紅，`git checkout` 復原，工作樹乾淨。
- 判決檔 docs/90-agent/judgements/2026-11-13-gate-first-try.md 已在 main（8df9242c0），不用再帶。

被擋下、排進收工清單：
- `git merge main`（合併 main 進 claude/nice-mendeleev-75b07b）— plan gate 交棒後 merge 一律排隊，沒跑。

還剩什麼（核准合併之後依序）：
1. 在 worktree 合併 main，重跑全套件（`suite.js --no-release`），確認 sources-doc 轉綠。
2. `record.js write` 寫任務紀錄、`map.js` 重寫地圖。
3. 從主 checkout 把 claude/nice-mendeleev-75b07b 合進 main，在 main 跑 `version.js 0.218.0` 並 commit，`npm test`，plugin update。
4. 不 push（profile：land merge, no push）。

沒驗過：任務紀錄還沒寫，所以沒有花費；合併後的套件還沒跑。

```json gate
{
  "plain": {
    "done": "計畫歸檔、修好 subagents.md 一句，收工清單的 mutation 自己跑過，全套件在閒置時重跑。",
    "result": "8372 過、3 敗；兩個單獨重跑會過，sources-doc 要合併 main 後才會綠。",
    "decide": "要不要核准合併 main，讓我重跑套件、併回 main 並升 0.218.0。",
    "risk": "合併還沒做，所以合併後的套件、任務紀錄與 0.218.0 升版都還沒跑。"
  },
  "questions": [
    {
      "header": "Land→Build",
      "question": "Land -> Build | fankeel : gate 一次寫對，套件卡在舊基底，要怎麼走？",
      "multiSelect": false,
      "options": [
        {"label": "Back to Build", "description": "退回 Build 查這三個紅燈；但兩個單獨會過、一個要合併 main，通常不必。"},
        {"label": "Stay in Land", "description": "核准合併 main：我合進分支、重跑套件，綠了就寫紀錄、併回 main、升 0.218.0。"},
        {"label": "暫停 (Recommended)", "description": "停在這裡，next 設成：核准合併 main 後重跑套件、併回 main、升 0.218.0。"}
      ]
    }
  ],
  "next": "核准合併 main 後：重跑套件、record.js write、併回 main、升 0.218.0、plugin update"
}
```
