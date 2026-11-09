# Plan — 等鄰居的 session 自己等、自己醒

docs/90-agent/plans/2026-11-10-neighbour-wait.md — 3 tasks

1. 等待器 `scripts/wait.js` — scripts/wait.js, tests/wait.test.js
2. guard 撞檔原文印出等待命令 — lib/guard.js, tests/guard.test.js
3. land 的全套 suite 改背景加 `--wait` — skills/fankeel-land/SKILL.md, tests/skill-size.test.js

constraints: 7 lines, from map.md, package.json and the tests
lint: fankeel ledger — lint: clean
reviewer: 3 gaps, fixed — map.md 的 wait.js 列改記為 struck（land 本來就重寫 map）；Task 3 第 1 步措辭；`Modify: — 新檔` 是 plan skill 的寫法，維持。
intends: none（沒有鄰居與這 6 個檔重疊）

```json gate
{"plain":{"done":"把設計拆成 3 個任務，每個都附完整程式碼與先失敗的測試；lint 全過，reviewer 找到 3 處已修。","result":"三個任務改的檔互不重疊，build 可以一次派出 3 位 sonnet 實作者同時做。","decide":"確認後進 build。","risk":"程式碼只經 reviewer 讀過、還沒跑過；land SKILL 已貼著 byte 上限，改 land 測試那一件會把上限調高到 26500 左右。"},"questions":[{"header":"Plan→Build","question":"Plan -> Build | fankeel : 等鄰居自動叫醒的 3 個任務，照此開工？","multiSelect":false,"options":[{"label":"Go to Build (Recommended)","description":"開始 build：3 位 sonnet 實作者同時做三件；計畫 docs/90-agent/plans/2026-11-10-neighbour-wait.md。"},{"label":"Stay in Plan","description":"沒有待決的問題；想合併或拆分任務時選這個。"},{"label":"暫停","description":"next 設為：plan 已完成，等確認後進 build。"}]}],"next":"確認後進 build：3 個任務同時派出"}
```
