# M todo-amend — notes for the plan session

## 1. `amend` cannot turn station-103 back to Ready

The brief says to use `scripts/todo.js amend` only and to turn station-103 back to Ready. `amend` takes only `--timing`, `--group`, `--stamp` and `--append` (`scripts/todo.js:11`, `lib/todo.js:623`). It has no flag that changes `state`, and `lib/todo.js` is in no group's `owns`.

What the plan does instead (Task 2): station-103 stays `blocked`. Its timing becomes `after: 使用者在手機上透過 tailnet 做完三步實測（讀對話、打字回覆、回答 AskUserQuestion）`, its group becomes `手機三步實測`, its stamp becomes 2026-11-24, and one appended paragraph records 146991d1d. That is the same state the survey line gives it ("needs the user"), but under Blocked, not Ready.

To really get Ready, someone has to choose one of these:
- add `--state ready|decision` to `amend`. That changes `lib/todo.js` `amend()`, which is unowned, plus `scripts/todo.js`, which is group F's. It has to drop `group`, `timing` and `stamp` the way docs/90-agent/reference/todo.md:86-88 describes, and it needs a test. Either F takes it or a new row owns `lib/todo.js`.
- or approve a one-time hand edit of station-103's frontmatter. That breaks index line 15's rule.
- or keep the plan as written. N group's phone test closes station-103 straight from Blocked, using its 完成條件.

## 2. `scripts/todo.js` is not in 共用介面

`ledger.js --plan <index> lint` reports `group M: scripts/todo.js from group F is not in 共用介面`. M only runs `amend` through F's changed `scripts/todo.js` and changes nothing in it. Suggested row:

| `scripts/todo.js amend` | F | M | `node scripts/todo.js amend <id> [--timing <cond>] [--group <title>] [--stamp YYYY-MM-DD] [--append <text>]`; on success it prints `amended: <path>` and exits 0. The flags and output stay the same after F's `--root` check. |
