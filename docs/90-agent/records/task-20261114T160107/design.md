# Design：fankeel 右側 Pane 改版（SVG 試作，丟棄式）

frontend work: yes — Pane 是使用者每天盯著的畫面。scale: refine（同一個 Pane 內重排區塊，不加新畫面）。

## Use

- When 一個 fankeel 任務在跑，使用者（單人開發者，同時開多個 session）wants to 一眼看到「現在要不要我出手」, so that gate、away 攔下的指令、clash 不會被進度清單淹沒。
- When 沒有事要處理，使用者 wants to 看任務走到哪一站、plan 做完幾項、哪些 agent 在跑, so that 不必切到 station 也知道進度。

| # | role | most frequent task | steps | entry screen | screens on the flow (new / merged / removed) | largest block | done when |
|---|---|---|---|---|---|---|---|
| F1 | 開發者 | 處理等著的 gate | 看 Pane 頂端 → 按「回答」 | Pane | 無新增 | 待辦區（gate/away/clash） | 頂端第一塊就是等著的 gate，按鈕標 `data-action="answer-gate"` |
| F2 | 開發者 | 看進度 | 看 Pane | Pane | 無新增 | 進度區（stage route + tasks） | 不捲動就看到目前 stage 與 tasks 完成數 |

Per screen（Pane，41×32 字元格）：

| field | typical | extreme (longest, most digits) | 0 / 1 / many rows |
|---|---|---|---|
| task | 研究 pane 改版 | 一行 80 字中文任務名 | 0（沒有任務）/ 1 |
| route | survey → design → build | 七站全走 | 2–7 站 |
| tasks | 3/7 | 12/38 | 0 / 1 / 38 |
| agents | 2 個 | 9 個含子樹 | 0 / 1 / 9 |
| away 攔下 | 0 | 6 條 | 0 / 1 / 6 |
| gate 等待 | 1 | 1（等了 2h14m） | 0 / 1 |
| clash | 0 | 3 個檔被別的 session 佔用 | 0 / 1 / 3 |
| notes | 3 則 | 5 則每則 100 字 | 0 / 1 / 5 |

## Approach

Pane 改成 tab 選單，tab 用自訂款：Svg 畫膠囊 tab 與各 view，上面疊 `position:"absolute"` Box 裡的空白 `Client` 接點擊（`post` 格座標 → `ui.message` 換算 tab → `$.ui.invalidate`）；Overview 預設為方向 A，其餘 tab 全部列出；底色用 `$.theme.set({colors})` / Box `backgroundColor`。

探針：scratch/probe-client（無頭 2 pass；使用者 Desktop 實測點得到且切對）。

| file | change | dispatch |
|---|---|---|
| hooks/pane.ts | `ui.render` 改為 Svg + absolute Client；tab 狀態存 `$.store`；`ui.message` 換算點擊 | implementer, sonnet |
| hooks/pane-status.ts | 拆出 overview 與 agents/tasks/away/notes/todo 完整清單 | implementer, sonnet |
| hooks/pane-svg.ts | 畫 tab 列與各 view 的 SVG（沿用字寬與 stage 色） | implementer, sonnet |
| tests/pane-*.test.js | 加 tab 切換測試，沿用 probe 的 mount + pointer down 寫法 | implementer, sonnet |

spec: .fankeel/build/task-20261114T160107/mockup.html
proves it done: 新測試在 Agents tab 座標 pointer down 後，Pane 列出全部 agent、Overview 只剩摘要；現在沒有 tab，這條會失敗。
against the map: docs/90-agent/judgements/2026-10-11-pane-content.md、2026-10-12-pane-band-redesign.md，build 先讀。
unverified: 真實資料（9 個 agent、38 個 tasks）在 Svg 裡分頁或捲動是否需要；Client 格寬 8×16 px 在不同縮放下是否仍對齊。

```json gate
{
  "plain": {
    "done": "我做了自訂 tab 的探針，你在 Desktop 上實測點得到也切得對。",
    "result": "Pane 改成 tab 選單可行，tab 畫在 Svg 裡、點擊由疊在上面的 Client 接住。",
    "decide": "你要決定照 tab 版 mockup 進 build，以及之後的 gate 要不要交棒。",
    "risk": "探針只有三個 tab 的假資料，所以真實清單很長時要不要捲動還沒驗過。"
  },
  "questions": [
    {
      "header": "Design→Build",
      "question": "Design -> Build | fankeel : Pane 改自訂 tab 選單，照 mockup 進 build？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)", "description": "核准自訂 tab 選單，build 改 pane.ts、pane-status.ts、pane-svg.ts 與測試；之後 gate 自動走 Recommended。" },
        { "label": "Go to Build — 每站照問", "description": "同樣核准自訂 tab 選單進 build，但之後每個 gate 照常問你。" },
        { "label": "Stay in Design", "description": "還要調 mockup：指名哪個 data-block（例如 tabs、view-agents）要改。" },
        { "label": "暫停 Design", "description": "停在這裡；next 設為「照 tab 版 mockup 進 build」。" }
      ]
    }
  ],
  "next": "照 tab 版 mockup 進 build。"
}
```
