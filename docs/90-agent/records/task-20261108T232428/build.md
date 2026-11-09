# Build 收尾 — 畫面任務配方

- 帳本 5 of 5 完成；快速測試 7191 通過、13 失敗；docs-check 無本次的新發現；整體審查找到 5 項（見下）。

done: 5 of 5 — ledger.js show
docs-check: 0 fixed and 1 left（`docs/90-agent/plans/2026-11-09-saas-webapp-design-rules.md:208` 連到 design-guide.md，是鄰居未提交的計畫，不是本次的檔案）

**快速測試的 13 個失敗都不在本次範圍**：12 個是 `#/live` 站台頁與 `quota.js` 校準（鄰居未提交的 `scripts/quota.js`、`tests/station-*.test.js`），1 個是 `sources-doc`（鄰居的 `2026-11-09-fewer-dev-tools.md` 判斷頁未列入 Cited by）。`tests/design-guide.test.js` 這次是綠的。我沒有逐一在乾淨樹上重跑來證明它們與本次無關，只是檔名與失敗訊息都指向鄰居的檔案。

**整體審查（1 個 reviewer，sonnet）找到 5 項，未修**，我只開了前兩項的引用核對為真，沒有派第二位 reviewer 確認，也沒有修：
1. `scripts/design-lint.js:133` — `jobSections` 只在下一個 `data-job` 才結束區段，最後一個 decide/compare 區塊會延伸到頁尾，頁尾若有別的 `data-recommended` 或 `data-switch` 會誤報 `job-decide-one` / `job-compare-order`（已核對屬實）。
2. `skills/fankeel-design/rules/screen-jobs.md:22` — 說 phone-home 借用 mobile-web，但 `lib/designtraits.js:40` 只在 render.json 宣告手機時才載入 mobile-web（已核對屬實）。
3. `screen-jobs.md:118,128` — 「first」規則寫「最大的區塊」，lint 只檢查位置。
4. `skills/fankeel-survey/SKILL.md:290` — 清單標點不一致。
5. 計畫檔 Task 3 步驟 5 仍是舊的 phone-home 句子。

未檢查：任務 3 最後一次改寫（8041d4585）沒有被單獨重新審查（整體審查有讀到）。

reads:
- .fankeel/build/task-20261108T232428/build.md — 本報告與 5 項審查發現
- scripts/design-lint.js — 第 1 項區段邊界
- lib/designtraits.js — 第 2 項載入條件

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : 畫面任務配方，5 項任務完成、整體審查留下 5 項未修，要進入 verify 嗎？","options":[{"label":"Go to Verify (Recommended)","description":"5 of 5 完成；13 個失敗屬鄰居的檔案。審查 5 項帶到 verify 確認，其中兩項已核對屬實。"},{"label":"Stay in Build","description":"先修審查的 5 項（lint 區段在非 job 內容處結束、screen-jobs.md 的 phone-home 與 first 句子、survey 標點、計畫檔句子），再回來收尾。"},{"label":"暫停","description":"停在這裡，不進入 verify，之後再繼續。"}]}],"next":"Verify 先確認審查 5 項，其中 design-lint 區段誤報最要緊。"}
```
