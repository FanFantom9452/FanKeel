# Design — Pane 與 title 改從 agent transcript 讀 model／effort

Pane 和 title hook 都改從 agent 自己的 transcript（`agent-<id>.jsonl`）讀 model 與 effort。原因是這份檔在 agent 開跑約 1 秒內就有 `api-request` 行（`params.model`、`params.output_config.effort`）和 `assistant` 行（`message.model`、`effort`、`version`），而 prefix.json 只在收尾時寫，Claude Code 2.1.322 甚至完全不寫。

不是前端工作：Pane 的列格式（`<model> · <effort>`）不變，只換資料來源，所以不畫 mockup。

| file | change | dispatch |
|---|---|---|
| `hooks/pane-agents.ts` | 新純函式 `agentRan(text)` → `{model, effort} \| null`，取最後一筆 `api-request`（`params.model`／`params.output_config.effort`）或 `assistant`（`message.model`／`effort`，略過 `<synthetic>`）；`AgentFile` 加 `ran`；`agentTree` 取值順序改為 ran → prefix → title → meta → `?`；改 `:3-5`、`:159-162` 註解 | implementer, sonnet |
| `hooks/pane.ts` | `Spent` 加 `ran`，在 `spent()` 已讀進的 `text` 上算（同一個 stamp 快取，不多讀檔），傳進 `files.push` | 同上一位 implementer（同一條資料流） |
| `tests/pane-agents.test.js` | `agentRan` 單元測試（api-request／assistant／只有 user 行→null／`<synthetic>` 不算）；回歸案例：brain meta `survey stage agent`、`prefix: null`、ran sonnet／medium → `['survey stage agent','sonnet 5.5','medium']` | 同上 |
| `tests/pane.test.js` | 假檔案系統：只有 meta 與 .jsonl、沒有 prefix.json，該列帶 `sonnet 5.5 · medium` | 同上 |
| `lib/title.js` | `versionFor` 改掃 `subagents/agent-*.jsonl`（取代 `agent-*.prefix.json`），用該檔 assistant／api-request 行的 model id 與同一行的 `version`＝本 session build 比對；更新 `:8-10`、`:65` 註解 | implementer, sonnet |
| `tests/title.test.js` | 只有 jsonl、沒有 prefix.json 時仍得 `sonnet 5.5 · medium` | 同上 |

兩列（Pane、title）不共用檔案、互不供料，是兩件獨立工作，plan 已在路線上。

proves it done: `tests/pane-agents.test.js` 的回歸案例（prefix null、meta 無 model、transcript 有 sonnet／medium）現在得 `?`、`?`，改後得 `sonnet 5.5`、`medium`；`tests/title.test.js` 只有 jsonl 的案例現在得無版本的 `sonnet · medium`，改後得 `sonnet 5.5 · medium`。
against the map: `.fankeel/map.md` 只列 pane 相關的舊判決，無衝突。
unverified: `api-request` 行是 Claude Code 未文件化的格式；2.1.317–2.1.322 都量到，但沒有對更舊版本驗證（舊版仍有 prefix.json 可退）。
spec: in chat（本檔）

```json gate
{
  "plain": {
    "done": "我讀了 Pane 的 spent() 和 title.js 的 versionFor。我也開了一份實際 agent transcript，確認裡面帶 model、effort 和 version。",
    "result": "Pane 與 title.js 都改讀 agent 的 transcript。它排在 prefix.json 前面。列格式不變，所以不畫 mockup。",
    "decide": "請核准這個做法和六個檔的改動表，進 plan。",
    "risk": "api-request 行是 Claude Code 未文件化的格式，只在 2.1.317 到 2.1.322 量過。"
  },
  "questions": [
    {
      "header": "Design→Plan",
      "question": "Design -> Plan | fankeel : Pane 與 title.js 改從 agent transcript 讀 model 與 effort，核准嗎？",
      "options": [
        { "label": "Go to Plan (Recommended)", "description": "核准此做法：Pane 與 lib/title.js 改讀 transcript，六個檔，兩組獨立工作交給 plan 拆。" },
        { "label": "Stay in Design", "description": "想調整做法或範圍，請在此說明。" },
        { "label": "暫停", "description": "停在 design，之後用 /fankeel 接續。" }
      ],
      "multiSelect": false
    }
  ],
  "next": "Plan：拆成 Pane 與 title 兩組任務，各自測試先行"
}
```
