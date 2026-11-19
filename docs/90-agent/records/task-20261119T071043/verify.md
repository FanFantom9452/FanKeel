# Verify 報告：補派工量測

結論：這次改動的測試全過，文件只有一句不準確，已在這裡修掉；沒有需要退回 build 的項目。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session a108d7a4-4e39-4feb-8ea5-d0852e1b9262 --root F:/ymlab/fankeel --fast
suite: 7257 pass, 0 fail @ 25c46114
```

```
$ node --test tests/measure-tier.test.js tests/measure-size.test.js tests/gates-outcome.test.js tests/guard-model.test.js tests/guard.test.js tests/leave.test.js
ℹ tests 131 / ℹ pass 131 / ℹ fail 0
```

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
（只剩 docs/90-agent/todo 的 bare-code，與 registry.md 第 36、38 行等本次之前就有的項目）
```

- build、lint：`package.json` 只有 `test`、`test:fast`、`clean`，沒有 build 或 lint — none declared。
- 完整 fast suite 在最後一次修改後重跑過（build 報告說沒重跑的缺口已補）— held
- measure.tier／files／planTasks 寫入（`scripts/task.js` 的 start、route、adopt、task、land、intends）— held；測試 131 過
- gates 的 `outcome`／`reason`（`lib/gates.js`）— held
- guard 擋沒帶 model 的 general-purpose／claude（`hooks/guard.js:350`）— held，見 adversary 第一項的邊界
- adopt 對沒有 `measure` 的舊 entry 用 `source.floor` 取 tier，start 用 `class.default`：我裁決保留。這只影響 measure 出現前寫的舊紀錄，tier 只供分析，不影響派工（`class` 沒被動）。
- 沒有做 red-green 或 mutation：新測試是否在還原程式後會變紅，只由 adversary 讀碼判斷，沒有實跑。
- 覆蓋範圍：整段範圍 d9d3825a7..25c46114a 的 11 個程式／測試／文件檔（不含 plans）；一個 adversary 讀了全部，沒有逐 task 的 verifier（5 個 task 的 ledger 在主樹，`ledger.js ranges` 回報「none yet」，所以沒有範圍列可派）。
- docs: `docs/90-agent/reference/registry.md:424-425` 原寫「`stay` is one case」，不準確，因為 `cmdLand` 不論動詞都讀 land log。
- fixed here: `registry.md:424-425` 改為「`stay` 通常沒有 merge 紀錄，所以多半落到這裡」，docs-check 重跑，registry.md 沒有新增項目；commit 檔 `.fankeel/build/task-20261119T071043/verify-commit.md`。
- adversary: 派了一位 fankeel-reviewer，回傳三項，沒有一項成立為退回 build 的列 →
  - `hooks/guard.js:350` 用 `typeof model !== 'string'`，`model: ""` 會通過。它是邊界情況，我無法確認 Agent 工具會接受空字串，所以不當成被擊敗的列，記為風險，留給 audit 判斷要不要改成非空字串。
  - registry.md 的 `stay` 句：已修（上）。
  - 「`land.js merge` 是否先於 `task.js land`」：我查過 land skill 第 364-368 行，順序是先 `land.js merge`，再 `task.js land merge`，所以 `filesFrom: merge` 會生效 — 這項沒有成立。
  - Security、Silent failure、Comment 三個 lens：無發現（`git diff` 用參數陣列，不經 shell）。
- 沒有送 render reviewer：這次沒有畫面。
- 沒有檢查：沒有跑 mutation；沒有跑 `FANKEEL_BROWSER`（suite 提醒未設，render 測試走預設瀏覽器，結果仍全過）。

reads:
hooks/guard.js — `MODEL_LESS` 檢查與 `model: ""` 邊界（第 42、350 行）
docs/90-agent/reference/registry.md — 修過的 files 段落（第 420-427 行）
scripts/task.js — `tierFor`、`mergedFiles`、adopt 的 tier 來源

```json gate
{
  "plain": {
    "done": "我重跑完整 fast suite（7257 過、0 紅）和六個相關測試檔（131 過），並派一位 adversary 讀證據與程式；它找到一句不準確的文件，我已派 fixer 修掉。",
    "result": "沒有項目需要退回 build；adopt 的 tier 來源差異我裁決保留，因為只影響舊紀錄且不改派工。",
    "decide": "是否進 audit，順便讓 audit 判斷 guard 要不要拒絕 `model: \"\"`。",
    "risk": "沒有做 mutation 或 red-green，新測試會不會在還原程式後變紅只靠 adversary 讀碼；`model: \"\"` 能否通過 guard 未實測。"
  },
  "questions": [
    {
      "header": "Verify→Audit",
      "question": "Verify -> Audit | fankeel : 補派工量測，驗收完成，進 audit？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Audit (Recommended)",
          "description": "進 audit；verify 的 commit 檔會先提交 registry.md 的一句修正，`model: \"\"` 的邊界與 adopt 差異帶過去給 audit 看。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify，先做 mutation 或實測 `model: \"\"`，再決定要不要退回 build。"
        },
        {
          "label": "暫停",
          "description": "停在這裡，不進 audit，之後再回來。"
        }
      ]
    }
  ],
  "next": "Verify 完成，等你決定是否進 audit。"
}
```
