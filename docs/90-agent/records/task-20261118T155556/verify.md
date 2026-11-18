# Verify 報告：TODO 全表盤點

結論：快速 suite 與文件檢查沒有發現本次造成的問題，但手機與桌面頁面的 render 判決是 `recapture`（5 格拍不到、專案頁拍到「找不到」），所以有一列被擊敗，要回 Build。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 9ee11437-c379-4d13-928a-afa21ed78420 --fast
suite: 7200 pass, 5 fail @ 8d450f2e — retried ... passed: a held port rejects well inside 60s ...; still red: tests/contract.test.js, tests/seen.test.js, tests/station-v2-bundle.test.js
```

```
$ FANKEEL_BROWSER=<chrome.exe> node --test tests/station-v2-bundle.test.js
ℹ pass 8 / ℹ fail 0
$ node --test tests/contract.test.js tests/seen.test.js
ℹ pass 31 / ℹ fail 2
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
suite: 2 pass, 0 fail（只剩別處的 bare-code 舊提醒）
```

- 快速 suite 沒有本次造成的失敗 — held（有保留）。suite 自己印 5 個失敗是重跑後的數字（TAP 原本 6 個，其中埠號測試重跑單獨通過）。`station-v2-bundle` 三個失敗是因為沒設 `FANKEEL_BROWSER`，設了之後 8 通過 0 失敗。`contract.test.js:359` 與 `seen.test.js:231` 兩個失敗，失敗訊息都點名使用者自己未追蹤的 `tiktok-sources.md`（docs/ 因它多一頁，且 seen 測試要求它不存在）。我沒有把那個檔移開重跑，所以這是依訊息的推論，不是對照實驗。
- 兩個核可的刪除沒做 — did not hold。`station-ui/src/render-main.tsx` 與 `vite.render.config.ts` 仍在磁碟上，前者還 import 已刪除的 `spendToday`（render-main.tsx:19），所以主樹 `tsc` 會失敗。這要在收工時刪（只刪這兩個檔）。
- 手機底部分頁 8px 欄距 — held（`Mobile.css:15`，render reviewer 確認 0px 的發現消失）。加照片 input 44px — 沒拍到，未驗證。
- 頁面 render — did not hold。`disposition: recapture`：m-attach、m-undo、m-away、m-away-long、m-gate-plan 五格的選擇器或 fixture 與頁面對不上（與上一輪相同）；專案頁拍到「找不到這個專案」，看不到「卡住」；sessions 沒看到「N 時 M 分」。全文在 `.fankeel/build/task-20261118T155556/render-verify-return.txt`。
- ledger：計畫索引沒有自己的 progress（`ledger.js ranges` 回 none yet），各組計畫各有紀錄，我沒有逐任務重派 verifier；這是缺口。
- docs: none（docs-check 沒有本次造成的 moved/gone/past-end）
- fixed here: none（沒有 fixer 動過頁面，沒有 verify-commit.md）
- adversary: 1 個 reviewer（sonnet）擊敗證據表幾列，我逐列處理：失敗數它數到 6，我已在上面寫明 TAP 6、重跑後 5；「重跑通過」它沒看到 suite 的 stdout，我引用的是 suite 最後一行；「推論不是實驗」「render-main.tsx 懸空 import」「加照片 44px 未驗證」成立，已寫入上面。Security lens 0 發現，但它只讀了 handoff.js 差異，其餘多數檔未讀（149 個檔中的大多數沒做 security 檢視）。→ build：重拍 render 的 5 格 + 專案頁 + sessions，並刪兩個檔。
- 另外 render reviewer 還列了舊問題：m-seg-tab 4px（使用者留給重新設計）、m-ask-sheet 的 radio 20x20 要 44px、projects/sessions 的點擊區 24–38px，這些不是本次擊敗列，但可開 TODO。
- 沒做：沒有 `--stress`/`--states` render；沒用 `fankeel-verifier` 逐任務驗；沒有 mutation 紅綠；沒在基準 commit 上重跑 contract/seen。

reads:
.fankeel/build/task-20261118T155556/render-verify-return.txt — render reviewer 完整回傳，含 5 格失敗原因
.fankeel/build/task-20261118T155556/verify-evidence.md — 證據表
.fankeel/build/task-20261118T155556/suite.tap — 快速 suite TAP
tests/fixtures/mobile-station.js — /m fixture，選擇器漂移要對照
.fankeel/render.json — m-* 格子的 ready/act 選擇器
station-ui/src/render-main.tsx — 要刪的懸空檔

```json gate
{
  "plain": {
    "done": "我跑了快速 suite、設好瀏覽器重跑 bundle 測試、跑 docs-check，並派了一個 adversary 與一個 render reviewer。",
    "result": "suite 與文件沒有本次造成的問題，但 render 判決是 recapture：5 個 /m 格拍不到、專案頁拍到找不到，所以有一列被擊敗。",
    "decide": "回 Build 修 render 選擇器與重拍，還是帶著未驗證項目直接進 Land。",
    "risk": "加照片 44px、卡住字樣、sessions 時分字樣都沒在畫面上看過；兩個核可的刪除未執行，contract 與 seen 兩個失敗是推論歸因於你的未追蹤檔。"
  },
  "questions": [
    {
      "header": "Verify→Build",
      "question": "Verify -> Build | fankeel : TODO 全表盤點，render 判決是 recapture，要回 Build 嗎？",
      "options": [
        {
          "label": "Back to Build (Recommended)",
          "description": "回 Build 修 5 格 /m 選擇器、重拍專案頁與 sessions，並刪兩個已核可的檔；這樣新字樣才有畫面證據。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 Verify，不改路線；之後需要你指示再補驗證。"
        },
        {
          "label": "Go to Land",
          "description": "帶著未驗證的畫面進 Land；程式與文件檢查是綠的，但卡住、時分、加照片 44px 沒有親眼看過。"
        },
        {
          "label": "暫停",
          "description": "停在這裡，已提交的內容保留，你想好再回來。"
        }
      ],
      "multiSelect": false
    }
  ],
  "next": "Verify 發現 render 判決 recapture，建議回 Build 補選擇器與重拍。"
}
```
