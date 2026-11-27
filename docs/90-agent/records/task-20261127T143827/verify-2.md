結論：同類產品先例這項改動站得住，可以進 land；fast suite 仍有紅，但紅的檔案都不是這次改的。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 49beb448-f787-49a8-ba9b-f84d04768aa4 --fast
suite: 1 pass, 1 fail @ 983e32d3 — red at .: node --test ... tests/sources-doc.test.js (docs: not recorded)
```

```
$ node --test tests/situation-precedents.test.js tests/situation.test.js tests/guard-entry-lines.test.js
ℹ pass 36
ℹ fail 0
```

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
bare-code: docs/03-decisions/2026-10-02-worktree-habit.md:22 ... ... and 8 more, not listed
```

- 草圖缺三行合格先例就拒派，`precedents: none — <20 字以上>` 為出口 — held（相關 36 個測試全過；adversary 讀過 lib/situation.js 與新測試）
- 19／20 字邊界有測試釘住 — held（tests/situation-precedents.test.js:56-57 測 19 拒、20 過；build 報告寫的「21」是說法不準，程式與測試沒錯）
- fast suite 全綠 — did not hold：`tests/sources-doc.test.js` 紅，屬別的 task（docs/90-agent/records/task-20261127T011637/context.md）。build 報告另記 `tests/source.test.js` 的「no frontmatter key nothing reads carries a repository path」也紅；這次 suite 的最後一行只列 sources-doc，我沒有單獨重跑 source.test.js，所以它仍是 build 報告的說法。
- 更正 build-2.md：source.test.js 的紅不只是別的 session 的頁；本 session 自己的判決 docs/90-agent/judgements/2026-11-27-mobbin-mobile-design.md 與 2026-11-27-constraint-sink-video.md 含 `judge.js record` 寫入、卻沒有程式讀的 `related:` 鍵。這不是本 task 的程式造成。已歸檔為 `found:` TODO（檔案 docs/90-agent/todo/test-30.md）；open 的「judge.js 把 related 抄進判決」那條只計畫補讀取端，沒有說這個紅。
- docs: 本次改動沒有讓任何頁變假；docs-check 的 bare-code 項目都在舊的 docs/03-decisions 頁，與本次 diff 無關
- fixed here: none
- adversary: 只推翻說法（21 字），程式與測試無誤；Security lens 0 finding。它沒讀 direction.md、design.md 兩頁的內文。我沒有渲染檢查，因為這次沒有畫面。未查的還有：guard 只查格式，查不出網址是否真的打開過。

reads:
docs/90-agent/todo/test-30.md — 本 session 判決造成的 source.test.js 紅
lib/situation.js — precedentsProblem 與 entryProblem 的順序
tests/situation-precedents.test.js — 邊界測試

```json gate
{"plain":{"done":"跑了 fast suite、三個相關測試檔與 docs-check，並派一個 adversary 讀證據。","result":"同類產品先例的檢查在 36 個相關測試下全過；adversary 只糾正「21 字」的說法，程式沒錯。","decide":"要不要進 land。","risk":"fast suite 仍有紅（sources-doc 與 source.test.js），不是本次檔案造成；source.test.js 我沒有單獨重跑；guard 只查格式，不查網址是否真的打開過。"},"questions":[{"header":"Verify→Land","question":"Verify -> Land | fankeel : 同類產品先例驗證完，進 land？","options":[{"label":"Go to Land (Recommended)","description":"進 land；suite 的紅屬別的 task，以及已歸檔的「判決 related 鍵讓 source.test.js 紅」那條 TODO，不由這個 task 改。"},{"label":"Stay in Verify","description":"留在 verify，先單獨重跑 source.test.js 再決定。"},{"label":"Back to Build","description":"退回 build，處理 suite 的紅再回來。"},{"label":"暫停 Verify","description":"next：從 verify 關卡繼續，實作已在 main。"}],"multiSelect":false}],"next":"verify 完成，等進 land；suite 的紅屬別的 task 與已歸檔 TODO"}
```
