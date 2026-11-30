---
status: current
last_verified: 2026-11-28
source_of_truth: lib/todo.js, lib/todolint.js, scripts/todo.js, scripts/todo-check.js
---

# TODO entries

A deferred thing is one file under the project's `todo` bucket — in this
repository `docs/90-agent/todo/` — and nothing is generated from those files:
there is no `TODO.md` beside them. A project whose `.fankeel/docs.json`
declares no `todo` bucket keeps a hand-written `TODO.md` under the same four
headings; `load()` in `lib/todo.js` reads either and returns the same shapes,
so `orient`, todo-check and the station do not care which.

`fankeel-init` asks a project that already has a `TODO.md` which it wants:
move it into docs (declare the bucket, run `todo.js migrate`) or keep the
hand-written file. Kept, it can be moved in any later day with the same
command.

## The entry file

One file per entry, named `<id>.md`, the id a lowercase kebab slug that is
never reused. Its frontmatter:

| field | what |
|---|---|
| `label` | the area — the word a `TODO.md` bullet opens with in `〔〕`; it groups nothing |
| `title` | at most 28 columns, a CJK character counting two, written `對象｜狀態`: the thing the reader knows it by — 測試, 權限, station, 通知 — then one full-width ｜ (U+FF5C), then where it stands now, as in `測試｜整套才紅的兩個測試偶發` |
| `description` | one line in plain language, in three parts, each once and in this order: `現在：<what happens today> 缺什麼：<what is missing> 不補會怎樣：<what it costs if nobody does it>`, about 80 to 150 CJK characters together, written for a reader who was not there; a code term such as `stage.agents` stays as it is, followed by a plain sentence saying what it is; no trailing link, since `link` carries it. `orient`, `todo.js list` and the station show it |
| `state` | `ready`, `decision`, `blocked`, `watch` or `done` |
| `link` | optional: the detail page, relative to the repository root |
| `group` | `blocked` and `watch` only: the `### <title>` its timing is listed under, at most 28 columns |
| `timing` | `blocked` and `watch` only: `on: MM-DD`, `after: <work>` or `upstream: <release>` for `blocked`; `if: <event>` for `watch` |
| `stamp` | `blocked` and `watch` only: `YYYY-MM-DD`, the day somebody last read the timing and agreed it still holds |
| `done` | a closed entry only: `at`, `sha`, `disposition` — `done`, `measured-no-change` or `abandoned` — and, where known, `session` |
| `accept` | the sha256 of its `## 要做的`, `## 驗收` and `## 不算完成`, set by `todo.js new` and `rewrite`; `amend --state` only checks it and writes it back unchanged; closing an entry leaves the line in place, and `done` relies on that to find what was locked |

**Write it in plain language.** An entry says what the problem is and why it matters
in sentences a reader who was not there can follow, the way
[plain-language.md](plain-language.md) asks for a record. There is no length cap on an
entry: token use is not a reason to shorten it into text nobody can read. A body under 200 characters is a `thin body` warning in `todo-check`, not a failure; what
`todo.js new` refuses is a body without the three sections below.

## The body

Every entry that is not `done` carries a body: first where it came from — the
incident, the session or the sha that raised it — so that a reader weeks later
need not go to git for the reason; then three headings, each with at least one
`- ` item (`lib/todolint.js`):

1. `## 要做的` — each item opens with a repository path, then what changes
   there. A path not yet on disk says （新檔） and its parent directory exists.
   `package.json`, `CHANGELOG.md`, files under `.claude-plugin/`,
   `docs/90-agent/todo/` and `docs/90-agent/records/` do not count.
2. `## 驗收` — each item opens with one of three kinds, and there is no fourth:
   `run: <command>` is red before the work and green after; `measure: <command>
   <op> <number>`, `op` one of `<=`, `>=`, `<`, `>`, `==`, reads only the number
   printed; `user: <page or file> 「<what the user says>」` is found in the
   session's transcript at done. A command is split into argv and never run
   through a shell: `;`, `&`, `|`, a backtick, `$(`, `>`, `<` and `..` are
   refused, and it opens with `node --test <a file under tests/>`,
   `node scripts/<file>`, `node <plugin>/scripts/<file>`,
   `npx vitest run <file>`, `count-bytes <path>`, `count-lines <path>` or
   `count-matches <text> <path>` — the last three counted in JS, on Windows too.
   A ready entry's `run:` has to be red and its `measure:` unmet when it is
   filed: an acceptance already green proves nothing. A `run:` may name a test
   file that does not exist yet only when `## 要做的` lists that same path
   marked 「（新檔）」; any other missing file is refused as broken. A decision entry carries
   at least one `user:`; a blocked or watch entry's commands are run red only
   when it turns ready.
3. `## 不算完成` — each item is `touch:`, `limit:` or `skip:` with a path:
   `touch: <path>` (the done commits do not change it), `limit: <path>` (any
   changed line that carries a number is refused, unless it is a plain literal
   assigned to the same name and the number went down) or `skip: <path>` (no `.skip`,
   `.todo`, `skip:` or `--no-verify` added, no `test(` or `it(` removed); no
   prose item.

A body that says 判決 names every judgement it means by its path under
`docs/90-agent/judgements/`, and `todo.js new` takes a `--from` for each.

Once filed, the sha256 of the three headings and their `- ` item lines is the
frontmatter `accept:` line; a prose line under a section is not hashed, so it
can change without notice. `todo.js done`, `todo.js lint` and `todo-check`
recompute it, so an edit by hand to a heading or an item is refused there; the one way to change the acceptance is
`todo.js rewrite`, which appends `驗收改過：<date> <why>` to the body.

A number the tree can recount goes on a line of its own, so `todo-check`
recounts it instead of trusting it. ``count: <n> `<text>` `` — with
``in `<path>` `` after it to look only there — is how many lines of the
tracked files that are not markdown hold `<text>`: "about 23 places".
``refs: <n> `<name>` `` is how many of those files name `<name>` as a word,
beside the ones that declare it: `refs: 1` is "the only caller", `refs: 0`
"nothing uses it". A count the tree no longer agrees with fails the check.

A `done` entry needs none. The station's project page opens a row's body
under it on click. Where a description carries the three markers, the
station's TODO panel shows the three parts on three rows under the title —
現在, 缺什麼, 不補會怎樣, the last one in bold — and one line where it does
not. A reference page about the system is not where the work's own detail
goes.

## The four states

The state answers one question: what is this still waiting for? Not what it is
about — the label answers that. In a hand-written `TODO.md` each state is a
heading.

| state | heading | waiting for | what `/fankeel` does with it |
|---|---|---|---|
| `ready` | `## Ready` | someone's hands; the entry is the specification | never an option of its own; the patrol builds it |
| `decision` | `## Needs a decision` | a person, to settle what the change should be | the newest few `orient` lists, one option each |
| `blocked` | `## Blocked` | something a session can check: a date, other work, an upstream release | every timing listed; the patrol, always the last option, walks them |
| `watch` | `## Watch` | an event only whoever meets it will know of | every timing listed; the patrol asks keep-or-drop of a stale one |

Entries sharing a `group` and a `timing` are listed under one `### <group>`,
with the timing and the oldest of their stamps as `MM-DD`. A `blocked` timing
with `on:` is due that day; `after:` and `upstream:` are due once the stamp is
seven days old, and the patrol's survey goes and checks them. A `watch` timing
is never due: at sixty days it is stale, and the patrol asks only whether to
keep it — kept, the stamp moves forward. Whoever meets the event an `if:`
names moves the entry to `ready` or `decision` and drops its `group`,
`timing` and `stamp`.

## Opening, listing and closing one

- `node scripts/todo.js new --label <word> --title <title> --description <line> --state <state> --body <text>`,
  with `--link`, `--from <judgement>` (repeatable), and `--group`, `--timing` and `--stamp` for a timed one,
  writes the file. With `--from`, it runs `negations` (`lib/upstream.js`) against each
  judgement after writing and, on any miss, prints `MISSING: <path>:<line> 「<keyword>」`,
  refuses with `not filed — the entry leaves out what the judgement forbids` and
  deletes the file; a `--from` path that does not exist is refused as not found. It refuses an entry with no `--body`, a body `lib/todolint.js` refuses — printed `not filed — the body fails the entry lint (lib/todolint.js):` and one violation a line — and one that `scripts/docs-check.js` would fail as a reference
  page — a path that is gone, a symbol nothing declares, a cited line that no
  longer holds its quote — and leaves no file behind. In every state it also
  refuses a `--description` missing any of 現在：, 缺什麼： or 不補會怎樣：, or
  holding one twice or out of order, naming the marker that is wrong, and
  a `--title` without exactly one ｜ with text on both sides. A file the entry asks
  for, not yet written, is named without backticks.
- `node scripts/todo.js amend <id>` changes an entry that is still open, in
  place, and prints `amended: <path>`. `--timing`, `--group` and `--stamp` are
  for a blocked or watch entry and are checked against the table above: a
  timing of its state's own kind — `on: MM-DD`, `after:` or `upstream:` for
  blocked, `if:` for watch — a group of at most 28 columns, a stamp written
  `YYYY-MM-DD`. `--append "<text>"` adds one paragraph, `YYYY-MM-DD <text>`
  dated today, after the body, and never rewrites the text already there. A
  closed or missing id, a flag the entry's state does not take, or nothing to
  change exits non-zero with the reason and leaves the file as it was; so does
  a change that brings in a path, symbol or cited line the tree does not have
  — a problem the entry already had before the change does not count. An
  `--append` that reads as a heading or an item of the three sections, or a
  change that moves the `accept:` hash, is refused.
  `node scripts/todo.js amend <id> --state ready` (or `decision`) runs the
  entry lint again as that state — a ready entry's `run:` red now — and drops
  `group`, `timing` and `stamp`; it goes alone, with no other flag.
- `node scripts/todo.js rewrite <id> --body <file> --why <一句話>`, with
  `--from <judgement>` (repeatable) and `--state ready|decision|blocked|watch`
  (`--group` and `--timing` for the last two), is the one way to change the
  three sections: it runs the entry lint on the new body as that state,
  writes it with a fresh `accept:` and a closing `驗收改過：<date> <why>` line,
  and prints `fankeel todo: rewrote <file>`; refused, it exits 1 with one
  violation a line and leaves the file as it was.
  `--title` and `--description` change those two too, with the checks of
  `todo.js new`; left out, they stay. `task.js start` finds old entries
  that lack them through `upgrade.js`.
- `node scripts/todo.js lint --all` (or `lint <id>`) runs the entry lint over
  every open entry and checks its `accept:`, printing
  `fankeel todo lint: <n> entries, <m> failing` and then `<id>: <violation>`
  per line; it exits 1 when any fails. Done entries are not counted.
- `node scripts/todo.js list` prints `<state> <id> — <title>` for each open
  entry and the total on its last line; the patrol's count of entries is that
  total.
- `task.js start --todo <id>`, once per entry, links a session to the entries
  it means to close; `orient`'s `todo:` block prints the ids it offers.
- `record.js write` prints, after `filed:`, `todo.js done <id> --sha <sha>
  --session <id> --root <dir> --record "<text>" --commits <sha,sha>` for each;
  run it with the sha that landed the work, and for an entry whose `## 驗收`
  has `run:`, `measure:` or `user:` add `--ran <file>` or `--user "<words>"`.
  `done` checks the work (`close`, `lib/todo.js`) only for `--disposition
  done` on an entry with a lock: the sha, every `run:` green, every
  `measure:`, and every `user:` in the session's transcript; the paths changed
  and `run:` red on the base need named `--commits` and a base. `abandoned`
  and `measured-no-change` run no `run:`. An entry with no `accept:`, no
  `## 驗收` and no `accept:` in its git history closes unchecked. A refusal prints
  `not closed <id> — every check that did not pass:` and one check a line;
  land stops there and shows the user those lines.
  Before any of that, `--disposition done` on an open entry whose `## 驗收`
  has `run:` or `measure:` needs `--ran <file>`, the output of those commands
  this time. One with `user:` needs `--user "<原話>"`, the user's own words. A
  sha alone exits 1 with `todo done: <id> 只有 sha，要 --ran 或 --user`, and
  the file is not touched. Once closed, the last 40 lines of the `--ran` file
  and the words go under a `## 驗收證據` heading after the three sections,
  before any `## 完成紀錄`. They sit outside the sections, so `accept:` holds.
  A `run: npx vitest run station-ui/<file>` line is run by hand as
  `cd station-ui && npx vitest run <file>`, after `npm ci` in `station-ui/`.
  From the repository root vitest finds no `vite.config.ts` and runs 0 tests.
  The entry turns `state: done` with a `done:` record, and the file stays.
  `--record` appends a plain-language completion section: write full
  sentences, with no jargon, ending in a link to the `filed:` record, then the
  commits.
  A commit that is not a sha is refused before anything is written.
- `node scripts/todo.js reopen <id> --why "<失敗行>" --test <file>` turns a
  done entry whose test fails on a re-run back to `ready`. `<file>` is a
  `tests/*.test.js` or a `station-ui/src/**/*.test.tsx`. The command drops
  `done:` and appends `<date> 重開：<file> 重跑不過——<why>` plus the three
  sections built on that file (`run:` it, `skip:` it). It writes a fresh
  `accept:` and replaces a description or title the open-entry rules refuse.
  The entry lint and docs-check run as for `new`. A refusal, including an
  entry that already has the three sections, exits 1 and leaves the file as
  it was.
- `node scripts/sha-only.js --root <abs dir> [--since YYYY-MM-DD]` lists the
  done entries closed on a sha alone: done on or after the day (2026-10-29 by
  default), not `abandoned`, a `## 驗收` with no `run:`, `measure:` or `user:`,
  and no `## 驗收證據`. Each line shows the test files the body names. With
  `--run --out <file>`, it runs each one again. A `tests/` file runs under
  `node --test`. A `station-ui/src/` file runs under station-ui's own vitest
  from `station-ui/`, with the prefix stripped (`npm ci` there first). All
  green attaches the output. A red one reopens the entry. No named test is
  listed. The out file has one line each:
  `- <id>｜<重跑:過|重跑:不過→reopen|重跑:不過→reopen被擋|沒有可重跑測試>｜<command or 無>`.
- `node scripts/todo.js migrate` converts a hand-written `TODO.md` and its
  completions page into entry files, once, into an empty folder: each body is
  the original line and `從 TODO.md 遷移，<date>，<sha>`, and `TODO.md` is
  removed — its text stays in git history. The completions page
  (`todo-completions.md`) is the record in hand-written mode only, and this
  repo's was archived to `docs/99-archive/2026-09-29-todo-completions.md`.

`sha` is the durable link: `.fankeel/sessions/` is per machine and
gitignored, so a `session` id resolves only where it ran. The station's
project page lists done entries newest first, linking the session where this
machine has it and showing the short sha where it does not.

## What todo-check refuses

`node scripts/todo-check.js` reads the folder and fails on: a `TODO.md` at the
root beside a todo folder, which nothing reads; a committed entry file that is gone; an id that is not a
kebab slug; a state outside the five; a missing title;
a missing description; an entry that is not `done` whose description lacks
現在：, 缺什麼： and 不補會怎樣：, each once and in that order (`no gap`), or
whose title is not `對象｜狀態`, one full-width ｜ with text on both sides
(`no bar title`); a `blocked` or `watch`
entry with no `stamp`, no `group`, or a timing of the other state's kind; an
`on:` with no `MM-DD`; a `done` entry with no `sha`; an open entry's `count:` or `refs:` line the tree no longer agrees with; an open entry with no `accept:` line (`no accept`), or whose three sections no longer hash to it (`accept changed`); a link that does not
resolve or lands on a plan, decision, report or archive. It prints, without
failing, the due and stale timings and the `decision` entries whose file
nobody has committed in seven days. It also prints, as warnings that do not fail the run, an open entry under 200 characters (`thin body`), one whose text outside the migration template and its own description is under 200 (`no reason`), and a title over 28 columns (`long title`). A hand-written `TODO.md` is checked by the
same rules that apply to a line.
