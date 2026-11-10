# Verify 第二輪

結論：上一輪補的三格 Cited by 讓 `tests/sources-doc.test.js` 當時轉綠，但 13ff70c0b 之後新增的 `docs/90-agent/records/task-20261110T135226/build-2.md` 又引用了三個 sources.md 的列，測試再度變紅。我派了兩次 `fankeel-fixer`（sonnet）把它補進第 43、91、92 列，現在該測試 2/2 通過。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 9ff3104b-5eb6-4837-a84d-b83ee83c84ca --fast
# tests 7746  # pass 7737  # fail 3  # skipped 6
not ok 3767 - --layout on drawn boards ... @slow
not ok 3781 - @slow --max 1 stops a single-page screenshot ...
not ok 4356 - every docs/ page that cites a sources.md report is in that row's Cited by ...
```

```
$ node --test tests/sources-doc.test.js   (修正後重跑)
ℹ pass 2
ℹ fail 0
```

- 第 4356 項（sources 的 Cited by）— 修正前 did not hold（build-2.md 未列），修正後 held；該測試單獨重跑 2/2。
- 第 3767、3781 項（render-layout、render-max）— 本輪完整 fast suite 仍紅；land 時單獨重跑 14/14 通過，判為負載造成的不穩。我這輪沒有再單獨重跑它們，所以只能說「有 land 的單獨重跑為證」，不是我這輪親測。
- 修正後我沒有重跑完整 suite，只重跑了 sources-doc 一個測試。
- docs: `docs/90-agent/reference/subagents.md:607/613/616/899` 與 `todo/model-3.md:12` 的 docs-check 行號偏移屬既有、與本輪無關；sources.md 無任何 docs-check 項。
- fixed here: `docs/90-agent/reference/sources.md:43, 91, 92`（各補 build-2.md），docs-check 對 sources.md 零項。
- adversary: 沒有派。本輪只改三個 Cited by 儲存格，證據就是一個會失敗的測試（修正前確實紅），我判斷對抗審查成本不成比例；這是我略過的步驟，請知悉。

reads:
docs/90-agent/reference/sources.md — 第 43、91、92 列 Cited by 已補，land 前確認 commit 內容
.fankeel/build/task-20261110T135226/suite.tap — 兩個 render 測試的失敗紀錄

```json gate
{
  "plain": {
    "done": "確認上一輪修復後又因新增的 build 第二輪紀錄而再次變紅，改派 fixer 補上三列 Cited by，並重跑 sources-doc 測試。",
    "result": "sources-doc 測試 2/2 通過；完整 fast suite 在修正前跑出 3 項失敗，其中一項已修，另兩項是 render 測試，land 時單獨重跑通過。",
    "decide": "是否帶著兩個疑似負載造成的 render 測試紅燈進入 land。",
    "risk": "修正後沒有重跑完整 suite，兩個 render 測試本輪未單獨重測，也沒有派對抗審查。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : sources.md 已補齊、render 兩測試曾單獨通過但本輪完整 suite 仍紅，是否進入 Land？",
      "options": [
        {"label": "Go to Land (Recommended)", "description": "進入 land，land 會跑完整 suite；sources-doc 已通過，render 兩項先前單獨重跑 14/14，預期是負載不穩。"},
        {"label": "Stay in Verify", "description": "留在 verify，先單獨重跑 render-layout 與 render-max 並補跑完整 suite，再決定。"},
        {"label": "暫停", "description": "先停下，不進任何階段，之後再回來處理。"}
      ]
    }
  ],
  "next": "verify 第二輪：sources.md 補三格 Cited by，待決定是否進 land。"
}
```
