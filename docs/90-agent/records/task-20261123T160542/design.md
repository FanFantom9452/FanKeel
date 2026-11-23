# design — 換手點清單與冷讀對照檢查（TODO 換手｜細節一層層流失）

frontend: no — 改的是外掛流程（skill、agent、script），不上任何畫面，不畫 mockup。

## Situation

誰碰到它：主控 session 寫下一層產出的那一刻（判決→TODO、TODO→design、build 完→verify），以及使用者在 gate 看結果的那一刻。
在什麼情境：使用者用 /fankeel-ask 拿到判決，主控照判決寫 TODO；之後另一個 session 拿這條 TODO 開任務，一路跑到 verify。每一層都只讀上一層，沒有人回頭對最上游。

Q1. 這一層的產出有沒有漏掉上游原文的某條規定（MISSING）？
Q2. 有沒有把某條規定寫走樣，或照被取代的舊句寫（CHANGED）？
Q3. verify 時，做出來的東西對得上判決與使用者原話嗎，而不只是對得上 plan？
Q4. 這個檢查每次花多少（token、秒），由哪一站付？

confirmed: 對，照這四題

使用者選的換手點：判決→TODO、TODO→survey、design 對上游、verify 對判決（四個都補）。

## Approach

用一支新的 `scripts/upstream.js`（列出上游、比對否定句、產生冷讀 brief、計數）接到這四個換手點；判決→TODO 由 `todo.js new --from` 用 script 擋；survey、design、verify 三站由 `task.js` 在離開時檢查。

| file | change | dispatch |
|---|---|---|
| lib/upstream.js、scripts/upstream.js | 新增 sources／negations／brief／tally | implementer, sonnet |
| tests/upstream.test.js、tests/fixtures/upstream/ask-4-draft.md | 草稿原文 fixture 與四個函式的測試 | implementer, sonnet |
| scripts/todo.js | `new --from <判決>` 跑 negations，有缺就拒收 | implementer, sonnet |
| lib/render.js | 第一站 read first 列出判決與 TODO | implementer, sonnet |
| scripts/task.js、tests/task-upstream.test.js | 離開 survey／design／verify 時查 reads:、upstream: 行、上游表 | implementer, sonnet |
| skills/fankeel-ask、fankeel-design、fankeel-verify SKILL.md、agents/fankeel-todo-writer.md | 寫明何時派冷讀、帶 `--from`、verify 對判決與原話 | implementer, sonnet |

proves it done: `tests/upstream.test.js` 用判決 108 與 ask-4 第一版草稿跑 negations，回報 108:138「一題多選」MISSING，用現行 ask-4 跑則沒有這筆；現在因為沒有 lib/upstream.js 而失敗。
against the map: 沒找到衝突的頁；map 裡沒有講冷讀或上游比對的頁。
unverified: 否定詞清單在其他判決上的誤報率沒量過；鄰居 session（ask）正在動 lib/stages.js 與 hooks/gate.js，這份 design 刻意不碰那兩檔。
spec: docs/90-agent/plans/2026-11-24-handoff-upstream-design.md

upstream: cold read: 3 MISSING, 4 CHANGED, 0 bad cite（第一版）— .fankeel/build/task-20261123T160542/design-coldread-1.md；七筆都在第二版改了，處理寫在該檔末段。
read at design: C:/Users/user/.claude/projects/F--ymlab-fankeel/31f404f6-1d89-42e4-8f84-33d1d475c46f.jsonl
read at design: scripts/task.js
read at design: lib/refs.js

```json gate
{
  "plain": {
    "done": "我寫了 spec，派一位 reader 拿它對 TODO「換手｜細節一層層流失」原文冷讀，抓到 3 處漏寫、4 處走樣，七處都已改好。",
    "result": "新增 scripts/upstream.js，判決→TODO 用 script 擋「不要」類漏寫，survey、design、verify 三站離開時由 task.js 檢查有沒有對回判決與原話。",
    "decide": "要不要照這份 spec 進 plan。",
    "risk": "否定詞清單在其他判決上會不會誤報還沒量；鄰居 session 正在改 lib/stages.js 與 hooks/gate.js，這份 spec 刻意不碰。"
  },
  "questions": [
    {
      "header": "Design→Plan",
      "question": "Design -> Plan | fankeel : 換手點清單與冷讀對照檢查，照這份 spec 進 plan？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Plan (Recommended)",
          "description": "核准 spec 2026-11-24-handoff-upstream-design.md：新增 upstream.js，TODO 開立時擋漏寫，三站離開時查對回判決。"
        },
        {
          "label": "Stay in Design",
          "description": "沒有懸而未決的選擇；只有你想改 spec 的某一節（例如不要 task.js 擋、只留 skill 文字）時才選。"
        },
        {
          "label": "暫停",
          "description": "停在 design gate，next 記成「回來核准 handoff-upstream spec 後進 plan」。"
        }
      ]
    }
  ],
  "next": "回來核准 handoff-upstream spec 後進 plan。"
}
```
