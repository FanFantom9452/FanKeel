# Verify — 畫面任務配方

結論：快速測試的 12 個失敗確實不屬於本次範圍，但 build 留下的 5 項審查發現中有 4 項屬實，其中 `design-lint` 區段超出邊界會讓合法頁面誤報，所以建議退回 build 修，而不是進 land。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 080f4536-bd3c-484f-8f38-8622c16d15cc --fast
suite: 7192 pass, 12 fail @ ceadb01be — TAP: .fankeel/build/task-20261108T232428/suite.tap
```

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
gone: docs/90-agent/plans/2026-11-09-saas-webapp-design-rules.md:208  links to design-guide.md  [plan]
```

- 快速測試無本次造成的失敗 — held（有限度）。build 報 13 個失敗，這次重跑為 12 個（鄰居的檔案在變）。我用檔案歸屬核對：12 個失敗分別在 `tests/quota.test.js`（未追蹤的 `scripts/quota.js` 存在，而測試要求它不存在）、`tests/sources-doc.test.js`（未追蹤的 `2026-11-09-fewer-dev-tools.md` 不在 Cited by）、`tests/station-live-head.test.js`、`tests/station-live-maybe.test.js`、`tests/station-waiting.test.js`（三者皆未追蹤）和已追蹤的 `tests/station-live-subs.test.js`。`git diff --name-only 306d0f9b3..HEAD` 沒有碰任何 station 程式、`assets/`、`docs/README.md` 或 `scripts/quota.js`。沒能做到的：我沒有在乾淨樹上（`306d0f9b3`）重跑這 12 個，因為不能開 worktree、不能 checkout；`station-live-subs`（3 個）是已追蹤檔案，上次提交是 10-30，只能推論它在本分支之前就已過時，未用實跑證明。
- design-lint 區段超出邊界 — did not hold。`scripts/design-lint.js:133` 只在下一個 `data-job` 才結束區段，我實際跑了一頁：`decide` 區塊後面的 footer 有另一個 `data-recommended`，`job-decide-one` 回報 `2 data-recommended`（誤報）。另外同一個正規式只認 `data-job="` 雙引號，單引號寫法會讓所有 job 規則靜默通過。→ build
- phone-home 借用 mobile-web 的句子 — did not hold。`SKILL.md:141` 讓 session 寫 `true`，畫出手機框；但 `lib/designtraits.js:42-44` 仍只在 `render.json` 宣告手機時載入 `mobile-web`，沒有 `render.json` 的 phone-home 專案不會載入那份規則，而 `rules/screen-jobs.md:22` 卻寫「borrowed from rules/mobile-web.md」。這是措辭問題，不是機制壞掉。→ build
- survey 清單標點 — did not hold。`skills/fankeel-survey/SKILL.md:290` 結尾是懸空的 `;`。→ build
- 計畫檔 Task 3 步驟 5 句子 — did not hold。`docs/90-agent/plans/2026-11-09-screen-jobs.md:261`、`:512` 仍是舊句 `unless its user map has kind: phone-home`；已提交的是 8041d4585 之後的寫法。這是未追蹤的計畫檔，隨其他三項一起退回。→ build
- 「first 是最大區塊」只有 lint 位置檢查 — held 為輕微（nit）。`lib/layout.js:86` 的 `jobBelow` 只看位置，但沒有文字宣稱它被 lint，不算缺陷。
- 安全與 silent-failure 面向 — held。新增程式只讀本機 HTML 與 DOM，沒有 sink；唯一 silent-failure 是上面的單引號情形。
- docs: 只有 `docs/90-agent/plans/2026-11-09-saas-webapp-design-rules.md:208`，是鄰居未提交的計畫，不是本次造成。
- fixed here: none（發現都在 `skills/`、`scripts/` 或有測試的檔案，依規則回 build）
- adversary: 1 位 reviewer（sonnet）；它確認上列 4 項、把第 3 項降為 nit，並指出單引號的靜默通過。→ build。沒有派第二位 reviewer 做 `## Verify` 確認，也沒有派逐任務 verifier 或 render reviewer（本次沒有畫面）；第 1 項我已用自己的重現核對。

未檢查：12 個失敗沒有在乾淨樹上實跑；逐任務 verifier 沒有派。若不退回 build 而直接進 land，lint 誤報與單引號靜默通過會留在發佈的規則裡；12 個測試失敗屬鄰居檔案，不擋 land。

reads:
- scripts/design-lint.js — 第 133 行區段切分與單引號問題
- lib/designtraits.js — 第 37-44 行 mobile-web 載入條件
- skills/fankeel-design/rules/screen-jobs.md — 第 22 行措辭
- skills/fankeel-survey/SKILL.md — 第 290 行標點
- docs/90-agent/plans/2026-11-09-screen-jobs.md — 第 261、512 行舊句子
- tests/design-lint-jobs.test.js — 要補的區段邊界與單引號測試

```json gate
{"questions":[{"header":"Verify→Build","question":"Verify -> Build | fankeel : 畫面任務配方，4 項審查發現屬實（含 design-lint 區段誤報），要退回 build 修嗎？","options":[{"label":"Back to Build (Recommended)","description":"lint 會在 footer 誤報 job-decide-one、單引號 data-job 靜默通過；另三項小修。修完再驗。"},{"label":"Stay in Verify","description":"留在 verify，先補查那 12 個失敗是否在乾淨樹上也紅，再決定去向。"},{"label":"暫停","description":"停在 verify，不修也不進 land，之後再決定。"}]}],"next":"Verify 發現 4 項屬實，建議回 build 先修 design-lint 區段邊界。"}
```
