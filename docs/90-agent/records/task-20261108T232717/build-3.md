- skills/fankeel-design/rules/saas.md +2/-2 — 第 82、192 行：導覽超過五項用側欄，橫向列在五項以內（含五項）
- tests/design-rules-saas.test.js +4/-1 — 側欄測試加兩條斷言：不含 /five or more items/、含 /five items or fewer/

done: 3 of 3 — ledger；本輪為 verify-2 退回的邊界修正，由本階段自行編輯（兩行文字，未派實作者）
docs-check: 未另跑，僅改兩行規則文字與一條測試
PatternFly 原門檻是「5 項以上」；這裡保留 fankeel 既有的上限 5（operate.md:34、:60 與 saas.md:10 一致）。
測試先紅後綠：改檔前該斷言失敗，改後 design-rules-saas 3 項全過。
快速套件：7191 過、13 敗，全在已知檔案：scripts/quota.js 校準（1）、tests/sources-doc.test.js（1）、station-live-head / station-live-maybe / station-waiting（11），不是本輪造成。commit 檔只含上面兩個檔案；未碰 skills/fankeel-design/SKILL.md。

verify 抓到、build 審查沒抓到的兩件事：(1) 測試用了 fs.mkdtempSync，tests/tmp.test.js 禁止，因為 build 只跑該任務自己的測試；(2) 產出的規則與同級模組在邊界值上矛盾，因為審查只看數量與格式。本輪已補這兩項檢查：整套快速套件已跑；並逐行比對 saas.md 與 operate.md、mobile-web.md 的數字。mobile-web.md:33、:35、:75 的底部列是 2 到 5 項，與「橫向列五項以內」不衝突；未再發現矛盾。此比對由我親自讀 grep 結果完成，沒有另派審查者。

reads:
skills/fankeel-design/rules/saas.md — 第 82、192 行的新措辭
tests/design-rules-saas.test.js — 第 30 行起的側欄測試
.fankeel/build/task-20261108T232717/suite.json — 13 項失敗的名稱

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : 判斷 @janm_ux 三個 Claude 設計 skill，導覽五項邊界已修，進入 verify？","options":[{"label":"Go to Verify (Recommended)","description":"saas.md 兩行已改、測試先紅後綠；快速套件剩 13 項已知失敗，皆在 quota、sources-doc、station-live 系列，與本任務無關。"},{"label":"Stay in Build","description":"留在 build 再審一次；目前沒有未完成的任務。"},{"label":"暫停","description":"先停在這裡，之後再從 verify 接續；兩個檔案的修改尚待提交。"}]}],"next":"build 已完成，待提交兩個檔案後進入 verify。"}
```
