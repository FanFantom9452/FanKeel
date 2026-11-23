---
status: current
last_verified: 2026-11-22
source_of_truth: lib/todo.js, scripts/todo.js, scripts/todo-check.js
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

**Write it in plain language.** An entry says what the problem is and why it matters
in sentences a reader who was not there can follow, the way
[plain-language.md](plain-language.md) asks for a record. There is no length cap on an
entry: token use is not a reason to shorten it into text nobody can read. A body under 200 characters is a `thin body` warning in `todo-check`, not a failure, and
`todo.js new` asks a ready or decision entry for a 「完成條件：」 line instead.

## The body

Every entry that is not `done` carries a body in
three parts, so that a reader weeks later need not go to git for the reason:

1. where it came from — the incident, the session or the sha that raised it;
2. what it should become — the change, in a sentence or two;
3. what counts as done — a line beginning 「完成條件：」 naming the check that says it is finished; `todo.js new` refuses a ready or decision entry without it.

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
  deletes the file; a `--from` path that does not exist is refused as not found. It refuses an entry with no `--body`, a ready or decision entry whose body has no line beginning 「完成條件：」, and one that `scripts/docs-check.js` would fail as a reference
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
  — a problem the entry already had before the change does not count.
- `node scripts/todo.js list` prints `<state> <id> — <title>` for each open
  entry and the total on its last line; the patrol's count of entries is that
  total.
- `task.js start --todo <id>`, once per entry, links a session to the entries
  it means to close; `orient`'s `todo:` block prints the ids it offers.
- `record.js write` prints, after `filed:`, `todo.js done <id> --sha <sha>
  --session <id> --root <dir> --record "<text>" --commits <sha,sha>` for each;
  run it with the sha that landed the work.
  The entry turns `state: done` with a `done:` record, and the file stays.
  `--record` appends a plain-language completion section: write full
  sentences, with no jargon, ending in a link to the `filed:` record, then the
  commits.
  A commit that is not a sha is refused before anything is written.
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
`on:` with no `MM-DD`; a `done` entry with no `sha`; an open entry's `count:` or `refs:` line the tree no longer agrees with; a link that does not
resolve or lands on a plan, decision, report or archive. It prints, without
failing, the due and stale timings and the `decision` entries whose file
nobody has committed in seven days. It also prints, as warnings that do not fail the run, an open entry under 200 characters (`thin body`), one whose text outside the migration template and its own description is under 200 (`no reason`), and a title over 28 columns (`long title`). A hand-written `TODO.md` is checked by the
same rules that apply to a line.
