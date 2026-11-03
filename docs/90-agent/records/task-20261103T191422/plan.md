docs/90-agent/plans/2026-11-04-mobile-compact.md — 2 tasks

1. Compact lists, gate cards, answer sheet html, RC rows, machine sheet — assets/station/mobile.js:18-722, assets/station/mobile.css:300-699, docs/02-architecture/users.md; tests: station-mobile-compact-lists (new) + 10 old structural tests — implementer, sonnet, high
2. Detail screen, deferred answer with undo, done rows, pairing, focus — assets/station/mobile.js:769-1280, assets/station/mobile.js:1481-1976, assets/station/mobile.css:261-699; tests: station-mobile-compact-flow (new) + 7 old — implementer, opus

constraints: 14 lines, from map.js, CLAUDE.md, package.json and test caps
lint: fankeel ledger — lint: clean
reviewer: 3 gaps, fixed — focus caption had no test (added to the camera boot test); composer 48px had no test (added a CSS test); Task 1 range 18-720 → 18-722
intends: none (no live neighbour shares a path)

```json gate
{"questions":[{"header":"Plan→Build","question":"Plan -> Build | fankeel : 修改 mobile 手機頁畫面設計","options":[{"label":"Go to Build (Recommended)","description":"核准這份計畫並開始 build：docs/90-agent/plans/2026-11-04-mobile-compact.md 兩個任務——Task 1 清單、gate 卡片、作答面板、機器面板（sonnet high），Task 2 詳情頁、5 秒復原、配對、點擊對焦（opus）；lint clean，reviewer 三處已補。"},{"label":"Stay in Plan","description":"沒有待決事項：兩個任務是 lint 的檔案上限逼出來的拆法，缺口已補。"},{"label":"暫停","description":"先停在這裡，next 設為「從 plan 核准進 build」。"}],"multiSelect":false}]}
```
