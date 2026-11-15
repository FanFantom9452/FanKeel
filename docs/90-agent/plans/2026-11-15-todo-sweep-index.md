---
status: design-intent
last_verified: 2026-11-15
---

# TODO 全表盤點 11-15 — plan 索引

**Spec:** [../../../.fankeel/build/task-20261115T061851/design.md](../../../.fankeel/build/task-20261115T061851/design.md)
**Planned at:** 419faee58

這一輪有十一條，超過一份 plan 的三個 task 上限，所以照 fankeel-plan 的拆組規則切成四組，每組是一份一般 plan，`ledger.js --plan <組檔>` 原樣可用。Pane 的樣子照使用者在 design gate 挑定的 mockup A（`.fankeel/build/2026-11-15-pane-states/mockup-a.html`），並修三張共同的審查問題（`.fankeel/build/task-20261115T061851/mockup-review.md`）。

使用者在 plan 期間另加一條規則：「CLI 互動上完全相同就好」。終端機的 Pane（`statusRows` 的文字列、終端 Button 與快捷鍵，`hooks/pane.ts` 約 :1058 的 `piece`）保留文字樣子，但這輪在 Desktop 新增或改變的每個互動，只要終端機承載得了，就要有對應：Open station 按下後的「開啟中…」（最多 5 秒）、空 tab 的空狀態文字、按完之後讀得出的選中狀態、同一批字串改名（前景 agent、主對話、Workflow）。只屬於畫面的項目（圓盤、hover 底色、邊框對比、掃描線停住）只在 Desktop，因為終端機沒有 hover 也不畫 Svg。B 組的 plan 要列出哪些 Desktop 行為在終端機沒有對應，以及原因（例如終端機的 `StatusInput.tab` 是 `undefined`，`hooks/pane.ts:1053`，所以沒有 tab 列可跳）。

## 共用介面

| 名字 | 產出組 | 使用組 | 精確形狀 |
|---|---|---|---|
| `Mark`（`hooks/pane-svg.ts`） | A | B | `export type Mark = { hover: { id: string; at: number } \| null; down: { id: string; at: number } \| null }`；`id` 是 hit 層的 id（`'tabs'`、`'cards'`、`'foot'`、`` `fold-${fold}` ``），`at` 是該層 `hits` 陣列的索引 |
| `paneParts`（`hooks/pane-svg.ts`） | A | B | `paneParts(input: StatusInput, rows: Row[], more: { client?: boolean; spend?: SpendCats \| null; mark?: Mark } = {}): Part[]`；`more.mark` 缺省時畫法與現在相同 |
| `tabsSvg`（`hooks/pane-svg.ts`） | A | B | `tabsSvg(active: Tab, cols: number, lang?: Lang, mark?: Mark): { source: string; alt: string; rows: number; hits: Hit[] }` |
| `StatusInput.opening?: boolean`（`hooks/pane-status.ts`） | A | B | `opening?: boolean`；為 true 時 `statusRows` 的 station 段文字是 `say(lang, 'foot.opening')`（中文 `開啟中…`、英文 `Opening…`），`paneParts` 的 foot 也畫這個字；終端與 Desktop 共用這一個欄位 |
| `tests/pane-svg.test.js` | A | B | B 只讀不改：`:706` 的 `press` 送 `ui.message` 時不帶 `element`，所以 B 的 `e.element` 檢查要讓沒有 `element` 的事件照舊通過 |
| `say(lang, 'foot.opening')`（`hooks/pane-lang.ts`） | A | B | 新鍵；zh `開啟中…`，en `Opening…` |

## 組別

| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |
|---|---|---|---|---|---|---|
| A Pane 畫法 | [2026-11-15-todo-sweep-a-pane-draw.md](2026-11-15-todo-sweep-a-pane-draw.md) | §1 第 1、2、4、5 條 | `hooks/pane-svg.ts`, `hooks/pane-lang.ts`, `hooks/pane-status.ts`, `tests/pane-svg.test.js`, `tests/pane-lang.test.js`, `tests/pane-status.test.js`, `docs/90-agent/todo/pane-22.md`, `docs/90-agent/todo/pane-23.md`, `docs/90-agent/todo/pane-24.md` | 450 | `Mark`, `paneParts`, `tabsSvg`, `StatusInput.opening`, `foot.opening` | none |
| B Pane 互動 | [2026-11-15-todo-sweep-b-pane-input.md](2026-11-15-todo-sweep-b-pane-input.md) | §1 第 1、3 條，使用者的終端對等規則 | `hooks/pane-tabs.ts`, `hooks/pane.ts`, `tests/pane.test.js`, `docs/90-agent/todo/pane-21.md` | 350 | none | A |
| C 測試與被拒紀錄 | [2026-11-15-todo-sweep-c-suite-reject.md](2026-11-15-todo-sweep-c-suite-reject.md) | §1 第 6 條（flaky-8、retro-2） | `scripts/suite.js`, `tests/suite-stall.test.js`, `agents/fankeel-retro.md`, `agents/fankeel-slimmer.md`, `skills/fankeel-land/SKILL.md`, `skills/fankeel-init/SKILL.md`, `skills/fankeel-retro-all/SKILL.md`, `scripts/rejected.js`, `tests/rejected.test.js`, `docs/90-agent/todo/flaky-8.md`, `docs/90-agent/todo/retro-2.md` | 400 | none | none |
| D 報告與判決 | [2026-11-15-todo-sweep-d-reports.md](2026-11-15-todo-sweep-d-reports.md) | §1 第 6 條（foreign-2、design-16） | `docs/90-agent/reports/2026-11-15-trovara-branches.md`, `docs/90-agent/judgements/2026-11-12-design-ux-thinking-weak.md`, `docs/90-agent/judgements/2026-11-12-design-ux-thinking-weak.html`（`scripts/judge.js html` 重產）, `docs/90-agent/todo/`（Trovara 報告用 `todo.js new` 開的新條目；別組點名的條目除外）, `docs/90-agent/todo/foreign-2.md`, `docs/90-agent/todo/design-16.md` | 120 | none | none |

build order: A、C、D 同時開始；B 等 A 完成，因為 B 呼叫 A 產出的 `Mark`、`paneParts` 與 `StatusInput.opening`。

不在任何組的三條，原因如下。station-96（兩個鑽入格沒拍過）不改程式，由 verify 用 Chrome 跑 `.fankeel/render.json:49-50` 那兩格。test-19（整套太慢）與 flaky-8 的「連跑三次整套」是量測，實作者照規定只跑自己的測試，所以三次整套也在 verify 跑，flaky-8 的程式部分在 C 組。v2 剩下的頁與 station 載入慢，使用者在 survey gate 裁定開一條 TODO 全部移植，已建成 `docs/90-agent/todo/station-101.md`，這輪不做頁面。

每個 task 的 Dispatch 下限：這個任務的 class 是 architectural，`dispatchFor`（`lib/profile.js:458-462`）把下限抬到 `opus`、effort `high`，所以每個 task 寫 `implementer, opus, high`，理由寫 class architectural 的下限。
