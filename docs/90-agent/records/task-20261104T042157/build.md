- scripts/design-lint.js +24/-14 — 新增 `cjk-body-leading`（中文頁 body/p/li 行高低於 1.7 即報）與 `cjk-negative-tracking`（中文頁負字距即報）；`ratio` 提到模組層
- skills/fankeel-design/catalog/exclude.json +36 — 兩個條目與樣本
- tests/design-lint.test.js、design-catalog.test.js — 每種形狀與近似不報的案例，條目數 70→72
- tests/station-css-floor.test.js — `::before/::after` 的 content 含字母或數字就不再豁免；`.caret`、`.u` 從 CSS 看不到文字，維持豁免

done: 1 of 1 — 無 plan，檔案表任務完成，兩個缺口已補
docs-check: 未重跑；本輪只改程式與測試
suite: 整套 6491 通過、0 失敗（e49bf633 上含這批未提交改動）
unverified: 站 CSS 測試沒跑「檢查恆為假」的相反變異；`.caret`、`.u` 仍只憑選擇器豁免

reads:
scripts/design-lint.js — 兩條新規則
tests/station-css-floor.test.js — 豁免現在檢查內容

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : Open Design 比對：六條設計檢查怎麼設計進 FanKeel","options":[{"label":"Go to Verify (Recommended)","description":"兩個缺口已補：站 CSS 豁免選擇器含實字會失敗、中文內文行高與負字距進了 lint；整套 suite 6491 通過。"},{"label":"Stay in Build","description":"再處理 .caret 與 .u 仍只憑選擇器豁免的限制，或補相反變異的驗證。"},{"label":"暫停","description":"不再改檔；改動等 commit 後即完整。"}],"multiSelect":false}],"next":"進 verify：驗兩條新 lint 規則與站 CSS 下限測試的內容檢查"}
```
