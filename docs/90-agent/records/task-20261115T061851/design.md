# Design：TODO 全表盤點（十一條）— Pane 四項與 design 模型比較

frontend：是。Pane 四項（圓盤、Spend 改名、按鈕四種狀態、tab 選單瑕疵）改的是 Desktop 右側 Pane 的畫面；其餘七條沒有畫面。
寬度：只畫 Desktop Pane 寬（約 600px）。render.json 宣告了手機（station 的 /m），但 Pane 只在 Desktop 出現，所以不畫手機框。
design 模型比較（design 模型｜等用量重置比較）併在這裡做：同一份 brief，三個設定各畫一張，盲測標 A／B／C，使用者挑完才揭曉哪張是哪個設定。

## Use

- When 一個 fankeel 任務在跑、使用者在 Desktop 寫別的東西時，使用者 (assumed) wants to 瞄一眼右側 Pane, so that 不用打字就知道任務走到哪一站、卡在 gate 多久、花了多少。
- When 使用者想看細節時，使用者 (assumed) wants to 滑過再按某個 tab、計數卡或摺疊標頭, so that 滑過就知道它能按、按下就看到確實換了、按完知道自己在哪個 tab。
- When 使用者要看完整的 session 頁時，使用者 (assumed) wants to 按 Open station, so that Pane 立刻表示「開啟中」，不會以為沒按到。

## Flows

| # | role | most frequent task | steps | entry screen | screens on the flow (new / merged / removed) | largest block | done when |
|---|---|---|---|---|---|---|---|
| F1 | 使用者 | 看任務走到哪 | 0（只看） | Pane Overview | Pane Overview（不變） | route 雙環圓盤 | 圓盤畫出：外環每站一段弧、目前站加粗、中間顯示完成比例；main 列在圓盤下方 |
| F2 | 使用者 | 換到另一個 tab 看細節 | 1 | Pane Overview | Pane 六個 tab（不變） | tab 列 | 滑過的 tab 變亮、按下有壓下樣子、按完該 tab 標成選中且內容換掉（`data-action="tab"`） |
| F3 | 使用者 | 從計數卡跳到對應 tab | 1 | Pane Overview | 同上 | 計數卡 | 滑過的卡浮起、按完跳到對應 tab 且該 tab 標成選中（`data-action="card"`） |
| F4 | 使用者 | 開完整 session 頁 | 1 | Pane 任一 tab | 同上 | Open station 按鈕 | 按下後按鈕顯示「開啟中…」直到瀏覽器開好或 5 秒（`data-action="station"`） |
| F5 | 使用者 | 讀花費分在哪 | 0 | Pane Overview | 同上 | Spend 區 | 四張卡為 Main session、Foreground agent（前景 agent）、Background agent、Workflow，不再有「Subagent」 |

## Data per screen — Pane

| field | typical | extreme (longest, most digits) | 0 / 1 / many rows |
|---|---|---|---|
| task 標題 | TODO 全表盤點：Ready 五項 | 120 字中文任務標題 | 永遠 1 |
| route 站數 | 6 站，目前第 2 站 | 7 站全走完 | 1 站（build,verify 縮成 2）／7 站 |
| 每站分鐘 | 21 | 1440（一整天） | 0（剛開始） |
| main 列 | main · opus 5.5 · medium · ctx 78k · $0.50 | main · claude-sonnet-5-5[1m] · xhigh · ctx 998k · $123.45 | 沒有 main 資料時不出現 |
| 計數卡 | Agents 1、shells 1、TODO 46 | Agents 24、TODO 999 | 0 |
| Spend 卡 | 60% $0.50 / 40% $0.33 | $1,234.56 | 全部 No data |
| tab 列 | 六個，Overview 選中 | 中文模式、窄寬 | — |

## Pane 每個可按目標的四種狀態（design 要定的）

| 目標 | 平常 | 滑過 | 按下 | 按完 |
|---|---|---|---|---|
| 六個 tab | 由 mockup 定 | 由 mockup 定 | 由 mockup 定 | 選中樣子；Away 空內容要有空狀態文字 |
| 計數卡 | | | | 跳到的 tab 選中 |
| 摺疊標頭 | | | | 箭頭轉向（現況） |
| 語言按鈕 | | | | 全部字換掉（現況） |
| Open station | | | | 「開啟中…」最多 5 秒 |

## 1. Approach

- 使用者盲測挑定的那張 mockup 定出 Pane 每個目標的四種狀態；build 照它改 SVG 與 Hit 層，不加設定。
- 三張共同的審查問題不論挑哪張都修：邊框對比 ≥3:1、灰字 ≥4.5:1、只有 Open station 一個實心按鈕（選中的 tab 改用外框或底線）、圓盤掃描線在減少動態時停住、叫法統一為「主對話／前景 agent／Workflow」、Spend 標頭總額與卡片同一個四捨五入。
- hover 由 Hit 層聽 `move`/`enter`/`leave` 記住游標所在目標再重畫；游標形狀不變（引擎沒有這個屬性）。
- 圓盤：paneParts 在 task 區塊任何位置找 route 列，圓盤取代它們，main 列留在圓盤下。
- Spend「Subagent」改為「前景 agent／Foreground agent」。
- 其餘七條照 survey 報告（survey.md 的 do now）各自修，plan 分組。

| file | change | dispatch |
|---|---|---|
| hooks/pane-svg.ts | route 列不論位置都換成圓盤；四種狀態、單一實心主按鈕、對比色 | implementer, sonnet |
| hooks/pane-tabs.ts | Hit 層聽 move/enter/leave 記 hover 目標；只收左鍵（button） | implementer, sonnet |
| hooks/pane.ts | ui.message 查 e.element；paneSvg 記錄鍵分開；Open station 按下後「開啟中…」最多 5 秒 | implementer, sonnet |
| hooks/pane-lang.ts | spend.foreground 改字；開啟中、主對話字串 | implementer, sonnet |
| tests/pane-svg.test.js、tests/pane.test.js | 帶 main 列的圓盤測試；hover 與按下狀態測試 | implementer, sonnet |
| scripts/suite.js | 認出 git ETIMEDOUT 成片紅（整套 git 逾時成片紅） | implementer, sonnet |
| agents/fankeel-retro.md、scripts/docs-audit.js 鄰近 | retro 讀被拒紀錄不再重提（slimmer、retro｜被拒會重提） | implementer, sonnet |
| docs/90-agent/reports/（新） | Trovara 分支讀完寫報告（Trovara 分支｜待讀） | implementer, sonnet |
| docs/90-agent/judgements/2026-11-12-design-ux-thinking-weak.md | 寫入 A/B/C 盲測結果與決定（design 模型比較） | in-session — 一行紀錄，挑定後寫 |

proves it done: tests/pane-svg.test.js 新增「paneParts 帶 main 列仍畫出 route 圓盤」，現在失敗（沒有圓盤 part），修完通過；hover 測試：Hit 層收到 `move` 後重畫出的 SVG 帶 hover 樣式。
against the map: docs/03-decisions/2026-10-15-pane-svg.md、2026-10-12-fankeel-panel.md — 沒有提到 hover 或只收按下，no conflict。
unverified: Desktop 引擎實際會不會把 `move` 送到透明 Hit 層 — 要你在 verify 親手滑過。
spec: .fankeel/build/2026-11-15-pane-states/mockup-a.html、mockup-b.html、mockup-c.html（挑定那張）
quality: polish — .fankeel/build/task-20261115T061851/mockup-review.md

```json gate
{
  "plain": {
    "done": "我請三個設定各畫一張 Pane mockup，你看了說三張感受不出差異。",
    "result": "因為 brief 把顏色、字型和圓盤都綁在現有程式上，所以三張只差細節；A 的圓盤和現有程式一模一樣，B 改了 brief 釘住的黑色，C 寬度寫死。",
    "decide": "你要挑一張當 Pane 的樣子，並決定 design 關以後要不要換模型。",
    "risk": "審查員都沒在 Desktop 裡真的滑過；引擎會不會把 hover 送到透明點擊層要你在 verify 親手試。"
  },
  "questions": [
    {
      "header": "Design→Plan",
      "question": "Design -> Plan | fankeel : TODO 全表盤點：Ready 五項，照 A 進 plan 嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Plan (Recommended)",
          "description": "核准：Pane 照 A 做四種狀態、圓盤、Spend 改名，並修三張共同的審查問題；其餘七條照 survey 清單。"
        },
        {
          "label": "Stay in Design",
          "description": "改挑 B 或 C，或先用 tune 托盤在 A 上逐塊調整，調好再進 plan。"
        },
        {
          "label": "暫停",
          "description": "停在 design，next 設為「挑定 Pane mockup 後進 plan」。"
        }
      ]
    },
    {
      "header": "design 模型",
      "question": "三個設定畫不出看得見的差異，design 關以後用哪個？",
      "multiSelect": false,
      "options": [
        {
          "label": "維持現況 (Recommended)",
          "description": "design 關照舊用 Opus 5.5 medium，不多花額度；結論寫進判決 84，design 模型比較這條關掉。"
        },
        {
          "label": "改用 high",
          "description": "design 關改用 Opus 5.5 high；每次 design 多花一些額度，換取可能的細節。"
        },
        {
          "label": "改用 Fable",
          "description": "design 關改用 Fable 5.2 medium；吃 Fable 的週額度上限。"
        }
      ]
    }
  ]
}
```
