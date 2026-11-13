# design — land 只測自己的 commit

**方案（一句）**：land 的完整 suite 改在乾淨的臨時 checkout 跑（HEAD，detached，沿用 `--baseline` 的建立／鎖／刪除程式），紅燈時另跑一次「HEAD 撤掉本 session 自己的 commit」當基準，兩邊都紅的測試就不算本任務的，`--check` 照現有 red-as-at-base 放行。

| file | change | dispatch |
|---|---|---|
| `scripts/suite.js` | 1. 沒有自己 worktree 的 entry，完整 run 預設在 `git worktree add --detach <tmp> HEAD` 裡跑，跑完刪；本 session 的 claims 裡有未提交的檔就拒跑並列出（「先 commit」）。`.fankeel/suite.json` 寫 `"clean": false` 的專案照舊跑共用資料夾，並印一行說明。2. `--baseline mine`：臨時 checkout 在 HEAD，`git revert --no-commit` 本 session 自 `started` 起帶 `Fankeel-Session: <id>` trailer 的 commit，再跑；revert 衝突就印 `baseline mine: revert conflict — <path>` 退出 1。抽出一個共用的 `inCleanTree(sha, prep, fn)` 給 baseline、clean run、mine 三處用。 | implementer, sonnet |
| `lib/suite.js` | `declared()` 讀出 `clean` 欄位；`recordBaseline` 記 `base: 'mine@<sha>'`；`againstBase` 認得它（比對同一個 HEAD sha）。`treeFor`、`blocker` 不動：臨時 checkout 與主樹同一個 HEAD sha。 | implementer, sonnet |
| `tests/suite-clean.test.js`（新） | 暫存 repo 裡放一個未追蹤、會讓測試紅的檔 → 共用資料夾跑紅、clean 跑綠；鄰座 commit 弄紅 + 本 session commit 綠 → `--baseline mine` 後 `--check` 印 `red as at base`；本 session claims 有未提交檔 → 拒跑；`clean:false` → 跑共用資料夾。 | implementer, sonnet |
| `skills/fankeel-land/SKILL.md` §1 | 紅燈段改成：先 `--baseline mine`，不行才退回手找 sha；寫明 clean run 與 `clean:false`。位元組上限內改寫，不加段。 | implementer, sonnet |
| `docs/01-guide/development.md` | One suite at a time 一節補一句：land 測的是提交的內容，不是共用資料夾。 | in-session（一句） |

proves it done: 新測試的第一案——未追蹤的紅檔在共用資料夾讓 suite 紅，改完後 land 的 run 綠；現在會失敗（suite.js 在共用資料夾跑）。

against the map: `docs/01-guide/development.md`（One suite at a time）與 `skills/fankeel-land/SKILL.md` §1 會改；`docs/03-decisions/2026-11-07-worktree-bounded.md` 不衝突（不改 worktree 預設）。

unverified: 本 session 的 commit 是否都有 `Fankeel-Session` trailer——11-10 起 513 筆 commit 只有 181 筆帶它；沒經 `commit.js` 的手動 commit 會被漏撤，那時 mine 基準仍紅、`--check` 照舊拒（不會誤放行，只會少放行）。Trovara 目前沒有 suite（`suite: no suite to run`），不受影響。

spec: in chat（bounded；本檔即 build 的交接）

```json gate
{
  "plain": {
    "done": "做了什麼：我讀了 suite.js 的 baseline 臨時 checkout 程式、land 的紅燈流程，並數了 commit 上的 session 標記。",
    "result": "結果：land 改在只含已提交內容的臨時 checkout 跑測試，紅燈時再跑一次「撤掉自己 commit」的版本，兩邊都紅就不算你的，不用再等鄰座。",
    "decide": "要你決定：照這個方案進 build 嗎？要靠 .env、node_modules 的專案在 suite.json 寫 clean:false 就照舊。",
    "risk": "還沒驗過或有風險：沒經 commit.js 的手動 commit 沒有 session 標記，撤不掉；那時只是照舊擋下，不會誤放行。"
  },
  "questions": [
    {
      "header": "→Build",
      "question": "Design -> Build | fankeel : land 在乾淨臨時 checkout 跑 suite，紅燈另跑「撤掉自己 commit」的基準，照這個進 build 嗎？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)", "description": "照上表進 build；之後每站取 Recommended，push、刪除、merge、啟動程式與鄰座佔用的檔排進收工清單。" },
        { "label": "Go to Build — 每站照問", "description": "照上表進 build，verify、land 的 gate 仍逐站問你。" },
        { "label": "Stay in Design", "description": "留在 design 改方案，例如只做乾淨 checkout、撤自己 commit 的基準另開任務。" },
        { "label": "暫停 Design", "description": "先停在這裡，之後從 design 接著做。" }
      ]
    }
  ],
  "next": "design 定案：land 乾淨 checkout + --baseline mine，進 build"
}
```
