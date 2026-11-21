'use strict';
// A tuned block glows only on the page its request came from (tune-7): the
// overlay's fetch carries the page as its Referer, and `editing` is cut to it.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { spawn } = require('node:child_process');
const { pageKey } = require('../lib/tune.js');
const tmp = require('./tmp.js');

const CLI = path.join(__dirname, '..', 'scripts', 'tune.js');

function startServer(t, cwd) {
    return new Promise((resolve, reject) => {
        const child = spawn(process.execPath, [CLI, 'serve', 'site', '--port', '0'], { cwd });
        t.after(() => child.kill());
        let out = '';
        child.stdout.on('data', (d) => { out += d; if (out.includes('\n')) resolve(out.trim()); });
        child.on('exit', (code) => reject(new Error('tune serve exited ' + code)));
    });
}
function getJson(url, headers) {
    return new Promise((resolve, reject) => {
        http.get(url, { agent: false, headers: headers || {} }, (res) => {
            let text = '';
            res.on('data', (d) => { text += d; });
            res.on('end', () => resolve(JSON.parse(text)));
        }).on('error', reject);
    });
}

test('pageKey: the same page from a request path and from a recorded path', () => {
    assert.equal(pageKey('/page.html'), 'page.html');
    assert.equal(pageKey('page.html'), 'page.html');
    assert.equal(pageKey('/page.html?x=1#top'), 'page.html');
    assert.equal(pageKey('/'), 'index.html');
    assert.equal(pageKey('/docs/'), 'docs/index.html');
    assert.equal(pageKey(''), 'index.html');
    assert.equal(pageKey('/a%20b.html'), 'a b.html');
});

test('/__live/queue shows the ring only for the page that asked, and every ring with no referer', async (t) => {
    const cwd = tmp('fankeel-tune-page-');
    fs.mkdirSync(path.join(cwd, 'site'));
    const base = await startServer(t, cwd);
    const at = new Date().toISOString();
    const rows = [
        { id: 'r-0001', status: 'queued', page: 'a.html', block: 'mast', at }, { id: 'r-0001', status: 'taken', at },
        { id: 'r-0002', status: 'queued', page: 'b.html', block: 'mast', at }, { id: 'r-0002', status: 'taken', at },
        { id: 'r-0003', status: 'queued', block: 'nopage', at }, { id: 'r-0003', status: 'taken', at },
    ];
    fs.writeFileSync(path.join(cwd, '.fankeel', 'build', 'tune', 'queue.jsonl'), rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
    const ids = (q) => q.editing.map((e) => e.id).join(',');
    const onA = await getJson(base + '__live/queue', { referer: base + 'a.html' });
    assert.equal(ids(onA), 'r-0001,r-0003');
    assert.equal(onA.pending, 3, 'the queue count is the whole server, not one page');
    assert.equal(ids(await getJson(base + '__live/queue', { referer: base + 'b.html?x=1' })), 'r-0002,r-0003');
    assert.equal(ids(await getJson(base + '__live/queue')), 'r-0001,r-0002,r-0003');
});

test('/__live/queue counts the round by id number, so r-10000 is after r-9999', async (t) => {
    const cwd = tmp('fankeel-tune-round-');
    fs.mkdirSync(path.join(cwd, 'site'));
    const base = await startServer(t, cwd);
    const at = new Date().toISOString();
    const rows = [
        { id: 'r-9999', status: 'queued', page: 'a.html', block: 'mast', at }, { id: 'r-9999', status: 'done', at },
        { id: 'r-10000', status: 'queued', page: 'a.html', block: 'mast', at }, { id: 'r-10000', status: 'taken', at },
    ];
    fs.writeFileSync(path.join(cwd, '.fankeel', 'build', 'tune', 'queue.jsonl'), rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
    const q = await getJson(base + '__live/queue');
    assert.deepEqual(q.editing.map((e) => [e.id, e.round]), [['r-10000', 2]]);
});

test('a new request never reuses an id whose snapshot files survive a deleted queue', async (t) => {
    const cwd = tmp('fankeel-tune-id-');
    fs.mkdirSync(path.join(cwd, 'site'));
    fs.writeFileSync(path.join(cwd, 'site', 'p.html'), '<section data-block="hero">x</section>');
    const base = await startServer(t, cwd);
    fs.writeFileSync(path.join(cwd, '.fankeel', 'build', 'tune', 'r-0005.snap.json'), '{}');
    const made = await new Promise((resolve, reject) => {
        const req = http.request(base + '__live/request', { method: 'POST', agent: false, headers: { 'content-type': 'application/json' } }, (res) => {
            let text = '';
            res.on('data', (d) => { text += d; });
            res.on('end', () => resolve(JSON.parse(text)));
        });
        req.on('error', reject);
        req.end(JSON.stringify({ page: '/p.html', items: [{ note: 'n', block: 'hero', selector: 'section', classes: [], text: 'x' }] }));
    });
    assert.equal(made.id, 'r-0006');
});
