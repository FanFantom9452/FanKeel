# verify — 架構圖精緻化第 2 項：標題換行不變副標

結論：改動成立，快速 suite 全綠，沒有被推翻的項目，可以進 land。原因是新測試與全 suite 都在 HEAD 上實際跑過，且新測試在拿掉 `titleRows` 邏輯時會變紅（由 adversary 讀碼確認）。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 88ac0ae9-5a4a-497d-bc80-98778fdc1ae6 --fast
suite: 7573 pass, 0 fail @ b2f57a7b
```

```
$ node --test tests/board-title-wrap.test.js tests/diagram-wrap.test.js
ℹ pass 15
ℹ fail 0
```

build 報告記的 2 條無關失敗（agents.test.js 的 scratch 說明、source.test.js 的路徑檢查）在這次重跑已不再失敗，是鄰座後來的 commit 修掉的，不是本次改動造成。專案宣告的 script 是 `test`、`test:fast`、`clean`，沒有 build 與 lint（none declared）。

- 自動換行的標題每行都用 14px 標題樣式，寫出來的第二行仍是 12px 副標 — held（tests/board-title-wrap.test.js 第 2、3 個測試）
- 節點有自己的 color 時副標用同色、fill-opacity 0.75，沒有則用主題淡色 — held（第 4、5 個測試；第 4 個測的是舊行為，只守住另一個分支）
- 沒換行的 label 保持同一個物件、不帶 titleRows — held（第 1 個測試用 identity 斷言）
- 沒有退步 — held，全 suite 7573 通過 0 失敗，涵蓋 HEAD（bd05b9c15 是 b2f57a7b3 的祖先）
- docs: none。docs-check 剩約 12 條 moved，全在 docs/90-agent/reference/subagents.md 與 todo/model-3.md，指向本次沒碰的 hooks/lib 檔案，不是這次造成；沒有任何頁面提到 shapes.js、wrap.js 的標題或副標畫法（denominator：docs/01-guide 與 README 搜 shapes.js、diagram/wrap 皆 0 筆）。
- fixed here: none（沒派 fixer，沒有 commit 檔）
- adversary: nothing（一個 fankeel-reviewer，sonnet；讀範圍 9296ee588..bd05b9c15，檢查 fork、bare/text、多行寫入、第二行被換行、titleRows 為 1 與大於 1 的置中公式，以及 silent-failure、comment、Security 三個透鏡，皆無發現）

未檢查：沒有跑 render reviewer，因為這次改的是看板 SVG 的畫法，不是有 render.json 的頁面；實際畫面沒有人眼確認。adversary 沒有重跑全 suite，信任我引用的那一行。瀏覽器內改名重畫不經 wrapDoc，仍是舊樣子（plan 已列風險）。手寫的 titleRows 在 scene.js 不驗證，但值過大只會讓整個 label 都畫成標題，無害。

ledger ranges 因 progress.md 屬於另一份 plan 而拒絕執行，所以沒有逐 task 派 verifier；這次只有一個 task（commit bd05b9c15），由 adversary 讀同一範圍代替。

reads:
- lib/chartroom/geometry/shapes.js — titleSubLines 的新畫法
- tests/board-title-wrap.test.js — 五個測試
- .fankeel/build/task-20261110T174410/verify-suite.txt — 本階段全綠的 suite 輸出

```json gate
{
  "plain": {
    "done": "我重跑了快速 suite 與新測試，跑了 docs-check，並派一個 reviewer 讀同一範圍檢查證據與邊界情況。",
    "result": "快速 suite 7573 通過、0 失敗；新測試與相關測試共 15 條全過；reviewer 沒有推翻任何一項，沒有頁面因此變成不實。",
    "decide": "要不要進 land。",
    "risk": "沒有人眼看過實際畫出來的看板，也沒跑 render reviewer；瀏覽器內改名重畫仍是舊樣子；reviewer 沒有重跑全 suite。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : 標題換行不變副標驗證完成，進 land？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "進 land 收尾：suite 全綠、沒有被推翻的項目、沒有頁面變成不實。"
        },
        {
          "label": "Stay in Verify",
          "description": "沒有還開著的決定；若想先看實際畫出的看板或補跑 render reviewer，留在 verify。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡；next 設為「verify 已完成，待進 land」。"
        }
      ]
    }
  ],
  "next": "verify 已完成且全綠，待進 land。"
}
```
