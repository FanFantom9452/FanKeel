- tests/away-decision.test.js +1/-1 — `last_verified` 改為比對任意 ISO 日期，重新驗證不再讓它變紅，欄位缺少或格式錯誤仍會紅
- lib/render.js +1/-1 — 把 `hooks/title.js` 那句補回 stage brief（只加幾個字，BRIEF_MAX 測試仍綠）
- tests/contract.test.js +1/-1 — WORDS 加入 `thirty-two`
- docs/README.md +1/-1 — 頁數改為 Thirty-two pages

完整套件在 23dbbeb2 跑出 7120 過、2 失敗。其一是 docs-health 的 ECONNREFUSED（test 5638，已知的負載問題，不是這次的）。其二是 sources-doc（test 3908），我單獨重跑 `tests/sources-doc.test.js` 已是綠的，推測是套件執行當時的暫時狀態，但沒有再跑一次完整套件確認。三個目標測試與 brief-commit-rule 共 26 項全過。implementer 回報的 red-when 是讀程式推斷，我沒有實際做突變驗證。test-19 與 station-77 沒有在失敗清單出現。

done: 3 of 3 — 三處紅燈皆修
docs-check: 未另外執行（只改一行 README 數字）
deferred: 無

reads:
F:/ymlab/fankeel/.fankeel/build/task-20261107T032623/suite.tap — 完整套件結果，確認 3908 是否仍紅
F:/ymlab/fankeel/tests/sources-doc.test.js — 3908 的測試，若再紅先看它

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : TODO 全表盤點","options":[{"label":"Go to Verify (Recommended)","description":"三處紅燈已修並提交（commit 23dbbeb2），目標測試全綠；請 verify 重跑完整套件，確認 sources-doc 那項是暫時失敗"},{"label":"Stay in Build","description":"留在 build，再跑一次完整套件確認 sources-doc 與 docs-health 之外沒有別的紅燈"},{"label":"暫停","description":"先停在這裡，之後再回來"}]}],"next":"進 verify 重跑完整套件，核對三處修正與 sources-doc 是否仍紅"}
```
