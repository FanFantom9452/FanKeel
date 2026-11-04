結論：驗證找到的三個漏洞都已補上，各有一個先紅後綠的負例；已提交為 adf46d36..52cffcf1。

- scripts/design-lint.js +28/-9 — `ratio()` 改成依序讀宣告、後者覆蓋前者；認 `!important`；認 `rem`（1rem=16px）；`font:` 簡寫沒有 /行高時視為重設為 normal；`calc()` 等讀不懂的值直接略過，不誤報
- tests/design-lint.test.js — 三個負例：`!important`、後者覆蓋（`p{line-height:1.8;font:14px/1.4 x}` 讀 1.4，反過來讀 1.8）、`rem` 與 `calc()`
- tests/station-css-floor.test.js — `pseudoText` 把 `attr()`、`counter()`、`counters()` 當成文字，不再豁免；`content:"▶"` 仍豁免，並有測試證明
- docs/90-agent/todo/entry-5.md (new) — 次要近似（負字距的 calc()/var()、`<p-card>`、內容與字級分在兩條規則）一條 TODO

done: 3 of 3 — 驗證的三個漏洞
測試：design-lint 與站 CSS 兩檔 30 通過 0 失敗；快速套件 6348 通過、1 失敗（tests/await.test.js 的 gate 頁測試，單獨重跑通過，與本次改動無關）。FANKEEL_BROWSER 已設，render-cli 無失敗。
docs-check: 未重跑；本次只動程式與測試，沒有改頁面。
deferred: 設計檢查近似值 — docs/90-agent/todo/entry-5.md
未檢查：沒有派 reviewer 逐項審查這輪修補（驗證階段會再讀）；await.test.js 的偶發失敗沒有追原因。

reads:
scripts/design-lint.js — 看新的 `ratio()`（約 88-115 行）是否仍有誤報路徑
tests/station-css-floor.test.js — 看 `pseudoText` 與新負例

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : Open Design 比對：六條設計檢查怎麼設計進 FanKeel","options":[{"label":"Go to Verify (Recommended)","description":"三個漏洞已補並各有先紅的負例，已提交為 commit 52cffcf1；快速套件只剩一個單獨重跑會過的偶發失敗。"},{"label":"Stay in Build","description":"再檢查 ratio() 對其他寫法（em 行高搭配 rem 字級、多重簡寫）是否仍有誤報。"},{"label":"暫停","description":"不進下一階段；次要近似已記為「設計檢查三個已知近似」這條 TODO，之後再處理。"}],"multiSelect":false}],"next":"進 verify 重新對抗審查三個修補"}
```
