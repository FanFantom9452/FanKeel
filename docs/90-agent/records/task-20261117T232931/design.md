# Design：TODO 全表盤點 — Pane 底部、TODO 數、帳號名

## Use

- When a guest glances at the Pane overview between prompts, they want to see how many TODO entries are open in each state, so that they know whether there is work waiting without opening the station.
- When a guest reads the bottom rows of the Pane, they want to understand each row on first reading, so that they know what it is and what pressing it does.
- When a guest reads the station's spend page, they want each account named by the weekday and time it resets, so that they can tell the two accounts apart.

| # | role | most frequent task | steps | entry screen | screens on the flow (new / merged / removed) | largest block | done when |
|---|---|---|---|---|---|---|---|
| F1 | guest | see open TODO counts | 1 | Pane overview | Pane overview (refined) | todo | the todo block shows the total and per-state counts whether or not the station is running; with the station up each count is a button (`data-action="open-todo"`) |
| F2 | guest | understand the foot | 1 | Pane overview | Pane overview (refined) | foot | each foot row reads as plain words; the station button is `data-action="open-station"` |
| F3 | guest | tell accounts apart on spend | 1 | station spend page | spend (refined) | account name | an unnamed account reads `週四 12:00 重置的帳號`, not `12:00 帳號` |

scale: refine — blocks inside existing screens; no screen added or removed.

| field | typical | extreme | 0 / 1 / many |
|---|---|---|---|
| TODO count per state | 8 / 10 / 7 / 31 | 1,422 (wraps to a second row at 232px) | 0 entries: block not drawn; 1 state; 4 states |
| model + effort | opus 5.5 · 思考 medium | a long model name, cut at the end, full text in the hover title | — |
| account name | 週四 12:00 重置的帳號 | a user-given name (kept as is) | unknown account: 未知帳號 |

## 1. Pane TODO block

- `hooks/pane.ts` reads TODO entries whether or not the station is up; `hooks/pane-status.ts` draws the todo block whenever there is an entry.
- With the station up each state's count is a button opening the station's TODO group; with it off the counts are plain text plus one dim line saying the station opens them.

## 2. Pane foot

- The foot rows read: `模型 opus 5.5 · 思考 medium` with `遠端控制 ✓ 已連線`; `這個對話 5642cb2d` with `fankeel 版本 0.239.0`; `輸入 /fankeel-panel 關掉這個面板`; `[開監控站，看所有對話] [介面改成英文]`, or with no station `監控站沒開，輸入 /fankeel 就會開`.
- The English strings in `hooks/pane-lang.ts` change to match.

## 3. Spend account name

- `station-ui/src/lib/spend.ts:75` names an unnamed account `週<wd> <hm> 重置的帳號`, from the same `WD[a.wd]` the `reset` field already uses.

## Approach

Pane 以 SVG 視覺為主：TODO 與花費都畫成會依序轉出來的圓環（畫法同 `gateSvg` 的圈），六個分頁的 mockup 換成這個 session 的真實資料，token 條照 `pane-bar.ts` 的配色依數值上色，底部沿用 `footSvg` 只加短標籤；花費頁沒取名的帳號改叫「週四 12:00 重置的帳號」。前兩版留在 mockup.v1-text.html（文字列，被退回）與 mockup.v2-bar.html（分段長條）。

| file | change | dispatch |
|---|---|---|
| hooks/pane.ts | :826 不再以 `station` 為條件讀 `todosOf` | implementer, sonnet |
| hooks/pane-svg.ts | 新增 `todoSvg`（分狀態圓環 + 圖例，station 開時可按）；`spendSvg` 改成分類圓環 + 圖例；兩者加 800ms 依序掃出、`prefers-reduced-motion` 時直接畫好；`footSvg` 加 模型／思考／遠端／監控站／EN 標籤、兩列高、未連線空心圈 | implementer, opus — 動畫與圓環幾何要對準 mockup |
| hooks/pane-svg.ts、hooks/pane-agents.ts | 總覽的 Agents／Shell 兩格改回 v2 方框（圖示、數字、分狀態長條）；Agents 分頁 17 個全部展開、三個可收合的折疊（在跑／完成／Workflow 步驟）；花費圓環點一段時下方列出那一類的 agent，各自 $ 與占比、由大到小，再點或 Esc 收起 | implementer, opus — 互動與 hit 區要對準 mockup |
| hooks/pane-status.ts | :775 `todoBlock` 一律產生（終端機文字版加「條」）；0 條畫空圓環 | implementer, sonnet |
| hooks/pane-lang.ts | 新標籤與 `<title>` 說明的中英字串 | 同上 |
| station-ui/src/lib/spend.ts | :75 `name`／`fallback` 改成 `週${WD[a.wd]} ${a.hm} 重置的帳號` | implementer, sonnet |

build 時一併處理上一輪 render review 的 polish：focus 框、232px 時保住 EN 字樣。按鈕維持 28px。

proves it done: (1) `paneParts` 以 `station: null` 與四種狀態的 `todos` 呼叫，現在沒有 `todo` part，改後有，且 svg 含四段弧與 `56 條`；(2) `spendSvg` 對三類花費輸出三段弧，各段長度比與金額比一致；(3) `accountsOf` 對 `{hm:'12:00', wd:4}` 改後回 `週四 12:00 重置的帳號`；(4) 232px 長模型名時 `footSvg` 仍含 5 格 effort 與 `EN`。
against the map: docs/02-architecture/users.md `## Frame` 的 foot 與 spend 描述要跟著改；docs/90-agent/judgements/2026-10-16-pane-station-link.md 沒有衝突。
unverified: Claude Desktop 的 Pane 能不能跑 SVG 的 CSS／SMIL 動畫還沒實測——不能的話改成靜態圓環；這一版 mockup 沒有再跑 render review，留到 verify。
spec: .fankeel/build/2026-11-18-pane-foot-todo/mockup.html

另外 20 條直接做的 TODO（survey.md 的 do now）不畫畫面，交給 plan 拆工作。

```json gate
{
  "plain": {
    "done": "我照你的意見把 TODO 和花費畫成會轉出來的圓環，六個分頁換成這個 session 的真實資料，token 條照現在的規則上色。",
    "result": "ctx 267k/1M 是淺綠、7d 88% 是黃綠，花費已知 $18.11 分三類；5h 讀不到所以畫成空的。",
    "decide": "你要決定這份圓環版 mockup 能不能照著做，然後進 plan 和另外 20 條一起排。",
    "risk": "Desktop 的 Pane 能不能播 SVG 動畫還沒實測，不能就改成靜態圓環；這一版沒有再跑 render review。"
  },
  "questions": [
    {
      "header": "Design→Plan",
      "question": "Design -> Plan | fankeel : TODO 全表盤點，照這份圓環版加互動的 mockup 做嗎？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Plan (Recommended)", "description": "核准圓環版 mockup.html：圓環加動畫、token 條照現有配色、兩格方框、agent 全展開、花費點選明細、帳號名改寫；plan 和另外 20 條一起拆。" },
        { "label": "Stay in Design", "description": "圓環版還要改：在頁面上點選某一塊送出修改，或直接說哪裡不對，改完再問一次。" },
        { "label": "暫停", "description": "mockup 和 design.md 先存著，什麼都不做；之後回來從 design 的 gate 接著走。" }
      ]
    }
  ]
}
```
