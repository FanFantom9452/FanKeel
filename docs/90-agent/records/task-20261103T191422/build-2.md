# Build 補修：延後送出的兩個丟答案缺陷已修，reopen 路徑已有測試

結論：保留期間離線與連答兩個 gate 這兩種情況，答案現在都會送出；快速測試 6332 通過、0 失敗（@ 1dd76067）。

- assets/station/mobile.js +4/-1 — 計時器每秒更新前先確認 `st.ui.undo` 還在（離線或重新配對把 `st.ui` 換掉時不再丟 TypeError）；`answer()` 在保留新答案前，先把仍在 5 秒內的前一個答案立刻送出，不再覆寫
- tests/station-mobile-compact-flow.test.js +60 — 新增三組測試：保留期間離線仍送出、連答兩個 gate 兩個都送出、被拒（409）與失敗後答題面板重開且帶原因

紅綠驗證：前兩個測試在修正前為紅（2 fail），修正後為綠；reopen 測試是補覆蓋，原本就綠，我把 `reopen` 內的 `st.ui.gate = g.id` 註解掉後它們轉紅（2 fail），已還原。mobile 相關測試 185 通過。

沒做到：沒有派 fankeel-reviewer 審這個小修正（改動只有四行加一行測試）；401 重新配對路徑沒有單獨的測試，但它與離線走同一個 `st.ui` 被取代的情況，同一個守衛涵蓋；docs-check 沒有指向 mobile.js 的項目。

done: 2 of 2 — 補修範圍（d8263ad4..1dd76067）
docs-check: clean（mobile.js 無相關項目）

reads:
assets/station/mobile.js — answer()（約 1845）與計時器，確認守衛與先送前一答案的寫法
tests/station-mobile-compact-flow.test.js — 122 行之後與檔尾新增的三組測試

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : 修改 mobile 手機頁畫面設計","options":[{"label":"Go to Verify (Recommended)","description":"兩個丟答案缺陷已修並有紅綠測試，快速測試 6332 通過，回去驗證。"},{"label":"Stay in Build","description":"再補 401 重新配對路徑的單獨測試，或派 reviewer 審這次修正。"},{"label":"暫停","description":"先停在這裡，之後再決定。"}],"multiSelect":false}],"next":"回 verify 驗證延後送出的修正"}
```
