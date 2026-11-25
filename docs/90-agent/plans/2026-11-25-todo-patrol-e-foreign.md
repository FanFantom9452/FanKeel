---
status: design-intent
task: task-20261125T124742
date: 2026-11-25
---

# TODO 全表盤點 — group E foreign Implementation Plan

**Goal:** give fankeel one safe road to a non-Claude model — `lib/foreign.js`, with a timeout, three non-zero failures, a mask that sends nothing on a hit, a confirm for a non-local host, a provenance line and a count-only ledger — and a default-off machine switch `foreign.*` in the profile.
**Architecture:** `post()` leaves `scripts/security-local.js:60-74` for `lib/foreign.js`, which grows `ask()` (one exchange, status and shape checked) and then `send()` (mask, where, confirm, ask, ledger). security-local.js becomes a thin caller of `send()`; the `security.local` key is untouched. lib/profile.js gets five machine-only keys added after the KEYS literal, and `foreignFor(values, task)` that answers `off` unless every one of them says otherwise.
**Tech Stack:** Node >= 22.13 (package.json `engines`), `node:http`/`node:https`, `node:test`; no dependencies.
**Spec:** [2026-11-25-todo-patrol-design.md](2026-11-25-todo-patrol-design.md)
**Planned at:** aceb1ea65

Index: [2026-11-25-todo-patrol-index.md](2026-11-25-todo-patrol-index.md), row E. Exposes `foreign.mode` (共用介面) to group F.

## Upstream binds

Each implementer reads, before the first edit: docs/90-agent/todo/foreign-model-1.md (Task 1, 2) or docs/90-agent/todo/foreign-model-2.md (Task 3) to the last record; docs/90-agent/judgements/2026-11-25-other-model-experiment.md:70, :145-172, :195; docs/90-agent/judgements/2026-11-25-other-cli-subscription.md:77, :177, :194. Where the entry's 完成條件 or a judgement line says more than this plan, the entry and the judgement win. This round `foreign.via` is `http` only (other-cli-subscription.md:177, Codex on watch :77); no Codex, no agy, no `claude -p` child, no model-relay, no user-level settings.json, no global ANTHROPIC_BASE_URL.

## Global Constraints

- Node `>=22.13` (package.json `engines.node`); `package.json` has no `dependencies` and gains none (CONTRIBUTING.md:41 "no new dependency").
- 4-space indent, `'use strict';` first line, CommonJS `require`, as every file in lib/ and scripts/.
- lib/ never reaches into scripts/ or hooks/ (.fankeel/map.md tree, `lib/`).
- A child process gets `windowsHide: true` (scripts/security-local.js:90).
- Temporary directories come from `tests/tmp.js` (`tmp(prefix)`), never the system temp by hand.
- A test that spawns git or a child node is tagged ` @slow` in its title (`test:fast` skips `@slow`, package.json `scripts.test:fast`).
- Implementers run only their own test file: `node --test tests/security-local.test.js` or `node --test tests/profile.test.js`.
- Every KEYS entry carries a one-line `desc` (tests/profile.test.js:289-294).
- `docs/01-guide/profile.md`'s table must equal `profileTableMarkdown()` (tests/profile-table.test.js:13-18), and every KEYS key needs a row in `docs/90-agent/reference/profile-keys.md` (tests/hook-reads-profile.test.js:43-48); both are regenerated in Task 3 step 5.
- `maskText` is not exported from lib/sensitive.js (its exports, :253); call `redact(string, words, counts)`, which masks a string through it, and `readList(root)`.
- `security.local` keeps its name, its parser and its meaning (foreign-model-1.md:12; other-model-experiment.md:151).
- A foreign result never closes a gate and never writes into the working tree beyond the `--out` candidates file it already wrote (foreign-model-1.md:14).

## Risks

- The `profile set` CLI passes no opts to `profile.write` until group F forwards `--confirm` (共用介面 `profile.write` confirm; F builds after E) — Task 3 — until then a non-local `foreign.url` is refused from the CLI (safe) and a local one goes through; Task 3 tests `write(…, { confirm: true })` directly and never edits scripts/task.js.
- Five new KEYS turn tests/profile-table.test.js and tests/hook-reads-profile.test.js red until docs/01-guide/profile.md is regenerated and docs/90-agent/reference/profile-keys.md gets five rows — Task 3 — both paths are E's; step 5 regenerates the page and inserts the rows with line numbers read from lib/profile.js, step 6 runs both tests.
- The candidates file gains a first `# 外部模型的候選 …` line; agents/fankeel-reviewer.md:214-218 tells the reviewer to confirm "only those lines" — Task 2 — the line starts with `#`, carries no `path:line`, and `candidates()` (`LINE`, scripts/security-local.js:26) would never emit it; the reviewer's brief is unchanged.
- The existing `run()` helper in tests/security-local.test.js spawns with the real env, so the new ledger would append to the developer's own `~/.claude/fankeel/foreign.jsonl` — Task 2 — `run()` sets `CLAUDE_CONFIG_DIR` to a tmp dir first.
- A 27B model on a large diff may take minutes; too short a default timeout turns a slow answer into a failure — Task 1 — `DEFAULT_TIMEOUT_MS` is 300000 (five minutes) and `--timeout <ms>` overrides it.
- `profile.js` requiring `foreign.js` at top level could close a require cycle — Task 3 — the require sits inside the functions that use it, as `parseStageAgents` does with stages.js (lib/profile.js:246-258).

## Task 1: the transport leaves security-local.js, with a timeout

The failing timeout test is the first edit (other-model-experiment.md:195). Timeout, non-200 and a malformed reply each exit non-zero and change nothing (:168).

**Files:**
- Modify: `lib/foreign.js` — new file — new: `DEFAULT_TIMEOUT_MS`, `post()`, `ask()`
- Modify: `scripts/security-local.js` — `post()` removed; `--timeout <ms>`; `main()` calls `foreign.ask`
- Read: `docs/90-agent/todo/foreign-model-1.md` — the entry's 完成條件
- Read: `docs/90-agent/judgements/2026-11-25-other-model-experiment.md` — :163-168, :195
- Test: `tests/security-local.test.js`

**Interfaces:**
- Consumes: none
- Produces: `foreign.DEFAULT_TIMEOUT_MS: number` (300000); `foreign.post(base: string, apiPath: string, body: object, opts?: { timeoutMs?: number }) → Promise<{ status: number, text: string }>`; `foreign.ask(base: string, apiPath: string, body: object, extract: (json) => string, opts?: { timeoutMs?: number }) → Promise<string>`; every rejection is an `Error` with `kind` one of `'timeout' | 'unreachable' | 'status' | 'malformed'`

**Flows:** none

**Dispatch:** implementer, opus — architectural floor

1. Write the failing tests. In `tests/security-local.test.js`, change the require line at the top and add a `serve` helper under `stub`:

In `tests/security-local.test.js`, replace line 9 and add below `stub()`:

```js
const { DEFAULT_URL, parseArgs, securitySection, candidates } = require('../scripts/security-local.js');
const foreign = require('../lib/foreign.js');

// A server whose every answer is `handler`'s; `hang` never answers at all.
function serve(handler) {
    const server = http.createServer(handler);
    return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ server, url: 'http://127.0.0.1:' + server.address().port })));
}
const hang = () => {};
const shut = (server) => { server.closeAllConnections(); server.close(); };
```

Then append at the end of `tests/security-local.test.js`:

```js
test('foreign.post: a server that takes the connection and never answers is a timeout inside timeoutMs', async () => {
    const { server, url } = await serve(hang);
    try {
        const t0 = Date.now();
        await assert.rejects(foreign.post(url, '/api/generate', { x: 1 }, { timeoutMs: 200 }), (e) => e.kind === 'timeout' && /200 ms/.test(e.message));
        assert.ok(Date.now() - t0 < 5000, 'returned near the timeout, not at the server\'s leisure');
    } finally {
        shut(server);
    }
});

test('foreign.ask: non-200 is status, a body with no reply string is malformed, nothing listening is unreachable', async () => {
    const bad = await serve((req, res) => { res.statusCode = 500; res.end('boom'); });
    const odd = await serve((req, res) => { res.setHeader('content-type', 'application/json'); res.end('{"done":true}'); });
    try {
        await assert.rejects(foreign.ask(bad.url, '/api/generate', {}, (j) => j.response), (e) => e.kind === 'status' && /500/.test(e.message));
        await assert.rejects(foreign.ask(odd.url, '/api/generate', {}, (j) => j.response), (e) => e.kind === 'malformed');
        const good = await stub('hi');
        try { assert.equal(await foreign.ask(good.url, '/api/generate', {}, (j) => j.response), 'hi'); } finally { shut(good.server); }
    } finally {
        shut(bad.server);
        shut(odd.server);
    }
    const gone = await serve(hang);
    await new Promise((resolve) => gone.server.close(resolve));
    await assert.rejects(foreign.ask(gone.url, '/api/generate', {}, (j) => j.response), (e) => e.kind === 'unreachable');
    assert.equal(foreign.DEFAULT_TIMEOUT_MS, 300000);
});

test('security-local: a model that never answers exits non-zero within --timeout and writes nothing @slow', async () => {
    const dir = repo();
    const { server, url } = await serve(hang);
    try {
        const out = path.join(tmp('fankeel-seclocal-out-'), 'candidates.txt');
        const t0 = Date.now();
        const r = await run(['--range', 'HEAD~1..HEAD', '--model', 'qwen3:14b', '--out', out, '--url', url, '--root', dir, '--timeout', '300']);
        assert.notEqual(r.code, 0);
        assert.match(r.stderr, /gave no answer within 300 ms/);
        assert.ok(Date.now() - t0 < 15000, 'the script did not wait on the server');
        assert.equal(fs.existsSync(out), false);
    } finally {
        shut(server);
    }
});

test('security-local: a 500 and a reply with no response string each exit non-zero and write nothing @slow', async () => {
    const dir = repo();
    for (const [handler, said] of [
        [(req, res) => { res.statusCode = 500; res.end('model not loaded'); }, /ollama answered 500: model not loaded/],
        [(req, res) => { res.end('not json'); }, /ollama answered no `response` string/],
    ]) {
        const { server, url } = await serve(handler);
        try {
            const out = path.join(tmp('fankeel-seclocal-out-'), 'candidates.txt');
            const r = await run(['--range', 'HEAD~1..HEAD', '--model', 'qwen3:14b', '--out', out, '--url', url, '--root', dir]);
            assert.notEqual(r.code, 0);
            assert.match(r.stderr, said);
            assert.equal(fs.existsSync(out), false);
        } finally {
            shut(server);
        }
    }
});

test('parseArgs: --timeout is a whole number of milliseconds, default foreign.DEFAULT_TIMEOUT_MS', () => {
    const base = ['--range', 'a..b', '--model', 'm', '--out', 'o'];
    assert.equal(parseArgs(base, {}).timeout, foreign.DEFAULT_TIMEOUT_MS);
    assert.equal(parseArgs(base.concat(['--timeout', '1500']), {}).timeout, 1500);
    for (const bad of ['0', '-5', 'abc', '1.5']) assert.ok(parseArgs(base.concat(['--timeout', bad]), {}).error, bad);
});
```

2. Run it and watch it fail: `node --test tests/security-local.test.js` — `Cannot find module '../lib/foreign.js'`.

3. Write the module. Create `lib/foreign.js`:

In `lib/foreign.js`, the whole new file:

```js
'use strict';

// The one road fankeel sends text to a model that is not Claude by: a direct
// HTTP call from a node script, never a dispatch — a fanout item carries no
// endpoint (lib/workflow-fanout.js:22-24). docs/90-agent/plans/2026-11-25-todo-patrol-design.md §3;
// docs/90-agent/judgements/2026-11-25-other-model-experiment.md §3, §6.
// Every failure rejects with an Error whose `kind` is timeout, unreachable,
// status or malformed; the caller exits non-zero and goes on as before (:168).

const http = require('node:http');
const https = require('node:https');

// Five minutes: a 27B model on a whole diff is slow, and a slow answer is not a failure.
const DEFAULT_TIMEOUT_MS = 300000;

function fail(kind, message) {
    const e = new Error(message);
    e.kind = kind;
    return e;
}

// POST `body` as JSON to `apiPath` under `base`. The whole exchange, connect
// to last byte, gets `timeoutMs`: a server that takes the connection and never
// answers is the case this exists for (foreign-model-1).
function post(base, apiPath, body, opts) {
    const timeoutMs = (opts && opts.timeoutMs) || DEFAULT_TIMEOUT_MS;
    return new Promise((resolve, reject) => {
        let url;
        try { url = new URL(apiPath, base); } catch (e) { reject(fail('unreachable', 'not a url: ' + base)); return; }
        const mod = url.protocol === 'http:' ? http : url.protocol === 'https:' ? https : null;
        if (!mod) { reject(fail('unreachable', 'only http:// and https:// are supported, got ' + url.protocol)); return; }
        const data = JSON.stringify(body);
        let timer = null;
        let settled = false;
        const done = (fn, v) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            fn(v);
        };
        const req = mod.request(url, { method: 'POST', headers: { 'content-type': 'application/json', 'content-length': Buffer.byteLength(data) } }, (res) => {
            let text = '';
            res.setEncoding('utf8');
            res.on('data', (c) => { text += c; });
            res.on('end', () => done(resolve, { status: res.statusCode, text }));
            res.on('error', (e) => done(reject, fail('unreachable', e.code || e.message)));
        });
        timer = setTimeout(() => {
            done(reject, fail('timeout', 'no answer within ' + timeoutMs + ' ms'));
            req.destroy();
        }, timeoutMs);
        req.on('error', (e) => done(reject, fail('unreachable', e.code || e.message)));
        req.end(data);
    });
}

// One exchange: a 200 whose JSON `extract` turns into a string, else a rejection.
async function ask(base, apiPath, body, extract, opts) {
    const res = await post(base, apiPath, body, opts);
    if (res.status !== 200) throw fail('status', 'answered ' + res.status + ': ' + res.text.slice(0, 200));
    let reply;
    try { reply = extract(JSON.parse(res.text)); } catch (e) { reply = undefined; }
    if (typeof reply !== 'string') throw fail('malformed', 'answered no reply string');
    return reply;
}

module.exports = { DEFAULT_TIMEOUT_MS, post, ask };
```

4. Wire security-local.js to it. In `scripts/security-local.js`: drop `const http = require('node:http');`, add `const foreign = require('../lib/foreign.js');`, delete `function post(...)` (lines 60-74) whole, and replace `USAGE`, `FLAGS` and `parseArgs`:

In `scripts/security-local.js`, replacing the `USAGE` and `FLAGS` constants and `parseArgs`:

```js
const USAGE = 'usage: security-local.js --range <a>..<b> --model <m> --out <file> [--url <base>] [--root <repo>] [--timeout <ms>]';
const FLAGS = { '--range': 'range', '--model': 'model', '--out': 'out', '--url': 'url', '--root': 'root', '--timeout': 'timeout' };

function parseArgs(argv, env) {
    const e = env || process.env;
    const out = { range: null, model: null, out: null, url: e.FANKEEL_OLLAMA_URL || DEFAULT_URL, root: process.cwd(), timeout: foreign.DEFAULT_TIMEOUT_MS };
    for (let i = 0; i < argv.length; i++) {
        const key = FLAGS[argv[i]];
        if (!key || i + 1 >= argv.length) return { error: USAGE };
        out[key] = argv[++i];
    }
    if (!out.range || !out.model || !out.out) return { error: USAGE };
    // Handed to git as an argument: one starting with `-` would be read as an option.
    if (out.range.startsWith('-')) return { error: '--range is <a>..<b>, not an option: ' + out.range };
    if (typeof out.timeout === 'string') {
        if (!/^[1-9]\d*$/.test(out.timeout)) return { error: '--timeout is a whole number of milliseconds, got ' + out.timeout };
        out.timeout = Number(out.timeout);
    }
    return out;
}
```

Then, in `main()` of `scripts/security-local.js`, replace everything from `let res;` down to the end of the `typeof reply !== 'string'` block (old lines 103-119) with:

```js
    let reply;
    try {
        reply = await foreign.ask(args.url, '/api/generate', { model: args.model, prompt, stream: false }, (j) => j.response, { timeoutMs: args.timeout });
    } catch (e) {
        const why = {
            timeout: 'ollama at ' + args.url + ' gave no answer within ' + args.timeout + ' ms',
            status: 'ollama ' + e.message,
            malformed: 'ollama answered no `response` string',
        }[e.kind] || 'cannot reach ollama at ' + args.url + ': ' + e.message;
        process.stderr.write(why + '\n');
        return 1;
    }
```

Update the header comment's usage line to name `[--timeout <ms>]` and say "1 when git, the agent file or ollama fails or times out".

5. Run it and watch it pass: `node --test tests/security-local.test.js` — every test green, the two older `@slow` ones included (`cannot reach ollama at http://127.0.0.1:<port>` still matches).

6. Commit: `git add lib/foreign.js scripts/security-local.js tests/security-local.test.js` and commit `feat: foreign transport with a timeout, out of security-local.js`.

## Task 2: mask, confirm, provenance line and the count-only ledger

A mask hit sends nothing at all; a host that is not this machine needs `--confirm`, worded as plain http to your own machine or as a third party (other-model-experiment.md:165); the first output line names model, vendor, road and host (:166; other-cli-subscription.md:194); foreign.jsonl counts calls, never money (:167).

**Files:**
- Modify: `lib/foreign.js` — `CANDIDATES`, `PASSED`, `where()`, `confirmText()`, `mask()`, `banner()`, `ledgerFile()`, `record()`, `send()`
- Modify: `scripts/security-local.js` — `--confirm`; `main()` calls `foreign.send`; banner first in the file and on stdout
- Read: `lib/sensitive.js` — `redact(value, words, counts)` and `readList(root)` (:52-75, :25-38, exports :253)
- Read: `lib/registry.js` — `configDirOf(env)` (:145-150)
- Read: `agents/fankeel-reviewer.md` — :214-218, how the candidates file is read
- Test: `tests/security-local.test.js`

**Interfaces:**
- Consumes: `foreign.ask(base, apiPath, body, extract, opts)` and `Error.kind` from Task 1
- Produces: `foreign.where(base: string) → 'local' | 'lan' | 'third-party' | null`; `foreign.confirmText(base: string) → string`; `foreign.mask(text: string, root: string) → { hits: number, counts: object }`; `foreign.banner({ model: string, base: string, via?: string }) → string` (starts `# 外部模型的候選 — `); `foreign.ledgerFile(configDir: string|null) → string|null` (`<configDir>/fankeel/foreign.jsonl`); `foreign.record(configDir, row) → string|null`; `foreign.CANDIDATES: string[]` (`['security', 'todo-dedup', 'rule-pair']`); `foreign.PASSED: string[]` (`[]`); `foreign.send({ task, base, apiPath, body, prompt, extract, model, via?, confirm?, root?, configDir?, timeoutMs? }) → Promise<{ ok: true, reply: string, banner: string } | { ok: false, kind: string, message: string }>`, `kind` one of `masked`, `refused`, `timeout`, `unreachable`, `status`, `malformed`

**Flows:** none

**Dispatch:** implementer, opus — architectural floor

1. Write the failing tests. In `tests/security-local.test.js`, replace `run()` so no test writes into the developer's own config dir, and keep a handle on that dir:

In `tests/security-local.test.js`, replacing `function run(args)`:

```js
// Never execFileSync here: the stub answers from this same event loop. The
// ledger goes to a config dir of the test's own, never the developer's.
function run(args, cfg) {
    const configDir = cfg || tmp('fankeel-seclocal-cfg-');
    return new Promise((resolve) => {
        const child = spawn(process.execPath, [SCRIPT, ...args], { env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: configDir }) });
        let stdout = '';
        let stderr = '';
        child.stdout.setEncoding('utf8');
        child.stderr.setEncoding('utf8');
        child.stdout.on('data', (c) => { stdout += c; });
        child.stderr.on('data', (c) => { stderr += c; });
        child.on('close', (code) => resolve({ code, stdout, stderr, configDir }));
    });
}

const ledger = (cfg) => {
    const file = foreign.ledgerFile(cfg);
    return fs.existsSync(file) ? fs.readFileSync(file, 'utf8').trim().split('\n').map((l) => JSON.parse(l)) : [];
};
const BANNER = /^# 外部模型的候選 — model qwen3:14b · vendor self-hosted · via http · host 127\.0\.0\.1:\d+$/;
```

In the first test of `tests/security-local.test.js` (`only the reply lines in the lens format reach --out …`), replace its two file and stdout assertions with:

```js
        const [first, ...rest] = fs.readFileSync(out, 'utf8').split('\n');
        assert.match(first, BANNER);
        assert.equal(rest.join('\n'), KEPT.join('\n') + '\n');
        assert.match(r.stdout.split('\n')[0], BANNER);
        assert.match(r.stdout, /2 candidate lines/);
        const rows = ledger(r.configDir);
        assert.equal(rows.length, 1);
        assert.deepEqual([rows[0].task, rows[0].via, rows[0].vendor, rows[0].model, rows[0].result], ['security', 'http', 'self-hosted', 'qwen3:14b', 'ok']);
        assert.equal(typeof rows[0].ms, 'number');
        assert.deepEqual(Object.keys(rows[0]).filter((k) => /cost|price|usd|token/i.test(k)), [], 'calls are counted, not priced');
```

Then append at the end of `tests/security-local.test.js`:

```js
test('foreign.where: loopback is local, private ranges and bare names are lan, the rest a third party', () => {
    for (const u of ['http://127.0.0.1:11434', 'http://localhost:1', 'http://[::1]:1']) assert.equal(foreign.where(u), 'local', u);
    for (const u of ['http://192.168.1.20:11434', 'http://10.0.0.5:1', 'http://172.20.0.1:1', 'http://100.101.1.2:1', 'http://gpu-box:11434', 'http://box.local:1', 'http://pc.tail1234.ts.net:1']) assert.equal(foreign.where(u), 'lan', u);
    for (const u of ['https://api.example.com', 'http://8.8.8.8:80', 'http://172.40.0.1:1']) assert.equal(foreign.where(u), 'third-party', u);
    assert.equal(foreign.where('not a url'), null);
    assert.match(foreign.confirmText('http://192.168.1.20:11434'), /plain http.*your own/);
    assert.match(foreign.confirmText('https://api.example.com'), /third party/);
});

test('foreign.send: a prompt carrying a key shape or a listed word sends nothing', async () => {
    const { server, seen, url } = await stub('a.js:1: inject: x');
    const root = tmp('fankeel-foreign-root-');
    const cfg = tmp('fankeel-foreign-cfg-');
    try {
        const key = 'sk-' + 'ant-' + 'x'.repeat(24);
        const base = { task: 'security', base: url, apiPath: '/api/generate', model: 'm', extract: (j) => j.response, root, configDir: cfg };
        const r = await foreign.send(Object.assign({}, base, { prompt: 'diff ' + key, body: { prompt: 'diff ' + key } }));
        assert.equal(r.ok, false);
        assert.equal(r.kind, 'masked');
        fs.mkdirSync(path.join(root, '.fankeel'), { recursive: true });
        fs.writeFileSync(path.join(root, '.fankeel', 'sensitive.txt'), 'ProjectNova\n');
        const w = await foreign.send(Object.assign({}, base, { prompt: 'about projectnova', body: { prompt: 'about projectnova' } }));
        assert.equal(w.kind, 'masked');
        assert.equal(seen.length, 0, 'nothing reached the server');
        assert.deepEqual(ledger(cfg).map((x) => x.result), ['masked', 'masked']);
    } finally {
        server.close();
    }
});

test('foreign.send: a host that is not this machine is refused without confirm, and asked with it', async () => {
    const cfg = tmp('fankeel-foreign-cfg-');
    const r = await foreign.send({ task: 'security', base: 'http://192.168.77.77:9', apiPath: '/api/generate', model: 'm', prompt: 'p', body: {}, extract: (j) => j.response, root: tmp('fankeel-foreign-root-'), configDir: cfg });
    assert.equal(r.ok, false);
    assert.equal(r.kind, 'refused');
    assert.match(r.message, /--confirm/);
    assert.deepEqual(ledger(cfg).map((x) => x.result), ['refused']);
});

test('security-local: a diff carrying a key shape exits non-zero, sends nothing and writes nothing @slow', async () => {
    const dir = repo();
    fs.writeFileSync(path.join(dir, 'a.js'), 'const k = "' + 'sk-' + 'ant-' + 'y'.repeat(24) + '";\n');
    git(dir, 'commit', '-qam', 'key');
    const { server, seen, url } = await stub('');
    try {
        const out = path.join(tmp('fankeel-seclocal-out-'), 'candidates.txt');
        const r = await run(['--range', 'HEAD~1..HEAD', '--model', 'qwen3:14b', '--out', out, '--url', url, '--root', dir]);
        assert.notEqual(r.code, 0);
        assert.match(r.stderr, /nothing sent/);
        assert.equal(seen.length, 0);
        assert.equal(fs.existsSync(out), false);
    } finally {
        server.close();
    }
});

test('security-local: a lan url without --confirm is refused before any connection @slow', async () => {
    const dir = repo();
    const out = path.join(tmp('fankeel-seclocal-out-'), 'candidates.txt');
    const r = await run(['--range', 'HEAD~1..HEAD', '--model', 'qwen3:14b', '--out', out, '--url', 'http://192.168.77.77:9', '--root', dir, '--timeout', '200']);
    assert.notEqual(r.code, 0);
    assert.match(r.stderr, /--confirm/);
    assert.doesNotMatch(r.stderr, /no answer within/);
    assert.equal(fs.existsSync(out), false);
    assert.equal(parseArgs(['--range', 'a..b', '--model', 'm', '--out', 'o', '--confirm'], {}).confirm, true);
    assert.equal(parseArgs(['--range', 'a..b', '--model', 'm', '--out', 'o'], {}).confirm, false);
});
```

2. Run it and watch it fail: `node --test tests/security-local.test.js` — `foreign.ledgerFile is not a function` and the banner assertion.

3. Write the rails. In `lib/foreign.js`, add under the existing requires:

In `lib/foreign.js`, below `const https = require('node:https');`:

```js
const fs = require('node:fs');
const path = require('node:path');
const { redact, readList } = require('./sensitive.js');
const { configDirOf } = require('./registry.js');
```

In `lib/foreign.js`, above `module.exports`, add:

```js
// The work small enough to hand out — text in, a short answer out, checked by
// a script and confirmed by Claude (other-model-experiment.md:154). A name
// joins PASSED only by a code change, after it is n/n on bench
// (foreign-model-3); until then `foreign.tasks` takes none of them. Judges,
// controllers, planners, implementers and every writing role never join (:156).
const CANDIDATES = ['security', 'todo-dedup', 'rule-pair'];
const PASSED = [];

// Where a url's host is, for what --confirm has to say (other-model-experiment.md:165):
// local — this computer; lan — plain http to another machine of your own
// (private ranges, the tailnet's 100.64/10 and *.ts.net, *.local, a bare name);
// third-party — anyone else. null for a string that is not a url.
const LOOPBACK = /^(?:127\.\d+\.\d+\.\d+|localhost|::1)$/;
const LAN = [/^10\./, /^192\.168\./, /^172\.(?:1[6-9]|2\d|3[01])\./, /^100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./, /\.local$/, /\.ts\.net$/, /^f[cd][0-9a-f]{0,2}:/, /^fe80:/];
function where(base) {
    let host;
    try { host = new URL(base).hostname.replace(/^\[|\]$/g, '').toLowerCase(); } catch (e) { return null; }
    if (!host) return null;
    if (LOOPBACK.test(host)) return 'local';
    if (LAN.some((re) => re.test(host)) || (!host.includes('.') && !host.includes(':'))) return 'lan';
    return 'third-party';
}

function confirmText(base) {
    let host = String(base);
    try { host = new URL(base).host; } catch (e) { /* keep the string as typed */ }
    const what = where(base) === 'lan'
        ? 'the text leaves this computer as plain http to ' + host + ', a machine on your own network'
        : 'the text is sent to a third party at ' + host + ', and that company can read it';
    return host + ' is not this machine: ' + what + '. Ask the user first, then run again with --confirm.';
}

// Every hit `redact` (lib/sensitive.js, maskText underneath) finds in `text`:
// the key and token shapes, plus `root`'s .fankeel/sensitive.txt words. A
// list that exists and cannot be read counts as a hit — sending on it would
// be sending unchecked.
function mask(text, root) {
    const list = readList(root || process.cwd());
    if (list.error) return { hits: 1, counts: { unreadable: 1 } };
    const counts = {};
    redact(String(text), list.words, counts);
    return { hits: Object.values(counts).reduce((a, b) => a + b, 0), counts };
}

function hostOf(base) {
    try { return new URL(base).host; } catch (e) { return String(base); }
}

// The first line of whatever a foreign answer is written into (:166; other-cli-subscription.md:194):
// a `#` line, so no lens-format parser takes it for a finding.
function banner({ model, base, via }) {
    const vendor = where(base) === 'third-party' ? hostOf(base) : 'self-hosted';
    return '# 外部模型的候選 — model ' + model + ' · vendor ' + vendor + ' · via ' + (via || 'http') + ' · host ' + hostOf(base);
}

// foreign.jsonl, machine-wide beside the machine profile: one row per call,
// what it was and how it ended. Calls are counted, never priced (:167).
function ledgerFile(configDir) {
    return configDir ? path.join(configDir, 'fankeel', 'foreign.jsonl') : null;
}

function record(configDir, row) {
    const file = ledgerFile(configDir);
    if (!file) return null;
    try {
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.appendFileSync(file, JSON.stringify(Object.assign({ at: new Date().toISOString() }, row)) + '\n');
        return file;
    } catch (e) {
        return null;
    }
}

// One call with every rail: mask first (a hit sends nothing at all), then a
// host that is not this machine needs `confirm`, then `ask`. Never throws;
// every road ends in one ledger row.
async function send(opts) {
    const configDir = opts.configDir === undefined ? configDirOf() : opts.configDir;
    const via = opts.via || 'http';
    const w = where(opts.base);
    const row = { task: opts.task, via, vendor: w === 'third-party' ? hostOf(opts.base) : 'self-hosted', model: opts.model, host: hostOf(opts.base) };
    const t0 = Date.now();
    const end = (result, extra) => {
        record(configDir, Object.assign({}, row, { ms: Date.now() - t0, result }));
        return extra;
    };
    const m = mask(opts.prompt, opts.root);
    if (m.hits) {
        const what = Object.entries(m.counts).map(([k, n]) => k + ' ' + n).join(', ');
        return end('masked', { ok: false, kind: 'masked', message: 'the prompt carries ' + what + ' — nothing sent' });
    }
    if (!w) return end('unreachable', { ok: false, kind: 'unreachable', message: 'not a url: ' + opts.base });
    if (w !== 'local' && !opts.confirm) return end('refused', { ok: false, kind: 'refused', message: confirmText(opts.base) });
    try {
        const reply = await ask(opts.base, opts.apiPath, opts.body, opts.extract, { timeoutMs: opts.timeoutMs });
        return end('ok', { ok: true, reply, banner: banner({ model: opts.model, base: opts.base, via }) });
    } catch (e) {
        return end(e.kind || 'unreachable', { ok: false, kind: e.kind || 'unreachable', message: e.message });
    }
}
```

and replace the export line of `lib/foreign.js` with:

```js
module.exports = { DEFAULT_TIMEOUT_MS, CANDIDATES, PASSED, post, ask, where, confirmText, mask, banner, ledgerFile, record, send };
```

4. Switch security-local.js to `send`. In `scripts/security-local.js`, at the top of `parseArgs`'s loop, before `const key = FLAGS[argv[i]];`, add the one flag with no value, and default it in `out`:

In `scripts/security-local.js`, inside `parseArgs`:

```js
    const out = { range: null, model: null, out: null, url: e.FANKEEL_OLLAMA_URL || DEFAULT_URL, root: process.cwd(), timeout: foreign.DEFAULT_TIMEOUT_MS, confirm: false };
    for (let i = 0; i < argv.length; i++) {
        // The one flag with no value: the user agreed to a host that is not this machine.
        if (argv[i] === '--confirm') { out.confirm = true; continue; }
        const key = FLAGS[argv[i]];
```

Add ` [--confirm]` to `USAGE`. Then in `main()` of `scripts/security-local.js`, replace the Task 1 `let reply; try { … } catch { … }` block and the two write lines after `const lines = candidates(reply);` with:

```js
    const r = await foreign.send({
        task: 'security', base: args.url, apiPath: '/api/generate', model: args.model, via: 'http',
        prompt, body: { model: args.model, prompt, stream: false }, extract: (j) => j.response,
        confirm: args.confirm, root: args.root, timeoutMs: args.timeout,
    });
    if (!r.ok) {
        const why = {
            masked: r.message + '; go on without the local pass',
            refused: r.message,
            timeout: 'ollama at ' + args.url + ' gave no answer within ' + args.timeout + ' ms',
            status: 'ollama ' + r.message,
            malformed: 'ollama answered no `response` string',
        }[r.kind] || 'cannot reach ollama at ' + args.url + ': ' + r.message;
        process.stderr.write(why + '\n');
        return 1;
    }
    const lines = candidates(r.reply);
    fs.mkdirSync(path.dirname(path.resolve(args.out)), { recursive: true });
    fs.writeFileSync(args.out, [r.banner].concat(lines).map((l) => l + '\n').join(''));
    process.stdout.write(r.banner + '\n' + args.out + ' — ' + lines.length + ' candidate line' + (lines.length === 1 ? '' : 's') + '\n');
    return 0;
```

Extend the header comment: a mask hit or a non-local `--url` without `--confirm` exits 1 having sent nothing; the file's first line is the `# 外部模型的候選` banner; each run appends one row to `<config dir>/fankeel/foreign.jsonl`.

5. Run it and watch it pass: `node --test tests/security-local.test.js`.

6. Commit: `git add lib/foreign.js scripts/security-local.js tests/security-local.test.js` and commit `feat: foreign transport masks, confirms, marks and counts each call`.

## Task 3: the default-off `foreign.*` switch in the machine profile

`foreign.mode` (`off|shadow|on`, builtin `off`), `foreign.url`, `foreign.model`, `foreign.tasks`, `foreign.via` (`http` only), all machine-only (other-model-experiment.md:145-151; other-cli-subscription.md:177). 完成條件: `profile set` takes the legal values of the five and refuses the rest; at `off` no task goes foreign (foreign-model-2.md:16). Shape bound by 共用介面: `foreign.mode` read through `profile.read` like `security.local` (lib/profile.js:110).

**Files:**
- Modify: `lib/profile.js` — five KEYS after the literal; `machineOnly` takes `foreign.`; `parseForeignUrl`, `parseForeignTasks`, `foreignFor`; `write(file, key, raw, opts)` refuses a non-local url without `opts.confirm`
- Modify: `docs/01-guide/profile.md` — regenerated by `node scripts/profile-table.js` (the table between `<!-- PROFILE_TABLE:START -->` and `<!-- PROFILE_TABLE:END -->`)
- Modify: `docs/90-agent/reference/profile-keys.md` — five rows under `security.local`'s
- Read: `docs/90-agent/todo/foreign-model-2.md` — 完成條件 and both cold-read records
- Read: `scripts/profile-table.js` — `apply(text, table)` writes `profileTableMarkdown()` between the markers
- Read: `lib/profile.js` — `profileTable()` (:185-207): a key with no `values` renders its `free` text, so `free` must be set on the three free-text keys
- Read: `scripts/task.js` — `cmdProfile` `set` (:1588-1601): the `@slow` CLI test runs it as it is; group F forwards `--confirm` (共用介面 `profile.write` confirm), this group does not edit it
- Read: `tests/profile-table.test.js` — :13-18, the page must equal a fresh render
- Read: `tests/hook-reads-profile.test.js` — :26-62, the row regex, one row per key, the cited file must name the key
- Test: `tests/profile.test.js`

**Interfaces:**
- Consumes: `foreign.where(base)`, `foreign.confirmText(base)`, `foreign.CANDIDATES`, `foreign.PASSED` from Task 2
- Produces: `KEYS['foreign.mode'] = { values: ['off', 'shadow', 'on'], builtin: 'off' }`, read as `profile.read(projectRoot, configDir).values['foreign.mode']` — machine layer only (共用介面, group F); `profile.foreignFor(values: object, task: string) → { mode: 'off' } | { mode: 'shadow' | 'on', url: string, model: string, via: 'http' }`; `profile.parseForeignTasks(raw, passed?: string[]) → { value: string[] } | { error: string }`; `profile.write(file, key, raw, opts?: { confirm?: boolean })`

**Flows:** none

**Dispatch:** implementer, opus — architectural floor

1. Write the failing tests. In `tests/profile.test.js`, the wizard test's expected list (line 532) excludes the two `foreign.*` keys that have `values`:

In `tests/profile.test.js`, replacing line 532:

```js
    assert.deepEqual(wizard, Object.keys(profile.KEYS).filter((k) => (profile.KEYS[k].values.length > 0 || profile.KEYS[k].slider) && !['prose.style', 'ui.files.mode', 'foreign.mode', 'foreign.via'].includes(k)));
```

Then append at the end of `tests/profile.test.js`:

```js
// docs/90-agent/plans/2026-11-25-todo-patrol-design.md §3, foreign-model-2.
test('foreign.*: five keys, each takes its legal values and refuses the rest', () => {
    assert.deepEqual(profile.parseValue('foreign.mode', 'shadow'), { value: 'shadow' });
    assert.deepEqual(profile.parseValue('foreign.mode', ' ON '), { value: 'on' });
    assert.match(profile.parseValue('foreign.mode', 'maybe').error, /^foreign\.mode is one of: off, shadow, on$/);
    assert.deepEqual(profile.parseValue('foreign.via', 'http'), { value: 'http' });
    for (const bad of ['codex', 'agy', 'claude']) assert.ok(profile.parseValue('foreign.via', bad).error, bad);
    assert.deepEqual(profile.parseValue('foreign.url', 'http://127.0.0.1:11434/'), { value: 'http://127.0.0.1:11434' });
    assert.deepEqual(profile.parseValue('foreign.url', 'https://api.example.com'), { value: 'https://api.example.com' });
    assert.deepEqual(profile.parseValue('foreign.url', 'false'), { value: false });
    for (const bad of ['', 'ftp://h', 'http://u:p@h:1', 'http://h:1/api/generate', 'not a url', 'http://h:1?x=1']) {
        assert.ok(profile.parseValue('foreign.url', bad).error, bad);
    }
    assert.deepEqual(profile.parseValue('foreign.model', 'qwen3.8:27b'), { value: 'qwen3.8:27b' });
    assert.ok(profile.parseValue('foreign.model', 'two words').error);
    assert.deepEqual(profile.parseValue('foreign.tasks', 'false'), { value: [] });
    assert.match(profile.parseValue('foreign.tasks', 'security').error, /has not passed bench/);
    assert.match(profile.parseValue('foreign.tasks', 'judge').error, /candidates: security, todo-dedup, rule-pair/);
    assert.deepEqual(profile.parseForeignTasks('security, rule-pair,security', ['security', 'rule-pair']), { value: ['security', 'rule-pair'] });
    for (const k of ['foreign.mode', 'foreign.url', 'foreign.model', 'foreign.tasks', 'foreign.via']) {
        assert.equal(Object.prototype.hasOwnProperty.call(profile.WIZARD_KEYS, k), false, k + ' is on the wizard');
    }
});

test('foreign.* are machine-only, builtin off and http, and at off no task goes foreign', () => {
    const d = dir();
    const cfg = path.join(d, 'cfg');
    fs.mkdirSync(path.join(d, '.fankeel'), { recursive: true });
    const fresh = profile.read(d, cfg);
    assert.equal(fresh.values['foreign.mode'], 'off');
    assert.equal(fresh.sources['foreign.mode'], 'builtin');
    assert.equal(fresh.values['foreign.via'], 'http');
    assert.equal(fresh.values['foreign.url'], undefined);
    assert.match(profile.write(profile.projectFile(d), 'foreign.mode', 'on').reason, /machine-wide/);
    fs.writeFileSync(profile.projectFile(d), JSON.stringify({ 'foreign.mode': 'on', 'foreign.url': 'http://127.0.0.1:1' }));
    assert.equal(profile.read(d, cfg).values['foreign.mode'], 'off', 'a committed project file cannot switch it on');
    assert.equal(profile.write(profile.machineFile(cfg), 'foreign.mode', 'shadow').ok, true);
    assert.equal(profile.read(d, cfg).values['foreign.mode'], 'shadow');
    for (const task of ['security', 'todo-dedup', 'rule-pair']) assert.deepEqual(profile.foreignFor(fresh.values, task), { mode: 'off' }, task);
    const on = { 'foreign.mode': 'shadow', 'foreign.url': 'http://127.0.0.1:11434', 'foreign.model': 'qwen3.8:27b', 'foreign.tasks': ['security'], 'foreign.via': 'http' };
    assert.deepEqual(profile.foreignFor(on, 'security'), { mode: 'shadow', url: 'http://127.0.0.1:11434', model: 'qwen3.8:27b', via: 'http' });
    assert.deepEqual(profile.foreignFor(on, 'rule-pair'), { mode: 'off' }, 'not listed');
    assert.deepEqual(profile.foreignFor(Object.assign({}, on, { 'foreign.mode': 'off' }), 'security'), { mode: 'off' }, 'off is the one switch');
    assert.deepEqual(profile.foreignFor(Object.assign({}, on, { 'foreign.model': undefined }), 'security'), { mode: 'off' }, 'no model');
});

test('foreign.url: this machine goes straight in; a lan or third-party host needs confirm', () => {
    const cfg = path.join(dir(), 'cfg');
    const file = profile.machineFile(cfg);
    assert.equal(profile.write(file, 'foreign.url', 'http://localhost:11434').ok, true);
    const lan = profile.write(file, 'foreign.url', 'http://192.168.1.20:11434');
    assert.equal(lan.ok, false);
    assert.match(lan.reason, /plain http.*--confirm/);
    assert.match(profile.write(file, 'foreign.url', 'https://api.example.com').reason, /third party.*--confirm/);
    assert.equal(profile.write(file, 'foreign.url', 'https://api.example.com', { confirm: true }).ok, true);
    assert.equal(JSON.parse(fs.readFileSync(file, 'utf8'))['foreign.url'], 'https://api.example.com');
});

test('task.js profile set takes foreign.mode shadow with --default and refuses maybe @slow', () => {
    const d = dir();
    const cfg = path.join(d, 'cfg');
    const TASK = path.join(__dirname, '..', 'scripts', 'task.js');
    const env = Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg });
    const out = execFileSync(process.execPath, [TASK, 'profile', 'set', 'foreign.mode', 'shadow', '--default', '--root', d, '--claude-dir', cfg], { encoding: 'utf8', env });
    assert.match(out, /foreign\.mode = shadow/);
    assert.equal(profile.read(d, cfg).values['foreign.mode'], 'shadow');
    assert.throws(() => execFileSync(process.execPath, [TASK, 'profile', 'set', 'foreign.mode', 'maybe', '--default', '--root', d, '--claude-dir', cfg], { encoding: 'utf8', env, stdio: 'pipe' }));
    assert.throws(() => execFileSync(process.execPath, [TASK, 'profile', 'set', 'foreign.mode', 'on', '--root', d, '--claude-dir', cfg], { encoding: 'utf8', env, stdio: 'pipe' }), 'the project file is refused');
});
```

2. Run it and watch it fail: `node --test tests/profile.test.js` — `foreign.mode` is an unknown key.

3. Write the keys. In `lib/profile.js`, after the `KEYS['ui.files.mode'] = …` line (line 952):

In `lib/profile.js`, after `KEYS['ui.files.mode']`:

```js
// docs/90-agent/plans/2026-11-25-todo-patrol-design.md §3, judgements
// 2026-11-25-other-model-experiment.md §3 and 2026-11-25-other-cli-subscription.md:177:
// the foreign-model experiment's switch. Machine only (machineOnly) — the
// project file is committed and an endpoint must not ride with it (:145).
// After the literal, so the station wizard never offers them; set with
// `task.js profile set <key> <value> --default`.
KEYS['foreign.mode'] = { values: ['off', 'shadow', 'on'], builtin: 'off', desc: '外部模型實驗的總開關：off 任何工作都不送外部模型；shadow 照跑、結果只記錄比對、不採用；on 由 Claude 逐條確認才算數，要先在 shadow 連續 10 次零漏報；只讀機器層' };
KEYS['foreign.url'] = { values: [], builtin: null, free: '一個 http:// 或 https:// 網址（只到埠號），例如 http://127.0.0.1:11434，或 false', desc: '外部模型的端點：本機位址直接收，區網另一台或第三方要帶 --confirm；只讀機器層' };
KEYS['foreign.model'] = { values: [], builtin: null, free: '一個模型名稱，例如 qwen3.8:27b，或 false', desc: '送到 foreign.url 時用的模型名；只讀機器層' };
KEYS['foreign.tasks'] = { values: [], builtin: null, free: '逗號分隔的工作名，只收已在 bench 全對的（目前沒有），或 false', desc: '哪幾件工作可以走外部模型：名字要先在 bench 全對，由改程式加進名單；只讀機器層' };
KEYS['foreign.via'] = { values: ['http'], builtin: 'http', desc: '外部模型走哪條路：這一輪只有 http，直連 foreign.url；只讀機器層' };
```

In `lib/profile.js`, replace `machineOnly`:

```js
// 只讀寫機器層的鍵：跟著人和這台機器，不跟專案。read 與 write 共用這一份。
// foreign.*：端點網址不跟著 commit（other-model-experiment.md:145）。
function machineOnly(key) {
    return key === 'pane.lang' || key === 'local.dir' || key.startsWith('ui.') || key.startsWith('foreign.');
}
```

In `lib/profile.js`, above `function parseValue`, add the two parsers and the answer every caller asks:

```js
// `foreign.url`: one http(s) origin — scheme, host, port, nothing after — or
// false. lib/foreign.js joins its own api path to it.
function parseForeignUrl(raw) {
    const s = String(raw === null || raw === undefined ? '' : raw).trim();
    if (s.toLowerCase() === 'false') return { value: false };
    let u = null;
    try { u = new URL(s); } catch (e) { u = null; }
    if (!u || !['http:', 'https:'].includes(u.protocol) || !u.hostname || u.username || u.password || u.pathname !== '/' || u.search || u.hash || /\s/.test(s)) {
        return { error: 'foreign.url is one http:// or https:// url with no path, user or password, such as http://127.0.0.1:11434, or false' };
    }
    return { value: u.origin };
}

// `foreign.tasks`: names lib/foreign.js PASSED lists, comma-separated or the
// stored array; false or empty is none. `passed` is for tests only.
function parseForeignTasks(raw, passed) {
    const { CANDIDATES, PASSED } = require('./foreign.js');
    const ok = passed || PASSED;
    if (raw === false || String(raw).trim().toLowerCase() === 'false') return { value: [] };
    const list = (Array.isArray(raw) ? raw : String(raw).split(',')).map((s) => String(s).trim().toLowerCase()).filter(Boolean);
    for (const name of list) {
        if (ok.includes(name)) continue;
        if (CANDIDATES.includes(name)) return { error: 'foreign.tasks: ' + name + ' has not passed bench yet (foreign-model-3); passed: ' + (ok.join(', ') || 'none') };
        return { error: 'foreign.tasks is comma-separated task names that passed bench (' + (ok.join(', ') || 'none yet') + '); candidates: ' + CANDIDATES.join(', ') };
    }
    return { value: [...new Set(list)] };
}

// What one task does with the foreign model. `off` unless the switch is
// shadow or on, the task is listed, and both url and model are set — so the
// builtin sends nothing anywhere (foreign-model-2 完成條件).
function foreignFor(values, task) {
    const v = values || {};
    const mode = v['foreign.mode'] || 'off';
    const tasks = Array.isArray(v['foreign.tasks']) ? v['foreign.tasks'] : [];
    if (mode === 'off' || !tasks.includes(task) || !v['foreign.url'] || !v['foreign.model']) return { mode: 'off' };
    return { mode, url: v['foreign.url'], model: v['foreign.model'], via: v['foreign.via'] || 'http' };
}
```

In `parseValue` of `lib/profile.js`, beside `if (key === 'security.local') return parseModelName(key, raw);`, add:

```js
    if (key === 'foreign.url') return parseForeignUrl(raw);
    if (key === 'foreign.model') return parseModelName(key, raw);
    if (key === 'foreign.tasks') return parseForeignTasks(raw);
```

In `lib/profile.js`, replace the head of `write` down to the `machineOnly` refusal:

```js
function write(file, key, raw, opts) {
    const parsed = parseValue(key, raw);
    if (parsed.error) return { ok: false, reason: parsed.error };
    if (machineOnly(key) && !(path.sep + path.normalize(file)).endsWith(path.sep + path.join(...MACHINE_FILE))) {
        return { ok: false, reason: key + ' is machine-wide; write it with --default (the machine profile)' };
    }
    // other-model-experiment.md:165: a host that is not this machine is said out loud first.
    if (key === 'foreign.url' && parsed.value && require('./foreign.js').where(parsed.value) !== 'local' && !(opts && opts.confirm)) {
        return { ok: false, reason: 'foreign.url ' + require('./foreign.js').confirmText(parsed.value) };
    }
```

Add `foreignFor, parseForeignTasks` to `module.exports` of `lib/profile.js`.

4. Run it and watch it pass: `node --test tests/profile.test.js`.

5. The two doc tables. Regenerate the guide page from KEYS, then add one row per new key to the reference table, right under `security.local`'s row, in that table's exact format (four cells: key, `file:line`, 影響, 判決). Each row cites the line of `foreignFor` in lib/profile.js that reads the key (`v['<key>']`), found from the file as it now stands, so no number is guessed:

```bash
node scripts/profile-table.js
node - <<'EOF'
const fs = require('node:fs');
const PAGE = 'docs/90-agent/reference/profile-keys.md';
const src = fs.readFileSync('lib/profile.js', 'utf8').split(/\r?\n/);
const lineOf = (key) => {
    const i = src.findIndex((l) => l.includes("v['" + key + "']"));
    if (i < 0) throw new Error('foreignFor does not read ' + key);
    return i + 1;
};
const ROWS = [
    ['foreign.mode', '外部模型實驗總開關（`foreignFor`），off 時任何工作都不送'],
    ['foreign.url', '外部模型端點；本機直接收，區網或第三方要 --confirm（`write`）'],
    ['foreign.model', '送到 foreign.url 的模型名；沒設就是 off'],
    ['foreign.tasks', '哪幾件工作可走外部模型，只收 bench 全對的（`parseForeignTasks`）'],
    ['foreign.via', '走哪條路，這一輪只有 http'],
].map(([key, what]) => '| `' + key + '` | `lib/profile.js:' + lineOf(key) + '` | ' + what + ' | 一致（只讀機器層） |');
const page = fs.readFileSync(PAGE, 'utf8').split('\n');
if (page.some((l) => l.startsWith('| `foreign.'))) throw new Error('foreign rows already on the page');
const at = page.findIndex((l) => l.startsWith('| `security.local` |'));
if (at < 0) throw new Error('no security.local row');
page.splice(at + 1, 0, ...ROWS);
fs.writeFileSync(PAGE, page.join('\n'));
console.log(ROWS.join('\n'));
EOF
```

The five printed rows read, with the line numbers the file gives:

```text
| `foreign.mode` | `lib/profile.js:<n>` | 外部模型實驗總開關（`foreignFor`），off 時任何工作都不送 | 一致（只讀機器層） |
| `foreign.url` | `lib/profile.js:<n>` | 外部模型端點；本機直接收，區網或第三方要 --confirm（`write`） | 一致（只讀機器層） |
| `foreign.model` | `lib/profile.js:<n>` | 送到 foreign.url 的模型名；沒設就是 off | 一致（只讀機器層） |
| `foreign.tasks` | `lib/profile.js:<n>` | 哪幾件工作可走外部模型，只收 bench 全對的（`parseForeignTasks`） | 一致（只讀機器層） |
| `foreign.via` | `lib/profile.js:<n>` | 走哪條路，這一輪只有 http | 一致（只讀機器層） |
```

6. Run the three tests and watch them pass: `node --test tests/profile.test.js tests/profile-table.test.js tests/hook-reads-profile.test.js` — the guide page equals `profileTableMarkdown()`, every KEYS key has its row, and each cited `lib/profile.js:<n>` names its key. Then `node --test` whole, the 完成條件 「node --test 全綠」 of foreign-model-2.

7. Commit: `git add lib/profile.js tests/profile.test.js docs/01-guide/profile.md docs/90-agent/reference/profile-keys.md` and commit `feat: foreign.* machine profile switch, default off`.

## Coverage

| promise | task |
|---|---|
| foreign-model-1: post() moves from scripts/security-local.js:60 into a new lib/foreign.js. | Task 1 |
| A timeout, a non-200 or a malformed reply each exits non-zero | Task 1 |
| a maskText hit sends nothing at all | Task 2 |
| the first output line names the model and host | Task 2 |
| foreign-model-1.md:22: the confirmer's brief says 「外部模型的候選」 (other-model-experiment.md:166) | Task 2 — the `# 外部模型的候選 — ` banner is the first line of the candidates file the reviewer is handed, so the brief carries the label; agents/fankeel-reviewer.md is group J's and stays unchanged |
| foreign.jsonl counts calls only | Task 2 |
| The first edit is the failing timeout test (other-model-experiment.md:163-168, :195). | Task 1 |
| foreign-model-2: lib/profile.js gets machine-only `foreign.mode` (`off\|shadow\|on`, default `off`), `foreign.url`, `foreign.model`, `foreign.tasks` and `foreign.via` (`http` only this round). | Task 3 |
| A non-local url needs `--confirm` | Task 2 (security-local `--url`), Task 3 (`profile.write` opts); the CLI `--confirm` pass-through in scripts/task.js `profile set` is group F's (共用介面 `profile.write` confirm) |
| `node --test` 全綠 (foreign-model-2) | Task 3 step 5 (docs/01-guide/profile.md regenerated, five rows in profile-keys.md) |
| a task enters `foreign.tasks` only after it passes bench | Task 3 (`PASSED` is empty; candidates refused with "has not passed bench") |
| `shadow` moves to `on` only after ten shadow runs with no miss | Task 3 writes the rule into `foreign.mode`'s desc, as the spec asks of this round; the counting that enforces it lands with foreign-model-3 (2026-11-25-todo-patrol-design.md:59; other-model-experiment.md:172), so `profile.write` accepting `on` is the spec's scope, not a gap |
| Not installing model-relay, Orca or any Gemini route; Codex is not wired this round | Global Constraints, Upstream binds — `foreign.via` refuses `codex` and `agy` (Task 3 test) |
| foreign-model-6: count StopFailure `rate_limit` rows first (model-relay-adopt-risk.md:164) | struck — group F's row, not this group |
| foreign-model-7: scripts/task.js beside awayPreflight (:2339) reports ANTHROPIC_BASE_URL | struck — group F's row; it reads `foreign.mode` through 共用介面 |
