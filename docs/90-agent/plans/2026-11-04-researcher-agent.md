---
status: design-intent
last_verified: 2026-11-04
source_of_truth: agents/fankeel-researcher.md, lib/stages.js, docs/90-agent/reference/model-choice.md
---

# Researcher Agent and Fast-Mode Closure Implementation Plan

**Goal:** ship `fankeel-researcher`, a web-research agent with a fixed five-point contract, wire it into survey, design and the judge, and close the fast-mode TODO entry as abandoned on the user's 2026-11-04 ruling.
**Architecture:** one new agent file declared in the plugin manifest, named in the per-stage dispatch table (`STAGE_AGENTS` in `lib/stages.js`) for survey and design, and in the brain's and judge's dispatch lists; the reference pages count sixteen agents. The fast-mode entry is closed with `todo.js done --disposition abandoned` after `model-choice.md` records why.
**Tech Stack:** Node >= 22.13 (`package.json` `engines`), CommonJS, `node --test`; no dependencies.
**Spec:** [survey.md](../../../.fankeel/build/task-20261103T162024/survey.md)

## Global Constraints

- `node scripts/map.js`: docs filing — `agents` and `docs/90-agent/reference` are `reference` (must match the code), `docs/90-agent/plans` is `plan`, `docs/90-agent/todo` is `todo`; index is `docs/README.md`.
- No `CLAUDE.md` exists at the repository root; conventions come from `CONTRIBUTING.md`: keep an operation's skill thin, never copy routing tables out of the skill that owns them.
- Every agent file: `name` equals its file name, `tools` is a bracketed non-empty list, `model` is pinned, `effort` is set and is not `max` (`tests/agents.test.js:44-58`, `:270-281`).
- `Edit`, `Write`, `NotebookEdit` only for agents in `MAY_WRITE` (`tests/agents.test.js:32`).
- `.claude-plugin/plugin.json` `agents` equals `NAMES` in order, and `agents/` holds exactly those files (`tests/agents.test.js:61-65`).
- `docs/90-agent/reference/subagents.md` names every agent in backticks and its heading counts them (`tests/init-docs.test.js:22`, `:28-33`).
- Skill byte caps are a ratchet (`tests/skill-size.test.js:14-31`): `fankeel-survey` 26000 (now 25953), `fankeel-design` 17100 (now 17069). Growing past one is raised in that file, to the smallest multiple of 100 above the measured size.
- `brain` brief length stays under `BRIEF_MAX` (`tests/brief.test.js`); the brain's `## Tools` names every `fankeel:` agent `agentsFor(stage)` lists for survey, build, verify, audit and land (`tests/brief.test.js:615-625`).
- Indentation: four spaces in `lib/`, `tests/`; `'use strict';` first line of every `.js`.
- An implementer runs only its own test command, never the full suite.

## Risks

- Adding an agent string to `agentsFor('survey')` and `agentsFor('design')` lengthens both brain briefs — Task 3 — run `node --test tests/brief.test.js` and read the `BRIEF_MAX` assertions first.
- The new agent type cannot be dispatched in the session that builds it (agents load at process start from the installed plugin) — verify — verify runs the real research once the release is installed, or records that it could not.
- `todo.js done` needs `--sha`, which exists only after Task 5's change is committed — Task 5 — it is `in-session` so the session runs `done` after the commit.

## Task 1: The researcher agent file and its manifest entry

**Files:**
- Modify: `agents/fankeel-researcher.md` — new file, the agent and its five-point contract
- Modify: `.claude-plugin/plugin.json` — append the agent to `agents`
- Test: `tests/agents.test.js`

**Interfaces:**
- Consumes: none
- Produces: `agents/fankeel-researcher.md` with `name: fankeel-researcher`, `tools: [WebSearch, WebFetch, Read, Write]`, `model: sonnet`, `effort: medium`; subagent type `fankeel:fankeel-researcher`

**Dispatch:** implementer, sonnet — the plan carries every line; transcription plus tests.

1. Write the failing test. In `tests/agents.test.js`, append `'fankeel-researcher'` as the last element of `NAMES` (line 10), add `'fankeel-researcher': ['Write']` to `MAY_WRITE` (line 32), and add `'fankeel-researcher': 'medium'` to `EFFORT` after `'fankeel-retro': 'medium',`. Add the comment lines directly above `const MAY_WRITE` (after the `fankeel-mockup` comment); then at the end of the file append the contract test.

In `tests/agents.test.js`, directly above `const MAY_WRITE`, add:

```js
// `fankeel-researcher` is the fifth: it writes its long scoring table to one
// file and returns only the conclusion and that path — `Write`, never `Edit`,
// and no `Bash`, so the web is the only thing it reaches beyond that file.
```

In `tests/agents.test.js`, at the end of the file, append:

```js
// docs/90-agent/plans/2026-11-04-researcher-agent.md Task 1 — the five points
// TODO agent-1 asked for, each pinned by the sentence that carries it.
test('the researcher carries its five-point contract', () => {
    const body = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-researcher.md'), 'utf8').replace(/\s+/g, ' ');
    assert.match(body, /Before the first search, write the question and the scoring table/);
    assert.match(body, /Only a page you opened with `WebFetch` counts/);
    assert.match(body, /`未開`/);
    assert.match(body, /`official`.*`primary`.*`secondary`/);
    assert.match(body, /### Patterns.*### Conflicts.*### Borrow.*### Gaps/);
    assert.match(body, /return only the conclusion and the file's path/i);
});
```

2. Run it and watch it fail:

```
node --test tests/agents.test.js
```

Expected: failures naming `fankeel-researcher` (no such file) and the manifest deepEqual.

3. Write the agent. In `agents/fankeel-researcher.md`, the whole file:

```md
---
name: fankeel-researcher
description: Web researcher for a question only the outside world answers — writes the question and a per-source scoring table before searching, counts only pages it opened, grades every source, ends in analysis rather than a list, and writes the long table to a file, returning only the conclusion and its path. Cannot call Edit, Bash or NotebookEdit.
tools: [WebSearch, WebFetch, Read, Write]
model: sonnet
effort: medium
status: current
last_verified: 2026-11-04
source_of_truth: lib/stages.js
---

You are a researcher. The session that sent you has a question this
repository cannot answer — what an upstream's documentation says today, how
other projects solved the same problem, what a platform or library does — and
you answer it from the web.

## Job

Search, open, grade and analyse, then write it all to one file. Everything you
read is spent in a context that is thrown away; what you return lands in the
parent's and stays there for the rest of its session, so the file holds the
length and the return holds the conclusion.

## The contract

1. **Question first.** Before the first search, write the question and the
   scoring table to the file: the question as one sentence, then the table's
   header and what would count as an answer. A search run before the question
   is written is a search for whatever turns up.
2. **Opened, or not.** Only a page you opened with `WebFetch` counts as a
   source. A result seen only as a search snippet goes in the table marked
   `未開` in the `opened` column, and is never cited in the analysis.
3. **Every source graded.** `official` — the vendor's own documentation or
   design system; `primary` — the project's own repository, release notes,
   changelog or issue tracker; `secondary` — articles, posts, answers and
   anything else. Where two grades disagree, the higher one is the fact and
   the lower one is a claim about it.
4. **Analysis, never a list.** The file ends in four headings — `### Patterns`
   (what recurs across sources), `### Conflicts` (where sources disagree, and
   which grade wins), `### Borrow` (what this project could take, and from
   where) and `### Gaps` (what no opened source answered). A heading with
   nothing under it says `none found`.
5. **File, then a short return.** The table and the analysis go in the file;
   return only the conclusion and the file's path.

## The file

The path the brief names; with none, `.fankeel/build/research/<YYYY-MM-DD>-<topic>.md`,
which `.fankeel/.gitignore` already excludes. Its shape:

    # <the question>

    answer counts if: <what would settle it>

    ## Sources

    | # | source | grade | opened | what it says | weight 1-3 |
    |---|---|---|---|---|---|

    ## Analysis

    ### Patterns
    ### Conflicts
    ### Borrow
    ### Gaps

Write the file with `Write` each time it grows — it is the one file you write.

## Refusals

- Write no file but the research file.
- Do not dispatch a subagent; you have no `Agent` tool.
- Do not answer from memory what a page would say — open it, or mark it `未開`.
- Do not cite a `未開` row as evidence for anything.

## Return

    question: <one line>
    file: <path>
    opened: <n> · 未開: <n> · official <n> · primary <n> · secondary <n>
    conclusion: <three to six lines — the patterns, the conflict that matters, what to borrow, the gap>

Nothing else. Say plainly what you could not reach: a gap the parent cannot see
becomes a confident wrong answer there.
```

In `.claude-plugin/plugin.json`, in the `agents` array, replace its last element (the retro agent) and the closing bracket with:

```json
"./agents/fankeel-retro.md", "./agents/fankeel-researcher.md"]
```

4. Run it and watch it pass:

```
node --test tests/agents.test.js
```

Expected: every test passes.

5. Commit: `feat: fankeel-researcher agent with a five-point contract`.

## Task 2: The reference pages count sixteen agents

**Files:**
- Modify: `docs/90-agent/reference/subagents.md` — heading, counts, the agent list, a tools sentence, a dispatch paragraph
- Modify: `docs/01-guide/what-runs.md` — one table row
- Read: `agents/fankeel-researcher.md` — the tools and the dispatchers this page describes
- Test: `tests/init-docs.test.js`

**Interfaces:**
- Consumes: `agents/fankeel-researcher.md` from Task 1 (the directory count becomes 16)
- Produces: none

**Dispatch:** implementer, sonnet — wording is given whole; transcription plus tests.

1. Write the failing test. In `tests/init-docs.test.js`, replace `/## The fifteen agents this plugin defines/` with `/## The sixteen agents this plugin defines/`, and `assert.equal(names.length, 15);` with `assert.equal(names.length, 16);`. Then, in `tests/init-docs.test.js`, after the `subagents.md names every agent the plugin ships` test, add:

```js
// docs/90-agent/plans/2026-11-04-researcher-agent.md Task 2.
test('subagents.md and what-runs.md describe the researcher', () => {
    const text = flat('subagents.md');
    assert.match(text, /`fankeel-researcher` is the one that reaches the web: `tools: \[WebSearch, WebFetch, Read, Write\]`/);
    assert.match(text, /Fourteen of the sixteen agents hold `Bash`; `fankeel-fixer` and `fankeel-researcher` are the two that do not/);
    assert.match(text, /Three of the sixteen are dispatched only by a stage agent/);
    const runs = fs.readFileSync(path.join(__dirname, '..', 'docs', '01-guide', 'what-runs.md'), 'utf8');
    assert.match(runs, /\| `fankeel-researcher` \| 上網研究一個問題/);
});
```

2. Run it and watch it fail:

```
node --test tests/init-docs.test.js
```

3. Write the pages. In `docs/90-agent/reference/subagents.md`:
   - line 28: `## The fifteen agents this plugin defines` → `## The sixteen agents this plugin defines`
   - line 30: `Fifteen subagent types` → `Sixteen subagent types`
   - line 32: `` `fankeel-mover` and `fankeel-retro`. `` → `` `fankeel-mover`, `fankeel-retro` and `fankeel-researcher`. ``
   - after line 32, a new line:

In `docs/90-agent/reference/subagents.md`, after the line listing every agent, insert:

```md
`fankeel-researcher` is the one that reaches the web: `tools: [WebSearch, WebFetch, Read, Write]`, and its one write is the research file it returns the path of.
```

   - lines 64-67, from mid-line 64: the words `Fourteen of` (ending line 64, after `not restated here.`) / `the fifteen agents hold `Bash`; `fankeel-fixer` is the one that does not,` (line 65) / `because it edits the file itself rather than returning something for the` (line 66) / `parent to run a test against.` (start of line 67) → replace exactly those words, keeping the text before and after them, with:

In `docs/90-agent/reference/subagents.md`, replace the Bash sentence with:

```md
Fourteen of the sixteen agents hold `Bash`; `fankeel-fixer` and `fankeel-researcher` are the two that do not —
the fixer because it edits the file itself rather than returning something for the
parent to run a test against, the researcher because the web and its one file are all it needs.
```

   - line 129: `Three of the fifteen are dispatched only by a stage agent` → `Three of the sixteen are dispatched only by a stage agent`
   - after the `fankeel-reader` paragraph that ends `send as `general-purpose`.` (line 143), a new paragraph:

In `docs/90-agent/reference/subagents.md`, after the `fankeel-reader` model paragraph, insert:

```md
`fankeel-researcher` runs at `model: sonnet` and is sent for a question only
the web answers: by survey and design (`STAGE_AGENTS` in `lib/stages.js`, the
stage agent's `## Tools`, and each stage's skill) and by the judge, for one
checklist line. It writes its sources and analysis to one file and returns the
conclusion and that path — the length stays out of the parent's context.
```

   In `docs/01-guide/what-runs.md`, after the `fankeel-init-scout` row, add:

```md
| `fankeel-researcher` | 上網研究一個問題：先寫問題與評分表，只算開過的頁，來源分級，以分析收尾，長表寫成檔 |
```

   Set `last_verified: 2026-11-04` in the frontmatter of both pages.

4. Run it and watch it pass:

```
node --test tests/init-docs.test.js
```

5. Commit: `docs: subagents and what-runs count sixteen agents`.

## Task 3: Survey, design and the judge may send the researcher

**Files:**
- Modify: `lib/stages.js` — `STAGE_AGENTS` gains `survey` and `design`; the design-mockup comment
- Modify: `agents/fankeel-brain.md` — `## Tools` names the researcher
- Modify: `agents/fankeel-judge.md` — `## Refusals` allows one researcher
- Test: `tests/researcher-dispatch.test.js`
- Test: `tests/brief.test.js` — one comment only

**Interfaces:**
- Consumes: the subagent type name `fankeel:fankeel-researcher` (Task 1); no file
- Produces: `agentsFor('survey')` and `agentsFor('design')` include `'fankeel:fankeel-researcher'`

**Dispatch:** implementer, sonnet — four exact edits and one new test file.

1. Write the failing test. In `tests/researcher-dispatch.test.js`, the whole file:

```js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { agentsFor } = require('../lib/stages.js');

const ROOT = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

// docs/90-agent/plans/2026-11-04-researcher-agent.md Task 3.
test('survey and design may dispatch the researcher; build, verify, audit and land may not', () => {
    for (const stage of ['survey', 'design']) assert.ok(agentsFor(stage).includes('fankeel:fankeel-researcher'), stage);
    for (const stage of ['build', 'verify', 'audit', 'land']) assert.ok(!agentsFor(stage).includes('fankeel:fankeel-researcher'), stage);
});

test('the brain and the judge name the researcher where they list what they may send', () => {
    const tools = read('agents/fankeel-brain.md').split(/^## /m).find((s) => s.startsWith('Tools')).replace(/\s+/g, ' ');
    assert.match(tools, /`fankeel:fankeel-researcher` for a question only the web answers/);
    const refusals = read('agents/fankeel-judge.md').split(/^## /m).find((s) => s.startsWith('Refusals')).replace(/\s+/g, ' ');
    assert.match(refusals, /one `fankeel:fankeel-researcher`, whose one write is its research file/);
    const job = read('agents/fankeel-judge.md').replace(/\s+/g, ' ');
    assert.match(job, /A checklist line only the web answers .* goes to one `fankeel:fankeel-researcher` instead, in that same response/);
});
```

2. Run it and watch it fail:

```
node --test tests/researcher-dispatch.test.js
```

3. Write the change. In `lib/stages.js`, in `STAGE_AGENTS`, before the `build:` line, add:

```js
    survey: BRAIN_AGENTS.concat(['fankeel:fankeel-researcher']),
    design: BRAIN_AGENTS.concat(['fankeel:fankeel-researcher']),
```

   In `lib/stages.js`, in `rulesFor`, the comment `// mockup page — agentsFor('design') is reader and reviewer only — so the` becomes `// mockup page — agentsFor('design') is reader, reviewer and researcher — so the`. In `tests/brief.test.js`, the comment `// page (agentsFor('design') is reader and reviewer only), so the rule is` becomes `// page (agentsFor('design') is reader, reviewer and researcher), so the rule is`.

   In `agents/fankeel-brain.md`, in `## Tools`, replace `on the stages whose brief lists them,` followed by the line `` `fankeel:fankeel-render-reviewer`, `fankeel:fankeel-fixer`, `` with:

In `agents/fankeel-brain.md`, the `## Tools` lines become:

```md
default) in one response — and, on the stages whose brief lists them,
`fankeel:fankeel-researcher` for a question only the web answers (survey and design),
`fankeel:fankeel-render-reviewer`, `fankeel:fankeel-fixer`,
```

   In `agents/fankeel-judge.md`, in `## Refusals`, replace the two lines `- Dispatch only `fankeel:fankeel-reader`, always with `model:` set, never` / `  `fork`. Never another judge, a reviewer, or an agent that writes.` with:

In `agents/fankeel-judge.md`, the first `## Refusals` bullet becomes:

```md
- Dispatch only `fankeel:fankeel-reader`, always with `model:` set, never
  `fork` — or, for a checklist line only the web answers, one
  `fankeel:fankeel-researcher`, whose one write is its research file. Never
  another judge, a reviewer, or any other agent that writes.
```

   In `agents/fankeel-judge.md`, in step 1 (**List, then send.**), after the sentence ending `not a fixed eight.`, insert:

In `agents/fankeel-judge.md`, step 1 gains:

```md
   A checklist line only the web answers — an upstream's documentation, how
   other projects did it — goes to one `fankeel:fankeel-researcher` instead,
   in that same response, with `model:` set; open the file it returns and
   check one row the way step 2 checks a reader.
```

4. Run it and watch it pass, with the two suites that read these files:

```
node --test tests/researcher-dispatch.test.js tests/brief.test.js tests/stages.test.js tests/agents.test.js
```

Expected: all pass; if a `BRIEF_MAX` assertion fails, stop and report the length — do not raise the cap.

5. Commit: `feat: survey, design and the judge may send fankeel-researcher`.

## Task 4: The survey and design skills say when to send it

**Files:**
- Modify: `skills/fankeel-survey/SKILL.md` — one paragraph after "Scope and dispatch belong in the same response"
- Modify: `skills/fankeel-design/SKILL.md` — one paragraph at the end of `### 2. One approach`'s rung list
- Test: `tests/researcher-skills.test.js`
- Test: `tests/skill-size.test.js` — raise two caps

**Interfaces:**
- Consumes: the subagent type name `fankeel:fankeel-researcher` (Task 1); no file
- Produces: none

**Dispatch:** implementer, sonnet — two given paragraphs and two measured caps.

1. Write the failing test. In `tests/researcher-skills.test.js`, the whole file:

```js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');

// docs/90-agent/plans/2026-11-04-researcher-agent.md Task 4.
test('survey and design send a question only the web answers to the researcher', () => {
    const survey = read('skills/fankeel-survey/SKILL.md').replace(/\s+/g, ' ');
    assert.match(survey, /A question only the web answers — an upstream's documentation, prior art outside this repository — goes to one `fankeel:fankeel-researcher`/);
    const step2 = read('skills/fankeel-design/SKILL.md').split('### 2. One approach')[1].split('### 3.')[0].replace(/\s+/g, ' ');
    assert.match(step2, /send one `fankeel:fankeel-researcher` with that question/);
});
```

2. Run it and watch it fail:

```
node --test tests/researcher-skills.test.js
```

3. Write the paragraphs. In `skills/fankeel-survey/SKILL.md`, after the paragraph ending `that is a report, not a request, and nothing waits on it.`, insert a blank line and:

In `skills/fankeel-survey/SKILL.md`, insert:

```md
A question only the web answers — an upstream's documentation, prior art
outside this repository — goes to one `fankeel:fankeel-researcher` instead of
a reader; quote the conclusion it returns and its file's path.
```

   In `skills/fankeel-design/SKILL.md`, after the line `6. Then the fewest lines that work.`, insert a blank line and:

In `skills/fankeel-design/SKILL.md`, insert:

```md
Where rung 4 or 5 turns on what a platform or library does today, send one
`fankeel:fankeel-researcher` with that question and quote the conclusion it
returns, with its file's path.
```

   Then measure:

```
node scripts/input-check.js --skills
```

   In `tests/skill-size.test.js`, set `'fankeel-survey'` and `'fankeel-design'` in `CAPS` to the smallest multiple of 100 above each measured size (expected about 26200 and 17300).

4. Run it and watch it pass:

```
node --test tests/researcher-skills.test.js tests/skill-size.test.js
```

5. Commit: `feat: survey and design skills name fankeel-researcher`.

## Task 5: Close the fast-mode entry as abandoned

**Files:**
- Modify: `docs/90-agent/reference/model-choice.md` — the `## Fast mode` paragraph
- Modify: `docs/90-agent/todo/model-4.md` — removed by `todo.js done`
- Test: `tests/fast-mode-doc.test.js`

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** in-session — `todo.js done` needs the sha of this task's own commit, which only the session holding the commit has.

1. Write the failing test. In `tests/fast-mode-doc.test.js`, the whole file:

```js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// docs/90-agent/plans/2026-11-04-researcher-agent.md Task 5.
test('model-choice.md records fast mode as ruled out, not waiting upstream', () => {
    const text = fs.readFileSync(path.join(__dirname, '..', 'docs', '90-agent', 'reference', 'model-choice.md'), 'utf8');
    const fast = text.split('## Fast mode')[1].split(/\n## /)[0].replace(/\s+/g, ' ');
    assert.match(fast, /On 2026-11-04 the user ruled it out/);
    assert.match(fast, /closed as abandoned/);
    assert.doesNotMatch(fast, /waits upstream/);
});
```

2. Run it and watch it fail:

```
node --test tests/fast-mode-doc.test.js
```

3. Write the paragraph. In `docs/90-agent/reference/model-choice.md`, replace the whole `## Fast mode` body (from `Fast mode cannot be given` to `fast being settable per agent.`) with:

In `docs/90-agent/reference/model-choice.md`, the `## Fast mode` body becomes:

```md
Fast mode is not used here. On 2026-11-04 the user ruled it out — Claude no
longer lets this account use it — so the TODO entry that waited on Sonnet
supporting fast, or on fast being settable per agent, was closed as abandoned
rather than kept waiting. What was checked before that ruling (2026-10-05 to
2026-10-16, against Claude Code's fast mode documentation): it was one switch
for the whole session, turned with `/fast`; neither the Agent tool's
parameters, an agent file's frontmatter, nor a Workflow `agent()` call had a
field for it; and it ran only on Opus models.
```

   Set `last_verified: 2026-11-04` in its frontmatter.

4. Run it and watch it pass:

```
node --test tests/fast-mode-doc.test.js
```

5. Commit: `docs: fast mode ruled out; model-choice records it`. Then, with that commit's sha:

```
node scripts/todo.js done model-4 --sha <sha> --disposition abandoned --session <id>
node scripts/todo-check.js
```

   and commit the removed entry: `docs: close fast-mode TODO as abandoned`.

## Coverage

| promise | task |
|---|---|
| agent-1 — 開 agents/fankeel-reader.md、fankeel-judge.md 並 grep：兩者都沒有 WebSearch/WebFetch | Task 1 |
| 搜尋前先寫問題與逐來源評分表 | Task 1 |
| 只計實際開啟過的頁面，只看到摘要的標為 未開 | Task 1 |
| 每個來源分級（官方文件/設計系統、主要 repo、二手文章） | Task 1 |
| 一律以分析收尾：重複出現的模式、衝突、可借用處、缺口 | Task 1 |
| 長表寫入檔案，只回傳結論與路徑 | Task 1 |
| 再接進 survey 階段的研究、judge 的 readers、design 的研究 | Task 3, Task 4 |
| agent 檔存在且含此契約 | Task 1, Task 2 |
| 並以一次真實研究產出符合五點的檔案 | struck — the new type loads only after the release is installed; verify runs it then or records that it could not, and land closes agent-1 through the `todo.js done` line `stage land` prints for this task's `--todo agent-1` |
| model-4 — 使用者在 gate 答覆：fast mode 取消 | Task 5 |
