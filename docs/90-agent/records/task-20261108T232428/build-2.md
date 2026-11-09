- scripts/design-lint.js +16/-3 — `jobSections` 現在從 `data-job` 元素的開標籤讀到它自己的閉標籤，單引號與雙引號都認；頁尾的 `data-recommended` 不再算進 decide 區段。
- tests/design-lint-jobs.test.js +11 — 兩個新測試：頁尾 `data-recommended` 不誤報、單引號 `data-job` 仍會觸發 `job-decide-one` 與 `job-compare-order`。
- skills/fankeel-design/rules/screen-jobs.md +2/-2 — 第 22 行說明 `phone-home` 的規則借自 `mobile-web.md`，且該規則只在 `render.json` 宣告手機時才載入，需自行讀它；巢狀 `data-job` 的描述改成與新 lint 一致。
- skills/fankeel-survey/SKILL.md +1/-1 — 第 290 行結尾的 `;` 改成 `.`。
- docs/90-agent/plans/2026-11-09-screen-jobs.md +4/-4 — 第 261 行測試斷言與第 296 行句子改成 8041d4585 的新說法；第 512 行是涵蓋表的列，不含舊句子，故未改。

done: 5 of 5 — 驗證回報的第 1、2、3、4、5 項；第 6 項（最大的 finding）依指示不動。
docs-check: 本次改動頁面無新發現；剩 1 筆 `gone`（`2026-11-09-saas-webapp-design-rules.md:208` 指向 design-guide.md）屬鄰居的未追蹤計畫，未動。
suite --fast: 7192 pass、14 fail @ 1e03fcfc；14 個紅燈都在鄰居的檔案（station live 頁、`scripts/quota.js` 校準測試、sources.md 的 Cited by、TODO.md 索引），沒有一個碰到本次改的檔案；本次相關的 39 個測試全綠。

未能確認：未對舊正規式做變異驗證（只靠推理：舊的切法會讓新增的頁尾測試與單引號測試變紅）。

reads:
scripts/design-lint.js — 第 133 行起的 `jobSections` 新實作
tests/design-lint-jobs.test.js — 兩個新測試
skills/fankeel-design/rules/screen-jobs.md — 第 22、24 行新措辭
.fankeel/build/task-20261108T232428/suite.tap — 14 個紅燈的名稱，確認屬於鄰居

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : uxerflow 對 UX 的啟發，驗證退回的 5 項已修，進入 Verify？","options":[{"label":"Go to Verify (Recommended)","description":"5 項都已修並有測試；相關 39 個測試全綠，fast suite 的 14 個紅燈都在鄰居的檔案。進入 Verify 重新檢查。"},{"label":"Stay in Build","description":"留在 Build 再看一次 jobSections 的巢狀 data-job 行為（目前內層標記會同時算進內外兩區）。"},{"label":"暫停","description":"先停在這裡，不進 Verify；改動已在工作樹，尚未提交。"}]}],"next":"Verify：重新檢查 design-lint 區段邊界與單引號修正"}
```
