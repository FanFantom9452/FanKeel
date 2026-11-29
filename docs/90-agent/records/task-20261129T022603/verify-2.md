# verify 第二輪 — Pane TODO 列表 hover 漂移（範圍 955fc6372..3a86f3dcb）

結論：第一輪唯一沒過的項目（`claude plugin validate . --strict`）現在過了，可以進 Land。`docs/02-architecture/users.md:34,35` 的行號引用是錯的，但錯在這次改動之前，所以我沒修。

```
$ claude plugin validate . --strict
✔ Validation passed
```

```
$ node --test tests/pane*.test.js
ℹ tests 527
ℹ pass 526
ℹ fail 0
```

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 7f59036c-1a93-418c-8b0e-28e5093e81e9 --fast
suite: no active entry for 7f59036c-1a93-418c-8b0e-28e5093e81e9 under …\intelligent-lichterman-33e12f
```

這個 session 沒登記 suite 項目，所以 `--fast` 跑不起來，和第一輪一樣。測試證據是上面 527 個 pane 測試（一個為 skip），不是整個 `tests/`。

- `claude plugin validate . --strict` 乾淨 — held（build 的修正只動 `hooks/pane-steps.ts` 與 `tests/pane-steps.test.js`，共 11 行加、4 行減）
- pane 測試 0 失敗 — held（526 過、1 skip，`pane-steps` 的測試含在內）
- probe 尺規、本站步驟、分組說明行畫得出來 — held，沿用 `.fankeel/build/task-20261129T022603/scratch/render-ship.md` 的 `ship`；這輪沒重拍，build 的修正沒動畫面。
- hover 漂移修好 — 不在這站證明，桌面量測（pane-40）是使用者的，不當證據。
- docs: `docs/02-architecture/users.md:34` 引 `hooks/pane-status.ts:1223` 的 `indexOf(v3 ? 'spend' : 'summary')` 和 `hooks/pane-svg.ts:1278` 的 `name === 'todo' ? 'todo'`；`:35` 引 `hooks/pane-svg.ts:1344` 的 `todoSvg(`。三處 `docs-check` 都報 `moved`，現在對不到字串。我拿 `d70469043~1`（這次改動之前）和 HEAD 各查一次，那兩個字串在兩邊都是 0 筆，所以是舊的漂移，不是這次改動造成。程式現況：TODO 區塊排在 summary 之後（`pane-status.ts:1275`），todo 分頁畫的是 `todoSvg`（`pane-svg.ts:1414`），第 35 行說的「環只畫在 todo 分頁」和第 36 行的 `pane-svg.ts:1408` 仍成立。這裡的 `v3 ? 'spend'` 說法本身也過時了，應該重寫而不是只換行號。
- fixed here: none，沒派 fixer，沒有 commit 檔；`docs-check` 另有 `long-sentence` 與 `bare-code` 提示，也都在 users.md 舊內容，與這次無關。
- adversary: 沒派。這輪只重跑 validate 與測試，build 只改一個型別防護，第一輪已交叉檢查過證據；沒做 `lenses.js`、`blocks.js`、`mockup-match`、整個 `tests/`。

reads:
docs/02-architecture/users.md — 第 34、35 行的行號引用已過時，是獨立的 docs 修正
hooks/pane-status.ts — 1275 行現在的 TODO 排序
hooks/pane-svg.ts — 1347、1414 行現在的 todo 繪製

```json gate
{
  "plain": {
    "done": "重跑 plugin validate --strict 與 527 個 pane 測試，並查 users.md 第 34、35 行為什麼報 moved。",
    "result": "validate --strict 通過，pane 測試 526 過、0 失敗、1 skip；users.md 的行號引用錯在這次改動之前。",
    "decide": "是否現在進 Land；users.md 的舊引用要不要另開一個 docs 任務。",
    "risk": "整個 tests/ 與 suite --fast 沒跑（session 沒登記 suite 項目）；hover 漂移是否真的修好要等使用者桌面量測；這輪沒派 adversary。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : Pane TODO hover 漂移，第二輪驗證過了，要進 Land 嗎？",
      "options": [
        { "label": "Go to Land (Recommended)", "description": "plugin validate --strict 與 pane 測試都過；users.md 第 34、35 行的舊引用留給之後單獨修，不擋這次。" },
        { "label": "Stay in Verify", "description": "先在這站補派 fixer 重寫 users.md 第 34、35 行，再進 Land；這會多一個只動 docs 的 commit。" },
        { "label": "暫停", "description": "先停在這裡，之後再決定要不要進 Land。" }
      ]
    }
  ],
  "next": "第二輪驗證過了，等你決定是否進 Land。"
}
```
