---
status: design-intent
task: task-20261126T160536
date: 2026-11-27
---

# gate 關卡圖修正 Implementation Plan — index

**Goal:** 關卡停下來時，gate 頁報告上方的白板由程式從任務紀錄畫出（plan 拆解樹、verify／design／ask 流程圖、build／audit 變更分區），而且 index 不撞名、依賴讀得到、組會折行、菱形是短句。
**Spec:** [2026-11-27-gate-diagram-fix-design.md](2026-11-27-gate-diagram-fix-design.md)
**Planned at:** b72c389e0

## 共用介面

| 名字 | 產出組 | 使用組 | 精確形狀 |
|---|---|---|---|
| `parseIndex(text: string) → { groups, shared, buildOrder }` | A | C | lib/planindex.js；每個 `groups[i]` 為 `{ group: string, name: string, plan: string, owns: string[], est: number, dependsOn: string[] }`；`name` 是 `group` 欄整格（`E1 Web Push 程式庫`），`dependsOn` 是 `depends on` 欄以逗號（半形或全形）、`、`、分號或空白切開的組代號、`none`／`—`／空格為 `[]`；`buildOrder: string[][]` 從 `build order:` 行讀出依序批次，沒有該行為 `[]` |
| `flowBoard({ stage, prev, question, short, options }) → string` | D | C | lib/gateflow.js；`stage`、`prev` 為 stage 名（`prev` 可為 `null`），`question`、`short` 為字串（`short` 可為 `undefined`），`options` 為 `{ label: string }[]`；回傳一份 `.board` 文字（chartroom 1），其唯一 view 帶 `"render":"mermaid"` |
| `shortOf(question: string, short?: string) → string` | D | C | lib/gateflow.js；`short` 有值就回它；否則取最後一個「，」之後到結尾「？」之前，沒有「，」取 `|` 之後；結果超過 20 字截成 19 字加「…」 |
| view `"render":"mermaid"` | D | C | lib/board.js 的 `renderBoard(text)` 遇到 root view 帶 `"render":"mermaid"` 時，把該 view 轉成 Mermaid `flowchart TB` 文字，在 Node 以 vm 載入 assets/station/vendor/pele.js 出 SVG；失敗時照一般 view 畫同一份 board |
| `NAME`、`listBoards(dir)` | — | C | lib/board.js 現有匯出，C 讀不改 |
| plan 總覽組節點標籤 | C | B | 兩行：`name` + 換行 + `N 個・先做｜等 X｜最後`（實作改為 N 個・mark，因 detail 讓節點多 44px，原寫法 835px 超過 760）；B 的測資 tests/fixtures/plan-11-groups.board 用同一形狀量 ≤760px，單行標籤約 880px 會超標 |
| `lib/planindex.js` | A | C | A 改寫 `parseIndex`（形狀見第一列），其他匯出不變；C 只 require 讀 |
| `lib/gateflow.js` | D | C | 新檔，匯出 `flowBoard`、`shortOf`（形狀見上） |
| `lib/board.js` | D | B, C | D 加 `"render":"mermaid"` view 與 pele 出圖；`renderBoard`、`renderViews`、`checkBoard`、`listBoards`、`NAME` 簽名不變，另加匯出 `toMermaid`、`pele`；`renderViews` 同樣走 pele；B 只拿它驗測資 |
| `lib/handoff.js` | D | A, C | D 讓 `readGate` 拒絕超過 20 字或空的 `short`；`gateMatches` 比對兩邊時略過 `short`（hooks/gate.js 用它）；`handoffPath`、`readGate`、`gateMatches` 簽名不變；A、C 讀不改 |

## Groups

| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |
|---|---|---|---|---|---|---|
| A plan index 讀得到 | [2026-11-27-gate-diagram-fix-a-index.md](2026-11-27-gate-diagram-fix-a-index.md) | §1, §2 | `lib/planindex.js`, `scripts/ledger.js`, `skills/fankeel-plan/SKILL.md`, `agents/fankeel-planner.md`, `tests/planindex-fields.test.js`, `tests/ledger-index-owner.test.js` | 420 | `parseIndex` | none |
| B 折行與接線 | [2026-11-27-gate-diagram-fix-b-layout.md](2026-11-27-gate-diagram-fix-b-layout.md) | §3 | `lib/chartroom/geometry/layout.js`, `lib/chartroom/geometry/route.js`, `tests/fixtures/plan-11-groups.board`, `tests/chartroom-wrap.test.js` | 360 | none | none |
| C 自動生成關卡圖 | [2026-11-27-gate-diagram-fix-c-gateboard.md](2026-11-27-gate-diagram-fix-c-gateboard.md) | §4 | `lib/gateboard.js`, `hooks/gate-write.js`, `station-ui/src/components/GatePage.tsx`, `assets/station-v2/`, `tests/gateboard.test.js` | 650 | none | A, B, D |
| D 流程圖與短句 | [2026-11-27-gate-diagram-fix-d-flow.md](2026-11-27-gate-diagram-fix-d-flow.md) | §4, §5 | `lib/gateflow.js`, `lib/board.js`, `lib/handoff.js`, `lib/stages.js`, `lib/chartroom/README.md`, `docs/90-agent/plans/2026-11-25-board-mermaid-design.md`, `tests/gateflow.test.js` | 520 | `flowBoard`, `shortOf`, view `"render":"mermaid"` | none |

build order: A, B, D at once; then C (C 等 A、B、D).

§4 分在兩組：D 寫流程 view 的三條（流程 view 的去向、Mermaid＋pele 出圖、菱形短句），C 寫其餘四條（`gate.board` 產生與觸發、GatePage 選板、plan 關卡圖、build／audit 關卡圖）並呼叫 D 的 `flowBoard` 組出 verify／design／ask 關卡圖。
