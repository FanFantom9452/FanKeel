# Verify 第二輪報告：TODO 全表盤點

結論：程式與測試可以進 Land，但帶著幾個已知缺口。fast suite 只剩 2 項紅，原因只有未追蹤的 `tiktok-sources.md`（刪檔被 hook 擋下）；逐 task 驗證與 adversary 這輪都派了，推翻的列多是「證據太弱」與 TODO 沒關，沒有發現會壞的程式。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session feff56b7-4bed-4cdb-9176-2857e1ecd490 --fast
suite: 7439 pass, 2 fail @ ed9e052d — still red: tests/contract.test.js, tests/seen.test.js
```

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
bare-code: docs/90-agent/todo/station-102.md:21 / station-ui-7.md:18 / wait-2.md:21  [todo]
```
（這三筆是 todo 頁裡的舊 commit 雜湊，不是這次改動造成的；docs-check 只看了最後 8 行。）

- 兩項紅燈只因 tiktok-sources.md — held（contract 的 docs 頁數與 seen 的 "is gone" 兩項，都指向那個未追蹤檔；沒有第三個原因出現在 suite.tap）
- 逐 task 驗證：24 個 verifier（sonnet）涵蓋 23 個 task 單位加 1 個修紅燈單位，共 24 組 commit。分母：計畫共 11 組，I 組沒做、F 組 task 3 與 G 組 task 3 沒有 commit，所以是 24 of 33 個計畫 task 單位有 commit 可驗。b、c、d、e、k 組的 ledger 沒記範圍，我用 git log 的 commit 對應。
- 畫面與 UI 測試 — 沒證明：`station-ui` 沒裝 vitest、vite、tsc，所有 UI 測試與 `npm run check` 都沒跑；render 審查也沒拍（station 啟動被擋）。
- 沒做到：9 個舊頁與 List.css 還在（d3，plan-5 的刪檔被擋）；c2、c3、d1、d2、h2 對應的 TODO（station-111、station-113、station-ui-20、station-ui-18、station-ui-21）都還是 `state: ready`，k-ready 兩份計畫沒封存；Files.css:23 與 :57 仍寫 `--chart-2`（k2，只有逐字的 rg 條件沒過，意圖成立）。
- docs: `docs/90-agent/reference/station.md` 有一批 file:line 舊行號沒更新（d3 verifier 指出）；這屬 build 範圍，沒在這裡改。
- fixed here: none（沒有 fixer，沒有 commit 檔）
- adversary: reviewer 一個、確認者 opus 一個，推翻的列確認後留下（都 → build）：
  - f1：套件「通過」不實——第一次跑 tests/station-bundle-size.test.js:160 紅（median 312.7，門檻 300），只重跑一次就說是 flaky → build
  - j1：突變測試在已有 1 項失敗（pass 5 / fail 1）的 harness 上算分，結果不乾淨 → build
  - h1、h2、x1：「沒這個改動測試會紅」只靠 grep 或推論，沒真的對舊檔跑 `node --test`，應改標沒證明
  - f1 的 app.css 差異只證明方向，成因沒證明（可信）
  被確認者駁回：e2 的 `ui.landing` 殘留（測試只斷言該鍵已不存在）、guard.js 吞例外（`preanswerOf` 是 null-safe 讀取，不會丟）。Security 透鏡全範圍 0 項。
- 我自己沒查：adversary 只抽查了 verifier 逐字記錄，沒有對應全部 100 個 transcript。

reads:
.fankeel/build/task-20261120T223132/scratch/ev/d3.md — 舊頁、station.md 舊行號的證據
.fankeel/build/task-20261120T223132/scratch/ev/f1.md — bundle 測試 flaky 與 app.css 的證據
.fankeel/build/task-20261120T223132/scratch/ev/j1.md — 突變 harness 不乾淨
docs/90-agent/todo/plan-5.md — 刪檔被擋的原因

```json gate
{
  "plain": {
    "done": "我跑了 fast suite 與 docs-check，派了 24 個 verifier 與 1 個 adversary，再由 opus 確認推翻的列。",
    "result": "suite 是 7439 pass、2 fail，兩項都只因未追蹤的 tiktok-sources.md；沒有發現會壞的程式。",
    "decide": "要帶著已知缺口進 Land，還是先回 Build 補 TODO 關閉與 chart-2 殘留。",
    "risk": "因為 station-ui 沒裝 vitest 與 tsc，所有畫面測試都沒跑；舊頁沒刪、5 條 TODO 沒關也沒補。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : TODO 全表盤點，帶著已知缺口進 Land 嗎？",
      "options": [
        {"label": "Go to Land (Recommended)", "description": "進 Land；2 項紅燈、舊頁刪除、I 組、5 條沒關的 TODO、Files.css 的 chart-2 殘留與 render 審查都寫進收工清單。"},
        {"label": "Stay in Verify", "description": "留在 verify，等你裝好 station-ui 依賴或解除刪檔與啟動 station 的限制後，補跑畫面測試再驗。"},
        {"label": "Back to Build", "description": "回 build 關 5 條 TODO、改 chart-2 殘留、重跑 bundle 測試與突變；但舊頁刪除仍會被擋。"},
        {"label": "暫停", "description": "先停在 verify，等你決定怎麼處理缺口。"}
      ]
    }
  ],
  "next": "帶著已知缺口進 Land，或等你裝好 station-ui 依賴再驗"
}
```
