## 結論

判決的前提在 main 上全部成立，e7ad5a323 的 `--wait` 可以幾乎原樣搬過來：只要把 `scripts/suite.js` 的 diff 套進現在的檔案，再改 build skill 一行。map 摘要與 survey.js 掃描未另跑（此任務是重做一個已知 commit，掃描不會多給資訊）；這是我沒做的部分。

- scripts/suite.js:173 — 仍是 `process.exit(r.ok ? 0 : 1)`；main() 的 parseArgs（約 :115）沒有 `wait`、`max`；全檔無 `--wait`。
- skills/fankeel-build/SKILL.md:541-542 — 唯一叫 brain「背景跑 suite」的一行：`the fast suite in the background — node <plugin>/scripts/suite.js --session <id> --fast with run_in_background`。後面 :544-545 還說「run docs-check yourself while both are out」「Take the three returns together」，改成前景 `--wait` 時要一併調整措辭。
- skills/fankeel-verify/SKILL.md:79、skills/fankeel-land/SKILL.md:50,63 — 只是前景執行 suite.js，沒有 run_in_background。agents/fankeel-brain.md:108 的 `run_in_background: false` 說的是 Agent 派發，不是 suite；brain.md:211 只提 `suite.js --fast`，沒說背景。skills/fankeel/SKILL.md:592 是通則。所以只有 build 一處要改。
- e7ad5a323（scripts/suite.js +62）：新增 `waitForRun`、`shaIn`、常數 `WAIT_MS=8.5 分`、`WAIT_GRACE_MS=60 秒`、輪詢 1 秒；parseArgs 加 `wait`/`max`；在算出 `tree` 後（main 約 :146）插入 `if (values.wait !== undefined) return waitForRun(...)`；結尾改為 `process.exit(r.code != null ? r.code : r.ok ? 0 : 1)`；仍在跑回 `{ok:false, code:3}`。另需 `execFileSync` 與 `readObject`（lib/json.js）兩個 require。測試 tests/suite-wait.test.js（91 行）在 e7ad5a323 裡，可 `git show e7ad5a323:tests/suite-wait.test.js` 取出；該 commit 的 build skill 改法是改成「block on `suite.js --session <id> --wait <sha>`」，brain.md 另加一段「不要在背景 shell 上結束回合」（判決說這段與 agent-end.js 先不搬，brain.md 那段可視為可選）。
- 現況怎麼記「running」：suite.json 沒有 running 欄位。lib/suite.js:306 `record()` 只在跑完後寫入，含 `sha`（跑的那棵樹的 HEAD，lib/suite.js:222）、`ok`、`failed`、`runs`。「還在跑」只靠機器層鎖 lib/suitelock.js：鎖檔內容 `{pid, at, session, tree, command}`（scripts/suite.js:66-69 的 owner），`alive(pid)` 判活（suitelock.js:27）。`--wait` 正是用「鎖由本 session 持有且 pid 活」判在跑，「record.sha 以 <sha> 開頭且鎖已放」判完成，無鎖且 60 秒內無記錄判 no run（exit 1）。這些在 main 上都還在，不用改 lib。
- 注意：main 的 suite.js 已被 daily/--nightly 重寫（有 `tiered`、`result.fast`），但 e7ad5a323 的插入點（`tree` 算出之後、`decl` 之前）與 main 的結構相容；`--wait` 時 `record.sha` 對 tiered 取第一個結果的 sha（lib/suite.js:271），比對仍成立。

planned, not built: none
not found: 無（`--wait` 在 main 確實不存在）
unknown: tests/suite-wait.test.js 在 main 上是否需要微調（它用 `main` 與鎖環境變數，未在 main 實跑）；skills/fankeel-build/SKILL.md 有 size cap（brain 要求一行），改後須跑 skills 測試
skipped: 未派 reader，也未跑 survey.js／map.js；範圍只有 suite.js、一個 skill 行、一個測試檔
users: none — no front end
class: bounded — 流程（suite.js 與 build close）已在倉庫內，改動約 3 檔；判決已定 minor
route: unchanged

reads:
scripts/suite.js — 插入 `--wait` 與改 exit 的地方（:115 parseArgs、:146 後、:173）
skills/fankeel-build/SKILL.md — :541-545 改成一行前景 `--wait`，並版本 +minor
git show e7ad5a323 -- scripts/suite.js — 直接可搬的 waitForRun 實作
git show e7ad5a323:tests/suite-wait.test.js — 現成測試，搬到 tests/
lib/suitelock.js — `alive`、`lockFile`，`--wait` 判在跑的依據

## 使用者回覆後補充

使用者選了 Stay in Survey，只留下一個未決點：brain.md 要不要也加那段說明。我的判斷是不加：判決只列 suite.js、build skill 與測試三處，而且 brain.md 的說明原本是為了配合 agent-end.js 的拒絕，而那一塊判決明說先不搬。閘門改成讓使用者明確選範圍。

```json gate
{
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : 併回 suite --wait 修正",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "範圍定為判決的三個檔：suite.js 加 --wait 並回傳 r.code、build skill 一行改前景 --wait、搬 suite-wait 測試。agents/fankeel-brain.md 不動，SubagentStop 拒絕不搬。"
        },
        {
          "label": "Stay in Survey",
          "description": "範圍還要再決定：是否另在 agents/fankeel-brain.md 加一段「別在背景 shell 結束回合」。這超出判決，且 brain.md 有大小上限。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，之後再繼續這個任務。"
        }
      ]
    }
  ],
  "next": "Design：定 suite.js --wait 的搬法與 build skill 一行改法"
}
```
