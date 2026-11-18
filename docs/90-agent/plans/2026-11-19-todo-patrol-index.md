---
status: design-intent
---

# TODO 全表盤點 Implementation Plan — index

**Goal:** 把 survey 列為 do now 的 14 條 TODO 做完：等子喚醒改由主控派出並等齊，其餘 13 條 station-ui、文件、測試與寫法設定的小改。
**Spec:** [../records/task-20261118T155556/design.md](../records/task-20261118T155556/design.md)
**Survey:** [../records/task-20261118T155556/survey.md](../records/task-20261118T155556/survey.md) — 每條 do now 的現況與行號；使用者的選擇在同目錄的 survey-answer.md（額度色調照桌面 20/50；報告寫法挑乙）。
**Planned at:** 13ff4537a

## 共用介面

| 名字 | 產出組 | 使用組 | 精確形狀 |
|---|---|---|---|
| `station-ui/src/lib/format.ts` `dur` | B1 | B2, E | `export function dur(t: number): string` — 照搬 `station-ui/src/lib/live.ts:32` 現有的寫法與輸出（「不到 1 分」「N 分」「N 時 M 分」「N 天 M 時」），live.ts 改從這裡 import |
| `station-ui/src/lib/format.ts` `median` | B1 | B2, E | `export function median(xs: number[]): number \| null` — 照搬 `station-ui/src/lib/sessions.ts:149`，空陣列回 `null` |
| `station-ui/src/lib/format.ts` `toneOf` | B1 | B2 | `export function toneOf(left: number \| null): 'ok' \| 'warn' \| 'bad' \| undefined` — 桌面門檻（使用者選的）：`null` → `undefined`，`< 20` → `'bad'`，`< 50` → `'warn'`，其餘 `'ok'`；照搬 `station-ui/src/components/Now.tsx:41` |
| `fanout.js write --agents` | A | A | 指令 `node scripts/fanout.js write --agents --session <id> --stage <stage> --items <file\|->`，把 items 原樣寫成 `<task dir>/fanout-<stage>-<n>.json`，印一行 `fanout: <posix path>`；items 形狀同 `--inflight` 模式：`[{ label, prompt, agentType, model }]` |
| `fanoutOf(report)` | A | A | `lib/handoff.js` 匯出 `fanoutOf(file: string): string \| null`，讀報告最後一行 `fanout: <path>`，與 `workflowOf` 同一種解析 |
| `station-ui/src/components/Mobile.tsx`（讀） | B2 | B1 | B1 只讀它找出 `dur`／`toneOf` 的呼叫端，讀的是 B2 動手前的版本；B1 先跑，所以沒有競爭 |
| `station-ui/src/components/Docs.tsx`（讀） | D | C | C 只讀 :194 `useWeekly(weeklyUntil(route))` 當 WeeklyPane 的接法；C 先跑，D 之後才改 Docs.tsx |
| `station-ui/src/components/Weekly.css`（讀） | D | C | C 只讀 :3 `.sd-wk`，確認拿掉 `Weekly` 後它變死 class，交給 D 的 css-dead 處理 |
| `station-ui/src/components/Weekly.tsx`（讀） | C | D | D 讀 C 改過的版本：`Weekly` 已刪，`WeeklyPane`、`rangeText`、`useWeekly`、`weeklyHref`、`weeklyUntil` 不變；D 排在 C 之後 |
| `station-ui/src/components/List.tsx`（讀） | C | F | F 讀 C 改過的版本，替 station.md 的引用找現在的行號；F 排在最後 |
| `station-ui/src/components/Session.tsx`（讀） | B2 | F | F 讀 B2 改過的版本，替 station.md 的引用找現在的行號；F 排在最後 |
| `station-ui/src/components/Now.tsx`（讀） | B2 | F | F 讀 B2 改過的版本，替 station.md 的引用找現在的行號；F 排在最後 |
| `station-ui/src/lib/sessions.ts`（讀） | B1 | F | F 讀 B1 改過的版本（`costOf` 等引用的新行號）；F 排在最後 |

## Groups

| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |
|---|---|---|---|---|---|---|
| A 等子喚醒 | [2026-11-19-todo-patrol-a-fanout.md](2026-11-19-todo-patrol-a-fanout.md) | design.md 的 file table 全部；TODO：stage 等子｜逐個喚醒無檢查 | `scripts/fanout.js`, `lib/handoff.js`, `scripts/await.js`, `agents/fankeel-brain.md`, `lib/children.js`, `tests/await-agents-fanout.test.js`, `tests/fanout-agents.test.js` | 350 | `fanout.js write --agents`, `fanoutOf(report)` | none |
| B1 共用 helper | [2026-11-19-todo-patrol-b1-format.md](2026-11-19-todo-patrol-b1-format.md) | TODO：時長 helper｜四處各寫一份（lib 那半）；station 死程式碼｜重做後沒清（live.ts 那半） | `station-ui/src/lib/format.ts`, `station-ui/src/lib/format.test.ts`, `station-ui/src/lib/live.ts`, `station-ui/src/lib/live.test.ts`, `station-ui/src/lib/sessions.ts`, `station-ui/src/lib/sessions.test.ts` | 250 | `dur`, `median`, `toneOf` | none |
| B2 三個頁面 | [2026-11-19-todo-patrol-b2-pages.md](2026-11-19-todo-patrol-b2-pages.md) | TODO：額度色調｜手機桌面門檻不同；停止鈕｜英文 reason 原樣顯示；時長 helper（Now、Session、Mobile 那半） | `station-ui/src/components/Now.tsx`, `station-ui/src/components/Now.test.tsx`, `station-ui/src/components/Mobile.tsx`, `station-ui/src/components/Mobile.test.tsx`, `station-ui/src/components/Session.tsx`, `station-ui/src/components/Session.test.tsx` | 300 | none | B1 |
| C 死程式碼 | [2026-11-19-todo-patrol-c-dead.md](2026-11-19-todo-patrol-c-dead.md) | TODO：`render-main.tsx`｜import 壞；station 死程式碼｜重做後沒清（live.ts 以外） | `station-ui/src/render-main.tsx`, `station-ui/vite.render.config.ts`, `station-ui/src/lib/model.js`, `station-ui/src/lib/route.ts`, `station-ui/src/lib/route.test.ts`, `station-ui/src/components/Weekly.tsx`, `station-ui/src/components/Weekly.test.tsx`, `station-ui/src/components/List.tsx`, `station-ui/src/components/List.test.tsx`, `tests/station-v2-model.test.js` | 300 | none | B1 |
| D UI 小修 | [2026-11-19-todo-patrol-d-ui.md](2026-11-19-todo-patrol-d-ui.md) | TODO：按鈕搜尋框｜點擊區焦點環缺；`Spend.tsx`｜連結缺 title；UI 樣式｜13 個死 class | `station-ui/src/components/ui/`, `station-ui/src/components/Docs.tsx`, `station-ui/src/components/Docs.css`, `station-ui/src/components/Docs.test.tsx`, `station-ui/src/components/Spend.tsx`, `station-ui/src/components/Spend.test.tsx`, `station-ui/src/components/Settings.css`, `station-ui/src/components/Weekly.css`, `station-ui/src/index.css` | 250 | none | C |
| E 專案頁 | [2026-11-19-todo-patrol-e-projects.md](2026-11-19-todo-patrol-e-projects.md) | TODO：專案頁 chip｜Blocked 夾雜；時長 helper（Projects 那半） | `station-ui/src/components/Projects.tsx`, `station-ui/src/components/Projects.test.tsx` | 150 | none | B1 |
| G 手機重判 | [2026-11-19-todo-patrol-g-mobile-review.md](2026-11-19-todo-patrol-g-mobile-review.md) | TODO：Mobile 審查｜等重判 | `station-ui/src/components/Mobile.css`, `docs/90-agent/records/task-20261118T155556/render-mobile.md`, `assets/station-v2/app.js`, `assets/station-v2/app.css` | 120 | none | B2, C, D, E |
| F 文件、測試、寫法 | [2026-11-19-todo-patrol-f-docs.md](2026-11-19-todo-patrol-f-docs.md) | TODO：station 文件｜引用行號過期；測試｜兩條 @slow 偶發紅；報告寫法｜白話版待並排比較 | `docs/90-agent/reference/station.md`, `tests/render-max.test.js`, `tests/fixture-start.test.js`, `docs/01-guide/troubleshooting.md`, `.fankeel/prose.md`, `.fankeel/profile.json`, `docs/90-agent/judgements/` | 250 | none | A, B2, C, D, E, G |

build order: A、B1 同時開始；B1 完成後 B2、C、E 同時；C 完成後 D；B2、C、D、E 都完成後 G（G 重 build 並提交 `assets/station-v2/`，所以排在所有 station-ui 原始碼改動之後）；其餘全部完成後 F（station.md 的行號要等所有 station-ui 改動落地才準）。

Not in this round: 手機 /m 分頁｜間距只有 4px 與 Docs 搜尋列｜專案名被截 —— 使用者在 survey 決定留給 station 版面重新設計的任務；G 重判時遇到 4px 間距那一項，記成駁回並指向那個任務，不在這裡修。
