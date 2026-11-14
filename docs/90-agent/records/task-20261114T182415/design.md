# Design：Pane 的所有按鈕與排版調整

## Use

- When 一個 fankeel session 正在跑，主 session 的使用者 wants to 在 Desktop 側邊的 Pane 一眼看懂任務、route、背景工作與 TODO，so that 不用開 station 也知道現在卡在哪。（role: assumed — users.md 只寫 station 網頁）

| # | role | most frequent task | steps | entry screen | screens on the flow (new / merged / removed) | largest block | done when |
|---|---|---|---|---|---|---|---|
| F1 | 主 session 使用者 | 看自己任務在哪一站 | 1 | Pane 總覽 tab | Pane（refine） | route | 任務列與 route 用同一套標頭樣式，標頭文字依語言模式顯示 |
| F2 | 主 session 使用者 | 切換 Pane 語言 | 1 | Pane 任一 tab | Pane（refine） | foot | 按頁尾 `data-action="lang"`（快捷鍵 l），所有標頭與 tab 依序變成 中 → EN → 雙語「代理(Agents)」 |
| F3 | 主 session 使用者 | 在 station 看本 session | 1 | Pane 任一 tab | Pane（refine，頁尾兩鈕合一） | foot | 按頁尾唯一一顆 `data-action="station"`（快捷鍵 s），打開本 session 的頁 |
| F4 | 主 session 使用者 | 收合一個區塊 | 1 | Pane 總覽 tab | Pane（refine） | tasks | 每個區塊標頭都是同一種可折疊 `data-action="fold"`，▾ 變 ▸ |
| F5 | 主 session 使用者 | 看某狀態的 TODO | 1 | Pane TODO tab | Pane（refine） | todo | 按 `data-action="todo-state"`「可做(Ready) 3」，打開 station 的 TODO 該狀態 |

| field | typical | extreme (longest, most digits) | 0 / 1 / many rows |
|---|---|---|---|
| 任務名 | Pane 的所有按鈕與排版調整 | 60 字的中英混排任務名，要被截斷 | 0：「這個 session 沒有進行中的任務」 |
| route | survey ✓ → [design] → build → verify → land | 7 站全開，每站帶分鐘 | 1 站 |
| tasks | 3/5 | 128/130 | 0：不畫區塊 |
| agents | 2 在跑 · 5 完成 | 12 在跑，子 agent 三層 | 0：不畫區塊 |
| TODO | Ready 3、Blocked 8、Watch 33 | Watch 128 | 0：不畫區塊 |
| 撞檔 | 無 | 3 個 session 撞同一檔 | 1 |

## 1. 語言

- Pane 有自己的語言設定：機器層 profile key `pane.lang`，值 `zh`、`en`、`both`；不設時照 `ui.lang`，`ui.lang` 也不設時是 `zh`。
- `both` 每個標籤寫成「中文(English)」：代理(Agents)、計畫步驟(tasks)、背景終端(shells)、待辦(TODO)、可做(Ready)、待決定(Needs a decision)、卡住(Blocked)、觀察(Watch)。
- 補詞：路線(route)、撞檔(shared files)、離開中(away)、筆記(notes)；`tasks` 是 plan 的 `## Task N:` 對 ledger，不是背景工作。
- `zh` 全中文（上述中文詞），`en` 全英文；tab、折疊標頭、TODO 狀態鈕全部走 hooks/pane-lang.ts 字串表，pane-status.ts 不再寫死英文。
- 頁尾一顆語言鈕，顯示目前模式（中 / EN / 雙語），按一次換下一種並寫進 `pane.lang`；快捷鍵 `l`。

## 2. 標頭

- 所有區塊標頭（任務、route、tasks、agents、shells、away、notes、TODO、撞檔）同一種樣式，Desktop 上改用 Svg 畫，點擊由疊在上面的透明 `Client` 接住（同 tab 列的做法），標頭隨區塊收合上下移動時點擊層跟著重排；終端照舊是文字 ▾/▸。
- 代價（使用者已知並選了 Svg）：鍵盤焦點與名稱要自己補；縮放下的對齊未實機驗過。
- 撞檔標頭同樣式，只把字色改成紅（`FLAG`），保留 ⚑。

## 2b. route

- route 改畫 G 雙環掃描（使用者看過 A–G 七案後選定，mockup `data-block="route-g"`）：外環一段一站，段長＝該站時間、顏色＝`RAMP` 階段色，目前那站加粗，未到的站 #878787；內環灰＝作業、`GUARD` 黃＝等 gate；中心大字＝完成站數的百分比（`CONNECTED` 綠）；右側兩行字「完成 n/m 站 · <stage> 進行中」「作業 X 分 · 等 gate Y 分（Z%）」；一條 `INK` 掃描線 6 秒繞外環一圈、經過目前那站時放慢（SMIL）。高 64px（4 列）。
- 減少動態時：Svg 內的 `@media (prefers-reduced-motion)` 把掃描線停在目前那站。極端資料下目前那站的弧段可能很窄：外環每段至少畫 6°，讓掃描線停的地方看得到。

## 2c. 區塊順序

- 每個 tab 都是 任務 → route → 撞檔 → 離開中 → 該 tab 的清單：照 docs/03-decisions/2026-11-15-pane-tab-menu.md「要使用者出手的事在上」，away 從 shells 後面移上來（原型 prototype.html 已照此排）。
- 總覽的計數列在雙語下折成兩行，不截斷。

## 2d. 按鈕風格與花費比較

- 按鈕定案風格 B（圖示＋文字的 Svg 按鈕，原型 `btn-b`）：tab 膠囊與頁尾兩鈕都套用。
- 新增花費區塊（data-block="spend"）：主 session、subagent、背景 agent、workflow 四類的 $、佔比、回報次數；堆疊比例條加卡片。資料來源（reader 查證，HEAD 29512f562）：
  - 主 session：`hooks/pane.ts:500` 的 `agentSpend(..., true)`，已有。
  - subagent：`pane.ts:460` 逐檔讀 `subagents/agent-*.jsonl`，已有；前景／背景用主 transcript 該次 Agent `toolUseResult.isAsync` 分（Desktop 上幾乎全是 async，未驗真實的前景樣本）。
  - workflow：讀 `subagents/workflows/<run>/` 下的 agent 檔（路徑依 `hooks/budget.js:158`）；Pane 現在只列一層，要加一層。沒有真實 workflow 檔驗過。
  - 回報次數：數主 transcript 的 `queue-operation` `enqueue` 行裡的 `task-notification`，以 `tool-use-id` 對回 Agent 或 Workflow 呼叫；前景 subagent 沒有 notification，記 0。
  - 讀不到的類別畫灰色「尚無資料」，不當 0。

## 3. tab 膠囊與顏色

- 顏色改用 hooks/pane-band.ts 調色盤的常數，不再寫死 `#d97757`／`#3a3a3a`；圓角 3，和其他 Svg 一致；作用中填 `WHERE`、字近黑，其他細框。
- 膠囊寬度跟字走；both 模式排不下一列就兩列（tab 列 48→80px），`tabAt` 改用每顆膠囊的實際範圍判斷點擊，不再六等分。
- hooks/pane-band.ts 的 `TODO` 常數 `#767676` → `#878787`（對 #1f1e1d 4.63:1），band 一起變。
- away（離開中、代答、停在）改用 `GUARD`，不用 `FLAG` 紅。
- 截斷的文字（撞檔檔名、代答列、任務列）都留得到全文；任務列先截模型名那段，`ctx` 與 `$` 一定留著。

## 4. 頁尾

- 兩顆 station 按鈕合成一顆「開啟 station」，打開本 session 的頁；快捷鍵 `s`。
- 這顆是主要鈕（實心），和次要的語言鈕並排一列；語言鈕標籤寫動作：「換語言：中→EN」「Lang: EN→雙語」「換語言(Lang)：雙語→中」。
- 拿掉底下的網址列：開瀏覽器失敗時 hooks/pane.ts:618 的 toast 已帶完整網址，judgements/2026-10-16-pane-station-link.md 要的手抄退路還在。
- station 沒開時，原本的灰字「station 未啟動」保留，語言鈕照樣在。

## 5. 文件

- docs/01-guide/profile.md 描述 Pane 的段落改成新樣子（TODO 塊是狀態按鈕、不列標題；語言鈕；`pane.lang`）。

## 6. 檔案

spec: .fankeel/build/task-20261114T182415/design.md
mockup: .fankeel/build/2026-11-15-pane-buttons/mockup.html（http://127.0.0.1:7847/mockup.html）
prototype: .fankeel/build/2026-11-15-pane-buttons/prototype.html（http://127.0.0.1:7847/prototype.html，可互動）— build 以這頁為準；mockup.html 只留作比較。

| file | change | dispatch |
|---|---|---|
| lib/profile.js | 加 `pane.lang`（zh/en/both，只讀機器層，同 `ui.lang` 的規則） | implementer, sonnet |
| hooks/pane-lang.ts | `Lang` 加 `both`（由 zh 與 en 組成「中文(English)」）；標頭、TODO 狀態、語言鈕字串進表；`langAt` 先讀 `pane.lang` 再退 `ui.lang` | implementer, sonnet |
| hooks/pane-status.ts | 標頭與 TODO 狀態走字串表；任務列變折疊標頭；頁尾一顆 station（開本 session）加語言鈕、去網址列；away 改 `GUARD`；任務列截斷順序 | implementer, sonnet |
| hooks/pane-svg.ts、hooks/pane-band.ts | 折疊標頭 Svg；計數卡片、花費比例條與 2×2 卡、agents 樹、撞檔堆疊、B 風格按鈕（Lucide 圖示，ISC）；route G 雙環掃描（SMIL）；tab 膠囊配色、圓角、寬度與 both 兩列；`TODO` 常數改值 | implementer, opus — Svg 幾何與點擊範圍要和 pane.ts 對齊 |
| hooks/pane-agents.ts | 花費分類：主 session／subagent（`isAsync` 分前景、背景）／workflow（多讀 `subagents/workflows/<run>/`）；回報次數數 `task-notification` enqueue | implementer, sonnet |
| hooks/pane.ts、hooks/pane-tabs.ts | 標頭、計數卡、花費卡、頁尾 B 風格鈕的透明 `Client` 點擊層隨列位置重排；`tabAt` 改用膠囊範圍；語言鈕（快捷鍵 `l`）寫 `pane.lang` | implementer, opus — 同上，和上一列同一位 |
| tests/pane-lang、pane-status、pane-svg、pane.test.js 與 profile 測試 | 下面每條 criterion 一個先紅後綠的測試 | 跟著各列 |
| docs/01-guide/profile.md | Pane 段落改成新樣子，加 `pane.lang`；修掉「TODO 塊列標題」那句 | implementer, sonnet |

各列互相依賴（字串表 → status → svg → pane.ts），所以不加 plan，單組依序做。

## 7. 完成條件

- `say('both', 'tab.agents') === '代理(Agents)'`，`zh` 下 `statusRows` 輸出沒有 `tasks`、`shells`、`Ready` 這些寫死英文（tests/pane-lang、pane-status，現在紅）。
- 頁尾恰一個 `press: 'station'`（目標本 session）與一個 `press: 'lang'`，沒有網址列（pane-status，現在紅）。
- `langAt` 讀到 `pane.lang: both` 時回 `both`，沒設時照 `ui.lang`（pane-lang，現在紅）。
- route Svg 外環段數＝route 站數、每段角度與該站時間成比例（最小 6°）、內環黃段比例＝總等待／總時間、中心百分比＝完成站數／站數；artefact 自檢：右側文字的作業＋等待分鐘＝外環各段分鐘加總（pane-svg，現在紅）。
- both 模式下 `tabAt` 對每顆膠囊的實際範圍回對的 tab（pane-svg / pane-status，現在紅）。
- 花費：四類金額加總＝標頭總額、百分比加總 100%；讀不到的類別回 `null` 而不是 0，畫成「尚無資料」（pane-agents，現在紅）。
- 回報次數：餵一段含 3 筆 `task-notification` enqueue 的 transcript，對回 2 個 Agent、1 個 Workflow（pane-agents，現在紅）。
- 整套 suite 綠。

against the map: 延伸 docs/03-decisions/2026-11-15-pane-tab-menu.md 的 Svg 加 `Client` 做法到標頭，無衝突；judgements/2026-10-16-pane-station-link.md 的網址退路由 toast 保住。
unverified: 標頭的 Svg 點擊層在真的 Desktop 縮放下會不會對歪，以及 Desktop Pane 的 Svg 吃不吃 SMIL 與 `<style>`/`@media`——都沒人實機看過，build 完要在 Desktop 上點一遍、看掃描線轉不轉。

```json gate
{
  "plain": {
    "done": "做了什麼：我把 Pane 做成可互動的原型，改了五輪，你選了 G 雙環 route 和 B 圖示按鈕，還加了花費比較。",
    "result": "結果：Pane 有自己的中、EN、雙語設定，標頭、計數卡、花費卡都用 Svg，route 用雙環掃描線，頁尾兩顆圖示按鈕。",
    "decide": "要你決定：要不要照 design.md 和這張 mockup 開始改程式，以及之後的 gate 要不要交給 Recommended 自動走。",
    "risk": "還沒驗過或有風險：標頭的 Svg 點擊層在真的 Desktop 縮放下可能對歪，掃描線動畫也可能不播，因為沒有人在 Desktop 上試過，所以 build 完要實機看一遍。"
  },
  "questions": [
    {
      "header": "Design→Build",
      "question": "Design -> Build | fankeel : Pane 的所有按鈕與排版調整，照這張 mockup 開工？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)",
          "description": "核准 design.md 與 mockup.html 開工，之後每個 gate 自動選 Recommended；push、刪除、合併留到收工清單。"
        },
        {
          "label": "Go to Build — 每站照問",
          "description": "核准同一份 design 與 mockup 開工，但 verify、land 的 gate 照樣停下來問你。"
        },
        {
          "label": "Stay in Design",
          "description": "沒有還開著的決定；選這個代表你想在 mockup 上再改某一塊，直接在頁面上點那塊留言或在對話裡說。"
        },
        {
          "label": "暫停 Design",
          "description": "先停在這裡，next 設成「design 定案待核准：mockup.html 與 design.md」。"
        }
      ]
    }
  ]
}
```
