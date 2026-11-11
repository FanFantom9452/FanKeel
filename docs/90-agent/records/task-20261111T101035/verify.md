# Verify：任務 1 到 4 與 onboarding 提交 eea5f728a

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session ad5edafe-012e-4fb5-acc8-6138b93e92ab --fast
suite: 7625 pass, 1 fail @ 4cefa2eb
$ node --test tests/sources-doc.test.js tests/source.test.js   (修正後重跑)
ℹ pass 9 / ℹ fail 0
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
Every reference resolves.
```

- 快速測試全綠 — 沒有成立。唯一失敗是 `tests/sources-doc.test.js` 的「引用 sources.md 報告的頁面必須列在 Cited by」：build 結論紀錄 `records/task-20261111T101035/build.md` 引用了並行度報告，但 sources.md 該列沒列它。這是 build 收尾提交 4cefa2eba 新造成的，屬 docs-only，已在此修。修後只重跑了該測試檔與 source.test.js（9 通過），沒有重跑整套快速測試。
- 任務 1 到 4 的提交都在（58744dc6a、8d9dad17d、91ca915d2、342413a35 等），docs-check 清楚 — 成立。
- docs: 無（除上述 Cited by 一列）。
- fixed here: docs/90-agent/reference/sources.md:104，Cited by 補上 build.md 路徑；docs-check 清楚；commit 檔 verify-commit.md。
- 變異驗證：build 留下的兩項（css:267 多餘、`waitsOf` array 分支無測試）派了 3 個 mutator（sonnet，worktree），全部拒絕執行，因為 worktree 的基底是舊提交 c631d1d9d，沒有測試檔也沒有 `--waits` 程式碼。所以 css:267 是否多餘、css:93 拿掉後測試是否變紅、array 分支變異是否存活，這次都沒有驗證到。array 分支從程式碼看確實沒有測試（測試只用字串形的通知），但這是讀出來的，不是跑出來的。
- adversary: 沒有派（看不到變異結果，也沒有可攻擊的證據表）；這是未做的檢查，不是通過。

reads:
docs/90-agent/reference/sources.md — 第 104 列 Cited by 已補
.fankeel/build/task-20261111T101035/verify-commit.md — 待提交的 docs 修正
assets/station/settings-detail.css — 第 93、267 行，尚未做變異驗證
scripts/sessions.js — 第 89-90 行 array 分支，尚未測

```json gate
{
  "plain": {
    "done": "跑了快速測試與 docs-check，抓到並修了 sources.md 一列 Cited by 缺漏；派 3 個 mutator 驗證兩項遺留，但全因 worktree 基底過舊而拒絕。",
    "result": "快速測試 7625 通過、1 失敗；失敗已修且該測試檔重跑通過，整套未重跑；docs-check 清楚。",
    "decide": "接受兩項遺留（css:267 多餘、array 分支無測試）為已知風險就進 Land，或回 build 補測試與變異驗證。",
    "risk": "三項變異都沒跑成，沒有 adversary，修正後沒重跑整套快速測試；風險只在註解或一個未測分支可能不準，不影響功能。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : TODO 全表盤點，驗證完成但兩項變異驗證未跑成，進入 Land 嗎？",
      "options": [
        {"label": "Go to Land (Recommended)", "description": "提交 sources.md 的修正並收工；兩項遺留（css:267 多餘的說法、waitsOf array 分支無測試）視為已知，不影響功能。"},
        {"label": "Back to Build", "description": "補 waitsOf array content 分支的測試，並在主工作樹對 css:267 與 css:93 做變異驗證後再回 Verify。"},
        {"label": "暫停", "description": "先停在這裡，之後再繼續。"}
      ]
    }
  ],
  "next": "Verify 完成；進 Land，或回 build 補 array 分支測試與 css 變異驗證。"
}
```
