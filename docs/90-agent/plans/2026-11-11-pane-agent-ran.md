---
status: design-intent
---

# Pane and title read model and effort off the agent transcript — Implementation Plan

**Goal:** a running subagent's Pane row shows its real model and effort instead of `? · ?`, and the title hook names an alias's version again, both read off the agent's own `agent-<id>.jsonl`.
**Architecture:** `hooks/pane-agents.ts` gains a pure `agentRan(text)` that reads the last `api-request` or `assistant` line of an agent transcript; `hooks/pane.ts` computes it on the text `spent()` already reads and caches, and `agentTree` takes it before the prefix file, the title and the meta. `lib/title.js`'s `versionFor` stops scanning `agent-*.prefix.json` (written only when an agent stops, and not at all by Claude Code 2.1.322) and scans `agent-*.jsonl` tails, matching each line's own `version` against the session's build.
**Tech Stack:** Node >= 22.13 (`package.json:8`), `node --test`; `hooks/*.ts` run under plain node with type stripping, `lib/*.js` is CommonJS.
**Spec:** [design-2.md](../../../.fankeel/build/task-20261111T072007/design-2.md)

## Global Constraints

- Node `>=22.13` (`package.json:7-8`); no new dependency and no new file under `hooks/` (`CONTRIBUTING.md:36`).
- `lib/*.js` holds pure functions and never reaches into `hooks/` or `scripts/` (`CONTRIBUTING.md:15`); `lib/title.js` stays `'use strict'` CommonJS with 4-space indentation.
- `hooks/pane-agents.ts` makes no engine call, so `tests/pane-agents.test.js` runs it under plain node (`hooks/pane-agents.ts:6-7`); `hooks/*.ts` use 2-space indentation and no semicolons.
- Every exported name needs an importer (`tests/source.test.js:144`): `agentRan` and `Ran` are imported by `hooks/pane.ts`.
- `lib/title.js` runs inside a hook with a 5 s timeout and opens at most `SCAN_CAP` (50) subagent files, newest first, each through `readTail(file, TAIL)` with `TAIL = 256 * 1024` (`lib/title.js:20-23`). Both stay as they are.
- A transcript is read at most once per `mtime:size` stamp in the Pane (`hooks/pane.ts:341-360`); `agentRan` runs on that same text and adds no read.
- Each implementer runs only its own test files, never the full suite; the parent runs `suite.js --fast` before committing.
- The version bump (`scripts/version.js`) is the land stage's, not a task here.
- An architectural task's floor is opus at effort high (`lib/profile.js:441-445`, `dispatchFor`).

## Risks

- The `api-request` line is an undocumented Claude Code format, measured on 2.1.317 to 2.1.322 (`type`, `version`, `params.model`, `params.output_config.effort`; the `assistant` line carries `message.model`, top-level `effort` and `version`) — both tasks — each falls back to what was read before (prefix file, title, meta) when no such line parses, and its tests feed that fallback.
- A 60-column Pane row could cut `sonnet 5.5 · medium` off the end of the `checking it` row — Task 1 — the new `tests/pane.test.js` case writes its transcript lines without `usage`, so no `ctx` or cost segment lengthens the row.
- The existing title tests built on `agent-*.prefix.json` assert the old source, and two of them (`a same-build prefix file names the version, not a transcript beside it`, `a subagent transcript with no prefix file leaves the version out`) assert the opposite of the new rule — Task 2 — it replaces the helpers and those tests in the same step, before running the file.

## Task 1: Pane reads model and effort off the agent transcript

**Files:**
- Modify: `hooks/pane-agents.ts` — new `Ran` type and `agentRan(text)`, `AgentFile.ran`, `agentTree`'s lookup order, the header and `agentTree` comments
- Modify: `hooks/pane.ts` — import `agentRan` and `Ran`, `Spent.ran` computed in `spent()`, passed into `files.push`, the `agentsOf` and `Spent` comments
- Test: `tests/pane-agents.test.js`
- Test: `tests/pane.test.js`
- Read: `hooks/pane-status.ts` — line 406 draws a row as `` ` · ${n.model} · ${n.effort} · …` ``, unchanged

**Interfaces:**
- Consumes: none
- Produces: `export type Ran = { model: string; effort: string }` and `export function agentRan(text: string): Ran | null` in `hooks/pane-agents.ts`; `AgentFile` gains `ran?: Ran | null`

**Dispatch:** implementer, opus, high — the class is architectural, and the profile lifts an architectural task's floor to opus at high effort (see Global Constraints).

1. Write the failing unit tests. In `tests/pane-agents.test.js`, append at the end of the file:

```js
// Measured 2026-11-11 on Claude Code 2.1.317-2.1.322: an agent's transcript
// carries an api-request line (params.model, params.output_config.effort) and
// assistant lines (message.model, effort) within a second of the dispatch,
// while agent-<id>.prefix.json is written only when it stops, or never.
test('agentRan reads the model and effort off an agent\'s transcript, the last line winning, and null where none says', async () => {
    const { agentRan } = await load();
    const req = (model, effort) => JSON.stringify({ type: 'api-request', version: '2.1.321', params: { model, output_config: { effort } } });
    const said = (model, effort) => JSON.stringify({ type: 'assistant', version: '2.1.321', effort, message: { model } });
    const user = JSON.stringify({ type: 'user', message: { content: 'go' } });
    assert.deepEqual(agentRan([user, req('claude-sonnet-5-5', 'medium')].join('\n')), { model: 'claude-sonnet-5-5', effort: 'medium' });
    assert.deepEqual(agentRan([req('claude-sonnet-5-5', 'medium'), said('claude-opus-5-5', 'high')].join('\n')), { model: 'claude-opus-5-5', effort: 'high' });
    assert.deepEqual(agentRan([said('claude-sonnet-5-5', 'low'), said('<synthetic>', 'max'), 'not json', ''].join('\n')), { model: 'claude-sonnet-5-5', effort: 'low' });
    assert.equal(agentRan(user), null);
    assert.equal(agentRan(''), null);
});

test('agentTree takes the model and effort from the transcript before the prefix file, the title and the meta', async () => {
    const { agentTree } = await load();
    // The regression: a brain titled by hand, no prefix file, no meta model, its transcript naming sonnet at medium. It read `? · ?`.
    const running = { id: 'b2', at: NOW - 5 * M, meta: { agentType: 'fankeel:fankeel-brain', description: 'survey stage agent' }, prefix: null, ran: { model: 'claude-sonnet-5-5', effort: 'medium' } };
    const [a] = agentTree([running], {}, NOW - 60 * M);
    assert.deepEqual([a.title, a.model, a.effort], ['survey stage agent', 'sonnet 5.5', 'medium']);
    const [b] = agentTree([{ ...brain, ran: { model: 'claude-sonnet-5-5', effort: 'low' } }], {}, NOW - 60 * M);
    assert.deepEqual([b.model, b.effort], ['sonnet 5.5', 'low']);
    const [c] = agentTree([{ ...brain, ran: { model: '', effort: 'xhigh' } }], {}, NOW - 60 * M);
    assert.deepEqual([c.model, c.effort], ['opus 5.5', 'xhigh']);
    const [d] = agentTree([{ ...running, ran: null }], {}, NOW - 60 * M);
    assert.deepEqual([d.model, d.effort], ['?', '?']);
});
```

2. Write the failing Pane test. In `tests/pane.test.js`, insert directly after the test `'a stopped agent\'s minutes run from its transcript\'s first timestamp, since Claude Code rewrites its meta when it stops'` (it ends at line 1285):

```js
// The regression of 2026-11-11: an agent with no prefix file (Claude Code
// 2.1.322 writes none) and a description with no title prefix read `? · ?`.
test('an agent with no prefix file and no title prefix shows the model and effort its transcript names', async () => {
    const hooks = await wired();
    const { $, log, store } = agentRig();
    store[SUBS + '/agent-stop1.jsonl'] = [
        JSON.stringify({ type: 'api-request', timestamp: new Date(STARTED + 2000).toISOString(), version: '2.1.322', params: { model: 'claude-sonnet-5-5', output_config: { effort: 'medium' } } }),
        JSON.stringify({ type: 'assistant', timestamp: new Date(STARTED + 3000).toISOString(), version: '2.1.322', effort: 'medium', message: { model: 'claude-sonnet-5-5' } }),
    ].join('\n');
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const stop = (await drawn(hooks, $)).find((l) => l.includes('checking it'));
    assert.ok(stop && stop.includes('sonnet 5.5 · medium'), String(stop));
});
```

3. Run them and watch them fail: `node --test tests/pane-agents.test.js tests/pane.test.js` — `agentRan is not a function`, and the new Pane case prints a row holding `? · ?`.

4. Write the type and the reader. Every line number in steps 4 and 5 is the file's numbering before any of these edits; make the edits bottom-up (step 5's, then the `agentStart` insertion, then the `AgentFile` line, then the header) so each number still points where it says. In `hooks/pane-agents.ts`, replace lines 1-7 (the header comment) with:

```ts
// The Pane's agent tree: Claude Code's own files about this session's
// subagents in, a tree out. <configDir>/projects/<slug>/<session>/subagents/
// holds agent-<id>.meta.json (agentType, description, parentAgentId) from the
// dispatch on, agent-<id>.jsonl (the transcript, whose api-request and
// assistant lines name the model and effort within a second of the dispatch)
// and agent-<id>.prefix.json (state.model, state.effortValue), which Claude
// Code writes only when the agent stops, and 2.1.322 not at all; when one
// stopped is in .fankeel/build/agents-<session>.json (lib/agentends.js). No
// engine call here, so tests/pane-agents.test.js runs it under plain node.
```

Then, in `hooks/pane-agents.ts`, replace the `AgentFile` line (original line 11) with:

```ts
export type AgentFile = { id: string; at: number; meta: Record<string, unknown> | null; prefix: Record<string, unknown> | null; tokens?: number | null; started?: number | null; spend?: Spend | null; ran?: Ran | null }
```

And, in `hooks/pane-agents.ts`, insert directly after `agentStart` (after its closing brace, original line 69):

```ts
// What an agent runs on, read off its own transcript: the model and effort of
// the last api-request line (params.model, params.output_config.effort) or
// assistant line (message.model, effort), each field kept from the last line
// that names it. A `<synthetic>` line is Claude Code's own, not a request.
// Null where no line names either.
export type Ran = { model: string; effort: string }
export function agentRan(text: string): Ran | null {
  let model = ''
  let effort = ''
  for (const line of text.split('\n')) {
    if (!line.trim()) continue
    let e: Record<string, unknown>
    try {
      e = record(JSON.parse(line))
    } catch {
      continue
    }
    let m = ''
    let f = ''
    if (e.type === 'api-request') {
      const params = record(e.params)
      m = str(params.model)
      f = str(record(params.output_config).effort)
    } else if (e.type === 'assistant') {
      m = str(record(e.message).model)
      f = str(e.effort)
    } else continue
    if (m === '<synthetic>') continue
    if (m) model = m
    if (f) effort = f
  }
  return model || effort ? { model, effort } : null
}
```

5. Change the lookup order. In `hooks/pane-agents.ts`, replace the comment above `agentTree` and its two lookup lines — from `// Every subagent dispatched at or after` down to `const effort = str(state.effortValue) …` (original lines 159-171) — so that the comment and the lines read:

```ts
// Every subagent dispatched at or after `since`, hung under its parentAgentId;
// one whose parent is not in the list is a root. The model is the
// transcript's, else the prefix file's, else the title's, else the meta's,
// else ?; the effort the transcript's, else the prefix file's, else the
// title's, else ?. Each list puts first an agent that runs or has one running under it, then the newest.
export function agentTree(files: AgentFile[], ended: Record<string, number>, since: number): AgentNode[] {
  const nodes = new Map<string, { node: AgentNode; parent: string }>()
  for (const f of files) {
    if (!f.meta || !(f.at >= since)) continue
    const description = str(f.meta.description)
    const titled = TITLED.exec(description)
    const state = record(record(f.prefix).state)
    const ran = f.ran ?? null
    const model = ran && ran.model ? modelAlias(ran.model) : str(state.model) ? modelAlias(str(state.model)) : titled ? titled[1] : str(f.meta.model) || '?'
    const effort = (ran ? ran.effort : '') || str(state.effortValue) || (titled ? titled[2] : '') || '?'
```

6. Wire it into the Pane. Line numbers here are also the original ones; edit bottom-up. In `hooks/pane.ts`, replace lines 10-11 (the value import from the sibling module and the `Spend` type import) with:

```ts
import { agentRan, agentStart, agentTree, agentTokens, agentSpend, modelAlias } from './pane-agents.ts'
import type { Ran, Spend } from './pane-agents.ts'
```

Then, in `hooks/pane.ts`, replace lines 341-343 (the `Spent` comment, the type and `none`) with:

```ts
    // The transcript's token count, first timestamp, spend and the model and effort it ran on, kept by its stamp: a running agent's file grows each request.
    type Spent = { tokens: number | null; started: number | null; spend: Spend | null; ran: Ran | null }
    const none: Spent = { tokens: null, started: null, spend: null, ran: null }
```

Then, in `hooks/pane.ts`, replace line 357 (`const value: Spent = …`) with:

```ts
      const value: Spent = { tokens: agentTokens(text), started: agentStart(text), spend: agentSpend(text), ran: agentRan(text) }
```

Then, in `hooks/pane.ts`, replace lines 365-366 (the destructuring and the `files.push`) with:

```ts
      const { tokens, started: begun, spend, ran } = await spent(`agent-${m[1]}.jsonl`)
      files.push({ id: m[1], at: f.mtimeMs, meta: await read(f.name), prefix: await read(`agent-${m[1]}.prefix.json`), tokens, started: begun, spend, ran })
```

Finally, in `hooks/pane.ts`, replace lines 292-296 (the comment above `agentsOf`) with:

```ts
// This task's subagents, from Claude Code's own files under
// <configDir>/projects/<slug>/<session>/subagents (hooks/pane-agents.ts) and
// the stops hooks/agent-end.js wrote. The session's directory is found by its
// name under projects/ and kept; a meta, prefix or transcript file is read again only
// when it moved, and the transcript gives the model and effort before the prefix file does. Anything unreadable is no agents.
```

7. Run them and watch them pass: `node --test tests/pane-agents.test.js tests/pane.test.js`. The existing `agentRig` case still reads `sonnet 5.5` and `high` off `agent-run1.prefix.json`, because that agent's transcript line names no model.

8. Commit: `fix(pane): read a running agent's model and effort off its transcript`.

## Task 2: title hook reads an alias's version off subagent transcripts

**Files:**
- Modify: `lib/title.js` — `subagentFiles` lists `agent-*.jsonl`, new `ranOn(file)`, `versionFor` compares each transcript line's `version`, the header comment
- Test: `tests/title.test.js`
- Read: `lib/context.js` — `readTail(file, bytes)` at line 59, the tail reader `ranOn` calls, unchanged

**Interfaces:**
- Consumes: none
- Produces: none — `ranOn` and `versionFor` stay unexported; `prefixFor`'s output shape is unchanged

**Dispatch:** implementer, opus, high — the class is architectural, and the profile lifts an architectural task's floor to opus at high effort (see Global Constraints).

1. Write the failing tests. Line numbers are the file's before any edit; make the second replacement first. In `tests/title.test.js`, replace lines 23-39 (the `subagent` and `trap` helpers and the comment between them) with:

```js
// A subagent transcript as Claude Code 2.1.317-2.1.322 writes it: an
// api-request line and an assistant line, each carrying the build's `version`.
function subagent(w, sid, id, model, ageMs, buildVersion = '2.1.317') {
    const sub = path.join(w.proj, sid, 'subagents');
    fs.mkdirSync(sub, { recursive: true });
    const file = path.join(sub, 'agent-' + id + '.jsonl');
    fs.writeFileSync(file, JSON.stringify({ type: 'api-request', version: buildVersion, params: { model, output_config: { effort: 'medium' } } }) + '\n'
        + JSON.stringify({ type: 'assistant', version: buildVersion, effort: 'medium', message: { model, content: [{ type: 'text', text: 'x' }] } }) + '\n');
    const t = (Date.now() - ageMs) / 1000;
    fs.utimesSync(file, t, t);
}
// A transcript line with no `version` says nothing about which build wrote it,
// so it is the bait a version-blind reader would take.
function trap(w, sid, id, model) {
    const sub = path.join(w.proj, sid, 'subagents');
    fs.mkdirSync(sub, { recursive: true });
    fs.writeFileSync(path.join(sub, 'agent-' + id + '.jsonl'), said(model));
}
// agent-<id>.prefix.json, which versionFor read before Claude Code 2.1.322
// stopped writing it: no longer a source.
function stale(w, sid, id, model, buildVersion = '2.1.317') {
    const sub = path.join(w.proj, sid, 'subagents');
    fs.mkdirSync(sub, { recursive: true });
    fs.writeFileSync(path.join(sub, 'agent-' + id + '.prefix.json'), JSON.stringify({ v: 1, state: { model, buildVersion } }));
}
```

Then, in `tests/title.test.js`, replace the five tests from `// An alias moves between Claude Code builds` through the end of `'a subagent transcript with no prefix file leaves the version out'` (lines 57-89, the tests opening at lines 59, 65, 71, 78 and 85) with these five:

```js
// An alias moves between Claude Code builds: a transcript an older build wrote
// says `claude-sonnet-5` while this build's sonnet is 5.5.
test('a transcript from another Claude Code build is not read: the bare alias stays', () => {
    const w = world();
    subagent(w, 's1', 'a1', 'claude-sonnet-5', 1000, '2.1.200');
    assert.equal(ask(w, { subagent_type: 'fankeel:fankeel-reader', description: 'x' }), 'sonnet · medium');
});

test('a same-build transcript of another family does not name this one', () => {
    const w = world();
    subagent(w, 's1', 'a1', 'claude-haiku-5-5', 1000);
    assert.equal(ask(w, { subagent_type: 'fankeel:fankeel-reader', description: 'x' }), 'sonnet · medium');
});

test('a transcript line with no version is not read: the bare alias stays', () => {
    const w = world();
    trap(w, 's1', 'b2', 'claude-sonnet-5-3');
    assert.equal(ask(w, { subagent_type: 'fankeel:fankeel-reader', description: 'x' }), 'sonnet · medium');
});

test('a prefix file alone names no version, since Claude Code 2.1.322 writes none', () => {
    const w = world();
    stale(w, 's1', 'a1', 'claude-sonnet-5-5');
    assert.equal(ask(w, { subagent_type: 'fankeel:fankeel-reader', description: 'x' }), 'sonnet · medium');
});

test('a transcript with only its api-request line, no prefix file, names the version', () => {
    const w = world();
    const sub = path.join(w.proj, 's1', 'subagents');
    fs.mkdirSync(sub, { recursive: true });
    fs.writeFileSync(path.join(sub, 'agent-c3.jsonl'), JSON.stringify({ type: 'user', version: '2.1.317', message: { content: 'go' } }) + '\n'
        + JSON.stringify({ type: 'api-request', version: '2.1.317', params: { model: 'claude-sonnet-5-5', output_config: { effort: 'medium' } } }) + '\n');
    assert.equal(ask(w, { subagent_type: 'fankeel:fankeel-reader', description: 'x' }), 'sonnet 5.5 · medium');
});
```

2. Run it and watch it fail: `node --test tests/title.test.js` — `an agent file and a transcript give alias, version and effort`, `the newest transcript names the version, not the most frequent`, `tool_input.model wins over the frontmatter` and the api-request case get `sonnet · medium` (or `haiku · medium`) with no version, because `versionFor` still lists only `agent-*.prefix.json`.

3. Write the implementation. Line numbers are the file's before any edit; make the second replacement first. In `lib/title.js`, replace lines 8-10 (the last three lines of the header comment) with:

```js
// An alias can move between Claude Code builds, so an alias's version comes
// only from a subagent transcript line (`agent-<id>.jsonl`) written by the
// same build as this session (the line's `version` against the session
// transcript's). agent-<id>.prefix.json is not read: Claude Code writes it
// only when an agent stops, and 2.1.322 not at all.
```

Then, in `lib/title.js`, replace lines 65-109 (`subagentFiles` with its comment, and `versionFor`) with:

```js
// Every `<session>/subagents/agent-*.jsonl` under the project's transcript
// directory, newest first.
function subagentFiles(projectsDir) {
    const out = [];
    let sessions;
    try {
        sessions = fs.readdirSync(projectsDir);
    } catch (e) {
        return out;
    }
    for (const s of sessions) {
        const sub = path.join(projectsDir, s, 'subagents');
        let names;
        try {
            names = fs.readdirSync(sub);
        } catch (e) {
            continue;
        }
        for (const n of names) {
            if (!/^agent-[0-9a-z]+\.jsonl$/.test(n)) continue;
            const file = path.join(sub, n);
            try {
                out.push({ file, at: fs.statSync(file).mtimeMs });
            } catch (e) { /* gone between the listing and the stat */ }
        }
    }
    return out.sort((a, b) => b.at - a.at).map((f) => f.file);
}

// The newest line in a subagent transcript's tail that names both a model id
// (an api-request line's params.model, an assistant line's message.model) and
// the `version` of the build that wrote it: { build, alias, version }, or null.
function ranOn(file) {
    const text = readTail(file, TAIL);
    if (!text) return null;
    const lines = text.split('\n');
    for (let i = lines.length - 1; i >= 0; i--) {
        if (!lines[i].trim()) continue;
        let e;
        try {
            e = JSON.parse(lines[i]);
        } catch (err) {
            continue;
        }
        if (!e || typeof e.version !== 'string' || !e.version) continue;
        const id = e.type === 'api-request' && e.params ? e.params.model
            : e.type === 'assistant' && e.message ? e.message.model : null;
        const parsed = parseModel(id);
        if (parsed) return { build: e.version, alias: parsed.alias, version: parsed.version };
    }
    return null;
}

function versionFor(alias, transcriptPath) {
    if (typeof transcriptPath !== 'string' || !transcriptPath) return null;
    const build = sessionBuild(transcriptPath);
    if (!build) return null;
    for (const file of subagentFiles(path.dirname(transcriptPath)).slice(0, SCAN_CAP)) {
        const hit = ranOn(file);
        if (hit && hit.build === build && hit.alias === alias) return hit.version;
    }
    return null;
}
```

4. Run it and watch it pass: `node --test tests/title.test.js`.

5. Commit: `fix(title): read an alias's version off subagent transcripts, not prefix files`.

## Coverage

| promise | task |
|---|---|
| `hooks/pane-agents.ts` — 新純函式 `agentRan(text)` → `{model, effort} \| null`，取最後一筆 `api-request` 或 `assistant`，略過 `<synthetic>`；`AgentFile` 加 `ran`；`agentTree` 取值順序改為 ran → prefix → title → meta → `?`；改註解 | Task 1 |
| `hooks/pane.ts` — `Spent` 加 `ran`，在 `spent()` 已讀進的 `text` 上算（同一個 stamp 快取，不多讀檔），傳進 `files.push` | Task 1 |
| `tests/pane-agents.test.js` — `agentRan` 單元測試與 brain 回歸案例（prefix null、meta 無 model、ran sonnet／medium） | Task 1 |
| `tests/pane.test.js` — 假檔案系統：只有 meta 與 .jsonl、沒有 prefix.json，該列帶 `sonnet 5.5 · medium` | Task 1 |
| `lib/title.js` — `versionFor` 改掃 `subagents/agent-*.jsonl`，用同一行的 `version` 與本 session build 比對；更新註解 | Task 2 |
| `tests/title.test.js` — 只有 jsonl、沒有 prefix.json 時仍得 `sonnet 5.5 · medium` | Task 2 |
| proves it done: `tests/pane-agents.test.js` 的回歸案例現在得 `?`、`?`，改後得 `sonnet 5.5`、`medium`；`tests/title.test.js` 只有 jsonl 的案例改後得 `sonnet 5.5 · medium` | Task 1, Task 2 |
