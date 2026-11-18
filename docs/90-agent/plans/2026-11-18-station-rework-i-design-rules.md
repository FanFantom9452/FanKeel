---
status: design-intent
last_verified: 2026-11-18
---

# I design rules — situation first, and a mockup agent that reviews itself — Implementation Plan

**Goal:** design.md carries a confirmed `## Situation` before any mockup is drawn, `lib/situation.js` says when it does not, and the mockup agent dispatches its own render and module reviews so only their conclusions reach the design session.
**Architecture:** One pure function, `situationProblem(designText)`, in a new `lib/situation.js` — group A's hook calls it before a `fankeel:fankeel-mockup` dispatch. The rest is prose: design skill steps 1, 3 and 8, the design stage's per-prompt rules in `lib/stages.js`, and the two agent files. The render reviewer still has no Write, so whoever dispatches it (now the mockup agent in design) saves its return. A `missing Q<n>` is also written as a `stuck: Q<n> …` line, so `lib/shots.js`'s existing `stuck:` reader and `ledger.js --render` refuse it without a code change.
**Tech Stack:** Node >=22.13 (`package.json` `engines`), CommonJS, `node:test` + `node:assert/strict`; no dependency added.
**Spec:** [../../../.fankeel/build/task-20261118T051205/design.md](../../../.fankeel/build/task-20261118T051205/design.md)
**Planned at:** d33c7abd4

Index: [2026-11-18-station-rework-index.md](2026-11-18-station-rework-index.md) — row I. Exposes `situationProblem` (`## 共用介面`, used by group A). Depends on nothing.

## Global Constraints

From `node scripts/map.js` (HEAD d33c7abd4) and `CONTRIBUTING.md` (there is no `CLAUDE.md` or `AGENTS.md` in this repository):

- `lib/*.js` holds pure functions tested directly; nothing in `lib/` reaches into `scripts/` or `hooks/` — only the other direction (`CONTRIBUTING.md`, Scope table, Core logic row). `lib/situation.js` reads no file: it takes design.md's text.
- Tests are `node --test`; every exported name needs an importer, and a new file must be staged (`git add`) before `tests/source.test.js` can see it (`CONTRIBUTING.md`, Tests row). `situationProblem` is imported by `tests/situation.test.js` here and by `hooks/guard.js` in group A.
- Skills stay thin; do not copy routing tables or shared rules out of the skill that owns them (`CONTRIBUTING.md`, Skills row).
- 'use strict', four-space indent, `module.exports = { … }` at the bottom — the style of `lib/stages.js`.
- The rendered per-prompt block is capped at `BLOCK_CAP = 2640` characters (`lib/render.js:814`), measured at `REFERENCE_ROOT` by `tests/render.test.js:963-971` ("a bounded design with design.mockup on and no stage agents is under the cap"), which measured 2601 at d33c7abd4; "design → controlled build" measured 2596. Each stage's `rules` bytes stay within its `budget` (`tests/stages.test.js:1263`; design: 688 of 2790).
- Strings other tests pin, which this group must keep word for word:
  - `lib/stages.js` design rule `Read the fankeel-design skill on entry: user map, spec file, self-review.` (`tests/stages.test.js:692`, `tests/design-user-map.test.js:29`) and the regex ``/Mockup first: one page at `design\.mockup`'s model/`` (`tests/render.test.js:968`).
  - `skills/fankeel-design/SKILL.md`: ``one `fankeel:fankeel-reviewer` per module`` (`tests/design-rules.test.js:59`); `subagent_type: fankeel:fankeel-render-reviewer` before `One way through the gate.` and ``quality: <ship|polish|rework> — <file>`` (`tests/render-design-review.test.js:9-15`); exactly two ``subagent_type: fankeel:fankeel-mockup`` in step 3 (`tests/agents.test.js:247`); ``every flow row `F<n>` has its `walk F<n>: ok` or `stuck:` line in mockup-review.md`` (`tests/render-walk.test.js:145`); `ask who opens it and in what situation before asking about constraints` (`tests/design-use-block.test.js:22`); `fanout.js write`, `--stage design`, `served: <url> (<dir>)` (`tests/fanout-text.test.js:42`).
  - `agents/fankeel-mockup.md`: `model: opus`, `Skill` in tools (`tests/agents.test.js:241-244`), effort `high` (`tests/agents.test.js:279`), the `## Check it served` section with `` `node <plugin>/scripts/tune.js serve <dir>` `` and `` `node <plugin>/scripts/render.js <the served url>` `` (`tests/agents.test.js:257-262`), `served: <url> (<dir>)` and `opens no server` (`tests/fanout-text.test.js:42`), `return one line asking for it and draw nothing` (`tests/design-use-block.test.js:48`). Tools may add `Agent`; `Edit`/`Write` stay its only write tools (`tests/agents.test.js:37`).
  - `agents/fankeel-render-reviewer.md`: no `Edit`, `Write` or `NotebookEdit` in tools (`tests/agents.test.js:57-60`), `model: sonnet` (`tests/agents.test.js:118`), a `## Tools` section naming `scripts/render.js` (`tests/agents.test.js:115`), `## Return` naming `stuck:` and `polish` and a `## Walkthrough` section (`tests/design-use-block.test.js:53-68`).
- Commit: `type: what changed` under 60 characters; one bullet per change, `- <what changed> — <module>` (`lib/stages.js:219`).
- Release on every change: a feature bumps minor with `node scripts/version.js` from the source repo after the index's groups land — not inside this group's tasks.

## Risks

- The design block sits 39 characters under `BLOCK_CAP` (2601 of 2640). Task 1 adds 35 (rule 0 +20, mockup `when` rule +15) — Task 1, step 5 runs `tests/render.test.js` and reads the "bounded design with a mockup" diagnostic first; over 2639, it drops `self-reviewed, ` from the `when` rule and keeps the self-review in the skill alone.
- `lib/render.js:610` (`RETURN_RULES[2]`) tells every subagent, the mockup agent included, "You do not dispatch subagents of your own"; `lib/render.js` belongs to group C — Task 2's agent text says its own file wins for the two review dispatches, and the exemption in `renderBrief` (`lib/render.js:988`, as `fankeel-judge` is exempted there) is written to the notes file for the plan session; until it lands, a mockup agent may obey the brief and skip the reviews — Task 2 checks nothing of it, the plan session reads the note.
- A subagent dispatching subagents: `fankeel-brain` already does (`agents/fankeel-brain.md:4` lists `Agent`), and `hooks/guard.js:329` acts only on a `fankeel-brain` dispatch — Task 2 assumes the host lets a plugin subagent with `Agent` in its tools dispatch; not verified for `fankeel-mockup` itself.
- Group A's hook reads `situationProblem`'s exact return contract (`string | null`) — Task 1 tests both refusals and the `null` case against the `## 共用介面` row verbatim.

## Task 1: `situationProblem`, design skill steps 1, 3 and 8, and the design stage rules

**Files:**
- Modify: `lib/situation.js` — new: `situationProblem(designText)`
- Modify: `skills/fankeel-design/SKILL.md` — step 1 gains `## Situation`; step 3's review paragraphs say the mockup agent dispatches its own reviews; step 8 item 6 asks for every `Q<n>`'s line
- Modify: `lib/stages.js` — design rule 0 asks for a confirmed `## Situation`; the `design.mockup` `when` rule says the page is self-reviewed
- Read: `.fankeel/build/task-20261118T051205/design.md` — §5 and §6, the wording this task follows
- Read: `lib/render.js` — `BLOCK_CAP` (line 814) and `rulesLines`, which the cap test measures
- Read: `tests/render.test.js` — the cap tests at lines 527-560 and 963-971, kept green
- Test: `tests/situation.test.js`

**Interfaces:**
- Consumes: none
- Produces: `lib/situation.js` `situationProblem(designText: string) → string | null` — design.md with no `## Situation` heading, or whose section has no line beginning `confirmed:`, returns a refusal that teaches asking who opens the screen and in what situation first; otherwise `null`. Also exports `situationQuestions(designText: string) → string[]` (the section's `Q<n>` lines, in order), used by this task's tests.

**Dispatch:** implementer, opus, high — class architectural floor; the plan carries every line; transcription plus tests.

1. Write the failing test. Create `tests/situation.test.js`:

In `tests/situation.test.js`, write:

```js
'use strict';

// design §6 (.fankeel/build/task-20261118T051205/design.md): design.md
// carries a confirmed `## Situation` before a mockup is drawn, and the
// reviewers answer each of its questions. situationProblem is what
// hooks/guard.js (group A) calls before a fankeel:fankeel-mockup dispatch.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { situationProblem, situationQuestions } = require('../lib/situation.js');

const ROOT = path.join(__dirname, '..');
const flat = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\s+/g, ' ');

const CONFIRMED = [
    '# design — x',
    '',
    '## Situation',
    '',
    'PM running several tasks, away from the desk, 30 seconds between tasks.',
    'Q1. 有沒有事卡在我身上？',
    'Q2. 額度今天夠不夠？',
    'confirmed: 首頁依急迫程度回答三題',
    '',
    '## Use',
    '',
    '- When x, guest wants to y, so that z.',
].join('\n');

test('a design.md with a confirmed ## Situation passes', () => {
    assert.equal(situationProblem(CONFIRMED), null);
});

test('a design.md with no ## Situation is refused, and the refusal teaches asking first', () => {
    const out = situationProblem('# design\n\n## Use\n\n- When x, guest wants to y, so that z.\n');
    assert.equal(typeof out, 'string');
    assert.match(out, /`## Situation`/);
    assert.match(out, /who opens/);
    assert.match(out, /what situation/);
    assert.match(out, /`confirmed:/);
});

test('a ## Situation with no confirmed: line is refused', () => {
    const out = situationProblem(CONFIRMED.replace('confirmed: 首頁依急迫程度回答三題', ''));
    assert.equal(typeof out, 'string');
    assert.match(out, /no `confirmed:` line/);
});

test('a confirmed: line outside ## Situation does not count', () => {
    const text = CONFIRMED.replace('confirmed: 首頁依急迫程度回答三題\n', '') + '\nconfirmed: under Use\n';
    assert.match(situationProblem(text), /no `confirmed:` line/);
});

test('the section runs to the next # or ## heading; a ### inside it stays in it', () => {
    const text = CONFIRMED.replace('confirmed: 首頁依急迫程度回答三題', '### 各頁\nconfirmed: 首頁依急迫程度回答三題');
    assert.equal(situationProblem(text), null);
});

test('a heading with words after Situation still counts; empty or missing text is refused', () => {
    assert.equal(situationProblem(CONFIRMED.replace('## Situation', '## Situation（gate 上定）')), null);
    assert.equal(typeof situationProblem(''), 'string');
    assert.equal(typeof situationProblem(undefined), 'string');
    assert.equal(typeof situationProblem(CONFIRMED.replace('## Situation', '## Situations')), 'string');
});

test('situationQuestions lists the Q<n> lines in order', () => {
    assert.deepEqual(situationQuestions(CONFIRMED), ['Q1. 有沒有事卡在我身上？', 'Q2. 額度今天夠不夠？']);
    assert.deepEqual(situationQuestions('# design\n'), []);
});

test('design SKILL.md step 1 writes ## Situation, numbered Q<n>, ending in confirmed:', () => {
    const skill = flat('skills/fankeel-design/SKILL.md');
    const step1 = skill.split('### 1. One question at a time')[1].split('### 2.')[0];
    assert.ok(step1.includes('**Situation before the mockup.**'));
    assert.ok(step1.includes('`## Situation`'));
    assert.ok(step1.includes('`confirmed: <the answer the user confirmed>`'));
    assert.ok(step1.includes('`situationProblem`'));
});

test('design SKILL.md step 3 hands both reviews to the mockup agent, which saves mockup-review.md', () => {
    const skill = flat('skills/fankeel-design/SKILL.md');
    const step3 = skill.split('### 3. The mockup')[1].split('### 4.')[0];
    assert.ok(step3.includes('The mockup agent dispatches its own reviews'));
    assert.ok(step3.includes('one `fankeel:fankeel-reviewer` per module'));
    assert.ok(step3.includes('the mockup agent saves its return as `.fankeel/build/task-<started>/mockup-review.md`'));
    assert.ok(step3.includes('`answer Q<n>: <data-block>` or `missing Q<n>`'));
    assert.equal((step3.match(/`subagent_type: fankeel:fankeel-mockup`/g) || []).length, 2);
    assert.ok(skill.includes('and every `## Situation` question its `answer Q<n>` or `missing Q<n>` line'));
});

test('the design stage rules ask for a confirmed ## Situation and a self-reviewed mockup', () => {
    const { rulesFor } = require('../lib/stages.js');
    const rules = rulesFor('design', null, { 'design.mockup': 'opus' }).join('\n');
    assert.match(rules, /`## Situation` confirmed, then the approach; wait for a yes\./);
    assert.match(rules, /Mockup first: one page at `design\.mockup`'s model, self-reviewed, /);
    assert.match(rules, /Read the fankeel-design skill on entry: user map, spec file, self-review\./);
});
```

2. Run it and watch it fail:

```
node --test tests/situation.test.js
```

Expected: `Cannot find module '../lib/situation.js'`.

3. Write `lib/situation.js`.

In `lib/situation.js`, write:

```js
'use strict';

// design §6 (task-20261118T051205): the 2026-11-18 design skipped skill step
// 1 — who opens the screen, and in what situation — derived `## Use` from the
// pages that already existed, and drew two layouts before the user pointed at
// the PM's situation. The 11-13 Factory v2 judgement's pick B had landed only
// the block list; nothing stopped a mockup drawn without the situation. This
// is the stop: hooks/guard.js refuses a fankeel:fankeel-mockup dispatch while
// design.md fails it. Pure: the caller reads the file.

const HEADING = /^##\s+Situation(?![A-Za-z])/;
const END = /^#{1,2}\s/;
const ASK = ' Before the mockup, ask the user who opens this screen and in what situation, and which questions the first screen must answer, most urgent first (AskUserQuestion, one at a time). Write them into design.md under `## Situation`: who, the situation, the questions numbered Q1, Q2…, and as its last line `confirmed: <the answer the user confirmed>`. Then dispatch the mockup.';

function situationLines(designText) {
    const lines = String(designText || '').split(/\r?\n/);
    const at = lines.findIndex((l) => HEADING.test(l.trim()));
    if (at === -1) return null;
    const rest = lines.slice(at + 1);
    const end = rest.findIndex((l) => END.test(l.trim()));
    return end === -1 ? rest : rest.slice(0, end);
}

function situationProblem(designText) {
    const lines = situationLines(designText);
    if (!lines) return 'fankeel: design.md has no `## Situation` section, so nobody has said who opens this screen.' + ASK;
    if (!lines.some((l) => l.trim().startsWith('confirmed:'))) return 'fankeel: design.md\'s `## Situation` has no `confirmed:` line, so the user has not confirmed it.' + ASK;
    return null;
}

function situationQuestions(designText) {
    const lines = situationLines(designText) || [];
    return lines.map((l) => l.trim()).filter((l) => /^Q\d+\b/.test(l));
}

module.exports = { situationProblem, situationQuestions };
```

4. In `skills/fankeel-design/SKILL.md`, make five edits; leave every other line as it is.

4a. In `skills/fankeel-design/SKILL.md`, frontmatter, change `last_verified: 2026-11-09` to `last_verified: 2026-11-18`.

4b. In `skills/fankeel-design/SKILL.md`, step 1, after the paragraph ending `ask who opens it and in what situation before asking about constraints.` and before `If the request describes several independent subsystems`, insert:

```md
**Situation before the mockup.** For a screen, that answer goes into
design.md as `## Situation` before any mockup is dispatched: who opens it, in
what situation, and the questions the first screen — then each other screen —
has to answer, most urgent first, one per line as `Q1. …`, `Q2. …`. Its last
line is `confirmed: <the answer the user confirmed>`, written only once the user
confirmed it through AskUserQuestion. hooks/guard.js refuses a
`fankeel:fankeel-mockup` dispatch while design.md has no `## Situation` or no
`confirmed:` line in it (`situationProblem`, `lib/situation.js`), and the
reviewers answer each `Q<n>`. On 2026-11-18 a design that skipped this step
derived its `## Use` from the pages already there and drew two layouts before
the user pointed at the situation the screen is opened in.

```

4c. In `skills/fankeel-design/SKILL.md`, step 3, replace this text (from `When the mockup` to `as one request.`):

```text
When the mockup
returns, dispatch one `fankeel:fankeel-reviewer` per module loaded, all in one
response, each briefed with the mockup path, the served url and that module's
`## Review` list, returning only the failing checks and the `data-block` each
fails on; list them in design.md above the gate, and let the user say whether
they go to the tune loop as one request.
```

with:

In `skills/fankeel-design/SKILL.md`, the replacement:

```md
The mockup agent dispatches its own reviews (its agent file says how): one `fankeel:fankeel-reviewer` per module
loaded and the render reviewer, in one response, once its lint is clean, so
the shots and the reviewing stay out of this session. Write into its prompt
the module paths, design.md's path and where to save the render review. It
returns the url, the `data-block` lines, and each review's failing checks with
the `data-block` each fails on; list them in design.md above the gate, and let
the user say whether they go to the tune loop as one request.
```

4d. In `skills/fankeel-design/SKILL.md`, replace the paragraph that opens `**A review before the gate.**` — this text:

```text
**A review before the gate.** Once the mockup's lint is clean, dispatch
`subagent_type: fankeel:fankeel-render-reviewer` on it — on the first piece
alone before the rest are drawn, then on every file — with design.md's path, so it walks every flow row; save its return as
`.fankeel/build/task-<started>/mockup-review.md`. `polish` goes back to the mockup agent once, and so does a `stuck:` line;
`rework` is asked of the user. The gate carries `quality: <ship|polish|rework> — <file>`.
```

with:

In `skills/fankeel-design/SKILL.md`, the replacement:

```md
**A review before the gate.** Once its page's lint is clean, the mockup agent
dispatches `subagent_type: fankeel:fankeel-render-reviewer` on it — on the first piece
alone before the rest are drawn, then each screen's agent on its own file — with design.md's path, so it walks every flow row
and answers each `## Situation` question with `answer Q<n>: <data-block>` or `missing Q<n>`;
a `missing Q<n>` counts as a `stuck:` line. The render reviewer has no Write, so
the mockup agent saves its return as `.fankeel/build/task-<started>/mockup-review.md`
(`mockup-review-F<n>.md` for each later screen); write that path into its prompt.
`polish`, a `stuck:` line and a `missing Q<n>` are fixed once inside that agent
before it returns; `rework` comes back to you and is asked of the user. Only
the conclusions reach this session. The gate carries `quality: <ship|polish|rework> — <file>`.
```

4e. In `skills/fankeel-design/SKILL.md`, step 8, item 6: after the words ``every flow row `F<n>` has its `walk F<n>: ok` or `stuck:` line in mockup-review.md`` insert ``, and every `## Situation` question its `answer Q<n>` or `missing Q<n>` line`` — so the item reads:

```md
6. **Use** — for front-end work the `## Use` block is filled, every flow row `F<n>` has its `walk F<n>: ok` or `stuck:` line in mockup-review.md, and every `## Situation` question its `answer Q<n>` or `missing Q<n>` line, and every `stuck:` row carries a fix or a stated trade-off.
```

5. In `lib/stages.js`, the `design` stage: replace rule 0 and the `design.mockup` `when` rule, and add the comment above `rules:`.

In `lib/stages.js`, in the `design` entry of `STAGES`, replace

```text
        produces: 'an approach someone agreed to',
        rules: [
            'Present the approach and wait for a yes.',
```

with:

In `lib/stages.js`, the replacement:

```js
        produces: 'an approach someone agreed to',
        // design §5–§6 (task-20261118T051205): a confirmed `## Situation`
        // comes before the approach (lib/situation.js; hooks/guard.js refuses
        // the mockup without it), and the mockup agent dispatches its own
        // render and module reviews. +35 characters against BLOCK_CAP: the
        // bounded design with a mockup measured 2601 of 2640 before this.
        rules: [
            '`## Situation` confirmed, then the approach; wait for a yes.',
```

and in the same entry replace

```text
            { when: 'design.mockup', text: "Mockup first: one page at `design.mockup`'s model, {{DESIGN_MOCKUP_CLAUSE}}" },
```

with:

In `lib/stages.js`, the replacement:

```js
            { when: 'design.mockup', text: "Mockup first: one page at `design.mockup`'s model, self-reviewed, {{DESIGN_MOCKUP_CLAUSE}}" },
```

6. Run it and watch it pass, then the cap and pin tests this task can break:

```
node --test tests/situation.test.js
node --test tests/render.test.js tests/stages.test.js tests/design-user-map.test.js tests/design-use-block.test.js tests/design-rules.test.js tests/render-design-review.test.js tests/render-walk.test.js tests/agents.test.js tests/fanout-text.test.js
```

Read the `bounded design with a mockup` and `design → controlled build` diagnostics in the `tests/render.test.js` output. Expected: 2636 and 2631, both under 2640. If either is 2640 or more, take `self-reviewed, ` back out of the `when` rule, change the last assertion of the last test in `tests/situation.test.js` to ``assert.match(rules, /Mockup first: one page at `design\.mockup`'s model, /);``, and run both commands again.

7. Commit: `git add lib/situation.js tests/situation.test.js skills/fankeel-design/SKILL.md lib/stages.js`, message `feat: design asks a confirmed ## Situation first` with bullets `- situationProblem, situationQuestions — lib/situation.js`, `- step 1 Situation, step 3 self-review — skills/fankeel-design`, `- design rule 0 and mockup rule — lib/stages.js`.

## Task 2: the mockup agent reviews its own page; the render reviewer answers each question

**Files:**
- Modify: `agents/fankeel-mockup.md` — tools add `Agent`; a `## Review it yourself` section; `## Return` carries the reviews' conclusions
- Modify: `agents/fankeel-render-reviewer.md` — reads `## Situation`; a `## Situation` section answering each `Q<n>`; `missing Q<n>` counts as `stuck:`; its return is saved by whoever dispatched it
- Read: `skills/fankeel-design/SKILL.md` — step 3 as Task 1 left it, which this text must agree with
- Read: `lib/shots.js` — `stuckLines` (exported, line 209), the `stuck:` reader a `stuck: Q<n>` line must match (`/^(?:[-*]\s+)?stuck:/`)
- Read: `tests/agents.test.js` — the tool and frontmatter pins listed under Global Constraints
- Test: `tests/situation.test.js`

**Interfaces:**
- Consumes: `lib/situation.js` `situationQuestions(designText: string) → string[]` — only through the tests' wording; the agents read design.md themselves. The SKILL.md step 3 wording from Task 1 (`The mockup agent dispatches its own reviews`, `mockup-review.md`, `answer Q<n>: <data-block>` or `missing Q<n>`).
- Produces: the return lines `answer Q<n>: <data-block>`, `missing Q<n>` and `stuck: Q<n> — missing: <question>` in a render reviewer's return.

**Dispatch:** implementer, opus, high — class architectural floor; the plan carries every paragraph; transcription plus tests.

1. Write the failing test. Append to `tests/situation.test.js`:

In `tests/situation.test.js`, append at the end:

```js
const front = (rel) => {
    const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
    const out = {};
    for (const line of m[1].split(/\r?\n/)) {
        const kv = /^([\w-]+):\s*(.*)$/.exec(line);
        if (kv) out[kv[1]] = kv[2];
    }
    return out;
};
const tools = (rel) => front(rel).tools.slice(1, -1).split(',').map((s) => s.trim());

test('the mockup agent can dispatch, and still writes only with Edit and Write', () => {
    const list = tools('agents/fankeel-mockup.md');
    assert.ok(list.includes('Agent'));
    assert.ok(list.includes('Edit') && list.includes('Write') && list.includes('Skill'));
    assert.equal(front('agents/fankeel-mockup.md').model, 'opus');
});

test('the mockup agent dispatches the render reviewer and one reviewer per module, saves the render review, fixes once', () => {
    const text = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-mockup.md'), 'utf8');
    const sec = text.split('\n## Review it yourself\n')[1];
    assert.ok(sec, 'agents/fankeel-mockup.md has a ## Review it yourself section');
    const body = sec.split('\n## ')[0].replace(/\s+/g, ' ');
    assert.ok(body.includes('one `fankeel:fankeel-render-reviewer`'));
    assert.ok(body.includes('one `fankeel:fankeel-reviewer` per rule module'));
    assert.ok(body.includes('in one response'));
    assert.ok(body.includes('it has no Write'));
    assert.ok(body.includes('`answer Q<n>: <data-block>` or `missing Q<n>`'));
    assert.ok(body.includes('once, and dispatch no second review'));
    assert.ok(body.includes('A tuning request dispatches no review'));
    assert.ok(body.includes('`rework` is not yours to fix'));
    const at = text.indexOf('\n## Review it yourself\n');
    assert.ok(at > text.indexOf('\n## Check it served\n') && at < text.indexOf('\n## Return\n'));
});

test('the mockup agent returns the reviews\' conclusions, not their working', () => {
    const text = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-mockup.md'), 'utf8');
    const ret = text.split('\n## Return\n')[1].replace(/\s+/g, ' ');
    assert.ok(ret.includes('`quality: <ship|polish|rework> — <the saved review\'s path>`'));
    assert.ok(ret.includes('each `missing Q<n>`'));
    assert.ok(ret.includes('never a shot, a matrix or a walk table'));
});

test('the render reviewer answers each ## Situation question, and a missing one is a stuck: line', () => {
    const text = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-render-reviewer.md'), 'utf8');
    const sec = text.split('\n## Situation\n')[1];
    assert.ok(sec, 'agents/fankeel-render-reviewer.md has a ## Situation section');
    const body = sec.split('\n## ')[0].replace(/\s+/g, ' ');
    assert.ok(body.includes('`answer Q<n>: <data-block>`'));
    assert.ok(body.includes('`missing Q<n>`'));
    assert.ok(body.includes('`stuck: Q<n> — missing: <the question>`'));
    const ret = text.split('\n## Return\n')[1].replace(/\s+/g, ' ');
    assert.ok(ret.includes('`answer Q<n>` and `missing Q<n>` lines'));
    const list = tools('agents/fankeel-render-reviewer.md');
    for (const banned of ['Edit', 'Write', 'NotebookEdit']) assert.ok(!list.includes(banned), banned);
    const input = text.split('\n## Input\n')[1].split('\n## ')[0].replace(/\s+/g, ' ');
    assert.ok(input.includes('whoever dispatched you saves it'));
});

test('a stuck: Q<n> line is read by the existing stuck: reader', () => {
    const { stuckLines } = require('../lib/shots.js');
    const got = stuckLines('disposition: fix\n- stuck: Q2 — missing: 額度今天夠不夠？\n');
    assert.equal(got.length, 1);
});
```

2. Run it and watch it fail:

```
node --test tests/situation.test.js
```

Expected: the five new tests fail (`Agent` missing, no `## Review it yourself`, no `## Situation` section); the stuck-reader test passes already, which is the point of using a `stuck:` line.

3. Edit `agents/fankeel-mockup.md`.

3a. In `agents/fankeel-mockup.md`, frontmatter: replace the `description:`, `tools:` and `last_verified:` lines with:

```md
description: Draws the design stage's mockup — one HTML page built from the project's own stylesheets and rendered DOM, every changed block carrying data-block — then dispatches its own render reviewer and one reviewer per rule module, fixes polish once, and returns only their conclusions; in a tuning loop, rewrites only the one block a request names. Reads fankeel's design guide, then loads every design skill the prompt names, before drawing. Pinned to opus; the dispatching session passes a model only when design.mockup names another.
tools: [Read, Grep, Glob, Bash, Write, Edit, Skill, Agent]
last_verified: 2026-11-18
```

3b. In `agents/fankeel-mockup.md`, insert this section between the end of `## Check it served` (after the paragraph ending `the user opens.`) and `## Return`:

```md
## Review it yourself

Once the page passes every check above, dispatch its reviews yourself, all in
one response, so the shots and the reviewing never sit in your context or
the design session's — each returns only its conclusion. This file is what
lets you dispatch these two kinds and no other; a brief saying subagents
dispatch nothing does not cover them.

- one `fankeel:fankeel-render-reviewer` — no model, its file pins one —
  briefed with the served url, the page's path, design.md's path (the prompt
  names it) and the lines `design-lint.js` printed. It walks every flow row
  and answers each question under design.md's `## Situation` with
  `answer Q<n>: <data-block>` or `missing Q<n>`.
- one `fankeel:fankeel-reviewer` per rule module the prompt named, briefed
  with the page's path, the served url, design.md's path and that module's
  `## Review` list, returning only the failing checks and the `data-block`
  each fails on, then the same `answer Q<n>: <data-block>` or `missing Q<n>`
  line per `## Situation` question.

The render reviewer cannot save its return — it has no Write — so you
write it, verbatim, to the path the prompt names for it
(`.fankeel/build/task-<started>/mockup-review.md`, or `mockup-review-F<n>.md`
for a later screen). With no path named, write `mockup-review.md` beside
the page.

Then fix, in the page, every `polish:` line, every `stuck:` line, every
`missing Q<n>` and every module reviewer's failing check — once, and dispatch
no second review. Run steps 2-4 of `## Check it served` again on the fixed
page, and append to the saved review one line per fix:
`fixed: <data-block> — <what changed>`. A fix you could not make stays in the
return. `quality: rework` is not yours to fix: return it with the review's
path, and the design session asks the user.

A tuning request dispatches no review: it changes one named block, and the
gate's review already stands for the rest of the page.
```

3c. In `agents/fankeel-mockup.md`, `## Return`: replace its last three lines — from `Nothing else: the` to the end of the file:

```text
dispatching session gives the user that url rather than serving the page
again.
```

the replacement, from the sentence starting `Nothing else`:

In `agents/fankeel-mockup.md`, the end of `## Return` becomes:

```md
Then the reviews' conclusions: `quality: <ship|polish|rework> — <the saved review's path>`,
its `disposition:` line, each `stuck:` line and each `missing Q<n>` the fix
did not clear, and each module reviewer's failing check with its
`data-block`, one line each — never a shot, a matrix or a walk table; those
are in the saved file. Nothing else: the dispatching session gives the user
that url rather than serving the page again.
```

4. Edit `agents/fankeel-render-reviewer.md`.

4a. In `agents/fankeel-render-reviewer.md`, frontmatter: change `last_verified: 2026-11-03` to `last_verified: 2026-11-18`.

4b. In `agents/fankeel-render-reviewer.md`, `## Input`: after the paragraph ending `No design.md, or one with no flow table, is said on the top line too.`, insert:

```md
Read design.md's `## Situation` too, before any shot: who opens the screen,
in what situation, and its questions, one per line as `Q1. …`, `Q2. …`, most
urgent first. No `## Situation`, or one with no `Q<n>` line, is said on the
top line. You have no Write: your return is the whole of what you leave, and
whoever dispatched you saves it — in design, the mockup agent, as
mockup-review.md.
```

4c. In `agents/fankeel-render-reviewer.md`, insert this section between the end of `## Walkthrough` (after the paragraph ending `numbered `F1`… in the order walked.`) and `## Return`:

```md
## Situation

For each `Q<n>` under design.md's `## Situation`, look at the first screen
of the page the question is about, from its role's shot, without scrolling or
opening anything, and write one line: `answer Q<n>: <data-block>` — the block
where the answer is read at first glance — or `missing Q<n>` when no block on
that first screen answers it. A `missing Q<n>` is a `stuck:` line: list it
among the fixes as `stuck: Q<n> — missing: <the question>`, so
`ledger.js --render` and `task.js stage --render` refuse it as they refuse a
stuck walk.
```

4d. In `agents/fankeel-render-reviewer.md`, `## Return`: replace

```text
then the Walkthrough tables, one per flow, each followed by its `walk F<n>: ok` or `stuck:` line, then at most eight fixes,
```

with:

In `agents/fankeel-render-reviewer.md`, the replacement:

```md
then the Walkthrough tables, one per flow, each followed by its `walk F<n>: ok` or `stuck:` line, then the `answer Q<n>` and `missing Q<n>` lines, one per `## Situation` question, then at most eight fixes,
```

5. Run it and watch it pass, with the pins on both agent files:

```
node --test tests/situation.test.js
node --test tests/agents.test.js tests/design-use-block.test.js tests/design-guide.test.js tests/design-rules.test.js tests/design-widths.test.js tests/fanout-text.test.js tests/mockup-roles.test.js tests/render-states.test.js tests/tune-overlay.test.js tests/render-walk.test.js tests/render-reviewer-layout.test.js
```

Expected: all pass.

6. Commit: `git add agents/fankeel-mockup.md agents/fankeel-render-reviewer.md tests/situation.test.js`, message `feat: mockup agent dispatches its own reviews` with bullets `- Agent tool, ## Review it yourself — agents/fankeel-mockup.md`, `- ## Situation answers, missing Q as stuck — agents/fankeel-render-reviewer.md`.

## Coverage

| promise | task |
|---|---|
| `agents/fankeel-mockup.md` 的 tools 加 `Agent`；畫完、lint 乾淨後，它在同一回應派 `fankeel-render-reviewer` 與每個模組一個 `fankeel-reviewer`，自己修 `polish` 一次，再回報。 | Task 2 |
| 主對話只收結論：url、data-block、各審查的沒過項；`rework` 照舊問使用者。 | Task 2 (`## Return`), Task 1 (SKILL step 3) |
| design skill 第 3 步與 `lib/stages.js` 的 design 規則改成這個分工；render 審查回傳寫成 mockup-review.md 由派它的那一方存檔 | Task 1 (SKILL step 3, `lib/stages.js`), Task 2 (render reviewer `## Input`, mockup agent saves it) |
| 起因：這輪 design 跳過 skill 第 1 步「先問誰、在什麼情境打開」，`## Use` 從現有頁倒推 | Task 1 (the reason, in `lib/situation.js`'s comment and SKILL step 1) |
| design.md 在派 mockup 前必須有 `## Situation`：誰、在什麼情境、首頁與每頁要回答的問題（依急迫程度），末行 `confirmed: <使用者確認的那題答案>`。 | Task 1 |
| 派 `fankeel:fankeel-mockup` 時，design.md 沒有 `## Situation` 或沒有 `confirmed:` 就拒絕（hook 擋 Agent 呼叫，比照 `hooks/gate.js` 的 gate 檢查），訊息教先問情境。 | Task 1 (`situationProblem` and its message); the hook is group A (`hooks/guard.js`, `tests/guard-situation.test.js`) |
| render 審查與模組審查逐題走：每題回 `answer Q<n>: <在哪個 data-block 第一眼看到>` 或 `missing Q<n>`；`missing` 等同 `stuck:`。 | Task 2 |
| 與 ## 5 同批改：`skills/fankeel-design/SKILL.md` 第 1、3 步、`agents/fankeel-mockup.md`、`agents/fankeel-render-reviewer.md`、`lib/stages.js` design 規則。 | Task 1, Task 2 |
