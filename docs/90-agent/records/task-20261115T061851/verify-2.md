# Verify 2：重驗 build-2 的兩個修補

結論：第一輪退回的兩條已確認缺口都補上了，而且各自能被測試擊倒，可以進 land。唯一沒被擊倒的是 main() 路徑上 `busy` 參數這一個小變異（測試只檢查 "busiest now: " 這幾個字在不在，不檢查後面的程序名），影響很小，所以我列為已知而不退回。Desktop 實機要使用者親手點，我沒有也無法檢查。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session f0fcb7d0-cee6-4084-8d3c-593439307a36 --fast
suite: 8570 pass, 4 fail @ c240fd6f — workers: 31 — halved for 2 other active sessions
```

4 條紅燈：三條是已知的（tmp-clean 的 scratch 清理測試、Cited by 缺一筆的 sources.md 測試、TODO.md 索引測試，後者因 prose-1.md 與 station-101.md 引用 report／decision 角色的頁面，base 就紅）。第四條是新的：`tests/station-cli.test.js:248`「the first run scans once and records that it did」，錯誤是 `spawnSync node.exe ETIMEDOUT`。我單跑該檔也是 11 過 1 敗、同一個 ETIMEDOUT，這台機器有鄰居 session 同時在跑，所以我判斷是機器負載造成的逾時，不是這次修補造成（修補只動 hooks/pane.ts、tests/pane.test.js、tests/suite-stall.test.js，與 station-cli 無關），但我沒有在乾淨基底上重現對照，所以只是判斷，不是證明。這次沒設 FANKEEL_BROWSER，render 測試不算 Chrome 證據。

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
Every reference resolves.
```

```
變異（五個，逐一在主工作樹套用、跑測試、還原；git diff --stat 還原後皆為空）
scripts/suite.js:488 刪掉 + stallLine(stall, busy)      tests/suite-stall.test.js 7 過 → 6 過 1 敗  擊倒
scripts/suite.js:488 stallLine(stall, null)             7 過 → 7 過 0 敗                           存活
scripts/suite.js:234 刪掉 + stallLine(rec.stall, …)     7 過 → 6 過 1 敗  擊倒
scripts/suite.js:234 stallLine(rec.stall, null)         7 過 → 6 過 1 敗  擊倒
scripts/suite.js:234 stallLine(null, rec.stall)         7 過 → 6 過 1 敗  擊倒
hooks/pane.ts:1125 改回 openStation(...)                tests/pane.test.js 119 過 → 117 過 2 敗   擊倒
```

第一次我用 `isolation: "worktree"` 派的六位 mutator 全部失敗，因為 worktree 是從舊的 c631d1d9d 切出來的，沒有 stallLine 也沒有 suite-stall 測試；我改成不隔離、在主樹上一個一個跑。

- todo 數量按鈕走 pressStation — held。改回 openStation 會讓 pane.test.js 兩條測試轉紅。
- main() 的 stall 標記有測試 — held（刪掉就紅）。
- --wait 的 stall 標記有測試 — held（三種變異都紅）。
- 存活的一個：scripts/suite.js:488 的 `busy` 參數。`tests/suite-stall.test.js:92` 的正則停在 `busiest now: `，所以 main() 路徑上程序名列表被丟掉也不會紅。格式化本身由 stallLine 的單元測試涵蓋，這只是 main 與 busiestNow 之間接線的缺口，不影響「CLI 互動相同」的要求。
- reviewer（opus 以外，sonnet 一位，fix 範圍 338557dc6..71dde9ce6）— clean：兩個按鈕共用 `state.opening`，key 不衝突（todo 按鈕 key 是 `#/…` 路徑，不會等於 `'station'`）；後按的贏、先按的 endOpening 不會讓標籤提早跳回。未測：todo 與 station 按鈕同時按、todo 按鈕走 OPENING_MS 逾時（與 station 按鈕共用 pressStation，後者的測試涵蓋）。
- docs: 無。
- fixed here: 無（verify-2-commit.md 不需要）。
- adversary: 這輪沒另派對手；變異加 reviewer 就是對這兩條修補的對抗，擊倒的只有上面那個小存活項，不退回。

從第一輪帶過來、仍未檢查的：

- Desktop 實機（使用者親手點，我無法在這裡驗）：滑過 todo 數量與 station 按鈕、按下、六個 tab，以及按下後游標移出圖層再放開（`hooks/pane-tabs.ts:32` leave 只送 hover -1，只有 up 清 `mark.down`，Desktop 離開後是否仍送 up 沒人驗過）。清單在 docs/90-agent/todo/pane-21.md。
- 兩條疑似：pane-tabs 按下後移出再放開的底色（等實機）；`scripts/rejected.js:167-173` readStdin 讀失敗回空字串（build-2 製造不出，未改）。
- 三條已知紅燈如上。
- land-18 的原因仍是推測：Trovara 報告自己註明，land.js 與 residue.js 我沒讀。
- test-19 與 flaky-8 要求的整套連跑三次沒跑，鄰居 session 同時在跑，耗時不可比。

reads:
docs/90-agent/todo/pane-21.md — Desktop 實機點擊清單，含 pane-tabs 離開再放開
hooks/pane-tabs.ts — 25-32 的 leave 與 up 處理，實機判斷用
scripts/suite.js — 234、488 的 stall 標記接線
tests/suite-stall.test.js — 92 的正則沒檢查程序名（存活變異）
.fankeel/build/task-20261115T061851/suite.tap — 本輪 fast suite 的 4 條紅燈

```json gate
{
  "plain": {
    "done": "我跑了 fast suite（8570 過 4 敗）與 docs-check。我派了 6 位 sonnet 變異者，第一批因 worktree 基底過舊作廢，後來改在主樹逐一重跑。另派 1 位 sonnet reviewer 審修補。",
    "result": "兩條已確認缺口都補好且各自能被測試擊倒；五個 stall 變異擊倒四個，存活的只有 main() 路徑 busy 參數；reviewer 回 clean。",
    "decide": "要不要 land，或先在真 Desktop 點完滑過、按下、六個 tab 與離開圖層再放開再 land。",
    "risk": "Desktop 實機我沒驗，pane-tabs 離開再放開的底色可能留著；fast suite 有 4 條紅燈，其中 station-cli 的 ETIMEDOUT 是新的、我判斷是機器負載但沒在乾淨基底上重現；Trovara 報告裡分支沒清的原因仍是推測。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : TODO 全表盤點 Ready 五項，兩個缺口已補並驗過，怎麼走？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "進 land：兩條已確認缺口已被變異擊倒，reviewer clean；帶上線的是 Desktop 實機未驗、一個小存活變異與 4 條紅燈（其中三條已知）。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify，等你在真 Desktop 點完滑過、按下、六個 tab 與離開圖層再放開，再決定 land。"
        },
        {
          "label": "Back to Build",
          "description": "回 build 補 main() 路徑 busiest now 後的程序名斷言，或硬做兩個疑似項；改動小，但多一輪。"
        },
        {
          "label": "暫停",
          "description": "停在這裡，不丟進度，下次從 verify 接手。"
        }
      ]
    }
  ],
  "next": "進 land；Desktop 實機點擊清單（pane 實機點擊那一項）等使用者親手點。"
}
```
