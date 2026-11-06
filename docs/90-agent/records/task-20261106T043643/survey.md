fankeel map — 1697 份 markdown，5 份 planned not built，442 份 retired，266 份 undeclared（HEAD 0a8a3bd98）
fankeel survey — 3550 files，terms: await.js, AWAIT_RULE, SubagentStop, agentends, inflight；source: git；skipped: 1 over the size cap, 1531 with no pattern for their extension

- scripts/await.js:259-263 — `holder()` 只在 pid 存活且 agentId 相符時成立；:279-285 第二個 await 印 `already awaiting` 就結束，背景 Bash 一結束照樣喚醒 session（判決的前提一，與工具說明一致，未實測）。
- hooks/guard.js:35 與 .claude-plugin/plugin.json 的 `Bash|PowerShell` PreToolUse matcher — 已有擋 shell 指令的位置，可在這裡讀 `<handoff>.await` 拒絕第二個 await.js；`holder` 要抽到 lib 才能共用。
- scripts/await.js:231-233 — `readGate(o.handoff)` 不帶規則；scripts/gate-check.js:51 與 hooks/gate.js:347 帶 `next、route、{pause, floor, ids, patrol}`，這是 await-22 的根因。
- lib/handoff.js:816-817 — `awaitState` 只比 mtime，所以 brain 寫了一半或第一版 gate 就算 handoff。
- **前提二（SubagentStop）：未證實，且有風險。** hooks/agent-end.js:46 每次 SubagentStop 都寫 `agents-<session>.json`，SubagentStart（每次 SendMessage 送達都觸發）清掉它；docs/90-agent/reference/subagents.md:724 與 :972 都寫明「brain 以 `waiting` 結束 turn 時是否觸發 SubagentStop 沒量過」。所以 agentends 的 ended 是「最近一次 turn 結束且之後沒被喚醒」，不保證是最終交回；brain 等子 agent 而 `waiting` 時若也觸發，await 會太早印。
- **inflight 不能當「已交回」信號。** lib/registry.js 的 inflight 只由 hooks/gate.js:521（控制者真的問了 gate 之後）或 scripts/await.js:304（lost／group 交接）清除；await 要印 gate 時它還在，所以判決寫的「agentends markEnded 或 inflight 清除」實際只剩 agentends 一條路。
- hooks/budget.js:74 — 已有 PreToolUse `SubagentHandback` 的處理，這是 brain 真正最終交回的事件；在此寫一個「已交回」標記（例如 agents 檔另一欄）比賭 SubagentStop 語意穩，是設計階段該比較的替代方案。
- 現場證據（gate 副本 "Wrap up" 與檔案最後的「收工」不同）：我在 .fankeel/build/task-20261106T041101/survey.md 沒找到這兩個字串，無法重現；機制上與 :231 的「gate 在 fs.watch 觸發時被讀到，之後 brain 又改」吻合，等交回後才讀即可消除。

planned, not built: none 與本題相關（5 份 design-intent 與 await 無關）
not found: 無；`agentends` 只在 lib/hooks 內，無獨立文件
unknown: SubagentStop 在 `waiting` turn 是否觸發（可在設計階段派一次實測：讓測試 brain 以 `waiting` 結束 turn，看 agents-<session>.json）；gate 副本差異的原始現場檔
skipped: 1531 個無 pattern 檔（多為 md／json／yml，與 await 無關，只報告）；1 個超過大小上限；未派 reader，範圍小到自己讀完
users: none — no front end
class: bounded — 流程（await、guard、gate 規則）都已在本倉庫，約 6–7 檔（await.js、guard.js、新 lib、handoff.js、gate-check.js、budget.js 或 agent-end.js、tests），不新增子系統
route: unchanged

reads:
scripts/await.js — 第二個 await、:231 讀 gate、:259 holder、:268 reported 的現況
hooks/guard.js — Bash|PowerShell matcher 的寫法，擋第二個 await 的位置
hooks/gate.js — :347 全套規則與 :521 清 inflight
scripts/gate-check.js — :51 要抽成共用的那組參數
hooks/budget.js — :74 SubagentHandback 事件，「已交回」信號的候選
hooks/agent-end.js — SubagentStop 現況與其語意缺口

```json gate
{"questions":[{"header":"→Design","question":"Survey -> Design | fankeel : await 那批：已有 await 不再開、await 等 gate 過檢查且交回才交接","options":[{"label":"Go to Design (Recommended)","description":"接受 bounded 分類，進設計：guard 擋第二個 await；await.js 與 gate 共用規則並等交回。兩個前提未證實：inflight 不能當交回信號（只剩 agentends）、SubagentStop 在 waiting turn 是否觸發沒量過；設計時比較改用 budget.js 的 SubagentHandback 事件寫已交回標記。"},{"label":"Stay in Survey","description":"先在此實測 SubagentStop 在 brain 以 waiting 結束 turn 時是否觸發，再決定交回信號；代價多一輪。"},{"label":"暫停","description":"先停在這裡，不進設計，之後用 /fankeel 接回。"}],"multiSelect":false}],"next":"Design: guard 擋第二個 await、await 共用 gate 規則並等交回；先定交回信號"}
```
