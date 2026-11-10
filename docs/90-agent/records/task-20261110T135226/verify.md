```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 9ff3104b-5eb6-4837-a84d-b83ee83c84ca --fast
# pass 7547
# fail 1   (not ok 4229 - every docs/ page that cites a sources.md report is in that row's Cited by ...)
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js | grep -c evals.md
0
```

- 兩個 build 提交只動了 `agents/fankeel-brain.md`、`docs/90-agent/reference/evals.md`、`.gitignore` — held（`git show --stat` 與 `git diff` 都對得上）。
- 快速套件的紅都不是本次造成 — held。這次重跑是 7547 過、1 紅：`tests/sources-doc.test.js` 紅，因為鄰居的兩份 `2026-11-10-state-machines-time-waste*.md` 判決頁還沒列進 sources.md 的 Cited by。build 時看到的另一項紅（`tests/station-serve.test.js:282` 死 pid 測試）這次是綠的，可見它不穩定，與本次檔案無關；根因我沒有查。
- `.gitignore` 的 `.playwright-mcp/` — held（第 8 行）。
- evals.md 新節「Intake rule」原本有一句 W-OUT 欄位的說法，指向「頁首」，但全庫沒有任何地方提到 W-OUT — did not hold，已在此刪除。
- 同節說兩個 replay 案「只有」免費的檢查 — 部分不實：它們在 `docs/90-agent/reports/2026-11-04-skill-slim-eval-before.md` 與 `-after.md` 其實跑過付費版（replay-nothing-fired 前失敗後通過），只是那些跑法沒有拿掉規則。已改寫為這個說法。
- brain.md 冷讀者句與其他檔不矛盾，但 fankeel-writer.md 與 skills/fankeel-explain/SKILL.md:52 沒有對應的步驟，且 brain.md:92 要求每次派 reader 都要寫 `model:`，新句沒提。這屬 `agents/`，依規則只能交回 build，這裡列為待決。
- docs: `docs/90-agent/reference/evals.md:61-72` 已修；既有的 moved 項目（station.md、subagents.md、model-3.md）非本次造成，未動。
- fixed here: `docs/90-agent/reference/evals.md:68-72`，docs-check 對 evals.md 0 項。
- adversary: 一個 reviewer（sonnet）。它擊破「replay 案只有免費檢查」一條（已在此修）；另指出 brain.md 句子無對應規則，且它沒開 station-serve 測試與有無大小/lint 測試覆蓋 brain.md。連結檔存在與否我已確認 after 報告在 reports/ 下（sed 讀過其第 19-20 行）。

沒查到的：station-serve 死 pid 測試的根因；是否有測試涵蓋 brain.md 的長度；冷讀者測試只有文字，沒有實跑過。

reads:
agents/fankeel-brain.md — 第 99-104 行冷讀者句，land 前可決定是否補 `model:`
docs/90-agent/reference/evals.md — 第 61-72 行已修正的 Intake rule
docs/90-agent/reference/sources.md — 要補兩份 state-machines 判決頁的 Cited by

```json gate
{"plain":{"done":"重跑快速套件、docs-check，派一個對抗審查，並修掉 evals.md 兩句不實的話。","result":"快速套件 7547 過、1 紅，紅的是鄰居判決頁尚未列入 sources.md 的 Cited by，不是本次造成。","decide":"是否現在收尾，還是先回 build 補 brain.md 的 model 提示與 sources.md。","risk":"station-serve 測試不穩的根因沒查；冷讀者測試沒實跑；sources.md 那項紅仍在，land 的完整套件會再紅一次。"},"questions":[{"header":"Verify→Land","question":"Verify -> Land | fankeel : 套件仍有一項鄰居造成的紅（sources.md Cited by），是否進入 Land？","options":[{"label":"Go to Land (Recommended)","description":"進入 land：本次三處變更都驗過，唯一的紅來自鄰居的判決頁，land 前由控制器先提交 verify-commit.md。"},{"label":"Back to Build","description":"回 build：補 sources.md 的 Cited by 與 brain.md 冷讀者句的 model 提示，會動到鄰居的頁面。"},{"label":"暫停","description":"暫停：保留現狀，verify-commit.md 先不提交。"}]}],"next":"提交 verify-commit.md 後進入 land；sources.md 那項紅屬鄰居頁面"}
```
