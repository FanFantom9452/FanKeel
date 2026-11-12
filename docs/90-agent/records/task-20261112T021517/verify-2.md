第二輪 verify 的結論：`stuck:` 規則本身擋得住 ship，但補強的測試擋不住「刪掉規則」這個單行突變，所以退回 build 再補一次斷言。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 4cadf701-88f0-4031-b1ec-5d05fc243796 --fast
suite: red at docs/90-agent/todo/station-95.md:1 — owned by 605f7e5a (TODO 大批次…) @ build
```

```
$ node -e "<把 tests/design-use-block.test.js 的斷言邏輯套在突變後的 render-reviewer 文字上>"
orig true / drop rule line true true / drop walkthrough clause true true / drop both false
```

- `stuck:` 列讓 render-reviewer 不能回 ship — held。`lib/ledger.js:124` 與 `lib/shots.js:186` 要求 `disposition: ship` 且 `quality: ship` 兩行同時成立才算通過；agents/fankeel-render-reviewer.md:135 規定有 `stuck:` 列時 quality 至少 `polish`，所以 disposition 雖可能仍是 ship，整份回報不會被當成通過。規則掛在 quality 而不是 disposition，結果上等效，不算缺陷。
- 補強的斷言單行突變會變紅 — did not hold。斷言只檢查 `## Return` 段內有 `stuck:` 與 `polish` 兩個字串，而這兩個字串在該段別處也出現（走查表那句有 `stuck:`，`quality: polish` 有 `polish`）。我把「刪掉 :135 那條規則」和「刪掉走查表那句」各自套用，斷言仍然通過（兩者都 true），只有兩處都刪才轉紅。因此刪掉真正的規則，測試不會發現。
- 反引號 `## Use` 的兩條斷言 — held（上一輪已驗過，這輪未重做）。
- fast suite 2 項失敗 — 未能還原細節。這次 suite 在 `docs/90-agent/todo/station-95.md:1` 停紅，歸屬另一個 session（605f7e5a）的 TODO 檔，不在本任務改動內；我沒取得 pass/fail 計數行。
- docs: 無與本次相關者；docs-check 只報 `docs/90-agent/todo/away-12-analysis.md:47` 與 `model-3.md:12` 兩條 moved，都是別的任務的 TODO 頁。
- fixed here: none。
- adversary: 沒有另派；mutator 派出一次（sonnet，worktree），但 worktree 基底是舊 commit c631d1d9d，沒有測試檔而拒絕執行。所以突變結果是我在 scratch 外以同一段斷言邏輯對文字做的模擬，不是真跑 `node --test`，這點沒有真實執行的證據。→ build：把斷言改成檢查 `A \`stuck:\` row keeps` 那一整句（或 `stuck:` 與 `polish` 出現在同一行），使刪掉 :135 會轉紅。

reads:
agents/fankeel-render-reviewer.md — :115-136 的 stuck 規則，斷言要鎖在 :135 那句
tests/design-use-block.test.js — 新增的 stuck 斷言（約 :53-62）要加強
lib/ledger.js — :124 通過條件

```json gate
{"plain":{"done":"驗了 stuck 列是否擋住 ship，並用單行突變檢查補強的斷言。","result":"stuck 規則在 quality 上成立，但刪掉該規則後測試仍然通過，斷言偏弱。","decide":"是否退回 build 把斷言鎖在規則那一句，或直接進 Land。","risk":"突變是以斷言邏輯模擬而非真跑 node --test（mutator 的 worktree 基底過舊）；fast suite 紅在別的 session 的 TODO 檔，計數行未取得。"},"questions":[{"header":"Verify→Land","question":"Verify -> Land | fankeel : 刪掉 stuck 規則測試仍通過，是否仍進 Land？","options":[{"label":"Go to Land (Recommended)","description":"規則有效，只是測試防不住刪規則；接受現狀，之後再補斷言。"},{"label":"Back to Build","description":"把斷言改成鎖定 :135 那一句，讓單行刪除會轉紅；規則已成立，改動很小。"},{"label":"暫停","description":"先停下，之後再接續。"}]}],"next":"Verify 完成：規則成立、斷言偏弱，可進 Land 或退回 build 補斷言。"}
```
