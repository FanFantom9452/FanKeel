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
