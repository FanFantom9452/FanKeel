'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { execFileSync, spawn } = require('node:child_process');
const { DEFAULT_URL, parseArgs, securitySection, candidates } = require('../scripts/security-local.js');
const foreign = require('../lib/foreign.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'security-local.js');
const REVIEWER = path.join(__dirname, '..', 'agents', 'fankeel-reviewer.md');

function git(cwd, ...args) {
    return execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
}

// Two commits; the second adds the line the model has to be shown.
function repo() {
    const dir = tmp('fankeel-seclocal-');
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 'test@example.invalid');
    git(dir, 'config', 'user.name', 'test');
    git(dir, 'config', 'commit.gpgsign', 'false');
    fs.writeFileSync(path.join(dir, 'a.js'), 'module.exports = 1;\n');
    git(dir, 'add', '.');
    git(dir, 'commit', '-qm', 'base');
    fs.writeFileSync(path.join(dir, 'a.js'), "require('child_process').execSync(process.argv[2]);\n");
    git(dir, 'commit', '-qam', 'sink');
    return dir;
}

// A stand-in for ollama's POST /api/generate, on a port the OS picks.
function stub(response) {
    const seen = [];
    const server = http.createServer((req, res) => {
        let body = '';
        req.on('data', (c) => { body += c; });
        req.on('end', () => {
            seen.push({ method: req.method, url: req.url, body: JSON.parse(body) });
            res.setHeader('content-type', 'application/json');
            res.end(JSON.stringify({ model: 'stub', response, done: true }));
        });
    });
    return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ server, seen, url: 'http://127.0.0.1:' + server.address().port })));
}

// A server whose every answer is `handler`'s; `hang` never answers at all.
function serve(handler) {
    const server = http.createServer(handler);
    return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ server, url: 'http://127.0.0.1:' + server.address().port })));
}
const hang = () => {};
const shut = (server) => { server.closeAllConnections(); server.close(); };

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

const NOISE = [
    'Sure — here is what I found.',
    '- a.js:1: inject: process.argv[2] → execSync. Use execFile with an argument list.',
    'The rest looks fine.',
    '`lib/b.js:10: secret: API_KEY → console.log. Drop the log.`',
    'a.js: file: no line number here',
    'a.js:2: style: not one of the four tags',
    'security: 2 findings.',
].join('\n');
const KEPT = [
    'a.js:1: inject: process.argv[2] → execSync. Use execFile with an argument list.',
    'lib/b.js:10: secret: API_KEY → console.log. Drop the log.',
];

test('only the reply lines in the lens format reach --out, and the model is shown the lens and the diff @slow', async () => {
    const dir = repo();
    const { server, seen, url } = await stub(NOISE);
    try {
        const out = path.join(tmp('fankeel-seclocal-out-'), 'candidates.txt');
        const r = await run(['--range', 'HEAD~1..HEAD', '--model', 'qwen3:14b', '--out', out, '--url', url, '--root', dir]);
        assert.equal(r.code, 0, r.stderr);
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
        assert.equal(seen.length, 1);
        assert.equal(seen[0].method, 'POST');
        assert.equal(seen[0].url, '/api/generate');
        assert.equal(seen[0].body.model, 'qwen3:14b');
        assert.equal(seen[0].body.stream, false);
        assert.ok(seen[0].body.prompt.includes('Trace from the source to the sink'), 'the lens is read from the agent file');
        assert.ok(seen[0].body.prompt.includes('execSync(process.argv[2])'), 'the range\'s diff is in the prompt');
    } finally {
        server.close();
    }
});

test('ollama not answering: non-zero, the reason on stderr, nothing written @slow', async () => {
    const { server, url } = await stub('');
    await new Promise((resolve) => server.close(resolve));
    const dir = repo();
    const out = path.join(tmp('fankeel-seclocal-out-'), 'candidates.txt');
    const r = await run(['--range', 'HEAD~1..HEAD', '--model', 'qwen3:14b', '--out', out, '--url', url, '--root', dir]);
    assert.notEqual(r.code, 0);
    assert.match(r.stderr, /cannot reach ollama at http:\/\/127\.0\.0\.1:\d+/);
    assert.equal(fs.existsSync(out), false);
});

test('parseArgs: three required flags, the URL from --url then FANKEEL_OLLAMA_URL, and no range git would read as an option', () => {
    const base = ['--range', 'a..b', '--model', 'm', '--out', 'o'];
    assert.equal(parseArgs(base, {}).url, DEFAULT_URL);
    assert.equal(DEFAULT_URL, 'http://127.0.0.1:11434');
    assert.equal(parseArgs(base, { FANKEEL_OLLAMA_URL: 'http://127.0.0.1:9' }).url, 'http://127.0.0.1:9');
    assert.equal(parseArgs(base.concat(['--url', 'http://h:1']), { FANKEEL_OLLAMA_URL: 'http://x:2' }).url, 'http://h:1');
    assert.ok(parseArgs(['--model', 'm', '--out', 'o'], {}).error, 'no --range');
    assert.ok(parseArgs(['--range', '--output=x', '--model', 'm', '--out', 'o'], {}).error, 'a range starting with -');
    assert.ok(parseArgs(base.concat(['--bogus', 'x']), {}).error, 'an unknown flag');
});

test('the lens is the reviewer file\'s own ## Security section, and candidates keeps only lens-format lines', () => {
    const lens = securitySection(fs.readFileSync(REVIEWER, 'utf8'));
    assert.ok(lens.includes('`inject:`') && lens.includes('security: <N> findings.'), lens);
    assert.equal(lens.includes('## Return'), false, 'the section runs past its end');
    assert.equal(securitySection('# x\n\n## Other\n\ntext\n'), null);
    assert.deepEqual(candidates(NOISE), KEPT);
});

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

test('foreign.send: a ledger row that cannot be written says so on stderr', async () => {
    // A file where the config dir should be: mkdir under it fails on every platform.
    const cfg = path.join(tmp('fankeel-foreign-cfg-'), 'not-a-dir');
    fs.writeFileSync(cfg, '');
    const said = [];
    const write = process.stderr.write;
    process.stderr.write = (s) => { said.push(String(s)); return true; };
    let r;
    try {
        r = await foreign.send({ task: 'security', base: 'http://192.168.77.77:9', apiPath: '/api/generate', model: 'm', prompt: 'p', body: {}, extract: (j) => j.response, root: tmp('fankeel-foreign-root-'), configDir: cfg });
    } finally {
        process.stderr.write = write;
    }
    assert.equal(r.kind, 'refused');
    assert.match(said.join(''), /foreign\.jsonl/);
});
