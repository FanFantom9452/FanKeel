# Land — 同類產品先例

bf561b785 docs: record for comparable-product precedents land
要求: 深度分析 mobbin/skills 的手機設計 skill，並把判決要借的「畫草圖前查三個同類產品」落地
做了什麼:
  - 判決存進 docs/90-agent/judgements/2026-11-27-mobbin-mobile-design.md：不裝 Mobbin，只借做法
  - design 站選了「先看四個方向」時，沒寫三行同類產品先例就派不出草圖
  - 先例每行要有打開過的網址、畫面上看得到什麼、和我們哪裡不同；寫「多數 app」「研究顯示」不算數
  - 找不到同類產品時，寫一行 precedents: none 加理由，照樣可以畫
  - 只改既有區塊內部（直接畫一張）不要求先例
為什麼這樣做: 照 11-25 判決 ② 落地，再加上 mobbin 判決的依據規則；檢查寫法比照 volume:，guard 不用改；放棄檢查草圖 prompt 有沒有寫「借：」
驗過・沒驗過: 新測試與三支舊測試全過，完整 suite 只剩動工前就紅的兩條；guard 查不出網址是否真的打開過，成效要等重來次數上任務卡才量得到
花費: 合計 $19.88，4 小時 9 分；主 session（opus-5-5）$7.01；subagent 26 個（sonnet-5-5、fable-5-2、opus-5-5）$12.87。
還剩什麼: 「source 測試｜related 沒人讀」待決；收工清單 1 條：implementer 暫存 worktree 裡改測資的 sed，主線已有同樣修改，不必再跑
suite: red at 8033b6ce as at base 8033b6ce — no frontmatter key nothing reads carries a repository path; every docs/ page that cites a sources.md report is in that row's Cited by, and every Cited by path exists @docs
suite: green on run 4; red on run 1–3 — the committed seen.md is current（已補 seen.js gen，commit 8033b6ce3）
branch: main  沒推 3558
push: land.push — false
release: 0.265.0（b0ec72e42），本地 plugin 已更新到 0.265.0
紀錄: docs/90-agent/records/2026-11.md#r-2026-11-27-49beb448

human pages touched: docs/01-guide/design.md（使用者指南，加了「查三個同類產品」一步）
new TODO: 「source 測試｜related 沒人讀」— 放在 Needs a decision（state: decision）

```json gate
{"plain":{"done":"design 站在畫四張草圖前，現在一定要先寫三行看過的同類產品先例；版本升到 0.265.0，本地 plugin 已更新。","result":"完整 suite 只剩動工前就紅的兩條；seen.md 過期那條是 mobbin 判決少跑一步，已補上。","decide":"收工；新 TODO「source 測試｜related 沒人讀」交棒中照建議放在待決。","risk":"guard 只查格式，查不出網址是否真的打開過；`push: land.push — false`，沒有推任何遠端。"},"questions":[{"header":"Land→收工","question":"Land -> 收工 | fankeel : 同類產品先例，收工嗎？","multiSelect":false,"options":[{"label":"Wrap up — 收工 (Recommended)","description":"結束這個任務；紀錄在 docs/90-agent/records/2026-11.md#r-2026-11-27-49beb448。"},{"label":"Stay in Land","description":"沒有還沒決定的事；只有你想再看哪裡才選。"},{"label":"匯出並回顧","description":"匯出這次的對話，接著回顧這次哪裡可以改進，把建議列給你核准；整段對話過一次 opus，長對話要數萬 token，匯出檔含這裡說過的一切。"},{"label":"暫停","description":"next 設為：收工前停在 land，紀錄已存。"}]}],"next":"收工前停在 land，紀錄已存"}
```
