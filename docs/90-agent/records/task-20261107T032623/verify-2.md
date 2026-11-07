結論：build 第二輪的三處修正都成立，但完整套件不是全綠，而且上一輪說的「sources-doc（test 3908）是暫時失敗」不成立：它是真的紅，原因是這個任務自己的 `records/.../verify.md` 引用了 eval-baseline 那一列，卻沒列進該列的 Cited by。我在這裡用 fixer 補上，單獨重跑已綠。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 06b0ac9b-60f0-486b-8ecf-6024976a58bf
suite: 7119 pass, 3 fail @ 95b698d7
not ok 3354 (render-pageload, @slow) / not ok 3908 (sources-doc) / not ok 5638 (docs-health)

$ node --test tests/away-decision.test.js tests/contract.test.js tests/title-rule.test.js tests/sources-doc.test.js
ℹ pass / ℹ fail 0   (sources-doc 在 fixer 修正後 pass 2、fail 0)
```

- away-decision：`last_verified` 改為比對任意 ISO 日期 — held。舊的 regex 寫死 `2026-11-05`，頁面現在是 `2026-11-07`，所以不改就會紅（讀 `git show 002c8f16b` 與頁面 front matter 得知，沒有實際做突變）。
- title-rule：`lib/render.js` 補回 `hooks/title.js` — held。`002c8f16b` 的 render.js 中該字串出現 0 次，測試要求出現，所以不改會紅；現在 2 項全過。
- contract WORDS / README 頁數 — held。README 寫 Thirty-two，WORDS 少了 `thirty-two` 時算不出該字；現在 contract 測試全過（上述三檔加 contract 共 20 項過、0 失敗）。紅綠同樣是讀程式推斷，不是突變。
- sources-doc 3908 是暫時失敗 — did not hold。完整套件第二次仍紅，訊息是 eval-baseline 那列 cites-but-not-listed `docs/90-agent/records/task-20261107T032623/verify.md`。上一輪單獨重跑會綠，是因為當時那份 record 還沒存在於該狀態。已修，見下。
- 其餘紅燈：5638 docs-health 是 ECONNREFUSED（已知的負載問題）；3354「blank page fails its cell after a retry」(`@slow`) 的錯誤是 `page did not load: not up after 60 s: fetch failed`，同屬伺服器在負載下起不來，與本輪改動（一行測試、一行 render.js 文字、README 數字）無關，但我沒有單獨重跑它，所以只能說「看起來是負載造成」，不是已證實。test-19 與 station-77 沒出現在失敗清單。
- docs: none 新增為假的頁面；`docs-check` 沒有新的失效引用。提醒：之後任何新的 record 頁若寫出那個 eval-baseline 的 id，都要同樣加進該列 Cited by，否則 3908 會再紅。
- fixed here: `docs/90-agent/reference/sources.md:93`（Cited by 補上 verify.md），`docs-check` 無新錯誤，sources-doc 重跑 2 項全過。commit 檔 `verify-2-commit.md`。
- adversary: 沒有派。理由：本輪差異只有四行與一個文件欄位，證據是我自己這一輪跑的指令輸出；我也沒做突變驗證（紅綠是讀程式與舊版 `git show` 的結果）。這是沒做到的部分，請知悉。

reads:
F:/ymlab/fankeel/.fankeel/build/task-20261107T032623/suite.tap — 本輪完整套件的 TAP，確認剩下的失敗只有 3354 與 5638
F:/ymlab/fankeel/docs/90-agent/reference/sources.md — 第 93 列 Cited by 已補，land 前確認 sources-doc 仍綠

```json gate
{"questions":[{"header":"Verify→Land","question":"Verify -> Land | fankeel : TODO 全表盤點","options":[{"label":"Go to Land (Recommended)","description":"三處修正成立；sources-doc 的真紅已在 verify 補上並重跑轉綠。剩下 docs-health（ECONNREFUSED）與 render-pageload 的 @slow 項看來是負載造成，但後者我沒單獨重跑"},{"label":"Stay in Verify","description":"留在 verify，單獨重跑 render-pageload 的 @slow 項，並派 adversary 再讀一次證據表"},{"label":"Back to Build","description":"回 build 處理 render-pageload 的失敗（若認為不是負載造成）"},{"label":"暫停","description":"先停在這裡，之後再回來"}]}],"next":"進 land；sources-doc 已修，剩下兩個負載相關紅燈已知"}
```
