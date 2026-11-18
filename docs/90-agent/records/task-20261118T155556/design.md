# design — TODO 全表盤點：stage 等子｜逐個喚醒無檢查

frontend: no — 改的是 stage agent 與主控的交接，沒有畫面，所以沒有 mockup，也沒有 `## Situation`。
scope: 只定等子喚醒；其餘 13 條 do now 照 survey 報告直接進 plan。

approach: stage agent 要等子 agent 時不自己等——把那批 fan-out 用 `fanout.js write --agents` 寫成 items 檔、帶 `fanout:` 行交回；主控照 await.js 印的行一次派出、等齊，再跑 `await.js --resume` 決定 SendMessage 原 brain 或換新 brain 帶結果檔接手。這是把已經在用的 workflow 交回（`workflow:` 行 → `resume:`／`fresh`）推廣到 `dispatch.workflow` 沒開的情況。

| file | change | dispatch |
|---|---|---|
| scripts/fanout.js | 加 `--agents`：只寫 items JSON（不寫 Workflow script），印 `fanout: <path>` | implementer, sonnet |
| lib/handoff.js | 加 `fanoutOf(report)`，與 `workflowOf` 並列（117 個檔 require 它，只加不改） | implementer, sonnet |
| scripts/await.js | 報告帶 `fanout:` 時印派出行：每個 item 一個 Agent、同一回應送出、各自把結果寫進 `fanout-result-<id>.md` 只回路徑；`--resume` 的 workflow 分支同樣接 fanout | implementer, sonnet |
| agents/fankeel-brain.md | `waiting` 一節改成：要等的 fan-out 一律走 `fanout.js --agents` 交回；`waiting` 只留給已經派出的 | implementer, sonnet |
| lib/children.js | `heldReason` 的拒絕文字指向 `fanout.js --agents` | implementer, sonnet |
| tests/await-agents-fanout.test.js | 新測試，見下 | implementer, sonnet |

proves it done: 新測試 — 一份帶 `fanout:` 的報告，await.js 印出派出行；子 agent 都結束且 brain 閒置超過 5 分鐘時，`--resume` 印 `fresh` 並帶結果檔路徑。現在 `fanoutOf` 不存在，所以會紅。上線後的完成條件照 cache-3：`conversation.js --rewrites` 在改後的 session 上，等子 agent 造成的重寫為 0。
against the map: `.fankeel/map.md:75` lib/handoff.js 是被 require 最多的檔（117），只加函式；沒有頁面衝突。主控規則文字不進 `lib/stages.js`（build 區塊 1355/1400），指示放在 await.js 印的行裡，跟 cache-1 的做法一樣。
unverified: 主控用 Agent 派出的子 agent 只回路徑時，主對話實際多吃多少 token，還沒量過。
spec: .fankeel/build/task-20261118T155556/design.md

```json gate
{
  "plain": {
    "done": "我讀了等子喚醒的條目、上一輪的備註、lib/children.js 和 await.js 現有的交回方式，定了一個做法。",
    "result": "stage agent 不再自己等子 agent：把要派的寫成檔交回，主控派出、等齊，再決定喚醒原 brain 還是換新的接手。",
    "decide": "你要決定這個交接做法能不能進 plan，以及 build 的 implementer 要不要也走這條路。",
    "risk": "主控自己派子 agent 會讓主對話多吃一些 token，多少還沒量過；重寫是否真的降到 0 要上線後才量得到。"
  },
  "questions": [
    {
      "header": "Design→Plan",
      "question": "Design -> Plan | fankeel : TODO 全表盤點，用這個交接做法進 plan 嗎？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Plan (Recommended)", "description": "核准：stage agent 把要等的 fan-out 寫成檔交回，主控派出、等齊，再用 --resume 決定喚醒或換新；改五個檔加一個測試，和其餘 13 條一起排工。" },
        { "label": "Stay in Design", "description": "還沒定的是範圍：build 的 implementer 也改由主控派出（重寫最少，主控多看一層），或只有 reader、reviewer、verifier 走這條路。" },
        { "label": "暫停", "description": "next 設成「design 待核准：等子喚醒改由主控派出並等齊」，什麼都不動。" }
      ]
    }
  ]
}
```
