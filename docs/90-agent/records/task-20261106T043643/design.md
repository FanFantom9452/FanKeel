# Design — await 那批

判決：docs/90-agent/judgements/2026-11-06-retro-all-decision-todos.md（G1）。class: bounded。frontend: no — 不畫 mockup。

由 guard 在起跑前擋掉同一 agent 的第二個 await；await.js 改成等 brain 的 SubagentHandback 成功後才報 handoff，並用 hooks/gate.js 同一套規則讀 gate。

| file | change | dispatch |
|---|---|---|
| lib/handoff.js | 搬入 `holder`；新增 `handedBack(agentFile, since)`：transcript 裡 SubagentHandback 的 tool_result `success:true`、timestamp 晚於 since；`awaitState` 只在已交回、agent 閒置滿 idleMs、或 workflow 交接時回 `handoff`；新增 `stageGate(root, mine, file)` 包住 readGate 的 next／route／pause／floor／ids／patrol | implementer, sonnet |
| hooks/guard.js | 主執行緒的 `await.js --session` 在 build 目錄有同 agent、pid 存活的 `.await` 時拒絕：「already awaiting — end your turn」 | implementer, sonnet |
| scripts/await.js | 改用 lib 的 `holder`、`stageGate`；:184、:222 註解改成「檔案現在的 gate」 | implementer, sonnet |
| hooks/gate.js、scripts/gate-check.js | 改呼叫 `stageGate`，行為不變 | implementer, sonnet |

## 1. 不再有空喚醒

- 同一 agent 已有存活的 await 時，第二個 await.js 在 PreToolUse 就被擋，背景 Bash 不會起跑，所以不會有完成通知。
- await.js 自己的 already awaiting 檢查留著當後備。

## 2. 交接時的 gate 就是最終版

- await 只在 brain 的 SubagentHandback 成功後才印 handoff；brain 寫檔後又改 gate，改完才交回，所以 await 印的就是最後版。
- 沒有 handback 但 agent 閒置滿 idleMs，照舊報 handoff，不讓 stage 卡住；workflow 交接（brain 仍活著等結果）照舊不等交回。
- `questions:` 用 gate.js 同一套規則；hook 不收的 gate 印 `no questions:` 與原因，不印成可以問的 questions。

proves it done:
- guard 測試：存活的同 agent `.await` 在時，`await.js --session S` 被拒——現在放行，所以會失敗。
- await 測試：handoff 已寫、transcript 無 handback、agent 仍活躍時 `awaitState` 回 null，加上 handback 行後回 `handoff`——現在第一步就回 `handoff`。
- await 測試：gate 含裸 TODO id 時印 `no questions:`——現在印 `questions:`。

against the map: .fankeel/map.md 無 await 頁衝突；docs/90-agent/reference/subagents.md 描述 await 與 SubagentStop，land 時更新。
unverified: 每個 brain 的結束路徑都經過 SubagentHandback（本 session survey brain 的 transcript 有，含 timestamp）；不經過的走閒置後備。
spec: .fankeel/build/task-20261106T043643/design.md

```json gate
{"questions":[{"header":"Design→Plan","question":"Design -> Plan | fankeel : await 那批：已有 await 不再開、await 等 gate 過檢查且交回才交接","options":[{"label":"Go to Plan (Recommended)","description":"照這個設計拆 plan：guard 擋第二個 await；await.js 等 SubagentHandback 成功才報 handoff，並用 gate.js 同套規則讀 gate；共 6 檔加 3 個測試，一次 minor 發版。"},{"label":"Stay in Design","description":"沒有 handback 時的後備：目前是 agent 閒置滿 idleMs（180 秒）就照舊報 handoff；想改成更短或完全不後備，在這裡改。"},{"label":"暫停","description":"先停在這裡，不進 plan，之後用 /fankeel 接回。"}],"multiSelect":false}],"next":"Plan: guard 擋第二個 await、await 等交回並共用 gate 規則"}
```
