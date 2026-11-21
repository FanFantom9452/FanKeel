# Verify：TODO 全表盤點（第三輪）

結論：這次改動本身成立，快速測試的 2 條紅來自鄰居未追蹤的 `docs/90-agent/reference/tiktok-sources.md`，不是這次改的；但 `TodoPanel.css` 的實機截圖沒拍到，這件事沒驗到。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session b0031ab1-1571-4032-946f-f30c2457d7e3 --fast
suite: 7452 pass, 2 fail @ fa63ca34 — still red: tests/contract.test.js, tests/seen.test.js
```

```
$ cd station-ui && npx tsc --noEmit
tsc-exit 0
```

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
bare-code: docs/90-agent/todo/wait-2.md:21 "930c6db1" stands where its name should be  [todo]
```

- app.js 從 814,765 縮到 743,381 bytes — held（`ls -l` 為 743381）
- Projects.css、Sessions.css 已刪 — held（兩檔 `ls` 都不存在）
- 刪掉的名字沒有人再 import、`TodoPanel.css` 補齊 TodoPanel.tsx 用到的 23 個 `pp-*` 類別、app.css 含這些樣式 — held（adversary 逐項讀過）
- 快速測試全綠 — did not hold，2 紅，因為鄰居的 tiktok-sources.md 還沒追蹤進 docs 索引；這不在本次改動範圍，我沒有在鄰居的檔案上動手
- docs: none（docs-check 的 bare-code 殘餘都是舊的，來自 TODO 裡的裸 commit 碼）
- fixed here: none
- adversary: nothing（一個 reviewer，讀過；沒跑測試、沒有逐 byte 比對新 build，這兩件它沒查）
- 沒查到的：`TodoPanel.css` 在實機面板上的樣子；station-ui 的 1103 個測試這次我沒重跑，用的是 build 階段的數字；起程式被擋，截圖三條 TODO 仍開著，已在收工清單。

reads:
station-ui/src/components/TodoPanel.css — 新樣式，需實拍面板確認
docs/90-agent/plans/2026-11-21-todo-patrol-f-bundle-render.md — 截圖步驟（尚未做）
.fankeel/build/task-20261121T100802/suite.tap — 快速測試 2 紅的細節

```json gate
{
  "plain": {
    "done": "我跑了快速測試、tsc、docs-check，並派一個 reviewer 當 adversary 對照證據。",
    "result": "7452 過、2 紅；tsc 過；adversary 找不到被推翻的項目。",
    "decide": "要不要在截圖沒拍的情況下進 Land。",
    "risk": "2 紅來自鄰居的 tiktok-sources.md，不是本次改動；TodoPanel.css 沒實拍過。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : TODO 全表盤點，快速測試 2 紅是鄰居的檔案，進 Land 嗎？",
      "options": [
        { "label": "Go to Land (Recommended)", "description": "改動本身驗過；2 紅來自鄰居未追蹤的檔，截圖三條已在收工清單，Land 照現況收。" },
        { "label": "Stay in Verify", "description": "先不進 Land，等放行起 28888–28891 後在這裡補拍 TodoPanel 實機截圖。" },
        { "label": "暫停", "description": "停在這裡，之後再決定要補拍還是進 Land。" }
      ]
    }
  ],
  "next": "改動驗過、2 紅屬鄰居檔；進 Land，截圖三條在收工清單"
}
```
