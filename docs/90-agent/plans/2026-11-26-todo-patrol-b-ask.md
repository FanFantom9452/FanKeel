---
status: design-intent
task: task-20261126T144538
date: 2026-11-26
---

# TODO 全表盤點 group B ask Implementation Plan

**Goal:** the judge records every earlier decision its brief missed as a `missed:` line (judge-11), and fankeel-ask checks for earlier judgements with `why.js --files` before every brief and writes the result as `related:` (ask-7).
**Architecture:** both changes are agent and skill text, each held by a text test; Task 1 also runs `judge.js record` once in its test to show a `missed:` line lands at line start in the filed record, so `git grep -c "^missed:"` counts it. The why.js forms and the `related:` header come from group A unchanged, as the index's 共用介面 writes them.
**Tech Stack:** Node >=22.13 (`package.json` engines), `node:test` with `node:assert/strict`, zero npm dependencies.
**Spec:** [survey.md](../records/task-20261126T144538/survey.md)
**Planned at:** cf4e5fd27

Upstream of both entries: docs/90-agent/judgements/2026-11-26-qmd-local-search.md §七 :252 (ask-7) and :253 (judge-11), pick :92, would flip if :100.

## Global Constraints

- Zero dependencies: `package.json` has no `dependencies`; the qmd-local-search judgement (:136, :313) forbids npm packages or outside programs for all five entries of its group.
- Node floor `>=22.13` (`package.json` `engines.node`).
- Tests are `node:test` files under `tests/*.test.js`, `'use strict';` first, 4-space indent as in `tests/judge-reply.test.js`; temp dirs come from `tests/tmp.js`, never the system temp.
- An implementer runs only its own test file (`node --test tests/<file>.test.js`); the parent runs `node scripts/suite.js --fast` before committing the group.
- Existing text tests over the two files stay green: `tests/why-skills.test.js:12` needs `scripts/why.js <詞或路徑>` in skills/fankeel-ask/SKILL.md, `tests/skill-altitude-text.test.js:24-29`, `tests/inflight-text.test.js:62-67`, `tests/fanout-text.test.js:14` and `tests/researcher-dispatch.test.js:21-23` read agents/fankeel-judge.md — do not reword the sentences they match.
- Do not touch the skill's or agent's `version:` / `last_verified:` frontmatter; the release bump is done once at land (version.js from the source repo).
- Shapes from group A, copied from the index's 共用介面, not re-derived: `node scripts/why.js <term>[,<alias>...] [<term>...]`; `node scripts/why.js --files <groups...>`; `related: <path>[, <path>...]` or `related: none (<terms tried>)`, copied by `judge.js record` into frontmatter as `related:`.
- Closing judge-11 and ask-7 goes through `record.js write` at land, not by editing the entry files.

## Risks

- Group A ships a different flag or header shape than the 共用介面 row — Task 2 — before step 1, open the index's `## 共用介面` and `scripts/why.js` usage text; if `--files` or the comma alias form differs, stop and report rather than writing the skill text against it.
- `judge.js record` before group A lands treats `related: none (...)` as the record's title — Task 1 step 3 — the test brief puts `# Which search?` first, so the title is that line whether or not A's HEADER is in.
- `record` rewrites answer lines (indent, quoting) so `^missed:` no longer matches — Task 1 — the third test fails on it; if it does, report it as a finding against group A's judge.js (its judgement `related:` row in 共用介面), do not edit it.
- "下一份 brief 帶 `related:` 行" (ask-7 done condition) cannot be tested inside this plan — Coverage — it is checked on the next `/fankeel-ask` after land.

## Task 1: judge writes `missed:` for an earlier decision the brief missed

**Files:**
- Modify: `agents/fankeel-judge.md` — two paragraphs and one indented line in `## Return`, after the `## Summary` description (after the line `spot-checks showed, and how those led to \`pick:\`.`), before `## Refusals`
- Read: `scripts/judge.js` — group A's `record` subcommand, run by the test, not changed
- Read: `lib/registry.js` — `ensureLayout`, `writeSession` for the test fixture
- Read: `tests/tmp.js` — temp dir helper
- Read: `tests/judge-reply.test.js` — the record fixture this test copies
- Test: `tests/judge-missed.test.js`

**Interfaces:**
- Consumes: judgement `related:` from group A — `related: <path>[, <path>...]` or `related: none (<terms tried>)`; `scripts/judge.js` from group A — `judge.js record --session <id> --brief <p> --answer <p> --slug <s> --model <m> --root <d> --project <d>` files the answer whole under the judgements bucket, run by the test and not changed
- Produces: `missed: <the terms the brief tried, or "none"> → <that page's path>` at the start of a `## Summary` line

**Dispatch:** implementer, sonnet — the plan carries the text and the test; transcription plus one run.

1. Write the failing test.

In `tests/judge-missed.test.js`, the whole file:

```js
'use strict';

// judge-11: a judge whose readers find an earlier decision the brief said was
// not there writes `missed:` at the start of a Summary line, so
// `git grep -c "^missed:"` over the judgements bucket counts them
// (docs/90-agent/judgements/2026-11-26-qmd-local-search.md:253).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const ROOT = path.join(__dirname, '..');
const SCRIPT = path.join(ROOT, 'scripts', 'judge.js');
const A = 'aaaaaaaa-1111-2222-3333-666666666666';
const flat = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8').replace(/\s+/g, ' ');

test('the judge writes missed: when a reader finds what the brief said was not there', () => {
    const t = flat('agents/fankeel-judge.md');
    assert.match(t, /`related: none \(<terms tried>\)`, or that carries no `related:` line/);
    assert.match(t, /write one line per page in `## Summary`, at the very start of the line/);
    assert.match(t, /missed: <the terms the brief tried, or "none"> → <that page's path>/);
    assert.match(t, /A page the brief's `related:` already lists is not a miss/);
});

test('the missed: rule sits in ## Return, before ## Refusals', () => {
    const t = flat('agents/fankeel-judge.md');
    const ret = t.indexOf('## Return');
    const rule = t.indexOf('missed: <the terms');
    const refusals = t.indexOf('## Refusals');
    assert.ok(ret > -1 && rule > ret && rule < refusals, 'inside ## Return');
});

test('record keeps a missed: line at the start of its line, so git grep -c "^missed:" counts it', () => {
    const root = tmp('fankeel-judge-missed-');
    registry.ensureLayout(root);
    registry.writeSession(root, A, { task: 'find docs', stage: 'design', route: ['survey', 'design'], active: true, claims: [],
        started: new Date().toISOString(), updated: new Date().toISOString() });
    fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
    fs.writeFileSync(path.join(root, 'docs', 'README.md'), '# docs\n\n## Judgements\n\n| question | record |\n|---|---|\n\n## Roles\n');
    fs.writeFileSync(path.join(root, 'brief.md'), '# Which search?\n\nrelated: none (search,搜尋)\n');
    fs.writeFileSync(path.join(root, 'answer.md'),
        'pick: a\nwhy: enough\n\n## 白話\n\n選 a。\n\n## Summary\n\nmissed: search,搜尋 → docs/judgements/2026-11-18-search-scope.md\n');
    execFileSync(process.execPath, [SCRIPT, 'record', '--session', A, '--brief', path.join(root, 'brief.md'),
        '--answer', path.join(root, 'answer.md'), '--slug', 'search', '--model', 'fable', '--root', root, '--project', root], { encoding: 'utf8' });
    const dir = path.join(root, 'docs', 'judgements');
    const name = fs.readdirSync(dir).find((f) => f.endsWith('-search.md'));
    assert.ok(name, 'record filed the judgement');
    const text = fs.readFileSync(path.join(dir, name), 'utf8');
    assert.equal((text.match(/^missed:/gm) || []).length, 1);
});
```

2. Run it and watch the first two tests fail (the third may already pass; it pins `record`'s behaviour).

```sh
node --test tests/judge-missed.test.js
```

3. Write the rule.

In `agents/fankeel-judge.md`, after the paragraph ending `spot-checks showed, and how those led to \`pick:\`.` and before `## Refusals`, insert:

```md

A brief whose header reads `related: none (<terms tried>)`, or that carries no
`related:` line, said nothing on its topic was decided before. When a reader
finds a judgement or decision page on that topic anyway, write one line per
page in `## Summary`, at the very start of the line, nothing before it:

    missed: <the terms the brief tried, or "none"> → <that page's path>

A page the brief's `related:` already lists is not a miss. These lines are the
count a rejudge waits on: after each record the session sums
`git grep -c "^missed:"` over the judgements bucket (fankeel-ask step 3c), and
the 2026-11-26 qmd-local-search judgement is rejudged at 8.
```

4. Run it and watch it pass.

```sh
node --test tests/judge-missed.test.js tests/inflight-text.test.js tests/fanout-text.test.js tests/researcher-dispatch.test.js
```

5. Commit: `agents/fankeel-judge.md`, `tests/judge-missed.test.js` — `feat: judge-11 judge writes missed: for an earlier decision the brief missed`.

## Task 2: fankeel-ask checks earlier judgements before every brief

**Files:**
- Modify: `skills/fankeel-ask/SKILL.md` — a `**Earlier judgements, before every brief.**` paragraph in step 1, and a `**3c. Count \`missed:\`.**` paragraph after 3b, before step 4
- Read: `scripts/why.js` — group A's `--files` and comma alias forms, named in the text, not changed
- Read: `docs/90-agent/plans/2026-11-26-todo-patrol-index.md` — `## 共用介面`, the shapes the text must match
- Test: `tests/why-skills.test.js`

**Interfaces:**
- Consumes: `why.js` term groups and `why.js --files` from group A — `node scripts/why.js --files <groups...>`, commas join aliases into one group; judgement `related:` from group A — `related: <path>[, <path>...]` or `related: none (<terms tried>)`; `missed: <the terms the brief tried, or "none"> → <that page's path>` (Task 1)
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries the text and the tests; transcription plus one run.

1. Write the failing tests.

In `tests/why-skills.test.js`, append at the end of the file:

```js

const flat = (rel) => read(rel).replace(/\s+/g, ' ');

// ask-7: docs/90-agent/judgements/2026-11-26-qmd-local-search.md:252 — every
// brief is preceded by why.js --files and carries a related: line.
test('fankeel-ask runs why.js --files before every brief and writes related:', () => {
    const t = flat('skills/fankeel-ask/SKILL.md');
    assert.match(t, /Before writing any brief, run `node <plugin>\/scripts\/why\.js --files <中文叫法>,<english name> \[<group>\.\.\.\]`/);
    assert.match(t, /`related: <path>, <path>`/);
    assert.match(t, /`related: none \(<terms tried>\)`, the groups exactly as passed/);
    assert.match(t, /copies the line into the record's frontmatter as `related:`/);
});

test('the related: rule is part of step 1, before the judge is dispatched', () => {
    const t = flat('skills/fankeel-ask/SKILL.md');
    const rule = t.indexOf('**Earlier judgements, before every brief.**');
    assert.ok(rule > t.indexOf('1. **Run `node <plugin>/scripts/judge.js open'), 'after step 1 opens');
    assert.ok(rule < t.indexOf('2. **Dispatch it once**'), 'before step 2');
});

// judge-11's count: the session sums the judges' missed: lines after record.
test('fankeel-ask counts missed: after record and rejudges at eight', () => {
    const t = flat('skills/fankeel-ask/SKILL.md');
    assert.match(t, /\*\*3c\. Count `missed:`\.\*\*/);
    assert.match(t, /git grep -c "\^missed:" -- <judgements bucket>/);
    assert.match(t, /At 8 or more, open a TODO with `todo\.js new --from/);
    const c = t.indexOf('**3c. Count');
    assert.ok(c > t.indexOf('**3b. If record prints'), 'after 3b');
    assert.ok(c < t.indexOf('4. **Say what the stage accepted'), 'before step 4');
});
```

2. Run it and watch the three new tests fail.

```sh
node --test tests/why-skills.test.js
```

3. Write the step 1 rule.

In `skills/fankeel-ask/SKILL.md`, step 1, after the line `to read, what counts as an answer, and the answer's shape.` and before `**Pasted images.**`, insert:

```md

   **Earlier judgements, before every brief.** Before writing any brief, run
   `node <plugin>/scripts/why.js --files <中文叫法>,<english name> [<group>...]`
   — each argument is one group, commas join the names one topic goes by in
   either language, and a file is listed only when every group hits. Each
   judgement or decision page it lists that bears on the question goes on one
   header line of the brief, right after `sources:` where there is one:
   `related: <path>, <path>`. When none bears on it, write
   `related: none (<terms tried>)`, the groups exactly as passed. `judge.js
   record` copies the line into the record's frontmatter as `related:`.
```

4. Write the 3c count.

In `skills/fankeel-ask/SKILL.md`, after the 3b paragraph ending `follow the person's answer as given, no further follow-up.` and before `4. **Say what the stage accepted`, insert:

```md
   **3c. Count `missed:`.** When the filed record has a line opening
   `missed:` (the judge writes one per earlier page its brief missed), run
   `git grep -c "^missed:" -- <judgements bucket>` and add up the counts. At
   8 or more, open a TODO with `todo.js new --from <the judgement that waits on the count>`
   to rejudge it — in this repository docs/90-agent/judgements/2026-11-26-qmd-local-search.md.

```

5. Run it and watch it pass, with the two other text tests over this skill.

```sh
node --test tests/why-skills.test.js tests/skill-altitude-text.test.js tests/inflight-text.test.js
```

6. Commit: `skills/fankeel-ask/SKILL.md`, `tests/why-skills.test.js` — `feat: ask-7 fankeel-ask checks earlier judgements before every brief`.

## Coverage

| promise | task |
|---|---|
| judge-11 判官｜搜漏了沒有記下 — agents/fankeel-judge.md 沒有 `missed:`（grep 無命中）— do now | Task 1 |
| judge-11 完成條件：agent 文字測試；`git grep -c "^missed:" -- docs/90-agent/judgements` 數得出來 | Task 1 |
| judge-11 完成條件：滿 8 筆時開一題重判 | Task 2 (3c) |
| ask-7 ask｜提問前不查舊判決 — skills/fankeel-ask/SKILL.md:108 只在問「為什麼」時跑 why.js，沒有 `related:` — do now | Task 2 |
| ask-7 完成條件：skill 文字測試鎖住這條規則 | Task 2 |
| ask-7 完成條件：下一份 brief 帶 `related:` 行 | struck — observed on the next `/fankeel-ask` after land; no task in this plan can produce a real brief |
