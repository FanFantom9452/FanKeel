---
status: design-intent
task: task-20261127T172551
---

# TODO 全表盤點第六輪 — 計畫總表

**Spec:** [../../../.fankeel/build/task-20261127T172551/design.md](../../../.fankeel/build/task-20261127T172551/design.md)
**Planned at:** 6e48f8f3a

這輪做 survey 列為 do now 的條目（.fankeel/build/task-20261127T172551/survey.md:3），加上 survey gate 你選了要做的任務卡兩條與版本句子。設計只涵蓋 Pane 總覽與任務卡兩個畫面（design.md `## 做法`）；其餘各組的規格是各自的 TODO 條目（docs/90-agent/todo/<id>.md），以其「完成條件：」為準。相反九條的待決條目與「離開時改成拒絕後繼續」那條，因為判決已定、實作分到 E 組，所以在 plan 直接收掉。

鄰居 session（落地同類產品先例）正在改 `lib/situation.js`、`tests/situation-precedents.test.js`、`skills/fankeel-design/direction.md`、`docs/01-guide/design.md`：任何一組都不得 Modify 這四個檔。

## 共用介面

| 名字 | 產出組 | 使用組 | 精確形狀 |
|---|---|---|---|
| `lib/taskcard.js` 的 `blocks` | B | L | `card.blocks: Array<{ name: string, kind: '+'\|'~'\|'-', files: string[], add: number, del: number, evidence: 'verified'\|'partial'\|'none', why: string }>`；沒有 .board 時依頂層目錄分塊 |
| `docs/90-agent/reference/design-sources.md` | C | D | 一張表 `\| 來源 \| 本機路徑 \| 條數 \| 讀了沒 \| 寫進哪裡 \|`，每列一個設計來源（含 designmotionhq），每條規則帶 `[來源]` 標籤 |
| `skills/registry.json` | D | E | `node scripts/stage-registry.js` 重產後的檔；E 改技能文字後再跑同一指令 |
| station v3 bundle `assets/station-v3/app.js`、`app.css` | G | — | `npm --prefix station-ui run build` 的產物（vite 主 bundle 之後 v3Bundle() 寫進 assets/station-v3/）；B 只改 `station-ui/src/v3/task/` 原始碼，不重建 bundle |
| `docs/90-agent/reference/ui-guide.md` | D | E | D 加 :276 的 FAQ 註記後，E 只讀它的元件與場景段落取文字 |
| `.fankeel/render.json` | A | G | A 加或改 pane 頁的 states；G 只讀頁面清單來重拍 |
| `scripts/ledger.js` | K | G | K 加元件 lint；G 只呼叫 `ledger.js --plan <f> show`，輸出格式不變 |
| `station-ui/src/v3/types.ts` 的 `Card` | L | B | B 只讀現有 `Card`，`blocks` 用 cast 讀；L 在 B 之後把 `blocks?: Block[]` 加進 `Card`，並在 `lib/station-v3-card.js` 的 `cardOf` 接上 B 的 `blocksFor` |
| `station-ui/src/v3/task/ChangeMap.tsx` 的 `Block` | B | L | `export type Block = { name: string, kind: '+'|'~'|'-', files: string[], add: number, del: number, evidence: 'verified'|'partial'|'none', why: string }`；L 只 `import type` |
| `skills/fankeel-design/rules/universal.md` | D | C | D 不改 universal.md；C 只讀它的行號當「寫進哪裡」的引用 |
| `lib/station-v3-card.js` 的 `blocks` | L | G | `/station/v3/s/<id>/card` 回應多一個 `blocks` 陣列（形狀同上）；G 重建 bundle 與重拍時只讀 |
| `lib/designtraits.js` 的 `SCENES` | E | K | K 只讀 SCENES 陣列（:16）確認元件詞不是場景詞；不改此檔 |
| `tests/design-rules.test.js` 的 `TAGS` | D | K | 一行 `const TAGS = new Set([...])`，D 加入 designmotionhq 後格式不變；K 用正規式讀 |
| `skills/fankeel-design/design-guide.md` | D | K | K 只讀，不改；D 改完後的版本 |
| `hooks/pane-agents.ts` | J | A | A 只讀它現有的匯出（`agentTree` 等，6e48f8f3a 的形狀）；J 只加 `agentUnsent` 與 `AgentFile.unsent`，不改既有匯出，所以 A 不等 J |
| `hooks/pane.ts`、`hooks/mod.ts` | A | J | A 改完 overview 後，J 只讀它們找 stalled 接線點（:640-670）；接線本身記成 J 的後續 TODO，不改 A 的檔 |

| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |
|---|---|---|---|---|---|---|
| A pane | [2026-11-28-todo-patrol-6-a-pane.md](2026-11-28-todo-patrol-6-a-pane.md) | design.md `## 做法` Pane 列；pane-37、pane-33、mod-2 | `hooks/pane-svg.ts`, `hooks/pane-status.ts`, `hooks/pane.ts`, `hooks/pane-bar.ts`, `hooks/pane-tabs.ts`, `hooks/pane-gate.ts`, `hooks/pane-limits.ts`, `hooks/pane-shell.ts`, `hooks/pane-survey.ts`, `hooks/pane-lang.ts`, `hooks/mod.ts`, `tests/pane-v3-overview.test.js`, `tests/pane-svg.test.js`, `tests/pane-svg-fit.test.js`, `tests/pane-todo-svg.test.js`, `tests/pane-todo.test.js`, `.fankeel/render.json`, `docs/01-guide/development.md` | 600 | none | none |
| B card | [2026-11-28-todo-patrol-6-b-card.md](2026-11-28-todo-patrol-6-b-card.md) | design.md `## 做法` 任務卡列；card-1、land-23 | `lib/taskcard.js`, `tests/taskcard.test.js`, `tests/taskcard-worktree.test.js`, `station-ui/src/v3/task/` | 700 | `lib/taskcard.js` 的 `blocks` | none |
| C design-sources | [2026-11-28-todo-patrol-6-c-design-sources.md](2026-11-28-todo-patrol-6-c-design-sources.md) | design-23、design-34、design-29 | `docs/90-agent/reference/design-sources.md`, `docs/90-agent/reference/design-sources/`, `tests/design-sources.test.js`, `tests/design-sources-fill.test.js` | 500 | `docs/90-agent/reference/design-sources.md` | none |
| D design-rules | [2026-11-28-todo-patrol-6-d-design-rules.md](2026-11-28-todo-patrol-6-d-design-rules.md) | design-27、design-35；design.md `## 做法` mockup.md 列 | `skills/fankeel-design/rules/`, `skills/fankeel-design/mockup.md`, `skills/fankeel-design/design-guide.md`, `skills/registry.json`, `tests/design-rules-contrary.test.js`, `tests/design-rules.test.js`, `docs/90-agent/reference/ui-guide.md`, `docs/90-agent/reference/design-sources/designmotionhq-precise.md` | 400 | `skills/registry.json` | C |
| E design-cards | [2026-11-28-todo-patrol-6-e-design-cards.md](2026-11-28-todo-patrol-6-e-design-cards.md) | design-24、design-22 | `skills/fankeel-design/scenes/`, `lib/designtraits.js`, `tests/scenes-cards.test.js`, `tests/designtraits.test.js`, `tests/design-traits-nature.test.js` | 500 | none | D |
| F away | [2026-11-28-todo-patrol-6-f-away.md](2026-11-28-todo-patrol-6-f-away.md) | away-16（含 away-15 的判決 D）、away-17 | `.claude-plugin/plugin.json`, `hooks/away-deny.js`, `tests/away-deny.test.js`, `docs/90-agent/reference/away-stops.md`, `docs/90-agent/records/2026-11-28-build-verify-loops.md` | 400 | none | none |
| G station | [2026-11-28-todo-patrol-6-g-station.md](2026-11-28-todo-patrol-6-g-station.md) | station-118、station-ui-27、station-ui-12、station-ui-24 | `scripts/station.js`, `station-ui/src/v3/Shell.tsx`, `station-ui/src/v3/now/`, `assets/station-v3/`, `tests/station-v3-reload.test.js`, `docs/90-agent/todo/station-118.md`, `docs/90-agent/todo/station-ui-12.md`, `docs/90-agent/todo/station-ui-24.md`, `docs/90-agent/todo/station-ui-27.md` | 300 | station v3 bundle | A, B, L |
| H suite | [2026-11-28-todo-patrol-6-h-suite.md](2026-11-28-todo-patrol-6-h-suite.md) | suite-11、suite-12 | `scripts/suite.js`, `tests/suite-baseline.test.js`, `tests/suite-not-run-base.test.js`, `docs/90-agent/records/2026-11-28-land-test-gaps.md` | 400 | none | none |
| I start | [2026-11-28-todo-patrol-6-i-start.md](2026-11-28-todo-patrol-6-i-start.md) | start-1、task-6、init-5 | `scripts/task.js`, `lib/live.js`, `tests/task-todo-holders.test.js`, `lib/onboard.js`, `scripts/onboard.js`, `tests/onboard.test.js`, `agents/fankeel-init-scout.md`, `skills/fankeel-init/SKILL.md` | 500 | none | none |
| J await | [2026-11-28-todo-patrol-6-j-await.md](2026-11-28-todo-patrol-6-j-await.md) | await-30、hooks-4 | `scripts/await.js`, `tests/await-stalled.test.js`, `hooks/pane-agents.ts`, `tests/pane-agents.test.js`, `hooks/agent-end.js`, `hooks/stop.js`, `hooks/title.js`, `docs/90-agent/reference/registry.md`, `docs/90-agent/reference/subagents.md` | 500 | none | A |
| K components | [2026-11-28-todo-patrol-6-k-components.md](2026-11-28-todo-patrol-6-k-components.md) | design-36 | `docs/90-agent/reference/components/`, `tests/brief-components.test.js`, `scripts/ledger.js`, `lib/plantasks.js`, `agents/fankeel-planner.md` | 600 | none | E |
| L card-wire | [2026-11-28-todo-patrol-6-l-card-wire.md](2026-11-28-todo-patrol-6-l-card-wire.md) | design.md `## 做法` 任務卡列（把 `blocks` 接進工作站 v3 卡片端點） | `lib/station-v3-card.js`, `station-ui/src/v3/types.ts`, `tests/station-v3-card.test.js` | 150 | `lib/station-v3-card.js` 的 `blocks` | B |

build order: A, B, C, F, H, I 同時；D 等 C；E 等 D；G 等 A、B、L；L 等 B；J 等 A；K 等 E
