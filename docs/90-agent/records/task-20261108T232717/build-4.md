- skills/fankeel-design/rules/mobile-web.md +3/-3 — 帶動作的安裝 snackbar 停留到被關閉（與 a11y.md:28 一致），並新增六項以上導覽在 compact 的去處：底部列放最常用四項，第五格「More」開啟面板列出其餘
- skills/fankeel-design/rules/saas.md +3/-3 — 媒體查詢邊界改為「寬度只用 600、840、1200、1600，高度只用 480 與 900」；compact 的導覽規則在 Draw 與 Review 同步，五項邊界與 168 條規則數不變（只改既有條目）
- tests/design-rules-mobile-web.test.js +12 — 兩個新測試：snackbar 不得再寫 5 到 7 秒；底部列規則與檢查題都要有 More
- tests/design-rules-saas.test.js +17 — 兩個新測試：媒體查詢檢查題限定寬度並列出 480/900；compact 導覽在 Draw 與 Review 都有四項加 More

verify 抓到而 build 的審查沒抓到的：生成或編修的規則從未與 `skills/fankeel-design/rules/` 下的兄弟模組對讀，所以 mobile-web 與 a11y 的 toast 時長、saas 內部的邊界、saas 與 mobile-web 的導覽容量三處數字或結構矛盾一路放行。審查從此加一項檢查：每條生成或編修的規則都要與兄弟模組逐一對讀，找數字或結構上的矛盾。已對這三處編修及其牽涉處做過：a11y.md:28 與新文字一致；motion.md 只談動效；operate.md 的 five 與導覽無關；mobile-web.md:35 的「頂列至多一個動作」不變，溢出的導覽落在底部列的 More，不佔頂列；saas.md:120 與 :230 的高度邊界與新限定的檢查題一致。

done: 4 of 4 — 本輪三項矛盾修正，提交 1e03fcfc8（commit 範圍 b67f3fb21..1e03fcfc8）；新測試 8 項通過。注意：實作者的新測試是在規則改完之後才補，並未親眼見過紅燈；各測試的紅燈條件為還原對應改動（把 5 to 7 寫回、拿掉 More、把檢查題改回不限定寬度）。
suite: fast 7196 pass, 15 fail @ fe20a2e7。基準內的失敗（quota、sources-doc、station-live-head/maybe/waiting）仍在；基準之外多了兩處，皆非本任務：render-reviewer-layout.test.js:36/38（3495，屬 session 24014473 的 build）與 docs/90-agent/todo/test-22.md、「this project's own TODO.md is an index」（6753，屬 session 080f4536 的 verify）。本任務的檔案沒有任何失敗。
docs-check: 未另跑，本輪只動 skills 規則與測試，無 docs 頁。

reads:
skills/fankeel-design/rules/mobile-web.md — 第 33、56、75、95 行的新文字
skills/fankeel-design/rules/saas.md — 第 117、192、226 行的新文字
tests/design-rules-saas.test.js — 新增兩測試與 168 條總數斷言
tests/design-rules-mobile-web.test.js — 新增兩測試

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : 三處設計規則矛盾已修，進入驗證？","options":[{"label":"Go to Verify (Recommended)","description":"三項矛盾已修並各有測試，已提交；本任務檔案無失敗，快速套件多出的兩處紅燈屬其他 session。"},{"label":"Stay in Build","description":"留在 build 再看規則措辭，例如 More 面板是否要另立一條規則。"},{"label":"暫停","description":"先停在這裡，之後再繼續驗證。"}]}],"next":"build 完成，進入 verify 驗證三處規則修正"}
```
