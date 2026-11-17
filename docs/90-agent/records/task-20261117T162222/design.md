# design — Pane 重新設計

scale: restructure screens（六個分頁收成五頁：總覽、Agents、Shell、花費、進度；每頁只回答一個問題，總覽每塊可點跳到對應頁）

decided in chat:
- 保留分頁切換；舊版問題是每頁定義模糊，不是分頁本身。
- 總覽用新版；每塊是跳到詳細頁的按鈕。
- Shell 獨立一頁，因為 agent 多時背景終端會被擠掉。
- 花費佔比要設計出來（主對話／前景／背景／workflow，各站、各模型）。
- Tasks、Notes、Away 併進「進度」；TODO 只留 station。
- 五塊同時出現超過畫布時允許捲動，平常不捲。

## Use

- When a task is running in another window, the user glances at the Desktop side Pane and wants to know whether the session needs them now, so that they switch back only when it does.
- When a gate opens, the user wants to read the question in the Pane and jump to answer it, so that the route is not left waiting.
- When agents and background shells are running, the user wants to see what is running and for how long without scrolling, so that a stuck one is noticed.
- When context or quota runs low, the user wants one glance at ctx / 5h / 7d and spend, so that they can compact or pause before a limit.

## Flows

| # | role | most frequent task | steps | entry screen | screens on the flow (new / merged / removed) | largest block | done when |
|---|---|---|---|---|---|---|---|
| F1 | guest | 看 session 要不要我 | 1 | Pane | Pane（merged：總覽、Tasks、Away、Notes、TODO、Agents 收成一頁；removed：分頁列） | status | 第一行顯示「等你 / 等 agent / 在跑 / 卡住 / 沒事」之一與站名 |
| F2 | guest | 回答 gate | 2 | Pane | Pane → station gate 頁 | gate | gate 塊顯示題目一行與倒數，點它（`data-action="open-gate"`）開 station gate 頁 |
| F3 | guest | 看誰在跑 | 1 | Pane | Pane | agents | 在跑的 agent 與背景終端最多 5 列，不需捲動；超過顯示「還有 N 個 → station」 |
| F4 | guest | 看額度 | 1 | Pane | Pane | limits | 底部三條 ctx / 5h / 7d 與總花費同一行可讀 |
| F5 | guest | 看誰派了誰、哪個卡住 | 2 | 總覽 | 總覽 → Agents（new 定義） | agents-tree | 點總覽 agents 行（`data-action="tab-agents"`）到 Agents 頁；樹每層可收合、每層有列數上限、362 個也打得開；沒結束但已停的不算在跑 |
| F6 | guest | 看背景指令跑完沒 | 2 | 總覽 | 總覽 → Shell（new） | shells | 點總覽 shell 行（`data-action="tab-shell"`）到 Shell 頁；每列指令、分鐘、exit code，有 localhost 網址就有「開啟」 |
| F7 | guest | 看錢花在哪 | 2 | 總覽 | 總覽 → 花費（new） | spend-share | 點總覽 limits 塊（`data-action="tab-spend"`）到花費頁；佔比（主對話／前景／背景／workflow）加總為 100%，與總花費一致 |
| F8 | guest | 看走到哪、離開時發生什麼 | 2 | 總覽 | 總覽 → 進度（merged：Tasks、Notes、Away） | timeline | 點總覽 status 或 plan 塊（`data-action="tab-progress"`）到進度頁；每站用時、plan 每步、notes、away 代答與卡住在同一條時間軸 |

## Data

| field | typical | extreme (longest, most digits) | 0 / 1 / many rows |
|---|---|---|---|
| status | 等你 · design 2/6 · 21分 | 卡住 · verify 5/7 · 1234分 | — |
| task title | TODO 全表盤點 | 40 字中文標題截斷 | — |
| next | 下一步：問你 Pane 要改成什麼 | 120 字截成一行 | 0 時不顯示 |
| gate | 帶這 21 條進 plan？ 還 40 秒 | 題目 100 字截斷；已等 3600 秒 | 0 時整塊不佔位 |
| clash | ⚑ lib/x.js 與 a1b2 | 3 個檔、2 個鄰居 | 0 時整塊不佔位 |
| agents | 2 在跑 · 3 完成 | 362 個 agent | 0：「沒有 agent 在跑」；1；12（顯示 5 + 還有 7 個） |
| shells | npm test 1分 | exit 1 失敗 | 0 / 1 / 3 |
| plan | 2/5 | 23/23 | 無 plan 時不顯示 |
| limits | ctx 214k/1M · 5h 40% · 7d 62% | ctx 990k/1M · 5h 99% ⚠ · 7d 100% ⚠ | — |
| spend | $2.50 | $1,234.56 | — |
| away | 離開中 12 分：代答 2 站 | 卡住：bash 被擋 | 0 時不顯示 |

## Approach

Pane 沿用 `hooks/pane-svg.ts` 的現有視覺，只改結構：六個分頁各回答一個問題，總覽每塊是跳到詳細頁的按鈕，代理樹逐層摺疊並標出每個 agent 的花費。

mockup: .fankeel/build/2026-11-18-pane-redesign/mockup.html（右邊四框；路線圖取 strip 的 B 站點時間線，gate 可改）

## 1. 分頁

- 分頁改成六個：總覽 · 代理 · Shell · 任務 · 筆記 · 花費（`TABS` in `hooks/pane-status.ts:111`），離開併進任務，TODO 拿掉。
- 六顆 pill 在 41 欄（328px）內不截斷；放不下時先拿掉有數字那幾顆的圖示，再拿掉全部圖示。
- 每個非總覽分頁第一行寫它回答的問題。

## 2. 總覽

- 每塊可點：路線與離開 → 任務；代理卡 → 代理；背景終端卡 → Shell；筆記卡 → 筆記；額度與花費 → 花費；gate 開 station gate 頁；衝突不可點。
- 待辦卡拿掉。
- 只有 gate、衝突、離開、plan 與完整代理同時出現才捲動。

## 3. 代理

- 每個有子 agent 的列都能摺疊，每一層都行（解「Pane｜Agents 樹不能逐層收合」）。
- 每列顯示自己的花費；收起時顯示子樹合計 Σ。
- 每層最多 8 列，其餘收成「還有 N 個」（解「Pane｜Agents 畫面打不開」）。
- 開始後不再回報的 agent 算「停住」，不算在跑（解「Pane 計數｜卡住的算 running」）。

## 4. 路線圖與底部

- 路線圖改成站點時間線：一站一點，目前站放大並寫已用分鐘，已走站寫各自分鐘。
- 底部改成一行 app 式狀態列：模型晶片（effort 用強度條）、遠端晶片（已連線 / 未連線 / 不明）、版本、開 station 與換語言兩個圖示按鈕。
- `remoteOf`（`hooks/pane.ts:377`）讀不到時回 `null`，畫成「不明」，不再當成未連線。

## Files

| file | change | dispatch |
|---|---|---|
| hooks/pane-status.ts | `TABS` 改六頁；任務頁收 tasks+away；筆記頁；總覽卡片與跳頁目標；停住計數 | implementer, sonnet |
| hooks/pane-svg.ts | 分頁 pill 寬度規則；`routeSvg` 改時間線；`footSvg` 改狀態列；`agentsSvg` 摺疊、花費欄、每層上限；總覽塊加 › 與跳頁 hit | implementer, sonnet |
| hooks/pane-tabs.ts | 新分頁與跳頁 hit 的點擊對應 | implementer, sonnet |
| hooks/pane.ts | 按下總覽塊切換 `state.tab`；摺疊狀態逐節點記憶；`remoteOf` 回 `null` | implementer, sonnet |
| hooks/pane-lang.ts | 六頁名稱、每頁問題、停住、不明等字 | implementer, sonnet |
| lib/agentends.js | 判定停住（開始後超過門檻沒回報） | implementer, sonnet |
| tests/pane-*.test.js | 每條承諾一個測試，先紅後綠 | implementer, sonnet |
| docs/02-architecture/users.md | Pane 一段改成六頁與各頁的問題 | implementer, sonnet |

proves it done: `tests/pane-status.test.js` 斷言 `TABS` 為六頁、`tests/pane-svg.test.js` 斷言 362 個 agent 時代理頁每層最多 8 列且每列有花費、摺疊第二層後子列不畫、`remoteOf` 讀不到時為 `null` — 現在全紅，build 後全綠；畫面上代理頁 Σ 合計等於該子樹各列花費之和。
against the map: docs/02-architecture/users.md 的 Pane 一段（寫六個舊分頁）要跟著改；其他 current 頁沒有衝突。
unverified: Desktop 實機點擊（「Pane｜Desktop 實機沒點過」）——mockup 與測試都不是 Desktop 的真實點擊。

spec: .fankeel/build/task-20261117T162222/design.md（mockup：.fankeel/build/2026-11-18-pane-redesign/mockup.html）
quality: polish — mockup-review.md（第一版的審查；之後各輪逐塊調整沒有再跑 render reviewer）

其餘範圍：survey 列的 24 條小修照 survey.md，plan 排在 Pane 之前；站 agent 設定退回 survey,build,verify、suite 紅檔各自單獨重跑、title 鉤子接受現況並關閉。新增 TODO「station｜又變得難用」已 commit（0ece449fe），不在這次範圍。

```json gate
{
  "plain": {
    "done": "我照你在頁面上的四次修改和聊天裡的決定，把 Pane 畫成六個分頁的 mockup，並寫好檔案表和完成條件。",
    "result": "Pane 沿用現在的樣子，分頁改成總覽、代理、Shell、任務、筆記、花費，總覽每塊可點，代理樹逐層摺疊並標出每個 agent 的花費。",
    "decide": "要不要照這份 mockup 和 24 條小修進 plan，以及路線圖用哪一種畫法。",
    "risk": "路線圖你還沒挑，所以我先填站點時間線；調整後的 mockup 沒有再跑一次審查；Desktop 實機還沒點過；分支是 main。"
  },
  "questions": [
    {
      "header": "Design→Plan",
      "question": "Design -> Plan | fankeel : TODO 全表盤點，照這份 Pane mockup 進 plan？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Plan (Recommended)",
          "description": "批准 mockup.html 右邊四框：六個分頁、總覽可點跳頁、站點時間線、app 式底部、代理樹逐層摺疊加花費、remoteOf 讀不到算不明；plan 把 24 條小修排在 Pane 前面。"
        },
        {
          "label": "Stay in Design",
          "description": "路線圖要改用分段進度條或重做的圓盤，或還有區塊要在頁面上再調。"
        },
        {
          "label": "暫停",
          "description": "mockup、design.md 和你的決定都存著，下次從 design gate 接著問。"
        }
      ]
    }
  ],
  "next": "進 plan：小修分組在前，Pane 依檔案表拆成任務。"
}
```
