---
status: current
last_verified: 2026-11-13
source_of_truth: lib/docs.js, lib/map.js, lib/profile.js, lib/requires.js, scripts/layout.js, scripts/docs-check.js, scripts/docs-audit.js, skills/fankeel/SKILL.md, skills/fankeel-survey/SKILL.md
---

# Where documents live

The docs tree, the role each bucket carries, and why a role decides what is allowed to be out of date.

`<project>/.fankeel/docs.json`, version-controlled — `.fankeel/.gitignore`
excludes what is per-machine or regenerated, `sessions/` and `map.md` and
`build/`, the shell as `index.html` and the rest of the page under
`station/`, and this is the one it deliberately leaves in. One
per repository, found from the task's `project` and the files it has claimed; see
[registry.md](registry.md#the-registry-field-by-field).
Each bucket is a path — a directory, or one file such as a tool's own
`PRODUCT.md` at the root — and a **role**,
and the role says how long a document is meant to stay true:

| Role | | Allowed to be out of date |
|---|---|---|
| `reference` | describes the system as it is now | no |
| `decision` | why something is the way it is, written once; may name code that has since gone. In a human bucket it opens with one sentence and carries 決定, 為什麼 and 放棄了什麼 headings — docs-check's decision-shape | yes — it is dated by definition |
| `plan` | what is about to be done | until it lands, then it is archived |
| `report` | a dated snapshot: audit, benchmark, meeting, a judge's ruling (`docs/judgements/` by default; a judgements bucket in docs.json moves it, here `docs/90-agent/judgements/`) | yes |
| `archive` | retired; checked only that nothing current points at it | yes |
| `fixture` | a test's own input — describes nothing about the system, checked for links and line numbers only | n/a |
| `data` | raw data — exports, recordings, source files — not a document. `docs-check` and `docs-audit` never check it, the index and the reading batches leave it out, and it is not counted as unfiled; the map marks it as data | n/a |
| `todo` | one TODO entry, a file under the project's entry folder. Current, but checked like a fixture: links and line numbers, never symbols or `last_verified` — its date is its own `stamp`. Left out of the index and the audit's reading batches. | no — dated by its own stamp |

A `data` bucket reserves one more key, `access` — how the directory is reached when it is not on this disk, a NAS mounted on Windows being the case that raised it (TODO data-1). Its values will be a fixed list, settled when something reads it; today nothing reads it: `normalise()` in `lib/docs.js` keeps `path`, `role`, `depth` and `audience`, so `access` never reaches a reader. Owner and retention for a data location are decided but not built either: a `data` bucket will declare its path, an owner and a retention date, survey will read them, and audit will check that the path exists. The TODO entry that carried this, data-1, was closed on 2026-10-01 with nothing built; a project that needs it opens a new entry.

A decision may carry `binding: true`: an ADR is a decision, not another role. At most seven stand at once — docs-check counts them, and `superseded_by` retires one.

A markdown file in no bucket is reported, as unfiled rather than as an error.

A bucket may carry `audience: human` or `audience: agent`: a person's page is
short, in the user's language, and read by the user at land; an agent's is dense,
cites `path:line`. Audience decides who a page is written for; docs-check grades
every page by its role.

A root `.ignore` holding `docs/99-archive/` keeps ripgrep — the `Grep` tool here —
from searching it by default; naming `docs/99-archive` explicitly still searches
it. The `Glob` tool does not read `.ignore` and still lists archive files, and
`docs-check`, `docs-audit` and `survey.js` read `git ls-files` directly, so none
of them is affected either way. `survey.js` leaves pages out by role instead:
every file whose role is `archive`, `plan`, `decision` or `report` is dropped
and counted on its `excluded:` line unless `--include-role` names that role.

The three shapes that ship are `flat` (one `docs/` with a numbered series) and
`phased` (`01-vision` through `99-archive`), both taken from real repositories,
and `audience` — the folders a person reads numbered to the front (`01-guide`,
`02-architecture`, `03-decisions`), everything written for an agent under
`90-agent/`, and `99-archive` last. The roles are what fankeel needs, not the
paths. What happens to a markdown file in no bucket is stated
above; it
is reported because it is the thing nobody decided the lifetime of, and so the
one most likely to rot unnoticed. What belongs here is why the question is put that
way: it is asked in two places — `fankeel-init`, on a project's first
onboarding, and survey — both only where no `docs.json` exists, and both write
the answer with `lib/docs.js`'s `write`.
`audience` comes first because it is the one shape that says which reader each
folder is for; `detect()`'s answer comes second, so a project that already has
habits still sees its own shape on the list. A project with a `docs.json` is
not asked again — moving an existing tree is the `/fankeel-audit` follow-up's
work.

A tree that outgrows its shape moves with `scripts/docs-move.js`: `plan --to
<preset> --out <moves.tsv>` writes one row per page — old path, new path —
and moves nothing, so the table can be read at a gate; `apply --table` runs
`git mv`, re-points every relative link and every code-span file path that
named a moved page, and rewrites `.fankeel/docs.json`. `--place <from>=<to>`
puts one page somewhere its role alone would not.

## `layout`, which points at a tree rather than holding one

The buckets say where documents live. One optional key says where the project
says what its *directories* are for:

```json
"layout": { "file": "README.md", "heading": "目錄結構" }
```

Both halves are optional and the key is absent unless one of them survives being
trimmed. It is an **override**, not a requirement. With nothing declared the tree
is found by structure: among `CLAUDE.md`, `AGENTS.md` and `README.md`, the file
containing `├──` lines, and the nearest heading above the first of them. Measured
over 185 README and CLAUDE files on one machine — 36 of them third-party plugins
— 43 carry such a tree and that rule identified the heading in all 43. A keyword
list would have missed twenty-three Chinese headings and nine English ones that
are ordinary sentences, so the rule deliberately never reads the heading's words.

Declare it where the guess is wrong: a file whose first box block is a diagram of
something else, or a README with a tree its author does not want lifted.

**It points; it never copies.** The responsibility text lives in the README and
nowhere else, so nothing can hold a second version of it and disagree. That is
the whole reason this is a pointer and not a `directories` array — a map that
contradicts the README is worse than no map, because it is believed.

`lib/map.js` lifts the block into `.fankeel/map.md`, capped at fifty entries and
counting the ones nobody has described yet. Entries, not printed lines: the bare
verticals that hold a subtree open are carried without being counted, so a lifted
block runs a little longer than its cap — the largest real tree measured printed
66 lines for fifty entries. A project with no tree gets a line
saying so and the command that starts one — written with the plugin root resolved,
because the map is read on its own and `<plugin>` is defined only in the injected
block:

```
`node /the/resolved/plugin/root/scripts/layout.js` prints a skeleton to fill in.
```

That command prints a skeleton — one row per top-level directory, its size, what
is underneath, and an empty column. It writes nothing. The paths are derivable and
the answers are not, which is the whole shape of the problem: `backend/` is the
backend because somebody decided it was, and no listing says so.

`buildMap()` follows the tree with an **orientation** section: the five
files most required elsewhere in the tree, and which top-level directories
require which — both counted from `lib/requires.js`'s `requireGraph()` over
every tracked `.js` file's relative `require` and static or dynamic
`import` edges, and both
truncated the way every other section below them is, by `lib/report.js`'s
`section()`. It answers a different question than the tree does: not where a
file lives, but who already reaches into it. Right after the most-required
list it prints `largest:`, the five longest text files by line count
(`lib/map.js`'s `largest()`; a file with a NUL byte is binary and skipped).
Two sections follow `directories:`:
`reading order — most required first:` numbers the non-test files by how many
files require them (leaves first), and `import cycles:` names each group of
files that require each other, with a lazy require call or dynamic import call inside a
function counted, or says `import cycles: none`. `requireGraph()` reads
`require('./x')`, static `import ... from './x'` and dynamic `import('./x')`.
Left out entirely when no `.js` file requires another by a relative path.

## survey carries a scanner, not an instruction

The rule that says "check whether this already exists" is the kind that gets
agreed with and skipped, which is exactly why components get built twice. So
`survey` names a script instead. The commands, the two sources it reads, the caps
and how a `skipped:` line is answered are in
[the survey stage's skill](../../../skills/fankeel-survey/SKILL.md); what is kept here
is one dated run of it, and what the header is for:

```
$ node <plugin>/scripts/survey.js badge

fankeel survey — 99 files, matching: badge
source: git
skipped: 7 with no pattern for their extension, 1 nested repository not descended into

files whose name matches:
  lib/badge.js
  tests/badge.test.js

declarations:  (12 by name, then 5 more in files that match)
  lib/badge.js:22  function badgeWord(stage, clash) {
  lib/badge.js:36  function writeBadge(claudeDir, sessionId, word) {
  ...

documentation:
  docs/statusline.md:7  # The statusline badge

skipped, and openable by hand:
  .claude-plugin/plugin.json
  .claude/worktrees/registry-staleness/  (a repository of its own)
  ...
```

Run against this checkout on 2026-08-26. The header and the two lines under it
are what decides how far to trust the matches: `source:` says where the file list
came from and `skipped:` counts what was never opened, while the section at the
foot names the half of that a reader can open by hand. The header itself is the
files that reached the scan — not the coverage, and not the tree.

A written index of "what this project already has" disagrees with the code within
months and is then read back with confidence, which is worse than having none —
which is why the scan is re-run rather than stored. The declaration patterns are
deliberately shallow for the same kind of reason: the goal is to notice a name
exists, not to parse the language, and a missed declaration costs one line of a
report where a real parser would cost a dependency this plugin does not have.

## `.fankeel/` 各區的壽命

| 路徑 | 提交？ | 壽命 |
|---|---|---|
| `docs.json` | 是 | 跟文件一起版本控制 |
| `profile.json` | 是 | 專案的常設答案，改了就是改偏好；`task.js profile` 寫 |
| `sessions/<id>.json` | 否 | 一個 session 一筆，永不刪，`active:false` 即結束 |
| `map.md` | 否 | 每次 `map.js` 重生 |
| `build/<plan>/`、`build/ask/` | 否 | 一個 task 在跑時各階段寫下的一切——例如 ledger、brief、report、測試輸出、design 的 `mockup.html`、verify 的證據；列出不清理 |
| `index.html`、`app.js`、`app.css`、`editor.js`、`review.js`、`review.css`、`station/` | 否 | 這台機器的 station 副本，每次 prompt 重寫 |
| `worktrees/<id8>/` | 否 | profile `worktree: true` 時 `task.js start` 為一個 session 開的 git worktree，分支 `fk/<id8>`；land 合併、測試全綠後 `git worktree remove` |
| `sensitive.txt` | 否 | 敏感詞表，一行一詞；詞表本身就是敏感資料，所以不進版控，每台機器各一份（init 的可見度那一步建立） |
| `bundles/<day>-<id8>.jsonl.gz` | 否 | land 時答應匯出才由 `record.js session` 寫（已收工的任務加 `--closed` 事後補打，遮蔽相同），`record.js import` 收到 ZIP 時也把附的對話寫進來：這個 session 與它 adopt 來源的全部對話，敏感字已遮蔽；不清理。`--commit` 且 2 MB 以內的改寫到紀錄目錄的 `sessions/` 跟著提交，不在這裡 |
| `exports/retro-<day>-<hash>.zip` | 否 | `record.js export` 打包的 retro ZIP：報告與敏感字遮蔽後的對話；只有一個包時可不給 `--cross`，報告就只放該包的 retro；加 `--project-card` 時多附一張專案卡 `project.md`（地圖、CLAUDE.md 重點、任務路線，同樣遮蔽）；不清理 |
| `imports/<名稱>/` | 否 | `record.js import` 解開的 ZIP：`report.md`（非正式 ZIP 的 `retro.md` 也存成它）、有的話 `project.md`、驗過 CRC、sha256 的內容，以及 `intake.json`（來源 `imported`、有無專案卡、送出端 fankeel 版本）；不清理 |
| `cards/` | 否 | station 的每個 session 的任務卡，`lib/taskcard.js` 的 persist 寫入，`registry.ensureIgnored` 列入忽略；不清理 |
| `land.lock` | 否 | 同一個 checkout 一次只讓一個 session land：`lib/landlog.js` 的 `takeLock` 寫入持有者的 session，`dropLock` 放掉；持有者已 `active:false` 或鎖太舊就當沒人持有；`registry.ensureIgnored` 列入忽略 |
| `tmp/` | 否 | 暫存區：scratch 檔與工具的臨時目錄，不進 git；不清理 |
| `station.bat`、`station.sh` | 否 | station 啟動檔，內容是這台機器的外掛絕對路徑；`registry.ensureLayout` 每個 hook 檢查一次，內容不同才重寫，所以外掛升級後自動跟上（`lib/launchers.js`） |
| `docs/judgements/`（預設；`docs.json` 的 judgements 桶會改掉它，本倉庫是 `docs/90-agent/judgements/`；不在 `.fankeel/`） | 是 | `fankeel-judge` 的判斷，寫完不改（`report`） |

`docs.json` 與 `profile.json` 同層、都進版本控制，是這張表裡唯二「提交」的
`.fankeel/` 檔——其餘十區都在 `.fankeel/.gitignore` 之內。`docs/judgements/`
（預設，`docs.json` 的 judgements 桶可改位置）不在 `.fankeel/` 底下，卻也是「寫完不改」的一區：它跟 `docs.json`、
`profile.json` 一樣提交，但壽命規則更接近一份決定記錄，而不是一份可以重新
生成的快照。

這幾區**不能**是 `.fankeel/docs.json` 的一個 bucket，而這值得寫下來，因為路徑
本身是合法的：`lib/docs.js:223` 的 `if (!p.startsWith(b.path + '/')) continue;`
是純字串前綴比對，`skills`、`evals`、`agents` 都是 `docs/` 以外的 bucket。擋住
的是列檔的那一層，而那一層是同一個函式：下面第一條是它跑的旗標，其後二十六條是它
的二十六個呼叫端，`scripts/` 二十處與 `lib/` 六處。每一行的引文都必須
跟它的行號同行。`lib/refs.js:54` 是 `function quoteBeside(text, from) {`，
它只掃到換行為止，而同一行上的第二個路徑會被它自己的 `PATHISH` 擋掉——所以擠
在一行的兩個引用等於兩個都沒有引文，而被硬換行拆開的引文等於沒寫。

- `lib/tracked.js:31` 是 `const args = ['ls-files', '-z', '--cached', '--others', '--exclude-standard'];`
- `lib/docs.js:261` 是 `const listed = require('./tracked.js').trackedFiles(root);`
- `lib/files.js:39` 是 `const got = trackedFiles(dir);`
- `lib/map.js:231` 是 `const found = trackedFiles(root);`
- `lib/map.js:334` 是 `const found = trackedFiles(root);`
- `lib/plantasks.js:437` 是 `const found = trackedFiles(root);`
- `lib/settingsuggest.js:92` 是 `const listed = trackedFiles(projectDir);`
- `scripts/blocks.js:95` 是 `const found = trackedFiles(root);`
- `scripts/comment-refs.js:234` 是 `const listed = trackedFiles(root);`
- `scripts/docs-audit.js:460` 是 `const listed = trackedFiles(root);`
- `scripts/docs-audit.js:632` 是 `const listed = trackedFiles(root);`
- `scripts/docs-check.js:133` 是 `const result = trackedFiles(root);`
- `scripts/docs-check.js:436` 是 `const result = trackedFiles(root);`
- `scripts/docs-check.js:629` 是 `const result = trackedFiles(root);`
- `scripts/docs-health.js:40` 是 `const listed = trackedFiles(d.dir);`
- `scripts/docs-health.js:84` 是 `const listed = trackedFiles(d.dir);`
- `scripts/docs-move.js:77` 是 `const listed = trackedFiles(root);`
- `scripts/docs-move.js:211` 是 `for (const rel of trackedFiles(root).files.filter(isMarkdown)) {`
- `scripts/docs-move.js:238` 是 `const rows = trackedFiles(root).files.filter((f) => under(f, src)).sort().map((f) => ({ from: f, to: dest + f.slice(src.length) }));`
- `scripts/layout.js:51` 是 `const found = trackedFiles(root);`
- `scripts/memory-check.js:335` 是 `const tracked = trackedFiles(root);`
- `scripts/orient.js:289` 是 `result = trackedFiles(dir, { stats });`
- `scripts/todo-check.js:257` 是 `const t = list ? list(base) : trackedFiles(base);`
- `scripts/survey.js:204` 是 `const tracked = trackedFiles(root, { stats }) || (stats.unlistable || stats.skippedExt`，二十六個之中只有這一處自己（`scan` 函式本身）直接讀 `.buckets`
- `scripts/survey.js:585` 是 `const found = trackedFiles(root);`
- `scripts/survey.js:623` 是 `const found = trackedFiles(root);`
- `scripts/verify-map.js:118` 是 `const result = trackedFiles(root);`

`--exclude-standard` 套用 `.gitignore`，所以宣告出來的 bucket 會
永遠列出零個檔。這張表是這幾區唯一的說明，`node scripts/residue.js` 是它們當下
的清單——表格給角色，`residue.js` 給有哪些與多大。

`.fankeel/build/` 不進 `docs.json` 當 bucket 是定案，不是漏掉沒做：宣告一個被
`.gitignore` 擋住的路徑當 bucket，列檔那層永遠回零個檔，宣告了也沒有作用。

## What a document says about itself

A role is the project's filing decision and it covers a directory. A **contract**
is the document's own, declared in its frontmatter, and it wins — it is per file
and somebody wrote it deliberately.

```yaml
---
status: current | design-intent | superseded-by <path> | archived | generated
last_verified: 2026-09-06
source_of_truth: lib/badge.js, lib/render.js   # or: generated-by scripts/gen.sh
---
```

Every key is optional. A project that declares none is not broken; it gets the
weaker inference instead, which is a file's modification date. The three exist
because each replaces a guess with a statement:

| Key | Replaces | Why the guess was weak |
|---|---|---|
| `last_verified` | git mtime | mtime says somebody touched the file. A whitespace fix does that and verifies nothing. `last_verified` says somebody read it and it was true. |
| `status` | the directory it sits in | `design-intent` is the word that was missing. A page describing what a system is *meant* to become is not drifting when the code does not match it — it is doing its job. Without somewhere to say that, a roadmap gets written into an architecture page and then read as a description of what exists. The same word, read on a plan, says its named files are what it tells the reader to go read rather than evidence the work happened — so it is kept out of the landed check too. |
| `source_of_truth` | reading the page for its subject | A comma list, doing two jobs told apart by what each entry names. Code: this is what the page is about, said outright rather than inferred. Links, code spans and fenced blocks are all read, so the tag names a subject a page never writes out rather than standing in for one it writes where nothing looked. A document: this page defers to that one, so the two are not a pair. Two pages describing one file is only a defect when neither defers. `generated-by` says the file is rewritten rather than maintained, which makes its age meaningless. |

**One file may have several owners, and that is not a defect to fix.** The
question was put on 2026-09-11 and answered no: the pipeline's own core files
are named in the `source_of_truth` of a dozen reference pages each, because
those are the files those pages are about. A single-owner rule would force
eleven of every twelve into a deferral chain and buy nothing. The row above
already carries the right test — whether *neither* page defers — so the sweep
lists the pairs as context and never fails on them, and what gets fixed is a
pair where neither side points at the other. Three such pairs were fixed the
day this was written; the count of shared files was not.

**A path that needs checking goes in a link.** `docs-check` does not parse
frontmatter — it does not know the block is there. It scans the file for markdown
links and code spans, that block included, so a path written into a key is
treated exactly as one written in a sentence and the rules below apply to it
unchanged. What is never read is a bare path, in either place, and the markup
rather than the place is the whole of it. A link into another `.md` file that
carries a `#fragment` is checked against that file's own headings, slugged the
way GitHub does it — lowercase, punctuation dropped (CJK and other letters and
digits kept, along with `-` and `_`), each space its own `-`, and a heading
repeated in the same document getting `-1`, `-2`. How much of a link or a span
is acted on is the role's again: a reference page has both checked; a plan or a decision
record has its links checked, and of its code spans only that a `path:line`
overshot the file, never that the path is gone, since a plan names code that is
not built yet and a decision names code that was there when it was written; an
archive or a report is read for neither; a fixture is read exactly as a plan
is — links, and of its code spans only that a `path:line` overshot the file —
since the paths it names may exist only in the scaffold its own test builds. A `path:line` in a reference page is
checked against the code span that follows it on the same line, and one
written without such a span is listed as unchecked rather than as broken.

So a bare path written into a key of your own is read by nothing and checked by
nothing — a slower failure than a stale sentence, because a key looks like a
field something maintains where a sentence only looks like prose. An `amends:`
key here was exactly that, and
`tests/source.test.js` now fails on the shape rather than on the word: a key
nothing reads, holding a path that resolves. The vocabulary stays open; what is
closed is the silence.

`archived` and `superseded-by` are both retirement, and what separates them is
whether something took the page's place. `superseded-by` names that thing;
`archived` says only that the page stopped being current, which is what most
retirements are. Pointing `superseded-by` at the document a plan *implemented*
rather than at one that replaced it puts a third meaning under the word, and
the reader who follows it lands on a page that superseded nothing.

A decision record whose premise is overturned by later code does not move to
`superseded-by` or `archived`: the section is rewritten to the current
decision, its reason and its source once each, `status` stays `current`, and
the history stays in git. A line that begins `Superseded` or `已取代`, after an
optional `*(`, on a `decision` page is the `superseded` finding of
`scripts/docs-check.js` (since 2026-10-09; `docs/03-decisions/fankeel-shell.md`
is the page rewritten that way).

The vocabulary is wider than those five words — `定案`, `活躍`, `draft`, `草稿`,
`deprecated`, `historical`, `merged-into <path>` are all understood, and anything
unrecognised reads as `current`. Being wrong towards checking is the safe
direction.

### Why this is worth the frontmatter

Taken from a repository of 121 documents where all three keys appear on every
single one, and where the reason is written down in its `CLAUDE.md`:
documentation rots because nothing forces it to stay true, so the gate at which a
document is created is cheaper than the audit three months later. That project
measured the alternative — a sweep found 62 contradictions and four were closed
in a quarter.

So the `build` stage rules carry the gate, not only the `audit` stage:

> A new document is the last resort: use an existing page, or write a generator
> when it derives from code. One written carries status, last_verified and
> source_of_truth.

### Filing, and what happens when you do not

A markdown file that falls outside every bucket has **no role**, and the sweep
says so once rather than guessing. Guessing `reference` is not a safe default,
it is the loudest one: a real project keeps its plans in a directory outside
`docs/` on purpose, and grading them as reference documents produced twelve drift
findings in one run, every one of them a plan doing exactly its job.

The exception is a project with no tree at all. With nothing filed anywhere,
reading markdown as reference is the only reading available, and a project in
that state wants the checks more than it wants the precision.

### `unfiled` and `undeclared` are two different questions

The scanners use both words, and they are not the same gap. **Unfiled** answers
*which bucket is this in?* — `roleOf` returned nothing, so no role covers the
page and none of the checks above graded it at all. **Undeclared** answers *did
anybody sign it?* — `contractOf` found none of `status`, `last_verified` or
`source_of_truth`, so the page is dated by git rather than by a reader. A page
can be either, both or neither, and the fixes are different: a bucket in
`docs.json` for the first, three lines of frontmatter for the second.

| | `unfiled` | `undeclared` |
|---|---|---|
| `scripts/docs-check.js` | a list, capped at twenty — but only pages under the doc root. A README beside code is not misfiled | not counted |
| `scripts/docs-audit.js` | one line, every directory | one line |
| `lib/map.js` | not counted | a list, in `.fankeel/map.md`, the root excluded |

Neither is a defect anywhere. Both are the state of the tree rather than a fault
in a page, and a command that always exits non-zero has an exit code that means
nothing.

**The root is excluded from `undeclared`, everywhere.** `README.md` and
`CLAUDE.md` are the front door rather than pages in a tree, and GitHub renders a
frontmatter block on a README as a stray table at the top of it. `TODO.md` is
excluded for the opposite reason: it is not a claim about the code that could
quietly stop being true, it is what
[`todo-check.js`](../../01-guide/development.md#todo-checkjs--whether-the-todo-entries-still-hold)
re-verifies on every run, so a `last_verified` there would be a date somebody
has to remember to bump standing in for a check that already runs. Neither has a
fix worth offering, and a list of things nobody may act on stops being read.

**A README no bucket files is still read.** `scripts/docs-audit.js`'s
`readmeBucket` gives a `README.md` in a directory no bucket in `docs.json`
covers the role `reference` and a batch named for its directory: `--batches`
sends it to a reader, and drift grades it, which is the step the onboarding
drift check reads. A README a bucket covers keeps that bucket's role. It carries
no frontmatter, for the reason the root one does not, so its date is git's last
commit to it, and `docs-audit`'s sweep counts it neither `unfiled` nor
`undeclared`. The onboarding unfiled check still does: it counts through
`docs.unfiledOf`, which knows nothing of `readmeBucket`.

`lib/map.js` was the exception until 2026-08-31, by age rather than by choice:
`pagesByStatus` was written before `isSignpost` existed. What made it worth
closing is what it looked like here — the two front-door files were the *entire*
undeclared bucket, so the one section that names unsigned pages carried nothing
but the two that must stay unsigned. It uses `isSignpost` rather than the audit's
"anything at the root": a loose `NOTES.md` beside them is a page nobody signed,
and the map is the only tool that reports one from outside the doc root. They are
still counted — `documents:` adds the buckets up, and a signpost is filed under
`current`, the bucket the map counts but never lists, so excluding them subtracts nothing
from a line that claims to be every markdown file.

A page in an `archive` bucket is filed as `retired` before its frontmatter is
read, the way a bare page under a `fixture` bucket is filed as `current`.
Archiving is a move rather than an edit: on 2026-09-11 twenty-four pages under
`docs/archive/` still said `current` or `design-intent`, and the four saying the
second were listed as planned, not built. The retired section names a bucket
per line rather than a page, so `MAX_PAGES` no longer cuts it, and `documents:`
counts every status, so a page named nowhere below reads as current.

### `orphan`, deliberately empty where an index exists

An orphan is a document under the docs root that no other document links to.
`scripts/docs-audit.js:901` (`index.exists ? [] :`) reports them only where the project declares no
index. Where one exists, the same gap is already reported, and worded better,
as `missing from the index` (`scripts/docs-audit.js:882` is `if (!linked.has(rel)) index.missing.push(rel);`):
an index is a markdown file like any other, so anything it fails to list is
unreachable regardless of what else in the tree links there. Two names for one
problem is how a report starts looking longer than it is.

Both branches are tested, one test each. Cited by line and quote rather than by
range, because a range carries no quote and nothing then checks it: two later
inserts pushed the second of them off its test, where it sat through four
commits with `docs-check` green the whole way, and a quote is what makes that
shift a reported defect instead of a silent one. The first never moved, which
is the point — nothing here could tell you that either way.

- `tests/docs-audit.test.js:609` is `test('with no index, a document nothing links to is named', () => {`
- `tests/docs-audit.test.js:662` is `test('with an index, unreachable is reported once, not twice', () => {`

The second asserts `orphans` comes back empty. This project declares an index,
so the branch that would populate
`orphans` never runs here — the empty result is the index case behaving as
built, not a gap in the check.

Orphans never fail a run. `defects()` opens at
`scripts/docs-audit.js:1175` (`function defects(r) {`) and sums drift, landed
plans, a broken index and diagrams; `orphans` is not a term in that sum.

### `binding: true`, seven at most

An ADR is a `decision` page and nothing else: there is no seventh role for it.
What sets some decisions apart is `binding: true` in the frontmatter — the
record changes how code is written from then on, rather than explaining why
something was done. `docs-check` reports the eighth and every one after it, in
filename order, and a record carrying `superseded_by` has stopped counting.
`scripts/map.js` lists them under **binding decisions**, which is where design
reads them; no injected block carries them. Land is where one is marked.

### Where records and judgements go, and what moves them

`bucketFor(projectRoot, kind)` (`lib/docs.js:274`) takes the declared bucket
whose path ends in `kind`. A project that declares none gets a fallback by tree
shape: an audience tree writes under `docs/90-agent/<kind>`, a phased, flat or
no-tree project under `docs/<kind>` (`lib/docs.js:277-278`). The writer prints
one line with the `docs.json` row that would declare it
(`lib/docs.js:279`, `role: 'report'`). `projectRootsFor`
(`lib/docs.js:314`) accepts an absolute project path when it is under the
registry root; a path outside it, or a project that does not exist, is reported
through `onWarn` as `project <given> outside <root>` or `not found`, and the
registry root is used (`lib/docs.js:315`, `lib/docs.js:329`, `lib/docs.js:332`, `lib/docs.js:339`).

Three more things the tree states about itself:

- `land.archivePlan` takes `cited` besides `true` and `false`
  (`lib/profile.js:24`, `cited`). `node scripts/archive.js refs <page.md>...` prints one
  class per page, and `--cited` acts on it (`scripts/archive.js:129-150`): a
  page still cited by code or a `reference` page is `promote`, one cited only by
  a decision, todo or plan page is `archive`, one cited by nothing is `delete`
  (`scripts/archive.js:108-118`, the class at `:116`).
- `docs.json` may carry `completions`, the page where TODO.md mode keeps
  completions; without it the default is
  the page held in `COMPLETIONS_PAGE` (`lib/todo.js:168`, `lib/todo.js:173-180`).
- `node scripts/docs-move.js --bucket <from>=<to>` moves one declared bucket and
  rewrites its row, leaving the preset alone (`scripts/docs-move.js:8`, `scripts/docs-move.js:15`).

## `docs-for <path>`

`node <plugin>/scripts/docs-check.js docs-for lib/hook.js` answers a
narrower question than a scan: which pages, right now, name this file as
their `source_of_truth` (`owner`), and which mention a symbol it declares
inside a backtick-quoted `name()` (`mentions`). It adds no finding of its
own and does not change `docs-check`'s exit code — a stage agent about to
edit a file runs it first to see who reads that file as reference before
writing anything.

## The list is the output, not the count

`docs-check` prints the findings themselves, not a summary of them — the role
counts at the top are in addition to the list, not instead of it. The list is
capped at `MAX_FINDINGS = 200`
(`scripts/docs-check.js:33`, `const MAX_FINDINGS = 200`) and says so when it
bites, so a run past that cap is the one case where the printed list is not the
whole of it. Short of the cap, comparing two branches is a `diff` rather than a
flag:

    git stash && node scripts/docs-check.js > /tmp/before.txt; git stash pop
    node scripts/docs-check.js > /tmp/after.txt
    diff /tmp/before.txt /tmp/after.txt

A headline count that moved from 22 to 21 says one finding went and says nothing
about whether a different one arrived. The list says both.

Neither `docs-check` nor `docs-audit` decides that two documents contradict each
other, because nothing mechanical can. What the sweep does is turn "read all
forty documents looking for disagreements" into "read these two — they describe
the same source file, and one has not been touched since before it changed".

## The audit stage, in short

`audit` asks one question: what is no longer true? Documents outlive the code they
describe, and a document read as current when it is not produces a confident wrong
answer — the failure this whole plugin exists to prevent.

There are two of these, and the difference between them is how often they are
worth running.

### Every time — the check

```
node <plugin>/scripts/docs-check.js [--root <dir>] [--role reference,plan]
```

A second to run, and it reports only what can be decided mechanically: a link
that no longer resolves, a `path:line` past the end of a file, a symbol nothing
declares, a `path:line` whose page quoted what it meant to point at and no
longer finds it there. Cheap enough to sit in front of every land.

**What is checked depends on the document's role**, which is why the tree below is
declared. An archive naming deleted code is an archive doing its job. A reference
page doing the same is the bug.

### Every fortnight or so — the sweep

**`/fankeel-audit` is the whole pass**: it runs all five scanners, reads the
shortlist they produce, and ends by offering the cleanup. Use it here, and use it
on its own — it does not need a task, so it is also the way to audit a repository
nobody is in the middle of.

```
node <plugin>/scripts/docs-audit.js [--root <dir>] [--since <days>]
```

The documentation half of the pass whose code half is three `fankeel-reviewer`
lenses asking for cuts, and the
same cadence: not on a typo fix, not skipped for a quarter. It asks the question
the check cannot — a page where every reference resolves and every symbol exists
can still describe a system that was replaced last month.

| | |
|---|---|
| **drift** | a reference document whose subject changed after it did, by more than the window. The finding worth the fortnight. |
| **landed plans** | a plan where everything named now exists or git has seen it deleted, and nobody has touched it for three days. A plan that declares itself `design-intent` is not judged at all — it is a statement of work not yet done, and the files it names are the ones it tells the reader to go read, not ones its being done would explain. That settle period is its own, not the drift window. Offer to archive; never move one unasked. |
| **the index** | entries pointing at nothing, and documents the index never learned about. Both directions, because the index is maintained by hand. |
| **diagrams** | a mermaid graph naming most of a directory is claiming to list it, so the files it leaves out read as files that do not exist. |
| **flow regions** | a generated flow region drifted from `lib/flows.js`, or names a flow it does not draw. Fixed by `node scripts/flows.js gen <page>`, never by hand. |
| **pairs** | two reference documents describing the same source file. Not a contradiction — the shortlist of places one could live. |
| **unresolved** | a `source_of_truth` entry naming a file that resolves to nothing. A typo and a legitimate sentence look identical while both are silent; this is what makes the typo visible. Context, not a defect. |
| **orphans, uncovered** | documents nothing links to, and directories no document names. Context, not defects. |
| **unfiled** | markdown sitting outside every bucket, so nothing above checked it. The fix is a bucket in `docs.json`, not an edit to the file — the file did nothing wrong. |
| **undeclared** | a reference page with no frontmatter contract at all, so its date is whatever git recorded rather than anyone saying they read it. One line, not a list: a project that has not adopted the convention wants to hear that it exists, not to have every page named at it. |

Only the first five fail the run. A command that always exits non-zero has an
exit code that means nothing.

Where no `docs.json` exists it infers the tree from the directories, so it is
worth running on a project that never opted in.

For the *code* half:

| | |
|---|---|
| always | three `fankeel-reviewer` lenses over the whole tree, cuts only — the fankeel-audit skill names them. Its scope is over-engineering only — it says nothing about documents. |

`node <plugin>/scripts/task.js show` is not the place to look for this; the audit
rules name knip and deptry, and the rules are injected while you are in that stage.

**Offer the cleanup at the gate, not before it.** A deep pass that archives
plans, merges two pages into one source of truth and deletes orphans is a large
change to something people navigate by memory. Report first, then ask, and let
the first option name the files rather than the intent.

[Back to the index](../../README.md) · [Back to the front page](../../../README.md)
