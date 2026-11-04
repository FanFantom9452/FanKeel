# verify 報告

結論：快速套件在補回四條規則之後只剩 1 個失敗，且那個失敗不是這次改動造成的；但 `docs-check` 抓到 `skills/fankeel-design/rules/motion.md:24` 有兩個孤兒引用，這是本次改動新增的真實缺陷，依規則屬於 `skills/`，必須回 build 修，不在 verify 修。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session a9d1cac3-b3c7-446b-a5d3-1fee17df2a37 --fast
suite: 6375 pass, 1 fail @ 0f94a930
not ok 3432 - every docs/ page that cites a sources.md report is in that row's Cited by, and every Cited by path exists
```

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js   (只列出本次改動相關的行)
orphan: skills/fankeel-design/rules/motion.md:24  scale() is not declared anywhere  [reference]
orphan: skills/fankeel-design/rules/motion.md:24  translate() is not declared anywhere  [reference]
gone: docs/90-agent/plans/2026-11-04-design-rule-modules.md:17  links to design-guide.md  [plan]
```

- 補回四條規則後套件通過 — held。build 時的 5 個失敗現在剩 1 個（原本的 approach 句與 mockup 先讀 guide 兩個測試已轉綠）；兩個 render 截圖測試這次也通過，所以先前判斷為環境問題成立。
- 唯一失敗與本次無關 — held。`sources-doc` 失敗是因為鄰近 session 尚未提交的 `docs/90-agent/judgements/2026-11-04-review-findings-pstack-compose.md` 引用了 sources.md 未列的報告，該檔不在本次範圍。我沒有在改動前的版本上重跑來證明，只是確認該檔未追蹤。
- 規則模組沒有孤兒引用 — did not hold。`motion.md:24` 寫了 `scale()` 與 `translate()`，docs-check 視為未宣告的函式。修法是去掉括號（`scale`、`translate`），或帶引數寫成 `scale(0.95)`。→ build
- 計畫文件連結 — did not hold。`docs/90-agent/plans/2026-11-04-design-rule-modules.md:17` 的相對連結 `design-guide.md` 指不到檔案（實際在 `skills/fankeel-design/design-guide.md`）。只動一個 docs 檔，但連同上一條要回 build，順手一併修。→ build
- 選擇器測試能失敗 — 部分成立。`tests/design-traits.test.js` 斷言確切順序與輸出，壞掉的選擇器會失敗；但 `operate`、`read`、`experience` 的 surface 覆寫沒有測，且只有手機頁而 surface 為 operate 的情境，`mobile-web` 單獨載入未被斷言。`design-rules-*.test.js` 只檢查標題與標記，內容錯但含關鍵字的模組抓不到。這是覆蓋缺口，不是失敗。
- 逐任務評審有執行 — 未能確認。`review-1..6.txt` 其實是各任務的測試輸出，不是評審者的回覆；我沒有打開 subagent 逐字稿，補回四條規則的那次評審也不在這些檔裡。
- `lib/designtraits.js:15-17` 靜默吞掉 `readdir` 錯誤：docs 目錄讀不到時等同「沒有 user map」，不載入 operate 模組，沒有任何記錄。屬刻意的退路，列為備註。
- Security 與 comment 透鏡：無發現。`lib/guard.js` 的 blast radius 屬於鄰近提交 193ae7a6，不是本任務的工作，我沒有審。

- docs: `skills/fankeel-design/rules/motion.md:24`（孤兒引用）與 `docs/90-agent/plans/2026-11-04-design-rule-modules.md:17`（斷鏈）
- fixed here: none（前者在 `skills/`，規則要求回 build；後者與前者一起回 build 較省事，未派 fixer）
- adversary: 兩條 docs-check 發現與測試覆蓋缺口，皆已用 docs-check 自己的輸出核對 → build

reads:
skills/fankeel-design/rules/motion.md — 第 24 行要去掉 `scale()`、`translate()` 的括號
docs/90-agent/plans/2026-11-04-design-rule-modules.md — 第 17 行的斷鏈
tests/design-traits.test.js — 可補 operate、read、experience 與單獨 mobile-web 的斷言
lib/designtraits.js — 第 15-17 行靜默吞錯

```json gate
{"questions":[{"header":"Verify→Land","question":"Verify -> Land | fankeel : 提煉 71 個設計 skill 進 fankeel-design","options":[{"label":"Go to Land","description":"接受現狀直接收尾：套件只剩 1 個與本次無關的失敗，但會帶著 docs-check 的 3 條發現（motion.md:24 兩個孤兒引用、計畫第 17 行斷鏈）上線。"},{"label":"Back to Build (Recommended)","description":"先修 motion.md:24 兩個孤兒引用與計畫文件第 17 行的斷鏈，這是本次改動新增的真實缺陷；修完再回 verify 重跑 docs-check。"},{"label":"Stay in Verify","description":"在這站補查：打開 subagent 逐字稿確認各任務評審是否真的執行過，再決定。"},{"label":"暫停","description":"先放著，不做任何改動，之後再回來。"}],"multiSelect":false}],"next":"回 Build 修 motion.md:24 與計畫第 17 行，再重跑 docs-check"}
```
