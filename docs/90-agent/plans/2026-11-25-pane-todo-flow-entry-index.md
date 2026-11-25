---
status: design-intent
task: task-20261125T080438
---

# Pane TODO 分頁＋流程表入口綁頁名 Implementation Plan — index

**Spec:** ../records/task-20261125T080438/design-2.md

**Planned at:** 16f9c2c97

Spec sections, numbered for this index (design-2.md `## Approach` and its file table):
- §1 survey 報告與 TODO 檔的讀法：最新 `survey-<n>.md` 的 `- do now：`、TODO 列 `- <id> <標題> — <證據> — <結論>`（格式同 station-ui/src/components/GatePage.tsx:224-270）、結論句、`class:`、`route:`、`reads:`（最多 8）、`not found:`／`unknown:`／`skipped:`；`docs/90-agent/todo/<id>.md` 的 frontmatter（title、description、state、label、group）與內文、`完成條件：` 行。
- §2 Pane 的 TODO 分頁：TABS 的 'notes' 換成 'todo'；清單（do now 為最大塊，每條 id、標題、理由，可按）、其他分組計數（可按列出）、一行結論 · class → 下一站、讀檔折疊；按一條換成全文檢視，「‹ 回到 TODO 清單」或 Esc 返回原處；沒有報告時「survey 讀取中…」；notes 搬到 tasks 分頁最下方；`.fankeel/render.json` 登記 `pane-todo` 頁（流程表入口 `new:pane-todo`）。mockup：.fankeel/build/2026-11-25-pane-survey/mockup.html。
- §3 plan lint 的流程表入口：`entry screen` 必須以反引號包住的 render.json `pages[].name` 或 `new:<name>` 開頭；`new:<name>` 要有一個 plan task 的 `Modify:` 是 `.fankeel/render.json`；專案沒有 `.fankeel/render.json` 時不查。

## 共用介面

| 名字 | 產出組 | 使用組 | 精確形狀 |
|---|---|---|---|
| `hooks/pane-survey.ts` `surveyName` | A1 | A2 | `surveyName(names: string[]): string \| null` — 目錄檔名裡 `survey.md` 或 `survey-<n>.md` 取 n 最大者（`survey.md` 算 1），沒有回 null |
| `hooks/pane-survey.ts` `parseSurvey` | A1 | A2 | `parseSurvey(text: string): Survey`，`type Survey = { picks: SurveyTodo[]; groups: { name: string; rows: SurveyTodo[] }[]; conclusion: string; cls: string; next: string; reads: { path: string; why: string }[]; counts: { notFound: number; unknown: number; skipped: number } }`，`type SurveyTodo = { id: string \| null; title: string; why: string; verdict: 'now' \| 'ask' \| 'wait' \| 'keep' \| 'other' }`；`cls` 是 `class:` 行第一個字，`next` 是 `route:` 行（`unchanged` 時為 route 上 survey 的下一站，由呼叫端給，parseSurvey 回 `''`） |
| `hooks/pane-survey.ts` `parseTodoEntry` | A1 | A2 | `parseTodoEntry(id: string, text: string): TodoEntry`，`type TodoEntry = { id: string; title: string; description: string; state: string; label: string; group: string; done: string; body: string[] }`；`done` 是內文 `完成條件：` 之後那段，沒有為 `''`；`body` 是去掉 frontmatter 的行 |
| `hooks/pane.ts` | A2 | A1 | A1 只讀 :811-816 `field` 與 :846 標題空白用 id 的慣例，照抄進 parseTodoEntry；A1 先於 A2 建，讀到的是改動前的檔 |
| `tests/pane-survey.test.js` | A1 | A2 | A1 的 survey fixture 與 parseSurvey 斷言；A2 Task 3 的 `REPORT` 照它的文法，不一致時以它為準 |

| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |
|---|---|---|---|---|---|---|
| A1 survey 讀法 | [2026-11-25-pane-todo-flow-entry-a1-survey.md](2026-11-25-pane-todo-flow-entry-a1-survey.md) | §1 | `hooks/pane-survey.ts`, `tests/pane-survey.test.js` | 260 | `hooks/pane-survey.ts` | none |
| A2 TODO 分頁 | [2026-11-25-pane-todo-flow-entry-a2-tab.md](2026-11-25-pane-todo-flow-entry-a2-tab.md) | §2 | `hooks/pane-status.ts`, `hooks/pane-svg.ts`, `hooks/pane.ts`, `hooks/pane-lang.ts`, `tests/pane-todo.test.js`, `tests/pane-todo-svg.test.js`, `tests/pane-todo-press.test.js`, `tests/pane-status.test.js`, `tests/pane-svg.test.js`, `.fankeel/render.json` | 760 | none | A1 |
| B 流程表入口 | [2026-11-25-pane-todo-flow-entry-b-entry.md](2026-11-25-pane-todo-flow-entry-b-entry.md) | §3 | `lib/plantasks.js`, `tests/plantasks-flow-budget.test.js` | 160 | none | none |

build order: A1 與 B 同時；A2 等 A1。
