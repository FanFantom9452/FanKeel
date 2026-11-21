# TODO 全表盤點 verify 報告

結論：已完成的 M、N、F 三組沒有發現壞掉的地方；suite 兩個紅都是未追蹤檔 `docs/90-agent/reference/tiktok-sources.md` 造成的，不是本任務造成。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 0b3f8979-0abd-47d1-b345-0796e082ab2c --fast
suite: 7449 pass, 2 fail @ dcb551eb — retried tests/contract.test.js, tests/seen.test.js alone; still red
```

```
$ grep "^not ok" suite.tap
not ok 1002 - the index says as many pages as docs/ has
not ok 4941 - every fact of the four TikTok rows is on seen.md, and tiktok-sources.md is gone
```

```
$ node --test tests/contract.test.js
AssertionError: docs/README.md does not say "Thirty-nine pages"; docs/ holds 39: ... seen.md ... tiktok-sources.md ...
```

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
suite: 2 pass, 0 fail @ dcb551eb (docs: not recorded)
```

- 兩個紅是否本任務造成 — 不是。`git log` 顯示 `tiktok-sources.md` 已在 9ea6bfc38 被 seen.md 取代並刪除，現在工作樹裡是未追蹤的重新出現檔；它讓 docs/ 多算一頁，所以 index 頁數測試、contract.test.js 的頁數斷言與 TikTok 測試都紅。三者同一個原因。處置：這個檔不屬於本任務，由你決定刪掉或另存；刪檔我不能做。
- contract.test.js 重跑仍紅的起因 — 已查明，就是上面這個頁數斷言（我單跑該檔看到的訊息），不是 M、N、F 的程式。
- M 組完成（ledger 兩列與兩個 fix 列，範圍不重疊） — held（只看 ledger 與 suite，未逐列派 verifier）
- N 組 Task 2、3 完成（兩列不重疊） — held（同上）
- F 組 `assets/station-v2/app.js` 重建；tracked 檔對 HEAD 無差異 — held
- N Task 1、F Task 3、D 的 render 判定 — 未檢查，已在收工清單，不在本站範圍。
- docs: none 是我發現的；docs-check 的輸出只有一行 suite 紀錄，build 報告所說 bare-code 與 moved 行號漂移我沒有重跑核對。
- fixed here: none
- adversary: 沒有派。我沒有派 verifier 也沒有派 adversary，也沒有跑 render reviewer（本站範圍排除重拍）；所以 M、N、F 的「完成」只憑 ledger、suite 與 git 差異，沒有逐任務的獨立覆核。
- 沒檢查：FANKEEL_BROWSER 未設，render 測試用預設瀏覽器；`phoneWhy.test.ts` 因 station-ui 沒裝 vitest 未跑。

reads:
- docs/90-agent/reference/tiktok-sources.md — 未追蹤檔，造成兩個紅，land 前要處置
- .fankeel/build/task-20261121T050038/queued.sh — 被擋的刪檔指令
- .fankeel/build/task-20261121T050038/suite.tap — suite 完整紀錄

```json gate
{"plain":{"done":"跑了 fast suite、單跑 contract.test.js、docs-check，並查了兩個紅的來源。","result":"suite 7449 過、2 紅；兩個紅都因未追蹤的 tiktok-sources.md 讓 docs/ 多算一頁，不是本任務造成。","decide":"要不要在沒有逐任務 verifier 與 adversary 覆核的情況下進 Land。","risk":"沒派 verifier 與 adversary；N 組收尾頁、F 組重拍與 D 組的 render 判定未做，tiktok-sources.md 要在 land 前處置。"},"questions":[{"header":"Verify→Land","question":"Verify -> Land | fankeel : TODO 全表盤點，帶著未追蹤的 tiktok-sources.md 造成的兩個紅進 Land 嗎？","options":[{"label":"Go to Land (Recommended)","description":"兩個紅與本任務無關；收工清單處理刪 tiktok-sources.md、九檔刪除與重拍。"},{"label":"Stay in Verify","description":"留下來補派 verifier 與 adversary 逐任務覆核，較慢。"},{"label":"Back to Build","description":"回 build 補 stale fixture 與重拍；刪檔仍被 hook 擋下。"},{"label":"暫停","description":"先停在這裡，之後再決定。"}]}],"next":"verify 完成，suite 兩紅來自未追蹤 tiktok-sources.md；待決定進 land"}
```
