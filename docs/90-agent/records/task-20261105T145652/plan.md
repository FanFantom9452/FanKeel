# Plan：gate 頁長文與 compact 自動設定

docs/90-agent/plans/2026-11-06-gate-longtext.md — 9 tasks

1. compact-window 保留既有值 — scripts/compact-window.js, tests/compact-window.test.js
2. task.js start 缺值時寫 350000 — scripts/task.js, tests/task.test.js
3. 報告其餘一律展開、summary 觸控 — assets/station/gate-tab.js, gate-frame.css, tests/station-gate-tab.test.js, tests/station-focus-page.test.js
4. 標題三行與看完整標題 — assets/station/gate-frame.css, gate-frame.js, tests/station-gate-frame.test.js
5. 圖框隨圖長高、收合 70svh — assets/station/diagram.css, tests/station-diagram.test.js
6. 收合與全螢幕按鈕 — assets/station/diagram.js, tests/station-diagram-room.test.js
7. 全螢幕 dialog 樣式、safe-area — assets/station/diagram.css, tests/station-diagram.test.js
8. 全螢幕 showModal、重畫、焦點回來 — assets/station/diagram.js, tests/station-diagram-full.test.js
9. .btn:hover 只給可 hover 的指標 — assets/station/station.css:242, tests/station-gate-frame.test.js

constraints: 12 lines, from map.md（已更正：開發樹是 F:/ymlab/fankeel，不改 fankeel-dist）
lint: fankeel ledger — lint: clean
reviewer: 1 gap, fixed（Task 9 Files 範圍 241-242 → 242）

```json gate
{"questions":[{"header":"Plan→Build","question":"Plan -> Build | fankeel : 照這 9 個 task 開始 build？","options":[{"label":"Go to Build (Recommended)","description":"核准 2026-11-06-gate-longtext.md 的 9 個 task：compact 兩個、gate 頁七個，全部在 F:/ymlab/fankeel 改，每個先寫會失敗的測試，implementer 用 sonnet。"},{"label":"Stay in Plan","description":"沒有待決的事；若要改 task 拆法或順序再選這個。"},{"label":"暫停","description":"暫停：next 設為「plan 已寫好，待核准進 build」。"}],"multiSelect":false}]}
```
