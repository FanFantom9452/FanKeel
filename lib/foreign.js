'use strict';

// The one road fankeel sends text to a model that is not Claude by: a direct
// HTTP call from a node script, never a dispatch — a fanout item carries no
// endpoint (lib/workflow-fanout.js:22-24). docs/90-agent/plans/2026-11-25-todo-patrol-design.md §3;
// docs/90-agent/judgements/2026-11-25-other-model-experiment.md §3, §6.
// Every failure rejects with an Error whose `kind` is timeout, unreachable,
// status or malformed; the caller exits non-zero and goes on as before (:168).

const http = require('node:http');
const https = require('node:https');
const fs = require('node:fs');
const path = require('node:path');
const { redact, readList } = require('./sensitive.js');
const { configDirOf } = require('./registry.js');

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

function hostOf(base) {
    try { return new URL(base).host; } catch (e) { return String(base); }
}

function confirmText(base) {
    const host = hostOf(base);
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
        // A call that leaves no row would go uncounted without a word.
        process.stderr.write('foreign: no ledger row written to ' + file + ': ' + (e.code || e.message) + '\n');
        return null;
    }
}

// One call with every rail: mask first (a hit sends nothing at all), then a
// host that is not this machine needs `confirm`, then `ask`. Never throws;
// every road ends in one ledger row, or a stderr line saying it could not.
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

module.exports = { DEFAULT_TIMEOUT_MS, CANDIDATES, PASSED, post, ask, where, confirmText, mask, banner, ledgerFile, record, send };
