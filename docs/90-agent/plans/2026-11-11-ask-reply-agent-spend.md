---
status: design-intent
---

# Ask reply, judge and reader limits, agent spend Implementation Plan

**Goal:** a filed judgement is always reported in one fixed block, a judge and a reader cannot spend the parent's context the way the 2026-11-01 judge did, and the pane shows an agent's context peak and cost instead of an unlabelled cumulative count.
**Architecture:** `scripts/judge.js record` prints the block the controller copies; `hooks/stop.js` refuses a turn that filed one and dropped it. `hooks/budget.js` (PreToolUse on every tool) refuses a judge's whole-file Read and an over-cap SubagentHandback. `hooks/title.js` stops rewriting Agent calls in auto mode. The pane computes peak, dollars and cache rewrites from the agent transcript it already reads. Plan writers get a typed agent, `fankeel-planner`.
**Tech Stack:** Node ≥ 22.13 (`package.json` engines), CommonJS in `lib/`, `hooks/*.js`, `scripts/`; the pane mods are TypeScript run by Node's type stripping and import only sibling `hooks/*.ts` files; tests `node --test`; no dependencies.
**Spec:** [design.md](../../../.fankeel/build/task-20261111T020658/design.md)

## Global Constraints

- No dependency is added: `package.json` has no `dependencies` key.
- Node floor `>=22.13` (`package.json` `engines.node`).
- Test command `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js` (`package.json` `scripts.test`); an implementer runs only its own test file.
- Every commit's first line matches `^(chore|docs|feat|fix|merge|test)(\([^)]+\))?: ` (profile `commit.format`).
- JS in `lib/`, `hooks/*.js`, `scripts/`, `tests/` is 4-space indented, `'use strict';` first; `hooks/pane*.ts` is 2-space, no semicolons.
- A hook exits 0 on every path and writes nothing for a call it has no opinion about (`hooks/budget.js` header, `hooks/stop.js` header).
- `lib/render.js:539` `RETURN_CAP = 3000` is the one return cap; nothing here defines a second number.
- `tests/agents.test.js:10` `NAMES` and `.claude-plugin/plugin.json` `agents` list every shipped agent, in the same order; `tests/init-docs.test.js:32` counts them.
- `tests/skill-size.test.js:23` caps `skills/fankeel-plan/SKILL.md` at 20400 characters.
- `.fankeel/map.md`: `docs/90-agent/judgements` is a `report` bucket; plans live in `docs/90-agent/plans/` and go `status: current` at land.

## Risks

- `permission_mode`'s value in auto mode may not be the string `auto` — Task 4 — verify runs one Agent call in an auto-mode session and reads whether the refusal still appears; the test pins only the string.
- In auto mode a generated agent override (station-6) is no longer swapped in — Task 4 — accepted: the override is a pinned model, and the classifier refuses the rewritten call today anyway.
- `skills/fankeel-ask/SKILL.md` may have a size cap in `tests/skill-size.test.js` — Task 2 — run that test after the edit; the new Output section is shorter than the one it replaces.
- A reader that cannot fit under 3,000 characters is refused once — Task 3 — the second hand-back goes through (`handbackCapped` in the registry entry).
- `lib/askreply.js` treats an `isMeta` user line as mid-turn — Task 2 — the test transcript carries one between the record and the reply.

## Task 1: record prints html and the reply block for every judgement

**Files:**
- Modify: `scripts/judge.js` — `firstLine` skips an `html: yes` line; `record` prints `html:` always and a `reply:` block last; export `replyBlock`
- Modify: `tests/judge-page.test.js` — line 97's "no html: line" assertion flips
- Modify: `tests/judge-station.test.js` — line 42's "no html: line" assertion flips
- Test: `tests/judge-reply.test.js`

**Interfaces:**
- Produces: `replyBlock({ question, model, file, projectRoot, out, where, plain }) → string[]` (exported from `scripts/judge.js`), lines `reply:`, `judged: …`, `model: …`, `filed: <posix path relative to projectRoot>`, `html: <same, the .html>`, `station: <url>` only when `where`, then `''` and the plain text when `plain`.
- Produces: record's stdout ends with that block; Task 2's askreply module finds it by a line that is exactly `reply:`.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. In `tests/judge-reply.test.js`:

```js
'use strict';

// judge-12: record prints html: for every record and ends with the reply block
// skills/fankeel-ask/SKILL.md ## Output tells the controller to copy.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');
const { firstLine } = require('../scripts/judge.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'judge.js');
const A = 'aaaaaaaa-1111-2222-3333-555555555555';

function seed(brief, answer) {
    const root = tmp('fankeel-judge-reply-');
    registry.ensureLayout(root);
    registry.writeSession(root, A, { task: 'pick a colour', stage: 'design', route: ['survey', 'design'], active: true, claims: [],
        started: new Date().toISOString(), updated: new Date().toISOString() });
    fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
    fs.writeFileSync(path.join(root, 'docs', 'README.md'), '# docs\n\n## Judgements\n\n| question | record |\n|---|---|\n\n## Roles\n');
    fs.writeFileSync(path.join(root, 'brief.md'), brief);
    fs.writeFileSync(path.join(root, 'answer.md'), answer);
    return root;
}

function record(root) {
    return execFileSync(process.execPath, [SCRIPT, 'record', '--session', A, '--brief', path.join(root, 'brief.md'),
        '--answer', path.join(root, 'answer.md'), '--slug', 'ramp', '--model', 'fable', '--root', root, '--project', root], { encoding: 'utf8' });
}

test('a brief without html: yes still gets an html: line', () => {
    const out = record(seed('# Which ramp?\n\noptions: a, b\n', 'pick: b\nwhy: fewer stops\n'));
    assert.match(out, /^html: .+\.html$/m);
});

test('record ends with the reply block: five fields, then the plain text', () => {
    const out = record(seed('# Which ramp?\n', 'pick: b\nwhy: fewer stops\n\n## 白話\n\n選 b，停靠站比較少。\n\n## Summary\n\nlong\n'));
    const block = out.slice(out.search(/^reply:$/m)).split('\n');
    assert.equal(block[0], 'reply:');
    assert.equal(block[1], 'judged: Which ramp?');
    assert.equal(block[2], 'model: fable');
    assert.match(block[3], /^filed: docs\/judgements\/\d{4}-\d{2}-\d{2}-ramp\.md$/);
    assert.match(block[4], /^html: docs\/judgements\/\d{4}-\d{2}-\d{2}-ramp\.html$/);
    assert.ok(block.includes('選 b，停靠站比較少。'));
});

test('firstLine skips an html: yes line', () => {
    assert.equal(firstLine('html: yes\n\n# Question\n\nWhich?\n'), 'Question');
});
```

2. Run `node --test tests/judge-reply.test.js` and watch all three fail.

3. In `scripts/judge.js`, replace `firstLine`:

```js
function firstLine(text) {
    // judge-12: `html: yes` opened briefs while it decided the page; it names nothing.
    const line = text.split('\n').map((l) => l.replace(/^#+\s*/, '').trim()).find((l) => l && !/^html:\s*yes$/i.test(l)) || '';
    return line.length > 120 ? line.slice(0, 117) + '…' : line;
}
```

4. In `scripts/judge.js`, above `function record(opts)`, add:

```js
// judge-12 (docs/90-agent/judgements/2026-11-11-agent-token-cost.md): 8 of
// the 11 judgements filed after 2026-10-28 were reported without the block
// skills/fankeel-ask/SKILL.md ## Output asks for. Printed here, the
// controller copies it and adds only `accepted:`; hooks/stop.js checks it.
function replyBlock(r) {
    const rel = (p) => posix(path.relative(r.projectRoot, p));
    return ['reply:', 'judged: ' + r.question, 'model: ' + r.model, 'filed: ' + rel(r.file), 'html: ' + rel(r.out)]
        .concat(r.where ? ['station: ' + r.where] : [], r.plain ? ['', r.plain] : []);
}
```

5. In `scripts/judge.js` `record`, replace the `return writePage(file).then((out) => { … });` body:

```js
    return writePage(file).then((out) => {
        // judge-12: the page is written for every record, so it is named for every record.
        if (human) lines.push('page: ' + out);
        lines.push('html: ' + out);
        const where = stationUrl(root, opts.session, mine.configDir, out);
        if (where) lines.push('station: ' + where);
        lines.push('');
        lines.push(...replyBlock({ question: firstLine(brief), model, file, projectRoot, out, where, plain }));
        return lines.join('\n');
    });
```

and in `scripts/judge.js` change the export line to:

```js
module.exports = { firstLine, freePath, indexRow, answerFromTranscript, replyBlock };
```

6. In `tests/judge-page.test.js`, line 97, replace `assert.ok(!/^html: /m.test(r.out));` with:

```js
    assert.match(r.out, /^html: /m);
```

and rename that test's title so it no longer says the line is absent. In `tests/judge-station.test.js`, line 42, replace `assert.ok(!/^html:/m.test(out), 'html: is still only for a brief that asked');` with:

```js
    assert.match(out, /^html: /m, 'html: is printed for every record');
```

7. Run `node --test tests/judge-reply.test.js tests/judge-page.test.js tests/judge-station.test.js tests/judge.test.js` and watch it pass.
8. Commit: `feat(judge): record prints html and the reply block for every judgement`.

## Task 2: the Stop hook checks the ask reply; the skill says copy the block

**Files:**
- Modify: `lib/askreply.js` — new file: `askReplyReason`, `turnResults`
- Modify: `hooks/stop.js` — the stop refusal also asks `askReplyReason`
- Modify: `skills/fankeel-ask/SKILL.md` — step 1's `html: yes` sentence, step 3's html sentence, `## Output`
- Read: `scripts/judge.js` — the `reply:` block Task 1 prints
- Test: `tests/stop-ask-reply.test.js`

**Interfaces:**
- Consumes: record's stdout ends with a line `reply:` then `judged:`/`model:`/`filed:`/`html:`/`station:` lines, `''`, the plain text (Task 1).
- Produces: `askReplyReason(transcriptPath: string, lastMessage: string) → string | null`; `turnResults(lines: string[]) → string[]`, both from `lib/askreply.js`.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. In `tests/stop-ask-reply.test.js`:

```js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const { askReplyReason } = require('../lib/askreply.js');

const RECORD = [
    'fankeel — judgement filed: F:\\p\\docs\\judgements\\2026-11-11-ramp.md',
    'plain:',
    '選 b，停靠站比較少。',
    'html: F:\\p\\docs\\judgements\\2026-11-11-ramp.html',
    '',
    'reply:',
    'judged: Which ramp?',
    'model: fable',
    'filed: docs/judgements/2026-11-11-ramp.md',
    'html: docs/judgements/2026-11-11-ramp.html',
    '',
    '選 b，停靠站比較少。',
].join('\n');

const user = (text) => JSON.stringify({ type: 'user', message: { role: 'user', content: text } });
const meta = (text) => JSON.stringify({ type: 'user', isMeta: true, message: { role: 'user', content: [{ type: 'text', text }] } });
const result = (text) => JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 't', content: text }] } });

function transcript(lines) {
    const file = path.join(tmp('ask-reply-'), 't.jsonl');
    fs.writeFileSync(file, lines.join('\n') + '\n');
    return file;
}

const FULL = 'judged: Which ramp?\nmodel: fable\nfiled: docs/judgements/2026-11-11-ramp.md\nhtml: docs/judgements/2026-11-11-ramp.html\naccepted: design takes b\n\n選 b，停靠站比較少。';

test('a turn with no record is not checked', () => {
    assert.equal(askReplyReason(transcript([user('hi'), result('ok')]), 'done'), null);
});

test('the block copied and accepted: added passes', () => {
    assert.equal(askReplyReason(transcript([user('/fankeel-ask x'), result(RECORD), meta('skill text')]), FULL), null);
});

test('a reply without accepted: is refused, naming it', () => {
    const reason = askReplyReason(transcript([user('/fankeel-ask x'), result(RECORD)]), FULL.replace(/^accepted:.*\n/m, ''));
    assert.match(reason, /accepted:/);
});

test('a reply that retypes the fields is refused, naming the missing line', () => {
    const reason = askReplyReason(transcript([user('/fankeel-ask x'), result(RECORD)]), 'filed it\naccepted: b');
    assert.match(reason, /filed: docs\/judgements\/2026-11-11-ramp\.md/);
});

test('a record from an earlier turn is not this turn\'s', () => {
    assert.equal(askReplyReason(transcript([user('/fankeel-ask x'), result(RECORD), user('next thing')]), 'ok'), null);
});

test('a record with questions: waits for judge.js answered', () => {
    const asked = RECORD.replace('\nreply:', '\nquestions: [{"question":"q"}]\npage: x.html\n\nreply:');
    assert.equal(askReplyReason(transcript([user('/fankeel-ask x'), result(asked)]), 'asking'), null);
    assert.match(askReplyReason(transcript([user('/fankeel-ask x'), result(asked), result('decision: 照 pick:')]), 'ok'), /accepted:/);
});
```

2. Run `node --test tests/stop-ask-reply.test.js` and watch it fail (module not found).

3. In `lib/askreply.js`, write:

```js
'use strict';

// judge-12 (docs/90-agent/judgements/2026-11-11-agent-token-cost.md, the
// survey of task-20261111T020658): 8 of 11 judgements filed after 2026-10-28
// were reported without the block skills/fankeel-ask/SKILL.md ## Output asks
// for. `judge.js record` prints it under a `reply:` line; this says which of
// its lines the turn's last message lacks, or null.

const fs = require('node:fs');

function resultText(c) {
    if (typeof c.content === 'string') return c.content;
    if (Array.isArray(c.content)) return c.content.filter((x) => x && x.type === 'text').map((x) => x.text).join('\n');
    return '';
}

// The tool results since the turn's opening user message, oldest first. An
// isMeta line (a loaded skill, a reminder) is inside the turn, not a new one.
function turnResults(lines) {
    let out = [];
    for (const line of lines) {
        let e;
        try { e = JSON.parse(line); } catch (err) { continue; }
        if (!e || e.type !== 'user' || !e.message || e.isMeta === true) continue;
        const content = e.message.content;
        if (typeof content === 'string') { out = []; continue; }
        if (!Array.isArray(content)) continue;
        const results = content.filter((c) => c && c.type === 'tool_result');
        if (!results.length) {
            if (content.some((c) => c && c.type === 'text')) out = [];
            continue;
        }
        for (const c of results) out.push(resultText(c));
    }
    return out;
}

function askReplyReason(transcriptPath, lastMessage) {
    let text;
    try { text = fs.readFileSync(transcriptPath, 'utf8'); } catch (e) { return null; }
    const results = turnResults(text.split('\n'));
    let at = -1;
    for (let i = results.length - 1; i >= 0; i--) {
        if (/^reply:\r?$/m.test(results[i]) && results[i].includes('judgement filed: ')) { at = i; break; }
    }
    if (at < 0) return null;
    const out = results[at].replace(/\r/g, '');
    // A record that asks a person is reported after `judge.js answered` runs.
    if (/^questions: /m.test(out) && !results.slice(at + 1).some((r) => /^decision: /m.test(r))) return null;
    const block = out.slice(out.search(/^reply:$/m)).split('\n').slice(1);
    const fields = block.filter((l) => /^(judged|model|filed|html|station): /.test(l));
    const plainFirst = block.slice(fields.length).map((l) => l.trim()).find(Boolean);
    const said = String(lastMessage || '');
    const missing = fields.filter((l) => !said.includes(l));
    if (plainFirst && !said.includes(plainFirst)) missing.push(plainFirst);
    if (!/^accepted: \S/m.test(said)) missing.push('accepted: <what the stage now does differently, one line>');
    if (!missing.length) return null;
    return 'fankeel: this turn filed a judgement, and the reply lacks ' + missing.length
        + ' line(s) of the block `judge.js record` printed under reply:. Copy that block whole, then add one accepted: line'
        + ' (skills/fankeel-ask/SKILL.md ## Output). Missing: '
        + missing.map((l) => JSON.stringify(l.length > 120 ? l.slice(0, 120) + '…' : l)).join(', ');
}

module.exports = { askReplyReason, turnResults };
```

4. In `hooks/stop.js`, below `const { refusal } = require('../lib/stop.js');`, add:

```js
const { askReplyReason } = require('../lib/askreply.js');
```

and in `hooks/stop.js` replace `const reason = refusal(mine, payload.transcript_path);` with:

```js
        let reason = refusal(mine, payload.transcript_path);
        // judge-12: a turn that filed a judgement reports it in record's block.
        if (!reason) {
            try { reason = askReplyReason(payload.transcript_path, payload.last_assistant_message); } catch (e) { /* housekeeping */ }
        }
```

5. In `skills/fankeel-ask/SKILL.md`, step 1, replace the sentence that begins "Add a line reading exactly `html: yes`" (through "drawn as a picture.") with:

```md
   `record` writes a self-contained HTML page beside every record, any
   chartroom fence in the judge's summary drawn as a picture.
```

   In step 3, replace "Where the brief said `html: yes` it also prints `html: <path>`;" with "It prints `html: <path>` for every record;". In `skills/fankeel-ask/SKILL.md`, replace the whole `## Output` section, from its heading to the end of the file, with:

```md
## Output

`judge.js record` prints the reply last, under a line `reply:` —
`judged:`, `model:`, `filed:`, `html:`, `station:` when there is one, then the
`## 白話` text. Copy those lines whole, without `reply:`, and add one line:

    accepted: <what the stage now does differently, one line>

`hooks/stop.js` refuses, once, a turn that filed a judgement and ends without
every line of that block and an `accepted:` line (`lib/askreply.js`); with
`questions:` it waits for `judge.js answered`. The seven fields and
`## Summary` stay in the file.
```

6. Run `node --test tests/stop-ask-reply.test.js tests/stop.test.js tests/stop-hook.test.js tests/skill-size.test.js` and watch it pass.
7. Commit: `feat(ask): the Stop hook checks a filed judgement's reply block`.

## Task 3: budget refuses a judge's whole-file Read and an over-cap hand-back

**Files:**
- Modify: `hooks/budget.js` — `judgeReadReason`, `handbackReason`, called in `main` before the brain-1 block
- Read: `lib/render.js` — `RETURN_CAP`
- Read: `lib/agentfile.js` — `baseAgent`
- Test: `tests/budget-judge-handback.test.js`

**Interfaces:**
- Consumes: `RETURN_CAP` (`lib/render.js`), `baseAgent(type) → string` (`lib/agentfile.js`), `registry.update(root, sid, fn)`, `refuse(reason)` (`lib/hook.js`, prints `{ hookSpecificOutput: deny(reason) }`).
- Produces: registry entry key `handbackCapped: string[]` — agent ids refused once.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. In `tests/budget-judge-handback.test.js`:

```js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'budget.js');
const MINE = 'aaaaaaaa-0000-4000-8000-000000000012';

function seed() {
    const root = tmp('fankeel-budget-jh-');
    const dir = path.join(root, '.fankeel', 'sessions');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, MINE + '.json'), JSON.stringify({ task: 'x', stage: 'design', active: true,
        started: new Date(Date.now() - 3600e3).toISOString(), updated: new Date().toISOString() }) + '\n');
    return root;
}

function run(root, over) {
    const payload = Object.assign({ hook_event_name: 'PreToolUse', session_id: MINE, agent_id: 'agentj1', cwd: root,
        transcript_path: path.join(root, 'transcript.jsonl') }, over);
    const out = execFileSync(process.execPath, [HOOK], { input: JSON.stringify(payload), encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: tmp('fankeel-cfg-') }) });
    return out ? JSON.parse(out) : null;
}
const denied = (o) => !!(o && o.hookSpecificOutput && o.hookSpecificOutput.permissionDecision === 'deny');

test('a judge reading a whole file is denied; its brief and a limited Read are not', () => {
    const root = seed();
    const judge = { tool_name: 'Read', agent_type: 'fankeel:fankeel-judge' };
    assert.ok(denied(run(root, Object.assign({ tool_input: { file_path: path.join(root, 'lib', 'x.js') } }, judge))));
    assert.ok(!denied(run(root, Object.assign({ tool_input: { file_path: path.join(root, '.fankeel', 'build', 'ask', '1-x-brief.md') } }, judge))));
    assert.ok(!denied(run(root, Object.assign({ tool_input: { file_path: path.join(root, 'lib', 'x.js'), offset: 10, limit: 20 } }, judge))));
    assert.ok(!denied(run(root, { tool_name: 'Read', agent_type: 'fankeel:fankeel-reader', tool_input: { file_path: path.join(root, 'lib', 'x.js') } })));
});

test('a reader hand-back over the cap is denied once, then let through', () => {
    const root = seed();
    const back = { tool_name: 'SubagentHandback', agent_type: 'fankeel:fankeel-reader', tool_input: { message: 'x'.repeat(4000) } };
    const first = run(root, back);
    assert.ok(denied(first));
    assert.match(first.hookSpecificOutput.permissionDecisionReason, /4000 characters/);
    assert.ok(!denied(run(root, back)));
});

test('a judge or a brain hands back at any length; a short reader hand-back passes', () => {
    const root = seed();
    const long = { message: 'x'.repeat(9000) };
    assert.ok(!denied(run(root, { tool_name: 'SubagentHandback', agent_type: 'fankeel:fankeel-judge', tool_input: long })));
    assert.ok(!denied(run(root, { tool_name: 'SubagentHandback', agent_type: 'fankeel-brain', agent_id: 'agentb1', tool_input: long })));
    assert.ok(!denied(run(root, { tool_name: 'SubagentHandback', agent_type: 'fankeel:fankeel-reader', agent_id: 'agentr2', tool_input: { message: 'short' } })));
});
```

2. Run `node --test tests/budget-judge-handback.test.js` and watch it fail.

3. In `hooks/budget.js`, below `const phone = require('../lib/phone.js');`, add:

```js
const { RETURN_CAP } = require('../lib/render.js');
const { baseAgent } = require('../lib/agentfile.js');
```

4. In `hooks/budget.js`, above `function main(raw)`, add:

```js
// judge-12 (docs/90-agent/judgements/2026-11-11-agent-token-cost.md): the
// 2026-11-01 judge read 25 files itself. A judge reads its brief whole and
// spot-checks with offset and limit (agents/fankeel-judge.md step 2).
function judgeReadReason(payload) {
    if (payload.hook_event_name !== 'PreToolUse' || payload.tool_name !== 'Read') return null;
    if (baseAgent(payload.agent_type) !== 'fankeel-judge') return null;
    const input = payload.tool_input || {};
    if (Number(input.limit) > 0) return null;
    if (/-brief\.md$/i.test(String(input.file_path || ''))) return null;
    return 'fankeel: a judge reads its brief whole and spot-checks everything else with offset and limit; '
        + 'a whole file goes to a fankeel:fankeel-reader (agents/fankeel-judge.md). Send a reader, or Read again with a limit.';
}

// judge-12: RETURN_CAP was held only on the SubagentStop text
// (hooks/agent-end.js), and a hand-back carries its report in the call — a
// reader returned 93,744 characters that way. Refused once per agent.
const HANDBACK_FREE = new Set(['fankeel-judge', 'fankeel-brain']);
function handbackReason(payload, root) {
    if (payload.hook_event_name !== 'PreToolUse' || payload.tool_name !== 'SubagentHandback') return null;
    if (HANDBACK_FREE.has(baseAgent(payload.agent_type))) return null;
    const text = payload.tool_input && typeof payload.tool_input.message === 'string' ? payload.tool_input.message : '';
    if (text.length <= RETURN_CAP) return null;
    let first = false;
    registry.update(root, payload.session_id, (d) => {
        const seen = Array.isArray(d.handbackCapped) ? d.handbackCapped : (d.handbackCapped = []);
        if (seen.includes(payload.agent_id)) return false;
        seen.push(payload.agent_id);
        first = true;
        return true;
    });
    if (!first) return null;
    return 'fankeel: this hand-back is ' + text.length + ' characters, over the ' + RETURN_CAP
        + ' a return may hold, and it stays in the parent\'s context for the rest of the session. Hand back again under '
        + RETURN_CAP + ': the lines that decide the question, each with its path:line, no narration. Refused once; the next hand-back goes through.';
}
```

5. In `hooks/budget.js` `main`, directly below `if (!mine || mine.active !== true) return;`, add:

```js
    const judgeRead = judgeReadReason(payload);
    if (judgeRead) {
        refuse(judgeRead);
        return;
    }
    const longBack = handbackReason(payload, root);
    if (longBack) {
        refuse(longBack);
        return;
    }
```

6. Run `node --test tests/budget-judge-handback.test.js tests/budget.test.js tests/budget-attach.test.js` and watch it pass.
7. Commit: `feat(budget): judge whole-file reads and over-cap hand-backs are refused`.

## Task 4: title.js leaves Agent calls alone in auto mode

**Files:**
- Modify: `hooks/title.js` — return before `updatedInput` when `payload.permission_mode === 'auto'`
- Read: `tests/title-hook.test.js` — its `fire` and `fixture` helpers, copied
- Test: `tests/title-auto.test.js`

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. In `tests/title-auto.test.js`:

```js
'use strict';

// judge-12: auto mode reviews an Agent call before this hook rewrites it and
// refuses the rewritten call, so in auto mode nothing is rewritten.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'title.js');
function fire(payload, cwd) {
    const r = spawnSync(process.execPath, [HOOK], { input: JSON.stringify(payload), cwd, encoding: 'utf8',
        env: { ...process.env, CLAUDE_CONFIG_DIR: path.join(cwd, 'config'), CLAUDE_CODE_SUBAGENT_MODEL: '' } });
    assert.equal(r.status, 0);
    return r.stdout ? JSON.parse(r.stdout) : null;
}
function fixture() {
    const dir = tmp('title-auto-');
    const transcript = path.join(dir, 'projects', 'p', 'main.jsonl');
    fs.mkdirSync(path.dirname(transcript), { recursive: true });
    fs.writeFileSync(transcript, JSON.stringify({ type: 'assistant', message: { model: 'claude-opus-5-5', content: [] } }) + '\n');
    return { dir, transcript };
}
const call = (f, mode) => ({ tool_name: 'Agent', cwd: f.dir, transcript_path: f.transcript, permission_mode: mode,
    tool_input: { subagent_type: 'general-purpose', description: 'look', prompt: 'p' } });

test('in auto mode an Agent call is not rewritten', () => {
    const f = fixture();
    assert.equal(fire(call(f, 'auto'), f.dir), null);
});

test('in default mode it still is', () => {
    const f = fixture();
    assert.equal(fire(call(f, 'default'), f.dir).hookSpecificOutput.updatedInput.description, 'opus 5.5 · inherit: look');
});
```

2. Run `node --test tests/title-auto.test.js` and watch the first test fail.
3. In `hooks/title.js` `main`, directly above `if (!bare && !notice && description === input.description && next.model === input.model) return;`, add:

```js
    // judge-12 (docs/90-agent/judgements/2026-11-11-agent-token-cost.md): auto
    // mode's classifier reviews the call before this hook changes it and then
    // refuses the changed call; the re-sent one passed only because nothing
    // changed the second time. In auto mode nothing is changed.
    if (payload.permission_mode === 'auto') {
        if (notice) process.stdout.write(JSON.stringify({ systemMessage: notice }));
        return;
    }
```

4. Run `node --test tests/title-auto.test.js tests/title-hook.test.js tests/title-override.test.js tests/title.test.js` and watch it pass.
5. Commit: `fix(title): no Agent rewrite in auto mode`.

## Task 5: the pane shows an agent's context peak, cost and cache rewrites

**Files:**
- Modify: `hooks/pane-agents.ts` — `RATES`, `rateOf`, `Spend`, `agentSpend`, `spendLabel`; `spend` on `AgentFile` and `AgentNode`
- Modify: `hooks/pane.ts` — the `Spent` cache carries `spend`
- Modify: `hooks/pane-status.ts` — lines 306 and 405 print `spendLabel` when there is a spend
- Read: `lib/prices.js` — `perMillion`, the table `RATES` copies
- Test: `tests/pane-spend.test.js`

**Interfaces:**
- Produces: `agentSpend(text: string): Spend | null`, `Spend = { peak: number; usd: number | null; written: number }`, `spendLabel(s: Spend): string` returning ` · ctx 214k · $2.50 ♻×4.7`, `REWRITE_AT = 1.5`, all from `hooks/pane-agents.ts`.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. In `tests/pane-spend.test.js`:

```js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { perMillion } = require('../lib/prices.js');

const load = () => import(pathToFileURL(path.join(__dirname, '..', 'hooks', 'pane-agents.ts')).href);
const line = (rid, model, write, read, out) => JSON.stringify({ type: 'assistant', requestId: rid,
    message: { model, usage: { input_tokens: 0, cache_creation_input_tokens: write, cache_read_input_tokens: read, output_tokens: out } } });

test('the pane\'s rate table is lib/prices.js\'s', async () => {
    const { RATES } = await load();
    assert.deepEqual(RATES, perMillion);
});

test('peak, dollars and a rewrite mark: five 186–214k writes on sonnet 5.5', async () => {
    const { agentSpend, spendLabel } = await load();
    const text = [214000, 200000, 200000, 200000, 186000].map((w, i) => line('q' + i, 'claude-sonnet-5-5', w, 0, 0)).join('\n');
    const s = agentSpend(text);
    assert.deepEqual(s, { peak: 214000, usd: 2.5, written: 1000000 });
    assert.equal(spendLabel(s), ' · ctx 214k · $2.50 ♻×4.7');
});

test('a context written once carries no mark; an unpriced model no dollars', async () => {
    const { agentSpend, spendLabel } = await load();
    assert.equal(spendLabel(agentSpend(line('a', 'claude-sonnet-5-5', 50000, 0, 0) + '\n' + line('b', 'claude-sonnet-5-5', 1000, 50000, 0))), ' · ctx 51k · $0.13');
    assert.equal(spendLabel(agentSpend(line('a', 'mystery-1', 50000, 0, 0))), ' · ctx 50k');
    assert.equal(agentSpend('{"type":"user"}'), null);
});

test('a request written on several lines counts once, its last line winning', async () => {
    const { agentSpend } = await load();
    const s = agentSpend([line('q', 'claude-sonnet-5-5', 10000, 0, 0), line('q', 'claude-sonnet-5-5', 10000, 0, 0)].join('\n'));
    assert.equal(s.written, 10000);
});
```

   (The second case: 51,000 tokens written at $2.5/M is $0.1275, plus 50,000 read at $0.1/M is $0.005 — $0.1325, printed `$0.13`.)

2. Run `node --test tests/pane-spend.test.js` and watch it fail.

3. In `hooks/pane-agents.ts`, change the two types at the top to:

```ts
export type AgentFile = { id: string; at: number; meta: Record<string, unknown> | null; prefix: Record<string, unknown> | null; tokens?: number | null; started?: number | null; spend?: Spend | null }
export type AgentNode = { id: string; title: string; type: string; model: string; effort: string; at: number; end: number | null; tokens: number | null; spend?: Spend | null; kids: AgentNode[] }
```

   In `hooks/pane-agents.ts` `agentTree`, replace the `const node: AgentNode = { … }` line with:

```ts
    const node: AgentNode = { id: f.id, title: titled ? titled[3] : description, type: str(f.meta.agentType), model, effort, at, end, tokens, spend: f.spend ?? null, kids: [] }
```

4. In `hooks/pane-agents.ts`, below `tokenLabel`, add:

```ts
// judge-12 (docs/90-agent/judgements/2026-11-11-agent-token-cost.md): the
// row's old figure summed every request's input, cache writes and output, and
// was read as context. USD per million tokens, copied from lib/prices.js — a
// mod imports only its siblings — and held equal to it by tests/pane-spend.test.js.
type Rate = { input: number; output: number; cacheRead: number; cacheWrite5m: number; cacheWrite1h: number }
export const RATES: Record<string, Rate> = {
  'claude-opus-5-5': { input: 4, output: 20, cacheRead: 0.2, cacheWrite5m: 5, cacheWrite1h: 8 },
  'claude-fable-5-2': { input: 8, output: 40, cacheRead: 0.2, cacheWrite5m: 10, cacheWrite1h: 16 },
  'claude-fable-5-1': { input: 10, output: 50, cacheRead: 0.25, cacheWrite5m: 12.5, cacheWrite1h: 20 },
  'claude-fable-5': { input: 10, output: 50, cacheRead: 1, cacheWrite5m: 12.5, cacheWrite1h: 20 },
  'claude-opus-5': { input: 5, output: 25, cacheRead: 0.5, cacheWrite5m: 6.25, cacheWrite1h: 10 },
  'claude-opus-4-8': { input: 5, output: 25, cacheRead: 0.5, cacheWrite5m: 6.25, cacheWrite1h: 10 },
  'claude-sonnet-5-5': { input: 2, output: 10, cacheRead: 0.1, cacheWrite5m: 2.5, cacheWrite1h: 4 },
  'claude-sonnet-5': { input: 2, output: 10, cacheRead: 0.2, cacheWrite5m: 2.5, cacheWrite1h: 4 },
  'claude-haiku-5-5': { input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite5m: 0.125, cacheWrite1h: 0.2 },
  'claude-haiku-5-5>100k': { input: 0.5, output: 2.5, cacheRead: 0.05, cacheWrite5m: 0.625, cacheWrite1h: 1 },
  'claude-haiku-4-5-20251001': { input: 1, output: 5, cacheRead: 0.1, cacheWrite5m: 1.25, cacheWrite1h: 2 },
}

// An exact id, else the id without a date or a [1m]-style suffix; else unpriced.
export function rateOf(id: string): Rate | null {
  const bare = id.replace(/\[[^\]]*\]$/, '')
  return RATES[bare] ?? RATES[bare.replace(/-\d{8}$/, '')] ?? null
}

// peak: the largest single request's context (input + cache read + cache
// write); usd: what the requests cost, null when one is unpriced; written:
// every request's cache writes added up.
export type Spend = { peak: number; usd: number | null; written: number }
export function agentSpend(text: string): Spend | null {
  const by = new Map<string, { model: string; u: Record<string, unknown> }>()
  let loose = 0
  for (const line of text.split('\n')) {
    if (!line.trim()) continue
    let e: Record<string, unknown>
    try {
      e = record(JSON.parse(line))
    } catch {
      continue
    }
    if (e.type !== 'assistant') continue
    const message = record(e.message)
    const u = record(message.usage)
    if (!Object.keys(u).length) continue
    by.set(str(e.requestId) || `line-${loose++}`, { model: str(message.model), u })
  }
  if (!by.size) return null
  let peak = 0
  let written = 0
  let usd = 0
  let priced = true
  for (const { model, u } of by.values()) {
    const n = (k: string): number => (typeof u[k] === 'number' && Number.isFinite(u[k]) ? (u[k] as number) : 0)
    const write = n('cache_creation_input_tokens')
    const split = record(u.cache_creation)
    const hour = typeof split.ephemeral_1h_input_tokens === 'number' ? (split.ephemeral_1h_input_tokens as number) : 0
    peak = Math.max(peak, n('input_tokens') + n('cache_read_input_tokens') + write)
    written += write
    const r = rateOf(model)
    if (!r) {
      priced = false
      continue
    }
    usd += (n('input_tokens') * r.input + n('output_tokens') * r.output + n('cache_read_input_tokens') * r.cacheRead
      + (write - hour) * r.cacheWrite5m + hour * r.cacheWrite1h) / 1e6
  }
  return { peak, usd: priced ? Math.round(usd * 1e6) / 1e6 : null, written }
}

// ` · ctx 214k · $2.50 ♻×4.7`: the peak in whole k, the cost, and — once the
// cache writes reach REWRITE_AT times the peak — how many times over the
// context was written, which is what a cache that expired while the agent
// waited looks like.
export const REWRITE_AT = 1.5
export function spendLabel(s: Spend): string {
  const ctx = s.peak < 1000 ? String(s.peak) : `${Math.round(s.peak / 1000)}k`
  const usd = s.usd === null ? '' : ` · $${s.usd.toFixed(2)}`
  const times = s.peak > 0 ? s.written / s.peak : 0
  return ` · ctx ${ctx}${usd}${times >= REWRITE_AT ? ` ♻×${times.toFixed(1)}` : ''}`
}
```

5. In `hooks/pane.ts`, change line 10's import to:

```ts
import { agentStart, agentTree, agentTokens, agentSpend, modelAlias } from './pane-agents.ts'
import type { Spend } from './pane-agents.ts'
```

   In `hooks/pane.ts`, in the `Spent` block, replace the two lines `type Spent = …` and `const none: Spent = …` with:

```ts
    type Spent = { tokens: number | null; started: number | null; spend: Spend | null }
    const none: Spent = { tokens: null, started: null, spend: null }
```

   In `hooks/pane.ts`, replace `const value: Spent = …` with:

```ts
      const value: Spent = { tokens: agentTokens(text), started: agentStart(text), spend: agentSpend(text) }
```

   In `hooks/pane.ts`, replace the two lines that read it:

```ts
      const { tokens, started: begun, spend } = await spent(`agent-${m[1]}.jsonl`)
      files.push({ id: m[1], at: f.mtimeMs, meta: await read(f.name), prefix: await read(`agent-${m[1]}.prefix.json`), tokens, started: begun, spend })
```

6. In `hooks/pane-status.ts`, change line 8 to:

```ts
import { tokenLabel, spendLabel } from './pane-agents.ts'
```

   In `hooks/pane-status.ts`, replace line 306 with:

```ts
    const spent = agent && agent.spend ? spendLabel(agent.spend) : agent && typeof agent.tokens === 'number' ? ` · ${tokenLabel(agent.tokens)}` : ''
```

   In `hooks/pane-status.ts`, replace line 405 with:

```ts
    const spent = n.spend ? spendLabel(n.spend) : typeof n.tokens === 'number' ? ` · ${tokenLabel(n.tokens)}` : ''
```

7. Run `node --test tests/pane-spend.test.js tests/pane-agents.test.js tests/pane-status.test.js tests/prices.test.js` and watch it pass.
8. Commit: `feat(pane): agent rows show context peak, cost and cache rewrites`.

## Task 6: the fankeel-planner agent

**Files:**
- Modify: `agents/fankeel-planner.md` — new file, the agent definition
- Modify: `.claude-plugin/plugin.json` — `agents` gains `./agents/fankeel-planner.md` last
- Read: `agents/fankeel-reader.md` — frontmatter shape
- Test: `tests/agents.test.js` — `NAMES` gains `fankeel-planner` last; `MAY_WRITE` gains `'fankeel-planner': ['Write']`

**Interfaces:**
- Produces: `subagent_type: fankeel:fankeel-planner`, pinned `model: opus`, tools `[Read, Grep, Glob, Bash, Write]`.

**Dispatch:** implementer, sonnet — the plan carries the file; transcription plus tests.

1. In `tests/agents.test.js`, append `'fankeel-planner'` to the end of `NAMES` and add `'fankeel-planner': ['Write']` to `MAY_WRITE`, with this comment above `MAY_WRITE`:

```js
// `fankeel-planner` is the sixth: it writes the one group plan it is sent to
// write — `Write`, never `Edit`.
```

2. Run `node --test tests/agents.test.js` and watch it fail (no file).
3. In `agents/fankeel-planner.md`, write:

```md
---
name: fankeel-planner
description: The plan stage's group writer — writes one group plan from an index row and the design sections it is given, reading every file the brief names in its first response, and returns one line with the plan path, the task count and its lint. Cannot call Edit or NotebookEdit.
tools: [Read, Grep, Glob, Bash, Write]
model: opus
effort: medium
status: current
last_verified: 2026-11-11
source_of_truth: skills/fankeel-plan/SKILL.md
---

You write one group plan. The session that sent you holds the plan stage; it
gives you the index path, your row, the design sections by number and the plan
path to write. You write that one file and nothing else.

## Reading

Read in batches. Your first response opens every file the brief and your row
name — in parallel, in one response — and any file you find you need after
that goes out with the others you need at the same moment, never one at a
time. Read a file with `Read`, with `offset` and `limit` for a span; `sed -n`
and `cat` through `Bash` re-send your whole context once per call, and the
2026-11-11 judgement (docs/90-agent/judgements/2026-11-11-agent-token-cost.md)
measured plan writers at 46–100 such calls each.

## Writing

The plan follows skills/fankeel-plan/SKILL.md: header, Global Constraints from
the project, Risks, tasks with Files, Interfaces and Dispatch, code in every
step, Coverage. Run `node <plugin>/scripts/ledger.js --plan <your file> lint`
and fix what it names inside your group.

## Return

One line: `<plan path> — <n> tasks — lint: <count, all other-group | the ones you could not fix>`.
```

4. In `.claude-plugin/plugin.json`, append `"./agents/fankeel-planner.md"` as the last entry of `agents`.
5. Run `node --test tests/agents.test.js` and watch it pass.
6. Commit: `feat(agents): fankeel-planner writes a group plan, reading in batches`.

## Task 7: the plan stage names fankeel-planner; the docs list it

**Files:**
- Modify: `skills/fankeel-plan/SKILL.md` — "dispatches one fresh agent per group" names `fankeel:fankeel-planner`
- Modify: `docs/90-agent/reference/subagents.md:20-140` — the heading (line 28), the agent list (line 32), the Bash count (line 66) and the stage-agent sentence (line 130)
- Modify: `docs/01-guide/what-runs.md` — a row for `fankeel-planner`
- Test: `tests/init-docs.test.js` — the count at line 32 goes 16 → 17
- Test: `tests/plan-planner.test.js`

**Interfaces:**
- Consumes: `agents/fankeel-planner.md` (Task 6)
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries the text; transcription plus tests.

1. Write the failing test. In `tests/plan-planner.test.js`:

```js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');

test('the plan stage dispatches its group writers as fankeel-planner', () => {
    const skill = fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-plan', 'SKILL.md'), 'utf8');
    assert.match(skill, /dispatches one `fankeel:fankeel-planner` per group/);
});

test('the guide lists fankeel-planner', () => {
    assert.match(fs.readFileSync(path.join(ROOT, 'docs', '01-guide', 'what-runs.md'), 'utf8'), /^\| `fankeel-planner` \|/m);
});
```

   In `tests/init-docs.test.js`, line 32, change `assert.equal(names.length, 16);` to:

```js
    assert.equal(names.length, 17);
```

2. Run `node --test tests/plan-planner.test.js tests/init-docs.test.js` and watch them fail.
3. In `skills/fankeel-plan/SKILL.md`, replace "then dispatches one fresh agent per group,\nin one response." with:

```md
then dispatches one `fankeel:fankeel-planner` per group — no model, its file
pins opus — in one response.
```

4. In `docs/90-agent/reference/subagents.md`, line 32, change "`fankeel-retro` and `fankeel-researcher`." to "`fankeel-retro`, `fankeel-researcher` and `fankeel-planner`."; at line 66 change "the sixteen agents" to "the seventeen agents"; at line 28 change "## The sixteen agents this plugin defines" to "## The seventeen agents this plugin defines"; at line 130 change "Three of the sixteen" to "Three of the seventeen".
5. In `docs/01-guide/what-runs.md`, below the `fankeel-researcher` row, add:

```md
| `fankeel-planner` | plan 時每組各派一個，一次讀齊檔案再寫那一組的 plan |
```

6. Run `node --test tests/plan-planner.test.js tests/init-docs.test.js tests/skill-size.test.js` and watch it pass.
7. Commit: `docs(plan): group writers go out as fankeel-planner`.

## Coverage

| promise | task |
|---|---|
| `scripts/judge.js record` 在最後印一段 `reply:` 區塊：`judged:`／`model:`／`filed:`／`html:`／`station:` 五行加 `plain:` 原文，控制者整段照抄，只自己補 `accepted:` 一行。 | Task 1 |
| `html:` 每次都印（頁本來每筆都寫，`scripts/judge.js:210`）；brief 的 `html: yes` 不再是印不印的條件。 | Task 1 |
| `hooks/stop.js`：這一回合跑過 `judge.js record`（transcript 裡有它的輸出）時，助理最後的文字必須含 `filed: <同一路徑>` 與 `accepted:` 兩行和 `plain:` 的第一行原文； | Task 2 |
| `skills/fankeel-ask/SKILL.md` 的 `## Output` 改成「照抄 record 印的 `reply:`，補 `accepted:`」 | Task 2 |
| `lib/guard.js`（PreToolUse Read）：`agent_type` 為 `fankeel-judge` 時 | Task 3 — in `hooks/budget.js`, the hook that runs PreToolUse on every tool; `hooks/guard.js` has no Read matcher (`.claude-plugin/plugin.json`) |
| Bash 不擋（判官跑 `why.js`、`git log` 是規則內） | Task 3 — only `Read` is checked |
| pane（`hooks/pane-agents.ts:47` 的 `agentTokens` 與 `hooks/pane-status.ts:306` 的顯示） | Task 5 |
| cache 寫入合計 ≥ 1.5 × ctx 峰值時，後面加 `♻×<寫入/峰值，取一位小數>` | Task 5 |
| Struck at plan: station 的 agent 列不改 — station 的每個 agent 已有峰值（`lib/usage.js:629`、`assets/station/detail-html.js:145`）與金額（`lib/detail.js:975`），使用者看到的累計數在 pane。 | struck — see the next row
| station 的 agent 列（`lib/usage.js:625`）主數字從 `tokens` 換成 `peak` 與金額 | struck — the station's per-agent view already shows the peak (`lib/usage.js:629`, `assets/station/detail-html.js:145`) and dollars per agent (`lib/detail.js:975`); the user read the figure off the pane |
| 這推翻 10-16 patrol（`docs/90-agent/reports/patrols/2026-10-16-todo-patrol-agent-tokens.md:20`）使用者選的口徑：當時要避免只顯示 892，現在 ctx 峰值同樣不會過小，而累計數被誤讀成 context。 | Task 5 — the old figure stays only where an agent has no spend |
| `hooks/budget.js:95` 的 SubagentHandback 分支加長度檢查：回報文字超過 `lib/render.js:604` 的 3,000 字就 deny 一次，reason 要它只留決定問題的行加 path:line；判官與 brain 豁免（和 `hooks/agent-end.js:71` 同一張豁免表）。 | Task 3 |
| `hooks/title.js:49-51`：hook 輸入的 `permission_mode` 為 `auto` 時不送 `updatedInput` | Task 4 |
| 新增 `agents/fankeel-planner.md`：`model: opus`，工具 Read／Grep／Glob／Bash／Write，只准寫它被交代的 plan 路徑； | Task 6 |
| `skills/fankeel-plan/SKILL.md:70-79` 的「dispatches one fresh agent per group」改成指名 | Task 7 |
| `lib/guard.js` 的 READ_ONLY_AGENTS 不加它（它要寫 plan）；寫入範圍只由 agent 檔的規則約束（「只寫被交代的那一個 plan 檔」），這次不加 hook。 | Task 6 — `lib/guard.js` is not modified; the rule is in `agents/fankeel-planner.md` |
| 這次只做量測：§3 的 `♻×` 標記讓重寫看得見。subagent 的 cache 有效期由 Claude Code 決定，外掛改不了；判決沒有單獨的金額，先不訂規則。 | Task 5 |
