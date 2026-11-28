---
status: design-intent
task: task-20261128T145612
---

# TODO 驗收三段與 script 擋繞過 — Plan index

**Goal:** TODO 條目寫成「要做的／驗收／不算完成」三段，`todo.js new` 與 `done` 用程式實跑與核對，擋住文字遊戲與繞法。
**Spec:** docs/90-agent/plans/2026-11-28-todo-acceptance-design.md

## 共用介面

| 名字 | 產出組 | 使用組 | 精確形狀 |
|---|---|---|---|
| `lib/todolint.js` | A | B, C | 模組，匯出 `sections`、`lint`、`runCheck`、`acceptHash`（下四列） |
| `sections` | A | B, C | `sections(text) → { todo: [{ path, isNew, counts }], accept: [{ kind: 'run'\|'measure'\|'user', raw, argv, op, num, path, quote }], forbid: [{ kind: 'touch'\|'limit'\|'skip', path }] }`，讀 body 裡 `## 要做的`、`## 驗收`、`## 不算完成` 三段 |
| `lint` | A | C | `lint(text, { state, froms: string[], root, plugin }) → string[]`，每條違規一行字，空陣列＝通過；ready 時含「run/measure 現在必須紅」 |
| `runCheck` | A | B | `runCheck(item, { root, plugin }) → { ok: boolean, exit: number\|null, number: number\|null, argv: string[] }`，不經 shell spawn；`count-bytes`／`count-lines`／`count-matches` 在 JS 內算；`ok` 對 run 是 exit 0，對 measure 是數字滿足比較 |
| `acceptHash` | A | B, C | `acceptHash(text) → string`，三個標題與它們底下的 `- ` 項目（換行統一成 LF、去尾空白；其他標題與段落不算）的 sha256 hex，64 字元 |
| frontmatter `accept:` | C | B | 條目 frontmatter 一行 `accept: <64 hex>`，new／rewrite／amend --state ready 通過 lint 後寫入 |
| `lib/todo.js` `add`／`parse` | B | C | `add(root, { …原欄位, accept })` 把 `accept: <hex>` 寫進 frontmatter；`parse(text).accept` 讀回；done 區塊多 `reason`、`measured` 兩鍵 |
| todo-check 的舊格式旗標 | C | B | `node scripts/todo-check.js` 對任何未結條目沒有 `accept:` 報一條 `<id>: open entry has no accept:` 並紅，關掉 B 的舊格式關閉路徑在未結條目上的洞 |
| `close` | B | C | `close(root, id, { sha, commits, session, disposition, reason, transcript }) → { id, file, done }`；任何一項沒過就 throw，`err.message` 每行一條沒過的檢查；`transcript` 是對話紀錄 jsonl 路徑，未給時由 `session` 找 |
| `todo.js rewrite` | C | E | `todo.js rewrite <id> --body <file> --why <一句話> [--from <judgement>]... [--state ready\|decision\|watch\|blocked]`：重跑 `lint`（帶 `--from` 與新 state），通過才寫入 body、新 `accept:`、追加 `驗收改過：<日期> <why>`；成功印 `fankeel todo: rewrote <file>`，失敗 exit 1 逐條印違規 |
| `todo.js lint --all` | C | E | 印 `fankeel todo lint: <n> entries, <m> failing`，之後每條 `<id>: <violation>`；m > 0 時 exit 1 |
| `scripts/todo.js` | C | D | D 只讀 :187 的 `--from` 呼叫點，不改；C 不改那個呼叫的形狀 `negations(upstream, productText)`，所以 D 不必等 C |
| `negations` | D | E | 簽名不變 `negations(upstream, productText) → [{ file, line, keyword }]`；NEGATION 排除 別人／別家／別處／別的，略過使用者原話行與 `>` 引用列，表格列照掃；給了行範圍（`<file>:<from>-<to>`）的上游照整段掃；兩份回歸判決量到剩 8 與 10 條，E 照這些逐條回應 |

| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |
|---|---|---|---|---|---|---|
| A lint | [2026-11-28-todo-acceptance-a-lint.md](2026-11-28-todo-acceptance-a-lint.md) | §1, §2 | `lib/todolint.js`, `tests/todolint.test.js` | 500 | `sections`, `lint`, `runCheck`, `acceptHash` | none |
| B done | [2026-11-28-todo-acceptance-b-done.md](2026-11-28-todo-acceptance-b-done.md) | §4 | `lib/todo.js`, `tests/todo-done-verify.test.js` | 550 | `close` | A |
| C cli | [2026-11-28-todo-acceptance-c-cli.md](2026-11-28-todo-acceptance-c-cli.md) | §3, §1 末條, §4 末條 | `scripts/todo.js`, `scripts/todo-check.js`, `scripts/record.js`, `tests/todo-rewrite.test.js`, `tests/todo-from.test.js`, `tests/todo-new-reason.test.js`, `tests/todo-new-barepath.test.js`, `tests/todo-gap.test.js`, `tests/todo-files.test.js`, `tests/todo-check-folder.test.js`, `tests/todo-root-worktree.test.js`, `tests/todo-amend.test.js`, `tests/todo-reference-wording.test.js`, `tests/todo-gap-wording-a.test.js`, `docs/90-agent/reference/todo.md`, `agents/fankeel-todo-writer.md` | 700 | frontmatter `accept:`, `todo.js lint --all` | A, B |
| D negations | [2026-11-28-todo-acceptance-d-negations.md](2026-11-28-todo-acceptance-d-negations.md) | §5 | `lib/upstream.js`, `tests/upstream-negation.test.js` | 150 | `negations` | none |
| E entries | [2026-11-28-todo-acceptance-e-entries.md](2026-11-28-todo-acceptance-e-entries.md) | §6 | `docs/90-agent/todo/` | 0 | — | C, D |
| F unowned | [2026-11-28-todo-acceptance-f-unowned.md](2026-11-28-todo-acceptance-f-unowned.md) | §1 末條（skill 與 registry 的措詞）, §3 第二條（todo-check 的 no accept 對既有測試的影響） | `tests/todo-check-gap.test.js`, `tests/todo-check-claims.test.js`, `tests/todo-due.test.js`, `tests/todo-completions-page.test.js`, `tests/todo-check-subrepo.test.js`, `tests/todo-check-uncapped.test.js`, `tests/orient-todo.test.js`, `tests/station-todo.test.js`, `tests/pane-todo.test.js`, `tests/workspace.test.js`, `tests/upgrade.test.js`, `tests/record-todo-close.test.js`, `tests/stages-archive-deferred.test.js`, `tests/todo-skill-wording-a.test.js`, `tests/todo-skill-wording-b.test.js`, `tests/todo-gap-wording-b.test.js`, `tests/todo-gap-wording-c.test.js`, `skills/fankeel/SKILL.md`, `skills/fankeel-build/SKILL.md`, `skills/fankeel-audit/SKILL.md`, `skills/fankeel-land/SKILL.md`, `skills/fankeel-retro-all/SKILL.md`, `skills/fankeel-init/SKILL.md`, `docs/90-agent/reference/registry.md` | 300 | — | C |
| G surfaces | [2026-11-28-todo-acceptance-g-surfaces.md](2026-11-28-todo-acceptance-g-surfaces.md) | §1 末條（stages 規則句、Pane 詳情讀驗收段）, §2（station 新增 TODO 也走 lint 與 accept） | `lib/stages.js`, `tests/stages.test.js`, `scripts/station.js`, `tests/station-todo-files.test.js`, `hooks/pane.ts`, `hooks/pane-survey.ts`, `tests/pane-survey.test.js`, `tests/pane-todo-press.test.js` | 250 | — | A, B, C |

build order: A、D；B 等 A；C 等 A、B；E、F、G 等 C、D
