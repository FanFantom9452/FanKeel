fankeel map — 2132 markdown files, 5 planned, not built, 517 retired, 504 undeclared（HEAD 0c0146226）

fankeel survey — 3939 files, matching: pane-agents, prefix.json, title.js, transcript, api-request
source: git

結論：判決已把根因與修法講完，現行碼與判決一致，沒有需要推翻的地方。這是 bounded 修改，因為 Pane 的取值順序已在碼裡，只改順序與多一個來源。

- hooks/pane-agents.ts:170-171 — `agentTree` 的 model 取 prefix、title 前綴、meta.model、`?`；effort 取 prefix、title 前綴、`?`，沒有 transcript 來源。
- hooks/pane-agents.ts:11 — `AgentFile` 型別要加 `ran`；:1-7 與 :159-162 的註解（「from the agent's first request」）與實測不符，要改。
- hooks/pane.ts:342-366 — `spent()` 已讀整份 transcript 並以 mtime:size 快取，`agentTokens`、`agentStart`、`agentSpend` 都從同一份 `text` 算，多算一個 `ran` 不增加讀檔。
- tests/pane-agents.test.js:34-40 — 只有「三源皆空得 `?`」，沒有 transcript 案例；tests/pane.test.js:1245 附近的 `agentRig` 有 prefix.json，沒有「只有 meta 與 .jsonl」的案例。
- lib/title.js:94-111 — `versionFor` 掃 `agent-*.prefix.json` 取版本號；2.1.319 後檔案不寫，前綴退成 `sonnet · medium`。
- 實測形狀（我開了執行中的 `agent-a36077b278e513653.jsonl`）：`api-request` 行有 `params.model`（`claude-fable-5-2`），assistant 行有 `message.model`；effort 在 api-request 的 `params.output_config.effort`，與判決一致。

planned, not built: 5 頁（bench 兩份、docs/90-agent/plans 兩份、improvement-brief.md），皆與本題無關
not found: 無（四個詞皆有命中）
unknown: lib/title.js 版本號是否併入本次；二進位裡 prefix.json 收尾寫入的 `pt`、`Na()` 條件判決也沒追
skipped: 1535 個無宣告樣式的檔（設定、文件類），與本題無關，不開；1 個超過大小上限的檔未開
users: none — 這是 Pane 的 TypeScript hook，沒有使用者角色畫面
considerations: stops=none; away=n; neighbours=none
class: bounded — 結果是「Pane 執行中的 agent 不再顯示 `? · ?`」，流程已在 hooks/pane-agents.ts 與 hooks/pane.ts，改取值順序並補測試
route: unchanged

我沒派 reader：判決已由多個 reader 讀過，我只自己開了被引用的段落與一份即時 transcript。未驗證：使用者螢幕上的畫面，以及 workflow 子目錄的 agent（Pane 只讀平面目錄）。

reads:
hooks/pane-agents.ts — 加 `agentRan(text)`、改 `AgentFile` 與 `agentTree` 取值順序、改註解
hooks/pane.ts — `spent()` 加 `ran`，`files.push` 傳下去（約 342-366 行）
tests/pane-agents.test.js — 補新函式與 brain 回歸案例
tests/pane.test.js — 在 1245 行 `agentRig` 附近補「只有 meta 與 .jsonl」案例
lib/title.js — `versionFor`（94 行起）若併入範圍則改讀 transcript
tests/title.test.js — `versionFor` 現有測試（26 行起的 prefix.json 夾具）
docs/90-agent/judgements/2026-11-11-pane-agent-model-unknown.md — 建議修法與測試清單（141-158 行）

```json gate
{
  "plain": {
    "done": "我讀了判決、Pane 的取值與快取碼、title 版本號邏輯，並開了一份執行中的 agent transcript 核對 api-request 的欄位。",
    "result": "判決與現行碼相符：Pane 目前三個來源在執行中都落空，所以顯示 ? · ?；改讀 transcript 即可修，屬 bounded 修改。",
    "decide": "請確認範圍：預設連 lib/title.js 的版本號一起改讀 transcript，若只要修 Pane 請選留在 Survey 並說明。",
    "risk": "沒有在使用者螢幕上驗證；最新版 Claude Code 若不再寫 api-request 行，修法就得退回 agent 檔 frontmatter 的預設值。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : 修 Pane 的 model 與 effort 問號，範圍含 title.js 版本號嗎？",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受 bounded，Pane 與 lib/title.js 版本號一起改讀 transcript，並補兩處測試。"
        },
        {
          "label": "Stay in Survey",
          "description": "只想修 Pane、不動 title.js，或想先讀更多 transcript 樣本，請在此說明。"
        },
        {
          "label": "暫停",
          "description": "停在 survey，之後用 /fankeel 接續。"
        }
      ],
      "multiSelect": false
    }
  ],
  "next": "Design：Pane 改讀 transcript 的 model 與 effort，補測試，一併處理 title.js 版本號"
}
```
