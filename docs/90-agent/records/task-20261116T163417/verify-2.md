# verify 第二輪：三項退回都修好了，剩下 26 個紅都不是新程式的錯，但約 15 個舊頁測試要等刪除才會綠

結論：上一輪退回的三件事（vitest `.test.ts` 被 `node --test` 撿起、手機缺 `/phone/attach`、Composer 送出被拒就清空）都成立。快速套件仍是 26 個失敗，我逐項歸因：約 15 個是舊頁測試（原本要跟 276 個被拒的刪除一起走），1 個是機器環境，其餘先前就紅。adversary 指出「不是本任務造成」這句話不精確：舊頁測試之所以紅，是本任務的 v2 切換拿掉了 `focusShell` 等舊頁程式，所以我改寫成「本任務造成，刪除後才會綠」。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 1f5af144-0c0f-4025-9cec-3eaa2275ed4f --fast
suite: 8859 pass, 26 fail @ a8a0ff88 — TAP: .fankeel/build/task-20261116T163417/suite.tap
```

這次是我重跑的，HEAD 與 build 相同，數字也相同。`FANKEEL_BROWSER` 沒設，suite 有警告，render 類測試可能與 Chrome 不同，但 26 個失敗名單裡沒有 render 測試。

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
bare-code: docs/90-agent/todo/wait-2.md:21  "930c6db1" stands where its name should be  [todo]
```

只剩 decision 與 todo 條目的舊式引用，不是這輪造成。

## 逐項

- 測試只撿 `tests/*.test.js` — held。adversary 用 `git ls-files` 比對，沒有任何測試檔在這個 glob 之外；`tests/suite.test.js:423` 與 `tests/test-timeout.test.js:36` 斷言 script 結尾，改回裸 `node --test` 會紅。
- 手機 `/phone/attach` 與被拒送出保留輸入 — held。`Mobile.tsx:495` 的 `say()` 回傳 `got.ok`，`MobileMedia.test.tsx:57` 斷言文字與照片在被拒後還在，清掉草稿會紅；`Mobile.test.tsx:808` 涵蓋 attach。
- 26 個紅的歸因 — 部分成立：
  - 舊頁測試約 15 個（1736、5496、5497、5677、6495、6767、6768、6770、6772、6773、6774、6965、6966、7175、7176，加檔案層級的 700 與可能同類的 6975、5066）：本任務造成。base 的 `lib/station.js` 有 2 處 `focusShell`，HEAD 是 0，所以 `station.focusShell is not a function` 與 404。這些測試本該隨 276 個舊檔刪除一起消失，刪除被拒所以仍紅。5066 與 6975 我沒跑 base，未確認。
  - 2789 land `clean`：機器環境。失敗訊息列出整台機器的 node 程序（含別的 session 的 `task.js`、`wait.js`），`lib/land.js` 與 `tests/land.test.js` 自 base 起沒動。
  - 8295 todo-check：先前就紅。`prose-1.md:1` 引用一份 `judgements` 頁，該檔與 prose-1 都在 565059f13，早於這個任務。
  - 1716（port 被占）：機器負載，build 已說單獨重跑為綠，我沒重跑。
  - 4756、4919、5069、5071、5072：先前就紅或別的 session（verify 第一輪已判，adversary 也同意）。
- docs: 沒有其他頁被這輪弄假。
- fixed here: 無，沒有 fixer，沒有 commit 檔。
- adversary: 一次派發（`fankeel-reviewer`），security 角度 0 個發現。它打掉一句話：「26 個沒有一個是這輪新變更造成」不成立，已按上面改正；→ 這項不退回 build，因為修法是刪除，build 與 verify 都被拒執行。它沒跑 suite，也沒讀 `postForm` 定義；我沒派第二位 confirmer，因為它只打掉一個措辭，不是一個程式缺陷。

我沒做的：沒重現 2800 與 1716；`assets/station-v2/app.js`、`app.css` 仍未提交（未放進 commit 檔，land 前要處理）；沒有 mutation 測試，red-green 只靠 adversary 讀測試，沒有實際把程式改回去跑。

reads:
.fankeel/build/task-20261116T163417/suite.tap — 26 個失敗的完整訊息
.fankeel/build/task-20261116T163417/review-3.txt — 276 個被拒刪除的清單
lib/land.js — land 時如何執行排隊的刪除
assets/station-v2/app.js — 未提交的重建，land 前要處理

```json gate
{
  "plain": {
    "done": "我重跑快速套件與 docs-check，派一位 adversary 查證據，逐項歸因 26 個失敗。",
    "result": "三項退回都成立；26 個紅裡約 15 個是舊頁測試（本任務的 v2 切換造成，要等 276 個刪除才會綠），其餘是機器環境或先前就紅。",
    "decide": "是否帶著這份清單進 Land，在 Land 執行 276 個舊檔刪除讓整套轉綠。",
    "risk": "刪除要你批准才會執行，沒刪之前整套是紅的；app.js、app.css 未提交；我沒做 mutation 測試，也沒重現 2800 與 1716。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : TODO 全表盤點，帶著 26 個已歸因的紅進 Land 嗎？",
      "options": [
        { "label": "Go to Land (Recommended)", "description": "約 15 個舊頁測試要在 Land 執行 276 個刪除才會綠；若刪除仍被拒，Land 的整套檢查會擋下。" },
        { "label": "Stay in Verify", "description": "留在 Verify，補做 mutation 測試與重現 2800、1716，再決定。" },
        { "label": "Back to Build", "description": "回 Build 處理 5066 與 6975 這兩項未確認歸因的測試；刪除本身 Build 也被拒，不會因此變綠。" },
        { "label": "暫停", "description": "先停，由你看過歸因再決定。" }
      ]
    }
  ],
  "next": "三項退回已成立，26 個紅已歸因（約 15 個待刪除），進 Land 執行刪除。"
}
```
