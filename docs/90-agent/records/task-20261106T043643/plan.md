# Plan — await 那批

docs/90-agent/plans/2026-11-06-await-handback.md — 4 tasks

1. guard 擋同一 agent 的第二個 await — lib/handoff.js, hooks/guard.js, tests/guard-await.test.js
2. await 等 brain 交回才報 handoff — lib/handoff.js, scripts/await.js, tests/await-handback.test.js
3. await 用 hook 同一套規則讀 gate — lib/stagegate.js（新）, scripts/await.js, scripts/gate-check.js, tests/await-gate-rules.test.js, tests/await.test.js
4. hooks/gate.js 也走 stageGate — hooks/gate.js

constraints: 6 lines, from package.json、hooks 慣例、tests/tmp.js 與舊呼叫形式
lint: clean
reviewer: 4 gaps, fixed — gate.js 補成 Task 4；:184 不存在的文字改掉；tests/await.test.js:664 列進 Files；stagegate.js 標成新檔並寫明不放 handoff.js 的原因（循環 require）

全部 implementer, sonnet；四個 task 共用檔案，依序跑。

```json gate
{"questions":[{"header":"Plan→Build","question":"Plan -> Build | fankeel : await 那批：已有 await 不再開、await 等 gate 過檢查且交回才交接","options":[{"label":"Go to Build (Recommended)","description":"照 plan 跑 4 個 task，各派一位 sonnet implementer，依序提交：guard 擋第二個 await、await 等交回、await 用 hook 規則讀 gate、gate.js 改走 stageGate。"},{"label":"Stay in Plan","description":"stageGate 放在新檔 lib/stagegate.js 而非設計寫的 lib/handoff.js（避免循環 require）；不同意這個位置就在這裡改。"},{"label":"暫停","description":"先停在這裡，不進 build，之後用 /fankeel 接回。"}],"multiSelect":false}],"next":"Build: 4 tasks, sonnet implementers, serial"}
```
