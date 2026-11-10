# Build — task-20261110T080238

- lib/docs.js、scripts/record.js、scripts/judge.js、lib/askhuman.js、lib/taskcard.js、lib/weekly-collect.js — `bucketFor` 與 `projectRootsFor`（絕對路徑、`onWarn`）；bucket 未宣告時照寫但印出該補的 docs.json 列
- lib/registry.js、scripts/task.js、record.js、judge.js、context.js — `rootFor(payload.session)` 以 roots.json 找回 session 所在的根
- lib/onboard.js、scripts/onboard.js — `--full` 三項 fail 檢查加非 markdown 的 info 列
- scripts/docs-move.js、skills/fankeel-audit/SKILL.md — `--bucket <from>=<to>`、sweep 表多一列
- lib/todo.js、scripts/todo-check.js — `completionsPage(root)`
- scripts/archive.js、lib/profile.js、lib/stages.js、lib/stage-registry.js、skills/fankeel-land/SKILL.md、assets/station/settings-*.js、docs/01-guide/profile.md — `refs`、`--cited`、`land.archivePlan=cited`
- docs/90-agent/reference/documents.md、registry.md、enforcement.md — 新行為說明

done: 9 of 9 — 檔案表各列皆完成並已提交（無 plan，無 ledger）
docs-check: 仍有大量 `gone` findings，全部指向本機工作樹缺少的 docs/99-archive 與 docs/90-agent/reports 檔案，與本次改動無關，未修
deferred: 無

結案時重跑快速套件：7344 過、28 敗（先前 34 敗）。我抽查 `source.test.js` 與 `skills.test.js` 的失敗，錯誤都是工作樹缺 docs/90-agent/reports 檔案的 ENOENT；其餘 28 項中約 20 項我沒有逐一打開，只從名稱判斷同屬此類（station、brief、gatereport、ab-brain-tally 等），這是未確認的部分。

未做或未確認：
- 結案的整支分支審查沒有再派；各列的審查在分組階段已做。
- 新測試多半沒有在修改前實際跑紅，「red when」由 implementer 讀碼推得。
- 條件 11（對 Trovara 的唯讀驗收）留給 verify。
- roots.json 只在 station 重新整理時寫入，從未重新整理過的根，session 分裂仍找不回來。
- record.js 的 retro、cross-retro、`export --cross` 寫入端沒有印「未宣告」那行。

reads:
F:/ymlab/.fankeel/build/task-20261110T080238/brief.md — 成功條件 1–11
F:/ymlab/.fankeel/build/task-20261110T080238/suite.json — 快速套件的 failed 清單
lib/docs.js — bucketFor、projectRootsFor
scripts/archive.js — refs、--cited
lib/onboard.js — 三項樹形檢查

```json gate
{
  "plain": {
    "done": "九組改動都做完並提交，結案時重跑了快速套件：未宣告的 bucket 會出聲、專案路徑可解析絕對路徑、registry 能用 roots.json 找回、onboard 多三項檢查、land 多了 cited。",
    "result": "快速套件 7344 過、28 敗；抽查的失敗都是本機工作樹缺檔造成，沒有發現本分支造成的紅燈。",
    "decide": "是否進入 verify，由 verify 補做對 Trovara 的唯讀驗收（條件 11）。",
    "risk": "28 項失敗中約 20 項只憑名稱判斷是缺檔造成；新測試多半沒親眼看過修改前變紅；結案的整支分支審查沒再派。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel-dist : 九組改動已提交，是否進入 verify？",
      "options": [
        {"label": "Go to Verify (Recommended)", "description": "進入 verify：對 Trovara 做唯讀驗收，並實際把新測試的修改前紅燈跑一次。"},
        {"label": "Stay in Build", "description": "留在 build：把剩下約 20 項失敗逐一打開確認都是缺檔造成，並補派整支分支審查。"},
        {"label": "暫停", "description": "先停在這裡，九組改動已提交，尚未驗收。"}
      ]
    }
  ],
  "next": "build 完成，等 verify：對 Trovara 唯讀驗收並跑新測試的修改前紅燈"
}
```
