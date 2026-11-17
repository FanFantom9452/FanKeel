# Design：plan 站三個漏洞

approach: planner 的筆記寫進計畫旁的 `-notes.md`、回傳守一行；`inflightOf` 把每次派工數壓在平台上限減一（預設 19，讀 `CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS`）；await 的 30 分鐘硬計時到時，若等待期間有 activity 動過，回報 `busy` 而不是 `timeout`，不寫 failed 檔、不累計次數。

| file | change | dispatch |
|---|---|---|
| agents/fankeel-planner.md | :35-39 的「say so in your return」改成寫進 `<plan>-notes.md`（缺的介面、塞不下的原因）；:43 回傳仍一行，寫了筆記就在行尾加 `— notes: <path>` | implementer, sonnet |
| skills/fankeel-plan/SKILL.md | :94-104 planner 與 reviewer「in one response」改成「每批至多 `dispatch.inflight` 個（平台 20 含站 agent 自己，預設 19），其餘等先派的回來再補」；回傳行有 `notes:` 時站 agent 去讀那個檔 | implementer, sonnet |
| lib/profile.js | 新增 `platformCap()`：`CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS`（正整數）或 20，減一；`inflightOf` 回傳 `min(值, platformCap())`，`unlimited` 也回 19 而非 Infinity | implementer, sonnet |
| lib/handoff.js | `awaitHandoff` 的 hard timer：任一 activity 檔 mtime 晚於 `started` → `finish('busy')`，否則照舊 `timeout` | implementer, sonnet |
| scripts/await.js | `lineFor('busy')`：`busy <id> — its subagents are still writing (last move <n>s ago); nothing is wrong: run await again.`；`busy` 不算 failing、不寫 `-failed.md`、mark 不動 | implementer, sonnet |
| docs/90-agent/reference/subagents.md :647、docs/01-guide/profile.md | 補 `busy` 狀態；`unlimited` 的意思改成「平台上限減一」 | implementer, sonnet |
| tests/profile.test.js :473、tests/brief.test.js :510-519 | 舊斷言（Infinity、any number）改成 19 / at most 19 | 同上 |

proves it done（三個新測試，現在都失敗）:
1. tests/plan-planner-notes.test.js：`agents/fankeel-planner.md` 不再有「in your return」/「in the return」，而有 `-notes.md`；SKILL.md 的 planner 回傳行提到 `notes:`。
2. tests/profile.test.js：`inflightOf({'dispatch.inflight':'unlimited'}) === 19`；`20 → 19`；env `CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS=30` 時 `unlimited → 29`；SKILL.md 的 planner 段不再寫「in one response」。
3. tests/await-timeout.test.js：等待中 touch `agent-a2.jsonl` → `--timeout 0.5` 印 `group 2, agent a2: busy a2 — `，且沒有 `build-g2-failed.md`；原本「沒動過就 timeout」的測試不變。

全套 `node --test tests/` 綠。

against the map: .fankeel/map.md 沒有 await / inflight / planner 的條目，no conflict。
unverified: 主對話自己同時有別的 subagent 時會不會再吃掉站 agent 的格數（survey 沒法測）；壓到 19 對主對話直接派工保守一格，可接受。
neighbour: TODO 全表盤點 session 也碰了 lib/render.js、scripts/await.js、lib/handoff.js，回 main 時可能衝突。
spec: in chat（本檔即 build 交接）

```json gate
{
  "plain": {
    "done": "我讀了 planner 規則、plan skill、profile.js、handoff.js 和 await.js，寫好三項的修法與檔案表。",
    "result": "筆記改寫檔、派工上限統一壓到 19、await 到時有動靜就回 busy，每項各有一個現在會失敗的測試。",
    "decide": "照這個做法進 build 可不可以。",
    "risk": "主對話另有 subagent 時是否再佔格沒測；另一個 session 也改 handoff.js 和 await.js，合併可能衝突。"
  },
  "questions": [
    {
      "header": "Design→Build",
      "question": "Design -> Build | fankeel : 修 plan 站三個漏洞，照這個做法進 build？",
      "options": [
        { "label": "Go to Build (Recommended)", "description": "核准：planner 筆記寫 -notes.md 回傳一行；inflightOf 壓到平台上限減一（19）；await 到時有動靜回 busy 不算失敗；三個新測試先紅後綠。" },
        { "label": "Stay in Design", "description": "沒有懸而未決的選擇；若你要 await 改成「有動靜就一直等、不設上限」而不是回 busy，就留下來改。" },
        { "label": "暫停", "description": "next 設為：從 build 開始，照 design.md 的檔案表做。" }
      ],
      "multiSelect": false
    }
  ],
  "next": "從 build 開始，照 design.md 的檔案表做。"
}
```
