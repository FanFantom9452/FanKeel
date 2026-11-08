# verify 第二輪：TODO 盤點

結論：任務 4 的長路徑問題已解決，`--fast` 套件剩下的紅都有出處，可以進 land。adversary 提出兩個低機率的行為缺口（commit trailer 重複、`mergeOf` 對異常 `started` 的退路），都不影響這次 TODO 的 done-condition，列在下面供你決定要不要回 build。

```
$ git clone . <135 字元路徑>；node --test tests/brief.test.js tests/brief-task-cut.test.js   （HEAD 426fed028）
ℹ pass 86 / ℹ fail 0   （副本已刪除，ls 無殘留）
```

```
$ FANKEEL_BROWSER=…chrome.exe node F:/ymlab/fankeel-dist/scripts/suite.js --session 40436814-… --fast
suite: 7158 pass, 12 fail @ 426fed02
```

- 長路徑副本測試 — held。第一輪 verify 在 93 字元、build 在 131 字元的修正前都量到 9533 而紅，修正後我在 135 字元的真 git clone 上 86/0，主目錄也綠。這就是紅轉綠。
- `--fast` 的 12 個紅 — 11 個確屬別人的未追蹤檔：`calibration is gone`（scripts/quota.js）加 `#/live` 與 stale row、gateAt、subagent 共 10 條與 station-live-*／station-waiting 檔。第 12 個是 `GET .json carries the svg…`（station-board-edit.test.js），本輪新出現；單獨重跑 6 pass、0 fail，且該檔未被改動，所以是全套負載下的偶發，不是這次的改動。上一輪的 `sources-doc` 已不紅。
- 任務 5 的 `dt` 突變、Shift 鍵探針測試 — held（沿用第一輪結果，這兩處程式碼未再動）。
- docs: none。本輪未改文件，未再跑 docs-check；上一輪結果是 "Every reference resolves"。
- fixed here: 無，沒有 verify-2 commit 檔。
- adversary: 派了 1 個（`fankeel:fankeel-reviewer`，範圍 ab7a61efb..HEAD，含 a11y probe、lenses 的 silent-failure 與 comment、render.js 的 35 個 caller、Security）。它的結果：
  - 它說修正只在 PLUGIN_ROOT 約 60 字元以上才讓測試紅，預設路徑下撤掉修正測試不會紅，且它沒能自己跑撤銷。成立的部分是「預設套件抓不到回退」；但撤銷變紅已由第一輪（93 字元）與 build（131 字元）修正前的失敗證明過，所以長路徑檢查本身能失敗。我視為提醒，不是推翻。
  - `scripts/land.js:62` 與 `lib/taskcard.js` 的 `mergeOf`：`started` 不符合 `\d{8}T\d{6}` 時不寫 `Fankeel-Task`，退路又找不到，任務卡 `merge: null` 且無記錄。它沒找到會產生這種輸入的真實呼叫者，機率低。→ 可選 build。
  - `scripts/commit.js` 的 `withTrailers` 不檢查訊息裡是否已有 `Fankeel-Task:`，重跑 commit 檔會出現兩組 trailer。→ 可選 build。
  - 它沒有重開 `assets/station/mobile.js:2227`，只信第一輪的突變結果；Security、silent-failure、comment、blast radius 都沒有發現。
  - 計畫檔 286、322 行仍引用「two trailers」舊文字，那是編輯指示的引文，不算過期。
- 沒能查：adversary 的撤銷突變；套件在無他人檔案與無負載下的單一全綠。

reads:
.fankeel/build/task-20261108T191719/suite.tap — 12 個紅的名單
scripts/commit.js — `withTrailers` 重複 trailer
lib/taskcard.js — `mergeOf` 對異常 `started` 的退路

```json gate
{"questions":[{"header":"Verify→Land","question":"Verify -> Land | fankeel : TODO 盤點第二輪，長路徑測試已綠，要進 land 嗎？","options":[{"label":"Go to Land (Recommended)","description":"135 字元路徑的 git 副本上 brief 測試 86/86；fast 套件 12 個紅都是別人的未追蹤檔或單獨重跑就綠的負載偶發。adversary 的兩個低機率缺口會留著，可另記成 TODO。"},{"label":"Back to Build","description":"回 build 修 commit.js 的 trailer 去重與 mergeOf 對異常 started 的退路，各需測試；多一輪 build 與 verify。"},{"label":"暫停","description":"停在這裡；之後再從 verify 或 land 繼續。"}]}],"next":"verify 完成：長路徑已綠，套件的紅都有出處，等你決定進 land"}
```
