# Verify 報告：注入瘦身

結論：限長與 `.fankeel/` 濾除這項變更成立，可以進 Land。fast 套件只剩一項失敗，來自另一個 session 留下的未追蹤判決檔，與本變更無關；唯一要你先知道的是，三份文件修改仍未提交。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session b9fb969f-e8fd-4413-95aa-e2e35bc90983 --fast
suite: 6429 pass, 1 fail @ 12a810c0
```

```
$ grep '^not ok' .fankeel/build/task-20261105T094037/suite.tap
not ok 3471 - every docs/ page that cites a sources.md report is in that row's Cited by, and every Cited by path exists
```

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
bare-code: docs/90-agent/todo/judge-6.md:18 / notify-2.md:18  （兩條都是本變更之前就有的 todo 頁，與本變更無關）
```

- `touched:`、`seen:`、also in progress 三條清單濾除 `.fankeel/` 並限長 5 條加總數 — held。我讀了 `git diff 15cc8329..25bfbc62`；`capPaths` 在 `lib/render.js:52-57`，三處呼叫點在 `:64`、`:300`、`:306`。
- 只是顯示層，不影響 guard 與 CLASH — held。adversary 查過 lib/、hooks/、scripts/，沒有程式解析這兩行文字，guard 與 `sharedWith` 讀的是登錄資料。
- 測試能抓到錯 — 部分 held：新增 5 個測試，adversary 讀過斷言，翻轉 `slice` 會紅；build 報告稱已實跑變異並轉紅，我這站沒有重跑，所以這一點是引用 build 的紀錄，不是我自己的證據。
- suite 失敗 1 項（`tests/sources-doc.test.js`）— 不屬於本變更：它檢查 `docs/` 頁面與 sources.md 的引用，而工作樹中有另一個 session 的未追蹤 `2026-11-05-recent-optimizations-*.md` 判決檔。我沒有單獨移走那些檔重跑來證明，這是依 build 報告與檔名的推論。
- 專案宣告的 script：`test`、`test:fast`、`clean`；沒有 build 與 lint（none declared）。
- docs: none。`docs/90-agent/reference/registry.md` 的 `touched:` 說明已改寫，documents.md 已加列；adversary 指出 `lib/dirty.js:182` 的註解說 `touched:` 清單看起來完整，現在清單刻意不完整，但句意仍成立，不算錯。
- fixed here: none（沒有 fixer 派出，沒有 commit 檔）。工作樹上 documents.md、registry.md、subagents.md、docs/README.md 的修改仍未提交，需要在 Land 前由 controller 提交。
- adversary: nothing（派 1 位 `fankeel-reviewer`，沿用其 agent 檔的 model；沒有被推翻的項目，所以不需要第二位確認者）。它未驗證的：沒有重跑變異、沒有讀 subagent transcript。
- 沒檢查到的：絕對路徑形式的 `seen` 項目是否可能漏過濾（adversary 判斷 git 輸出皆為相對 posix 路徑，未實際追蹤）；`.fankeel/tmp/vcfg/projects` 連結仍在，留給你手動刪（只刪連結）。

reads:
docs/90-agent/reference/registry.md — 確認 `touched:` 說明與實際行為一致
lib/render.js — `capPaths` 與三個呼叫點，Land 前最後確認
tests/sources-doc.test.js — 唯一失敗的測試，Land 的完整套件需要它通過

```json gate
{"questions":[{"header":"Verify→Land","question":"Verify -> Land | fankeel : 限長變更驗證完，fast 套件剩一項無關失敗，是否進 Land？","options":[{"label":"Go to Land (Recommended)","description":"限長與濾除成立，adversary 無異議；請在 Land 前提交四份未提交文件，並確認那項 sources-doc 失敗只來自別的 session 的未追蹤判決檔。"},{"label":"Stay in Verify","description":"想先把那個失敗單獨重跑、或移開判決檔再跑一次套件證明它無關，就留在這裡。"},{"label":"暫停","description":"先停在這裡，之後再繼續。"}]}],"next":"Land：提交文件修改、跑完整套件、收尾。"}
```
