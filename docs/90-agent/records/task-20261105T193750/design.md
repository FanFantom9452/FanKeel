suite 紅時掃 `suite.tap` 每個失敗區塊裡的路徑，對到其他活 session 的 claims，並在結果行之前每個主人多印一行 `suite: red at <path>:<line> — owned by <id8> (<task>) @ <stage> — host local_…`。registry 新增 `host` 欄位，存 `CLAUDE_CODE_HOST_SESSION_ID`。land 和 verify 的紅燈 gate 看到這一行時，第四個選項是「通知鄰座」：用 SendMessage 傳給 `host`，`next` 設成等對方回覆後重跑。

| file | change | dispatch |
|---|---|---|
| lib/live.js | `liveHostId()`：讀 `CLAUDE_CODE_HOST_SESSION_ID`，必須是 `local_` 開頭，否則回 null | implementer, sonnet |
| hooks/inject.js、scripts/task.js（start、adopt） | 在 `configDir` 旁邊寫入 `host: live.liveHostId() \|\| undefined` | 同上 |
| lib/suite.js | `failedBlocks(text)` 回傳每個失敗葉節點的 `{ name, body }`；`redOwners(root, tree, text, selfId, now)` 抽出路徑和行號，正規化成 claims 的形狀，對到活的、非 stale、不是自己的 entry 的 `effectiveClaims`，回傳 `{ path, line, sessionId, task, stage, host, test, error }` | 同上 |
| scripts/suite.js | 紅時把 owner 行接在結果行之前，最後一行維持原狀 | 同上 |
| tests/suite-owner.test.js | 新增：暫存 registry 放一個 claims 含 `lib/m.js` 的活鄰座，跑一個訊息帶 `lib/m.js` 的必紅測試，斷言 owner 行；沒有主人時沒有這一行 | 同上 |
| skills/fankeel-land/SKILL.md、skills/fankeel-verify/SKILL.md | 紅燈停下時，gate 第四個選項「通知鄰座」：訊息內容、SendMessage 的 `to`、`next`；沒有 host 時用 list_sessions 依 cwd/title 找；絕不改對方的檔 | 同上 |
| docs/90-agent/reference/registry.md | 欄位表加 `host` | 同上 |

proves it done: tests/suite-owner.test.js — 現在沒有 `redOwners`，會紅；做完後 owner 行對回 claims 裡的那個 session，沒有主人時不印。
against the map: lib/registry.js、lib/suite.js 兩列，沒有衝突；不新增 cap（`host` 是一個短字串）。
unverified: hook 子行程有沒有繼承 `CLAUDE_CODE_HOST_SESSION_ID`。Bash 有，hook 沒測過；`task.js start` 從 Bash 跑，所以至少 start 會寫進去。
spec: in chat（本檔就是 build 的 handoff）
mockup: 跳過，這件事沒有前端畫面。

```json gate
{"questions":[{"header":"Design→Build","question":"Design -> Build | fankeel : suite 紅時對回鄰座 session，gate 加「通知鄰座」","options":[{"label":"Go to Build (Recommended)","description":"核准這個做法：registry 加 host 欄位，lib/suite.js 加 redOwners，suite.js 紅時多印 owner 行，land 與 verify 紅燈 gate 加「通知鄰座」。"},{"label":"Stay in Design","description":"沒有待決的設計問題；要改 owner 行格式或選項位置時留在這裡。"},{"label":"暫停","description":"先停；next 設為「進 build：照 design.md 的檔案表實作」。"}],"multiSelect":false}]}
```
