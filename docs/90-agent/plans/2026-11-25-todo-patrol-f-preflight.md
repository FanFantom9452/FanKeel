---
status: design-intent
task: task-20261125T124742
date: 2026-11-25
---

# TODO 全表盤點 group F preflight Implementation Plan

**Goal:** a dispatch made while the newest 7-day quota reading is at or over 80% carries one reminder line, never a block (foreign-model-6), and `task.js away` names ANTHROPIC_BASE_URL, HTTPS_PROXY or NODE_EXTRA_CA_CERTS when one is set and `foreign.mode` is not `off` (foreign-model-7).
**Architecture:** hooks/dispatch-gate.js gets a pure `quotaNote()` and a once-per-session-per-window marker, computed at the top of `decide()` so it comes before both early returns (no transcript, and `n <= limit`); `main()` reads the newest limits readings through lib/quota.js `readings()` and writes `systemMessage` plus `additionalContext` with no `permissionDecision` when only the note is due. scripts/task.js gets `routeLines()` beside `awayPreflight`, concatenated after `servers` in `cmdAway`, reading `foreign.mode` through `profile.profileFor` (group E's key); `profile set` forwards `--confirm` to group E's `profile.write(file, key, raw, opts)` so a non-local `foreign.url` can be written from the CLI once the user agreed.
**Tech Stack:** Node >=22.13 (package.json `engines`), CommonJS, `node:test` + `node:assert/strict`, no dependencies.
**Spec:** [2026-11-25-todo-patrol-design.md](2026-11-25-todo-patrol-design.md)
**Planned at:** aceb1ea65

## Global Constraints

- No dependencies: package.json has no `dependencies` field; only `node:` built-ins.
- Every file starts `'use strict';`, four-space indent, single quotes (hooks/dispatch-gate.js, scripts/task.js).
- dispatch-gate exits 0 on every path and, when nothing is due, writes nothing to stdout, so the call reaches the user's own permission rules untouched (hooks/dispatch-gate.js:9-12; pinned at tests/dispatch-gate.test.js:107-109 and :197).
- The reminder never blocks: no `permissionDecision` when only the quota note is due — the same choice as hooks/stop-failure.js:9-10 ("record and notify only"), judgement model-relay-adopt-risk.md:163.
- 7-day readings only: there are no 5-hour readings in November (model-relay-adopt-risk.md:164, 2026-11-11-recent-quota-burn.md:195).
- `dispatch.inflight` is unlimited on this machine, so the quota check must sit before `if (n <= limit) return null;` (hooks/dispatch-gate.js:165; judgement :165).
- The route check is not inside `awayPreflight`: that returns early at scripts/task.js:2341 when there is no render.json (judgement :168).
- The route check trips only when `foreign.mode` is not `off` (other-model-experiment.md:163). `foreign.mode` is group E's lib/profile.js key, machine-only, values `off|shadow|on`, builtin `off` (index 共用介面); before E lands `values['foreign.mode']` is `undefined`, read as `off`.
- The route line names variables and where they were found, never their values (a proxy URL or CA path is the user's machine detail).
- Not in scope (both TODO entries' 不做的事): no model-relay install, no user-level settings.json write, no global ANTHROPIC_BASE_URL or TLS proxy, no second Claude account, no agy, no Codex.
- An implementer runs only its own test file; the parent runs `node scripts/suite.js --fast` before committing the group.

## Risks

- PreToolUse `additionalContext` is not used by any PreToolUse hook in this repo (only PostToolUse, hooks/budget.js:193-194, and SessionStart/UserPromptSubmit hooks) — Task 1 — the step writes `systemMessage` too, which every hook event shows the user (hooks/gate.js:448); the test asserts both keys, and the implementer checks one live dispatch shows the line before marking complete; if the model never sees `additionalContext`, the user still does.
- StopFailure evidence: counted at plan time in the main checkout's `.fankeel/sessions/*.json`, 15 `by: 'StopFailure'` stuck rows, 13 `rate_limit`, 2 `server_error` — Task 1 — Step 1 re-counts and puts the figure in the commit body; were it 0, stop and report rather than build (judgement :164, "只借有自家證據的").
- Reading every limits file per Agent call (186 files under `.fankeel/build/limits` today) — Task 1 — `newestReading()` reads only the 3 newest files by mtime.
- `foreign.mode` absent until group E lands — Task 2 — F waits for E in the build order; the test writes the key into the machine profile and fails, not passes, if E's key is missing (profile.read drops unknown keys, lib/profile.js:686-695).
- `profile set` forwarding `--confirm` (index 共用介面 `profile.write` confirm) is not in TODO foreign-model-7; it rides in Task 2 because scripts/task.js is F's file — Task 2 — the test sits in tests/away-preflight-env.test.js, the only test file F owns; the index writes `write(root, …)` but E's plan has `write(file, key, raw, opts)` (e-foreign.md:599, :771), and the call at scripts/task.js:1600 already passes `file`, so only the fourth argument is added.
- `profile set --root <tmp>` with no git repo: projectRootFor (scripts/task.js:1575) was not run against a bare tmp dir at plan time — Task 2 — `--default` writes the machine file under `--claude-dir`, so the project root is only read; if the test fails on the root, `git init` the tmp dir first.
- TODO foreign-model-7's 完成條件 says any of the three variables gives a line; the design bullet and other-model-experiment.md:163 add "when `foreign.mode` is not `off`" — Task 2 — the brief and the design bind the mode condition; the test covers mode `off` with a variable set (silent) so the narrowing is visible to the reviewer.

## Task 1: quota reminder before the inflight return

TODO: docs/90-agent/todo/foreign-model-6.md (完成條件: 7 天讀數超過門檻時派工得到一行提醒，低於門檻時沒有輸出，測試兩邊都覆蓋，node --test 全綠). Judgement lines: 2026-11-25-model-relay-adopt-risk.md:78, :161-165.

**Files:**
- Modify: `hooks/dispatch-gate.js` — `QUOTA_AT`, `quotaNote()`, `firstQuota()`, `newestReading()`; `decide()` computes the note first; `main()` writes it
- Read: `lib/quota.js` — `readings(text)` at :18-38, returns `{ at, pct, resetsAt }[]` oldest first, seconds
- Read: `hooks/stop-failure.js` — the stuck row shape `{ why, by: 'StopFailure' }` counted in Step 1
- Read: `lib/registry.js` — `sessionsDir` (:204), `STUCK_BY` (:966)
- Test: `tests/dispatch-gate.test.js`

**Interfaces:**
- Consumes: `readings(text: string) → { at: number, pct: number, resetsAt: number }[]` from lib/quota.js (existing)
- Produces: `quotaNote(reading: { pct, resetsAt } | null, nowMs: number, at?: number) → string | null`; `decide(payload, opts)` now returns `null`, `{ note }`, `{ reason }` or `{ reason, note }`, with `opts.quota` (newest reading or null), `opts.now` (ms) and `opts.quotaAt` (percent); `QUOTA_AT = 80`; all exported from hooks/dispatch-gate.js

**Dispatch:** implementer, opus — architectural floor

1. Count the evidence first (read-only), and keep the figure for the commit body:

```sh
node -e "const fs=require('fs'),p='.fankeel/sessions';const t={};for(const f of fs.readdirSync(p).filter(n=>n.endsWith('.json'))){let j;try{j=JSON.parse(fs.readFileSync(p+'/'+f,'utf8'))}catch(e){continue}for(const s of (j.stuck||[]))if(s.by==='StopFailure')t[s.why]=(t[s.why]||0)+1}console.log(JSON.stringify(t))"
```

Run it from the main checkout, not a worktree: sessions live under the registry root. Expected about `{"rate_limit":13,"server_error":2}`. If `rate_limit` is absent, stop and report.

2. Write the failing tests. In `tests/dispatch-gate.test.js`, change the import on line 12 to:

```js
const { positionOf, benchPerDispatch, spentSoFar, decide: decideAt, quotaNote, QUOTA_AT } = require('../hooks/dispatch-gate.js');
```

and append at the end of `tests/dispatch-gate.test.js`:

```js
// foreign-model-6: the newest 7-day reading at or over QUOTA_AT gives one
// reminder line, before the inflight return, never a block.
const NOW = Date.parse('2026-11-25T10:00:00Z');
const reading = (pct, resetsInH) => ({ at: NOW / 1000 - 60, pct, resetsAt: NOW / 1000 + resetsInH * 3600 });

test('quotaNote: at or over the threshold names the percent and the reset; under it, or past its reset, is null', () => {
    assert.equal(QUOTA_AT, 80);
    const note = quotaNote(reading(86, 40), NOW);
    assert.match(note, /^fankeel: the 7-day quota is at 86% \(reminder at 80%\), resetting \d{4}-\d{2}-\d{2} \d{2}:\d{2}\./);
    assert.match(note, /nothing is blocked/);
    assert.match(quotaNote(reading(80, 40), NOW), /at 80%/);
    assert.equal(quotaNote(reading(79, 40), NOW), null);
    assert.equal(quotaNote(reading(95, -1), NOW), null);
    assert.equal(quotaNote(null, NOW), null);
    assert.equal(quotaNote({ pct: '90', resetsAt: 1 }, NOW), null);
});

test('within the inflight limit a high reading gives a note once per session and window; a low one gives nothing', () => {
    const dir = tmp('fankeel-dispatch-gate-');
    withTmp(path.join(dir, 'm'), () => {
        const file = transcript(dir, five.slice(0, 1));
        const opts = { data: null, evidenceRoot: '', limit: 4, now: NOW };
        assert.equal(decideAt(payload(file, 'toolu_1'), { ...opts, quota: reading(50, 40) }), null);
        const first = decideAt(payload(file, 'toolu_1'), { ...opts, quota: reading(86, 40) });
        assert.deepEqual(Object.keys(first), ['note']);
        assert.match(first.note, /7-day quota is at 86%/);
        assert.equal(decideAt(payload(file, 'toolu_1'), { ...opts, quota: reading(88, 40) }), null);
        const other = decideAt({ ...payload(file, 'toolu_1'), session_id: 'S2' }, { ...opts, quota: reading(88, 40) });
        assert.match(other.note, /at 88%/);
    });
});

test('the note comes even with no transcript, and rides on the ask past the limit', () => {
    const dir = tmp('fankeel-dispatch-gate-');
    withTmp(path.join(dir, 'm'), () => {
        const none = decideAt({ ...payload('', 'toolu_1'), transcript_path: undefined, session_id: 'S3' },
            { data: null, evidenceRoot: '', now: NOW, quota: reading(90, 40) });
        assert.match(none.note, /at 90%/);
        const past = decideAt({ ...payload(transcript(dir, five), 'toolu_5'), session_id: 'S4' },
            { data: null, evidenceRoot: path.join(dir, 'none'), limit: 4, now: NOW, quota: reading(90, 40) });
        assert.match(past.reason, /Agent call 5/);
        assert.match(past.note, /at 90%/);
    });
});

test('as a hook: a limits row at 86% prints systemMessage and additionalContext with no permission decision; 50% prints nothing', () => {
    const fire = (pct) => {
        const dir = tmp('fankeel-dispatch-gate-');
        const limits = path.join(dir, '.fankeel', 'build', 'limits');
        fs.mkdirSync(limits, { recursive: true });
        const now = Date.now();
        fs.writeFileSync(path.join(limits, SID + '.jsonl'), JSON.stringify({
            at: new Date(now - 60000).toISOString(), seven: pct, sevenResets: new Date(now + 40 * 3600e3).toISOString(),
        }) + '\n');
        const m = path.join(dir, 'm');
        return spawnSync(process.execPath, [HOOK], { input: JSON.stringify(payload(transcript(dir, five.slice(0, 1)), 'toolu_1')), encoding: 'utf8',
            env: { ...process.env, CLAUDE_PROJECT_DIR: dir, TMPDIR: m, TEMP: m, TMP: m } });
    };
    const high = fire(86);
    assert.equal(high.status, 0);
    const out = JSON.parse(high.stdout);
    assert.match(out.systemMessage, /7-day quota is at 86%/);
    assert.equal(out.hookSpecificOutput.hookEventName, 'PreToolUse');
    assert.match(out.hookSpecificOutput.additionalContext, /7-day quota is at 86%/);
    assert.equal(out.hookSpecificOutput.permissionDecision, undefined);
    const low = fire(50);
    assert.equal(low.status, 0);
    assert.equal(low.stdout, '');
});
```

`withTmp`, `transcript`, `payload`, `five`, `SID` and `HOOK` are already defined above in the file (lines 17-41, 258-263); the appended tests sit after them.

3. Run it and watch it fail:

```sh
node --test tests/dispatch-gate.test.js
```

Expected: the four new tests fail (`quotaNote is not a function`); the existing ones pass.

4. Write the implementation. In `hooks/dispatch-gate.js`, below `const EVIDENCE = …` (line 28), add:

```js
// foreign-model-6 (docs/90-agent/judgements/2026-11-25-model-relay-adopt-risk.md:161-165):
// SRE load shedding — remind before the weekly quota runs out, never block,
// as hooks/stop-failure.js only records and notifies. 7-day readings only:
// November has no 5-hour ones.
const QUOTA_AT = 80;
const pad = (n) => String(n).padStart(2, '0');
const stampOf = (ms) => {
    const d = new Date(ms);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
};

// The reminder for one reading (`readings()` in lib/quota.js: seconds), or
// null when it is under the line, malformed, or from a window already reset.
function quotaNote(reading, nowMs, at) {
    const line = at || QUOTA_AT;
    if (!reading || typeof reading.pct !== 'number' || typeof reading.resetsAt !== 'number') return null;
    if (reading.resetsAt * 1000 <= nowMs || reading.pct < line) return null;
    return 'fankeel: the 7-day quota is at ' + reading.pct + '% (reminder at ' + line + '%), resetting '
        + stampOf(reading.resetsAt * 1000) + '. A reminder only, nothing is blocked: wrap long work up or pace dispatches before it runs out.';
}

// Once per session and 7-day window: the window is the reset rounded to the
// hour, as lib/quota.js span() groups it. A session's subagents share it.
// With no session id, or a marker that cannot be written, it is always the first.
function firstQuota(payload, reading) {
    const sid = payload && typeof payload.session_id === 'string' ? payload.session_id : '';
    if (!sid) return true;
    const key = String(Math.round(reading.resetsAt / 3600));
    const file = path.join(os.tmpdir(), 'fankeel-dispatch-gate', safe(sid) + '-quota.log');
    try {
        fs.mkdirSync(path.dirname(file), { recursive: true });
        let seen = '';
        try { seen = fs.readFileSync(file, 'utf8'); } catch (e) { /* first one */ }
        if (seen.split('\n').includes(key)) return false;
        fs.appendFileSync(file, key + '\n');
        return true;
    } catch (e) { return true; }
}

// The newest 7-day reading under the root, from the three newest limits files
// by mtime: every session writes its own (hooks/pane-limits.ts), and reading
// all of them on every Agent call is the cost avoided.
function newestReading(root) {
    const dir = path.join(root, '.fankeel', 'build', 'limits');
    let names;
    try { names = fs.readdirSync(dir).filter((n) => n.endsWith('.jsonl')); } catch (e) { return null; }
    const files = names.map((n) => {
        const f = path.join(dir, n);
        try { return { f, t: fs.statSync(f).mtimeMs }; } catch (e) { return null; }
    }).filter(Boolean).sort((a, b) => b.t - a.t).slice(0, 3);
    const text = files.map((x) => { try { return fs.readFileSync(x.f, 'utf8'); } catch (e) { return ''; } }).join('\n');
    const list = readings(text);
    return list.length ? list[list.length - 1] : null;
}
```

`safe` (line 69) is initialised at module load, before any call reaches `firstQuota`; leave it where it is.

In `hooks/dispatch-gate.js`, beside the other requires (line 22), add:

```js
const { readings } = require('../lib/quota.js');
```

In `hooks/dispatch-gate.js`, replace the head of `decide()` (lines 158-165, through `if (n <= limit) return null;`) with:

```js
function decide(payload, opts) {
    if (!payload || !DISPATCH.has(payload.tool_name)) return null;
    const o = opts || {};
    // Before both early returns: inflight is unlimited here, so the line
    // below is almost never crossed (judgement :165).
    const due = quotaNote(o.quota, o.now || Date.now(), o.quotaAt);
    const note = due && firstQuota(payload, o.quota) ? due : null;
    const quiet = note ? { note } : null;
    const file = transcriptFor(payload);
    if (!file) return quiet;
    const mark = typeof payload.session_id === 'string' && payload.session_id ? markIn(markFile(payload)) : null;
    const n = positionOf(tailEntries(file) || [], payload.tool_use_id, mark);
    const limit = o.limit || DEFAULT;
    if (n <= limit) return quiet;
```

In `hooks/dispatch-gate.js`, replace the three `return { reason: … }` lines that follow (old lines 170, 172, 173) and the closing brace with these, which carry `note` when set:

```js
    if (spent !== null) return { reason: head + 'This task has spent $' + spent.toFixed(2) + ' so far (registry spend, priced by lib/prices.js).', ...(note ? { note } : {}) };
    const bench = benchPerDispatch(opts && opts.evidenceRoot, role, input.model);
    if (bench) return { reason: head + 'About $' + (bench.usd * n).toFixed(3) + ' for these ' + n + ' dispatches: $' + bench.usd.toFixed(4) + ' each for ' + role + ' in ' + bench.batch + '.', ...(note ? { note } : {}) };
    return { reason: head + 'No figure: no stage has recorded spend and no bench ran ' + role + '.', ...(note ? { note } : {}) };
}
```

In `hooks/dispatch-gate.js`, replace `main()` from `const out = decide(…)` (line 187) to the end of the function with:

```js
    let quota = null;
    try { quota = newestReading(registry.rootFor(payload)); } catch (e) { /* no limits: no note */ }
    const out = decide(payload, { data, evidenceRoot: EVIDENCE, limit, quota });
    if (!out) return;
    const hso = { hookEventName: 'PreToolUse' };
    if (out.reason) {
        hso.permissionDecision = 'ask';
        hso.permissionDecisionReason = out.note ? out.reason + ' ' + out.note : out.reason;
    }
    if (out.note) hso.additionalContext = out.note;
    process.stdout.write(JSON.stringify(Object.assign(out.note ? { systemMessage: out.note } : {}, { hookSpecificOutput: hso })));
    if (!out.reason) return;
    const input = payload.tool_input || {};
    intercept('dispatch-inflight', 'ask', { digest: [input.subagent_type, input.description].filter(Boolean).join(' ') });
}
```

In `hooks/dispatch-gate.js`, replace the last line (module.exports) with:

```js
module.exports = { positionOf, benchPerDispatch, spentSoFar, decide, quotaNote, newestReading, QUOTA_AT };
```

Add to the header comment (after line 12) one sentence: "Before both early returns it also reminds, once per session and 7-day window, when the newest 7-day reading is at or over QUOTA_AT (foreign-model-6) — a systemMessage, never a decision."

5. Run it and watch it pass:

```sh
node --test tests/dispatch-gate.test.js
```

Expected: every test passes, the existing hook tests still print `''` within the limit (their temp projects have no limits directory).

6. Commit, with the Step 1 figure in the body:

```sh
git add hooks/dispatch-gate.js tests/dispatch-gate.test.js
git commit -m "feat: dispatch-gate reminds once when the 7-day quota is at 80% (foreign-model-6)" -m "StopFailure stuck rows counted first: <the Step 1 JSON>."
```

## Task 2: route check beside awayPreflight

TODO: docs/90-agent/todo/foreign-model-7.md (完成條件: 三個變數任一個存在時 preflight 多一行說明，都不存在時沒有輸出，測試兩邊都覆蓋，node --test 全綠). Judgement lines: 2026-11-25-model-relay-adopt-risk.md:78, :166-169; 2026-11-25-other-model-experiment.md:163.

**Files:**
- Modify: `scripts/task.js:2317-2360` — `ROUTE_VARS`, `routeLines()` below `awayPreflight`; `cmdAway` concatenates it after `servers`
- Modify: `scripts/task.js:1600` — `cmdProfile` `set` passes `{ confirm: opts.confirm }` to `profile.write` (`--confirm` is already parsed at :244)
- Read: `lib/profile.js` — `profileFor(root, mine)` (:701), `configDirOf` (:220, from lib/registry.js:145); `foreign.mode` is group E's key (index 共用介面)
- Read: `tests/render-preflight.test.js` — the `task()` helper shape (:92-96) and the no-render.json away test (:111-116) this must keep green
- Test: `tests/away-preflight-env.test.js`

**Interfaces:**
- Consumes: `foreign.mode` from group E — lib/profile.js key, machine-only, values `off`, `shadow`, `on`, builtin `off`, read through `profile.profileFor(root, current).values['foreign.mode']`
- Consumes: `profile.write(file, key, raw, opts?: { confirm?: boolean }) → { ok, value } | { ok: false, reason }` from group E (index 共用介面 `profile.write` confirm) — refuses a non-local `foreign.url` unless `opts.confirm === true`, its reason ending `--confirm`
- Produces: `routeLines(root: string, current: object, env?: object) → string[]` in scripts/task.js (module-private, not exported); its one line starts `route: `

**Dispatch:** implementer, opus — architectural floor

1. Write the failing test. Create `tests/away-preflight-env.test.js`:

```js
'use strict';
// foreign-model-7: `task.js away` names ANTHROPIC_BASE_URL, HTTPS_PROXY or
// NODE_EXTRA_CA_CERTS when one is set — process env or a settings.json "env" —
// and foreign.mode is not off; none set, or mode off, prints no route line.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');

const TASK = path.join(__dirname, '..', 'scripts', 'task.js');
const MINE = 'aaaaaaaa-0000-4000-8000-0000000000e7';
const VARS = ['ANTHROPIC_BASE_URL', 'HTTPS_PROXY', 'NODE_EXTRA_CA_CERTS', 'https_proxy'];

function away({ mode, env, settings }) {
    const dir = tmp('fankeel-route-');
    const cfg = path.join(dir, 'cfg');
    if (mode) {
        fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
        fs.writeFileSync(path.join(cfg, 'fankeel', 'profile.json'), JSON.stringify({ 'foreign.mode': mode }));
    }
    if (settings) {
        fs.mkdirSync(cfg, { recursive: true });
        fs.writeFileSync(path.join(cfg, 'settings.json'), JSON.stringify({ env: settings }));
    }
    const base = Object.assign({}, process.env);
    for (const k of VARS) delete base[k];
    const run = (args) => execFileSync(process.execPath, [TASK, ...args, '--root', dir, '--claude-dir', cfg],
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: Object.assign(base, { CLAUDE_CONFIG_DIR: cfg }, env || {}) });
    run(['start', '--session', MINE, '--task', 'x', '--route', 'survey,build,verify,land']);
    return run(['away', '--session', MINE]);
}

test('foreign.mode shadow and ANTHROPIC_BASE_URL in the process env: one route line naming it, not its value', () => {
    const out = away({ mode: 'shadow', env: { ANTHROPIC_BASE_URL: 'http://127.0.0.1:9999' } });
    const lines = out.split(/\r?\n/).filter((l) => l.startsWith('route: '));
    assert.equal(lines.length, 1, out);
    assert.match(lines[0], /^route: ANTHROPIC_BASE_URL \(process env\) set while foreign\.mode is shadow — /);
    assert.match(lines[0], /quota, spend and model pins may no longer describe Anthropic/);
    assert.doesNotMatch(lines[0], /9999/);
});

test('foreign.mode on and HTTPS_PROXY under settings.json env: the line names the settings file', () => {
    const out = away({ mode: 'on', settings: { HTTPS_PROXY: 'http://127.0.0.1:8888', NODE_EXTRA_CA_CERTS: 'C:/ca.pem' } });
    assert.match(out, /^route: HTTPS_PROXY \(.*settings\.json\), NODE_EXTRA_CA_CERTS \(.*settings\.json\) set while foreign\.mode is on — /m);
});

test('foreign.mode shadow with none of the three set prints no route line', () => {
    assert.doesNotMatch(away({ mode: 'shadow' }), /^route: /m);
});

test('foreign.mode off, or unset, prints no route line even with a variable set', () => {
    assert.doesNotMatch(away({ mode: 'off', env: { HTTPS_PROXY: 'http://x:1' } }), /^route: /m);
    assert.doesNotMatch(away({ env: { NODE_EXTRA_CA_CERTS: 'C:/ca.pem' } }), /^route: /m);
});

// profile.write confirm (group E, index 共用介面): `profile set` forwards
// --confirm, so a non-local foreign.url is refused without it, written with it.
test('profile set foreign.url: a third-party host is refused without --confirm and written with it', () => {
    const dir = tmp('fankeel-route-');
    const cfg = path.join(dir, 'cfg');
    fs.mkdirSync(cfg, { recursive: true });
    const file = path.join(cfg, 'fankeel', 'profile.json');
    const set = (extra) => spawnSync(process.execPath, [TASK, 'profile', 'set', 'foreign.url', 'https://api.example.com', '--default', ...extra, '--root', dir, '--claude-dir', cfg],
        { encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) });
    const refused = set([]);
    assert.equal(refused.status, 1, refused.stdout + refused.stderr);
    assert.match(refused.stdout, /third party.*--confirm/);
    const before = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
    assert.equal(before['foreign.url'], undefined);
    const ok = set(['--confirm']);
    assert.equal(ok.status, 0, ok.stdout + ok.stderr);
    assert.equal(JSON.parse(fs.readFileSync(file, 'utf8'))['foreign.url'], 'https://api.example.com');
});
```

On Windows `process.env` keys are case-insensitive, so `https_proxy` is deleted with the rest from the copy; the copy is a plain object, so deleting each spelling is what makes the base clean.

2. Run it and watch it fail:

```sh
node --test tests/away-preflight-env.test.js
```

Expected: the first two tests fail (no `route:` line); the two silent ones pass already; the `profile set` test fails at `ok.status` (1, not 0: the CLI passes no opts, so E's `write` refuses even with `--confirm`). If it fails earlier, at `refused.stdout` not matching `--confirm`, group E's `write` has not landed — stop: F builds after E. If the first fails with mode `shadow` read as absent after the code lands, group E's `foreign.mode` key is not in lib/profile.js yet — stop: F builds after E.

3. Write the implementation. In `scripts/task.js`, directly below `awayPreflight` (after its closing brace at line 2352), add:

```js
// foreign-model-7 (docs/90-agent/judgements/2026-11-25-model-relay-adopt-risk.md:166-169,
// 2026-11-25-other-model-experiment.md:163): security's egress inventory — a
// session whose traffic is rerouted reads quota, spend and model pins that may
// not be Anthropic's. A trip wire for the foreign-model experiment, so it is
// silent while foreign.mode is off. Names and where they are set, never values.
// Not inside awayPreflight: that returns early with no render.json.
const ROUTE_VARS = ['ANTHROPIC_BASE_URL', 'HTTPS_PROXY', 'NODE_EXTRA_CA_CERTS'];

function routeLines(root, current, env) {
    const e = env || process.env;
    let mode = 'off';
    try { mode = profile.profileFor(root, current).values['foreign.mode'] || 'off'; } catch (err) { return []; }
    if (mode === 'off') return [];
    const project = path.join(root, registry.projectOf(current));
    const configDir = current.configDir || profile.configDirOf(e);
    const files = [configDir ? path.join(configDir, 'settings.json') : null,
        path.join(project, '.claude', 'settings.json'), path.join(project, '.claude', 'settings.local.json')].filter(Boolean);
    const found = [];
    for (const name of ROUTE_VARS) {
        if (e[name]) { found.push(name + ' (process env)'); continue; }
        const at = files.find((f) => {
            const j = readObject(f);
            return Boolean(j && j.env && typeof j.env === 'object' && j.env[name]);
        });
        if (at) found.push(name + ' (' + at + ')');
    }
    if (!found.length) return [];
    return ['route: ' + found.join(', ') + ' set while foreign.mode is ' + mode
        + ' — quota, spend and model pins may no longer describe Anthropic; check where this session\'s traffic goes before leaving'];
}
```

`readObject` is already required at the top of scripts/task.js (line 23) and returns null for a missing or unparsable file; `profile` is required at line 39.

In `scripts/task.js`, in `cmdAway`, replace the line that builds `servers` (line 2329) and the return (lines 2331-2332) so they read:

```js
    const servers = awayPreflight(path.join(root, registry.projectOf(current)));
    const route = routeLines(root, current);
    if (!registry.leave(root, id, answers, rulesNow(root, current))) fail('Could not write the entry.');
    return ['fankeel — away: ' + Object.entries(answers).map(([s, l]) => s + '=' + l).join(' '),
        'hard stops while set: ' + registry.PREANSWER_STOPS.join(', ')].concat(servers).concat(route).join(NL);
```

and add one line to the comment above `awayPreflight`'s neighbour — the `cmdAway` comment (line 2320) — "foreign-model-7: then routeLines, after the servers."

In `scripts/task.js`, in `cmdProfile`'s `set` branch, replace line 1600 (`const out = profile.write(file, key, value);`) with:

```js
        // profile.write confirm (group E): a non-local foreign.url is written only
        // after the user agreed, which the session says with --confirm, as
        // station.remote above.
        const out = profile.write(file, key, value, { confirm: opts.confirm });
```

4. Run it and watch it pass, and keep the existing away tests green:

```sh
node --test tests/away-preflight-env.test.js tests/render-preflight.test.js
```

Expected: all pass, the `profile set` test included; render-preflight's "no render.json prints no preflight lines" stays green (its env has no foreign.mode, so no route line).

5. Commit:

```sh
git add scripts/task.js tests/away-preflight-env.test.js
git commit -m "feat: task.js away names a rerouted ANTHROPIC_BASE_URL, HTTPS_PROXY or CA while foreign.mode is on (foreign-model-7)" -m "profile set forwards --confirm to profile.write, so a non-local foreign.url can be set once the user agreed."
```

## Coverage

| promise | task |
|---|---|
| foreign-model-6: count StopFailure `rate_limit` rows first (model-relay-adopt-risk.md:164); then hooks/dispatch-gate.js reads the 7-day quota before the `n <= limit` return (:166) and reminds once over the threshold. | Task 1 |
| foreign-model-7: scripts/task.js beside awayPreflight (:2339) reports ANTHROPIC_BASE_URL, HTTPS_PROXY and NODE_EXTRA_CA_CERTS when set and `foreign.mode` is not `off` (other-model-experiment.md:163). | Task 2 |
| `profile.write` confirm (index 共用介面, E → F): scripts/task.js `profile set` (:1600) forwards `{ confirm: opts.confirm }` from `--confirm` | Task 2 |
| Each plan task's brief names its TODO file and every judgement line this spec cites for it | Task 1, Task 2 (each opens with its TODO file and judgement lines) |
