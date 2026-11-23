---
status: design-intent
task: task-20261123T160542
---

# 換手對回上游 — Index

**Spec:** [2026-11-24-handoff-upstream-design.md](2026-11-24-handoff-upstream-design.md)
**Planned at:** 3694bbd92

上游原文：TODO「換手｜細節一層層流失」（`docs/90-agent/todo/handoff-5.md`，第 8 行是使用者原話，第 17-23 行是要查清楚的四點與完成條件）。design 的 gate 你選了 Go to Plan；design 中途你選了四個換手點都補：判決→TODO、TODO→survey、design 對上游、verify 對判決（`.fankeel/build/task-20261123T160542/design.md`）。每位 planner 在寫 Coverage 之前，都要整份讀 spec 和 handoff-5。

## 共用介面

| 名字 | 產出組 | 使用組 | 精確形狀 |
|---|---|---|---|
| `lib/upstream.js` `sources` | A | C | `sources(root, todoIds) → { index: [{ id, file }], judgements: [{ file, number }], words: [{ file, from, to }] }`；`file` 是相對 `root` 的 posix 路徑；`index` 是 TODO 檔，`judgements` 是 TODO 正文用 markdown 連結指到 `judgements/*.md` 的每份判決（`number` 取判決 H1 `# <n> — …` 的 n，沒有就 null），`words` 是 TODO 正文「使用者原話」小節的行號範圍；沒有 TODO 時三個陣列都是空的 |
| `lib/upstream.js` `negations` | A | B | `negations(upstream, productText) → [{ file, line, keyword }]`；`upstream` 是 `[{ file, text, number }]`；回傳的每筆是產出沒寫到的否定句（spec §2 的規則） |
| `lib/upstream.js` `tally` | A | — | `tally(replyText, upstream) → { missing, changed, badCite: [<原行>] }`；`upstream` 是 `[{ file, text }]` |
| `scripts/upstream.js sources` | A | C, D | `node scripts/upstream.js sources (--todo <id>... \| --session <id>) [--root <dir>]`；每份判決印 `judgement <path> <n>`、每段原話印 `words <path>:<from>-<to>`、每個 TODO 印 `index <path>`；都沒有時印 `upstream: none`；exit 0 |
| `scripts/upstream.js negations` | A | B, D | `node scripts/upstream.js negations --upstream <file>[:<from>-<to>]... --product <file>`；每筆印 `MISSING: <path>:<line> 「<keyword>」`，有任何一筆 exit 1；沒有就印 `negations: clean`、exit 0 |
| `scripts/upstream.js brief` | A | D | `node scripts/upstream.js brief --upstream <file>[:<from>-<to>]... --product <file> --out <path>`；寫 reader prompt 到 `<path>`，印 `brief: <path>` |
| `scripts/upstream.js tally` | A | D | `node scripts/upstream.js tally <reply-file> --upstream <file>[:<from>-<to>]...`；先印每筆 `bad cite: <原行>`，最後印 `cold read: <n> MISSING, <m> CHANGED, <k> bad cite`；三者都是 0 才 exit 0 |
| `scripts/todo.js new --from` | B | D | `node scripts/todo.js new ... --from <判決路徑>`（可重複）；有 MISSING 時印每筆 `MISSING:` 行、刪掉剛寫的檔、exit 1，和 `checkFile` 拒收同一條路 |
| survey 報告的上游檢查 | C | D | 離開 survey 時，`sources` 有判決而 survey 報告 `reads:` 下沒有某份判決的路徑，印 `fankeel — survey not left: reads: misses <path>` 每份一行，exit 1 |
| design.md 的 `upstream:` 行 | C | D | 一行以 `upstream: ` 開頭，含 `cold read: <n> MISSING, <m> CHANGED` 與 ` — <reply 路徑>`；離開 design 時 `sources` 有判決而沒有這行、或 reply 檔不存在，印 `fankeel — design not left: no upstream: line`（或 `upstream: reply <path> not found`），exit 1 |
| verify 報告的上游表 | C | D | 表頭一行 `\| 上游 path:行 \| 證據 \|`；離開 verify 時 `sources` 有判決而報告沒有這個表頭，印 `fankeel — verify not left: no upstream table`，exit 1 |
| `--upstream` 的範圍寫法 | A | D | `<file>:<from>-<to>` 只把該檔第 from 到 to 行當上游（用來傳 `sources` 印的 `words` 範圍，不必整份傳 TODO）；`tally` 檢查引用時，範圍外的行號也算 `bad cite` |
| `skills/fankeel-ask/SKILL.md` | D | E | D 組改完後的檔；E 只讀它的位元組數（`fs.statSync(...).size`），不改內容 |
| `skills/fankeel-design/SKILL.md` | D | E | D 組改完後的檔；E 只讀它的位元組數（`fs.statSync(...).size`），不改內容 |
| `skills/fankeel-verify/SKILL.md` | D | E | D 組改完後的檔；E 只讀它的位元組數（`fs.statSync(...).size`），不改內容 |
| `tests/skill-size.test.js` | E | D | D 組只跑它、讀 `CAPS` 的舊上限，不改；E 組在 D 之後改三個上限 |
| `tests/fixtures/upstream/ask-4-draft.md` | A | — | session 31f404f6 transcript（`C:/Users/user/.claude/projects/F--ymlab-fankeel/31f404f6-1d89-42e4-8f84-33d1d475c46f.jsonl`）第 391 行 Write 的 `input.content`，一字不改，3437 字 |

## Groups

| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |
|---|---|---|---|---|---|---|
| A core | [2026-11-24-handoff-upstream-a-core.md](2026-11-24-handoff-upstream-a-core.md) | §1、§2、§3、§8 的 fixture 與 `tests/upstream.test.js` 兩條 | `lib/upstream.js`, `scripts/upstream.js`, `tests/upstream.test.js`, `tests/fixtures/upstream/` | 400 | `lib/upstream.js`、`scripts/upstream.js` | none |
| B todo-from | [2026-11-24-handoff-upstream-b-todo-from.md](2026-11-24-handoff-upstream-b-todo-from.md) | §4 第一條 | `scripts/todo.js`, `tests/todo-from.test.js` | 120 | `todo.js new --from` | A |
| C stages | [2026-11-24-handoff-upstream-c-stages.md](2026-11-24-handoff-upstream-c-stages.md) | §5、§6 第二條、§7 第三條、§8 的 `tests/task-upstream.test.js` | `lib/render.js`, `scripts/task.js`, `tests/task-upstream.test.js` | 300 | 三站離開時的檢查 | A |
| D skills | [2026-11-24-handoff-upstream-d-skills.md](2026-11-24-handoff-upstream-d-skills.md) | §4 第二、三條、§6 第一條、§7 第一、二條 | `skills/fankeel-ask/SKILL.md`, `skills/fankeel-design/SKILL.md`, `skills/fankeel-verify/SKILL.md`, `agents/fankeel-todo-writer.md` | 120 | none | A |
| E caps | [2026-11-24-handoff-upstream-e-caps.md](2026-11-24-handoff-upstream-e-caps.md) | plan gate 你選的「調高三個上限」 | `tests/skill-size.test.js` | 20 | none | D |

§8 最後一條（verify 時實跑一次冷讀，並和 21／7 並列）是 verify 站的工作，不排 task。land 時把 handoff-5 第 11 行的 16 改成 21，透過 `scripts/todo.js`，不手改。

鄰居 session（ask，`ac20971e`）正在改 `lib/stages.js`、`hooks/gate.js`、`lib/stagegate.js`、`docs/90-agent/reference/enforcement.md`；這份計畫不碰那四個檔。

build order: A first; then B, C and D at once（D 只讀共用介面裡 B、C 的形狀，不讀它們的檔）; E after D.

plan gate（2026-11-24）你選了「Go to Build — 交棒，之後全部走 Recommended」與「調高三個上限 (Recommended)」；上限要等 D 組三份 skill 寫完才量得準，所以拆成 E 組。
