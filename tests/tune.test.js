'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { spawn, spawnSync, execFileSync } = require('node:child_process');
const { inject, outside, diffLines, queueState, sourcesOf, changedPaths, rankSources } = require('../lib/tune.js');
const tmp = require('./tmp.js');

const CLI = path.join(__dirname, '..', 'scripts', 'tune.js');
const { WAIT_TIMEOUT_SEC, marksOf, pairOf } = require('../scripts/tune.js');
const PAGE = [
    '<!DOCTYPE html><html><body>',
    '<main data-block="page">',
    '<div data-block="now"><div><b>3 個 session</b></div></div>',
    '<section data-block="sessions"><p>design</p></section>',
    '<footer>v1</footer>',
    '</main>',
    '</body></html>',
    '',
].join('\n');

test('inject puts the overlay tag before </body>, or at the end when there is none', () => {
    assert.match(inject('<body>x</body>'), /x<script src="\/__live\/overlay\.js"><\/script><\/body>/);
    assert.equal(inject('x'), 'x<script src="/__live/overlay.js"></script>');
});

test('an edit inside the block is ok, even when the block nests its own tag', () => {
    const after = PAGE.replace('<div><b>3 個 session</b></div>', '<div><b>3 / 5 session</b></div><div>new</div>');
    assert.deepEqual(outside(PAGE, after, 'now'), { ok: true, touched: [] });
});

test('an edit to a sibling block names that block', () => {
    const after = PAGE.replace('<p>design</p>', '<p>build</p>');
    const got = outside(PAGE, after, 'now');
    assert.deepEqual(got, { ok: false, touched: ['sessions'] });
});

test('an edit inside any block of a selection is ok; one outside all of them is not', () => {
    const before = '<main><section data-block="a"><p>1</p></section><section data-block="b"><p>2</p></section><section data-block="c"><p>3</p></section></main>';
    const inB = before.replace('<p>2</p>', '<p>two</p>');
    assert.deepEqual(outside(before, inB, ['a', 'b']), { ok: true, touched: [] });
    const inC = before.replace('<p>3</p>', '<p>three</p>');
    assert.deepEqual(outside(before, inC, ['a', 'b']), { ok: false, touched: ['c'] });
});

test('an edit in markup no inner block owns names the block around it', () => {
    const after = PAGE.replace('v1', 'v2');
    assert.deepEqual(outside(PAGE, after, 'now'), { ok: false, touched: ['page'] });
});

test('an edit outside every block says so', () => {
    const after = PAGE.replace('<!DOCTYPE html>', '<!DOCTYPE html><!-- x -->');
    assert.deepEqual(outside(PAGE, after, 'now'), { ok: false, touched: ['(區塊外)'] });
});

// A phone frame reuses the desktop frame's block names, so one name can carry
// two elements. Request r-0073 on 2026-11-01 moved `quick-recs` in both frames
// and was put back, because only the first copy was cut out before comparing.
const FRAMES = [
    '<div data-block="desk"><p data-block="recs">R</p><p data-block="q">Q</p><p data-block="foot">F</p></div>',
    '<div data-block="phone"><p data-block="recs">R</p><p data-block="q">Q</p><p data-block="foot">F</p></div>',
].join('\n');

test('a block named in two frames may be edited in both', () => {
    const after = FRAMES.split('<p data-block="recs">R</p>').join('<p data-block="recs">R2</p>');
    assert.deepEqual(outside(FRAMES, after, 'recs'), { ok: true, touched: [] });
});

test('a block named in two frames may move in both', () => {
    const moved = (frame) => frame.replace('<p data-block="recs">R</p><p data-block="q">Q</p>', '<p data-block="q">Q</p><p data-block="recs">R</p>');
    assert.deepEqual(outside(FRAMES, FRAMES.split('\n').map(moved).join('\n'), 'recs'), { ok: true, touched: [] });
});

test('editing one copy of a twice-named block still catches a neighbour in the other frame', () => {
    const after = FRAMES.replace(/(data-block="phone">.*?data-block="q">)Q/, '$1Q2');
    assert.deepEqual(outside(FRAMES, after, 'recs'), { ok: false, touched: ['q'] });
});

test('diffLines shows only the changed middle', () => {
    assert.equal(diffLines('a\nb\nc\n', 'a\nB\nc\n'), '- b\n+ B\n');
});

test('queueState: the last line of an id wins, and keeps the fields of the first', () => {
    const rows = queueState('{"id":"r-0001","status":"queued","block":"now"}\nnot json\n{"id":"r-0001","status":"taken"}\n');
    assert.deepEqual(rows.map((r) => [r.id, r.status, r.block]), [['r-0001', 'taken', 'now']]);
});

// A running server in a scratch cwd, its url read off its first stdout line.
function startServer(t, cwd, extra) {
    return new Promise((resolve, reject) => {
        const child = spawn(process.execPath, [CLI, 'serve', 'site', '--port', '0'].concat(extra || []), { cwd });
        t.after(() => child.kill());
        let out = '';
        child.stdout.on('data', (d) => {
            out += d;
            if (out.includes('\n')) resolve(out.trim());
        });
        child.on('exit', (code) => reject(new Error('tune serve exited ' + code)));
    });
}

function request(url, method, body) {
    return new Promise((resolve, reject) => {
        const req = http.request(url, { method, agent: false, headers: { 'content-type': 'application/json' } }, (res) => {
            let text = '';
            res.on('data', (d) => { text += d; });
            res.on('end', () => resolve({ status: res.statusCode, text }));
        });
        req.on('error', reject);
        req.end(body ? JSON.stringify(body) : undefined);
    });
}

// What `tune.js wait` leaves for a static request — the before-snapshot and
// the `taken` row, in the state layout scripts/tune.js's header names — and
// the `done` row `tune.js done` appends. Written directly in the tests where
// the wait or the done only sets the scene (test-26); every test that checks
// what wait prints or what done decides still starts the real script.
const stateOf = (cwd) => path.join(cwd, '.fankeel', 'build', 'tune');
function take(cwd, id) {
    const queue = path.join(stateOf(cwd), 'queue.jsonl');
    const row = queueState(fs.readFileSync(queue, 'utf8')).find((r) => r.id === id);
    fs.copyFileSync(row.file, path.join(stateOf(cwd), id + '.before.html'));
    fs.appendFileSync(queue, JSON.stringify({ at: new Date().toISOString(), id, status: 'taken' }) + '\n');
}
function settled(cwd, id) {
    fs.appendFileSync(path.join(stateOf(cwd), 'queue.jsonl'), JSON.stringify({ at: new Date().toISOString(), id, status: 'done', touched: [] }) + '\n');
}

test('serve injects without touching the file; request, wait and done round-trip; a stray edit is put back', async (t) => {
    const cwd = tmp('fankeel-tune-');
    fs.mkdirSync(path.join(cwd, 'site'));
    const file = path.join(cwd, 'site', 'page.html');
    fs.writeFileSync(file, PAGE);
    const secret = 'top secret, outside site/';
    fs.writeFileSync(path.join(cwd, 'secret.txt'), secret);
    const base = await startServer(t, cwd);

    const served = await request(base + 'page.html', 'GET');
    assert.equal(served.status, 200);
    assert.match(served.text, /<script src="\/__live\/overlay\.js"><\/script><\/body>/);
    assert.equal(fs.readFileSync(file, 'utf8'), PAGE, 'serving changed the file on disk');
    assert.equal((await request(base + '../package.json', 'GET')).status, 404);

    // The plain `../secret.txt` above is normalised away by the URL parser
    // before it ever reaches the server. An encoded slash survives that
    // parse — url.pathname keeps the literal "%2F" — and is only turned
    // into a real `/` by the server's own decodeURIComponent, so this is
    // the request that actually exercises resolveInside's root check.
    const escaped = await request(base + '..%2Fsecret.txt', 'GET');
    assert.equal(escaped.status, 404, 'an encoded ../ climbed out of site/: ' + escaped.text);
    assert.ok(!escaped.text.includes(secret), 'the response leaked secret.txt: ' + escaped.text);

    const events = [];
    const sse = http.get(base + '__live/events', (res) => res.on('data', (d) => events.push(String(d))));
    t.after(() => sse.destroy());

    const made = JSON.parse((await request(base + '__live/request', 'POST', { page: '/page.html', block: 'now', note: '改成 3 / 5' })).text);
    assert.equal(made.id, 'r-0001');
    assert.equal(JSON.parse((await request(base + '__live/queue', 'GET')).text).pending, 1);

    const waited = spawnSync(process.execPath, [CLI, 'wait', '--timeout', '5'], { cwd, encoding: 'utf8' });
    assert.equal(waited.status, 0, waited.stderr);
    const job = JSON.parse(waited.stdout);
    assert.deepEqual([job.id, job.block, job.note, path.resolve(job.file)], ['r-0001', 'now', '改成 3 / 5', file]);
    assert.equal(job.page, 'page.html');

    fs.writeFileSync(file, PAGE.replace('<p>design</p>', '<p>build</p>'));
    const rejected = spawnSync(process.execPath, [CLI, 'done', 'r-0001'], { cwd, encoding: 'utf8' });
    assert.equal(rejected.status, 1);
    assert.match(rejected.stderr, /sessions/);
    assert.equal(fs.readFileSync(file, 'utf8'), PAGE, 'a rejected edit was not put back');
    assert.match((await request(base + '__live/diff/r-0001', 'GET')).text, /\+ .*build/);

    await request(base + '__live/request', 'POST', { page: '/page.html', block: 'now', note: 'again' });
    take(cwd, 'r-0002');
    fs.writeFileSync(file, PAGE.replace('3 個 session', '3 / 5 session'));
    const ok = spawnSync(process.execPath, [CLI, 'done', 'r-0002'], { cwd, encoding: 'utf8' });
    assert.equal(ok.status, 0, ok.stderr);
    assert.match(fs.readFileSync(file, 'utf8'), /3 \/ 5 session/);

    for (let i = 0; i < 200 && !(/"type":"rejected","id":"r-0001"/.test(events.join('')) && /"type":"done","id":"r-0002"/.test(events.join(''))); i++) {
        await new Promise((r) => setTimeout(r, 25));
    }
    const seen = events.join('');
    assert.match(seen, /"type":"rejected","id":"r-0001","block":"now","touched":\["sessions"\]/);
    assert.match(seen, /"type":"done","id":"r-0002"/);
});

test('a request with blocks: wait prints them and done keeps an edit in the second', async (t) => {
    const cwd = tmp('fankeel-tune-');
    fs.mkdirSync(path.join(cwd, 'site'));
    const file = path.join(cwd, 'site', 'page.html');
    const page = '<!DOCTYPE html><html><body><section data-block="a"><p>1</p></section><section data-block="b"><p>2</p></section></body></html>\n';
    fs.writeFileSync(file, page);
    const base = await startServer(t, cwd);

    await request(base + '__live/request', 'POST', { page: '/page.html', note: 'x', block: 'a', blocks: ['a', 'b'] });
    const waited = spawnSync(process.execPath, [CLI, 'wait', '--timeout', '5'], { cwd, encoding: 'utf8' });
    assert.equal(waited.status, 0, waited.stderr);
    const job = JSON.parse(waited.stdout);
    assert.deepEqual(job.blocks, ['a', 'b']);

    fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace('<p>2</p>', '<p>two</p>'));
    const ok = spawnSync(process.execPath, [CLI, 'done', 'r-0001'], { cwd, encoding: 'utf8' });
    assert.equal(ok.status, 0, ok.stderr);
    assert.match(fs.readFileSync(file, 'utf8'), /<p>two<\/p>/);
});

test('wait with nothing queued gives up with exit 3', () => {
    const cwd = tmp('fankeel-tune-');
    const r = spawnSync(process.execPath, [CLI, 'wait', '--timeout', '1'], { cwd, encoding: 'utf8' });
    assert.equal(r.status, 3);
    assert.match(r.stderr, /no request in 1s/);
});

// mockup-wait-1: on 2026-10-21 three `wait`s ended at the old 600 s default
// while the user was away; the default is one hour, and --timeout still wins.
test('wait with no --timeout waits one hour, and the usage line says so', () => {
    assert.equal(WAIT_TIMEOUT_SEC, 3600);
    const src = fs.readFileSync(CLI, 'utf8');
    assert.match(src, /values\.timeout === undefined \? WAIT_TIMEOUT_SEC : Number\(values\.timeout\)/);
    assert.match(src, /wait \[--timeout 3600\]/);
    assert.doesNotMatch(src, /\b600\b/);
});

test('sourcesOf names every line that writes the block literally, and none that builds its name', () => {
    const text = "a\nh += '<div data-block=\"now\">';\nh += '<div data-block=\"' + name + '\">';\n";
    assert.deepEqual(sourcesOf([{ file: 'src/view.js', text }, { file: 'src/b.css', text: 'x' }], 'now'), ['src/view.js:2']);
});

test('changedPaths lists every path whose hash moved, including one in a single map', () => {
    assert.deepEqual(changedPaths({ a: '1', b: '2' }, { a: '1', b: '3', c: '4' }), ['b', 'c']);
    assert.deepEqual(changedPaths({ a: '1' }, { a: '1' }), []);
});

function git(cwd, args) {
    return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
}

const VIEW = [
    'module.exports = function view(n) {',
    "    return '<div data-block=\"now\"><b>' + n + ' 個 session</b></div>';",
    '};',
    '',
].join('\n');
const BUILD = [
    "const fs = require('node:fs');",
    "const view = fs.readFileSync('src/view.js', 'utf8');",
    "if (view.includes('BREAK')) { process.stderr.write('build: BREAK in view.js\\n'); process.exit(1); }",
    "fs.mkdirSync('site', { recursive: true });",
    "fs.writeFileSync('site/page.html', '<!DOCTYPE html><html><body><main data-block=\"page\">' + require('./src/view.js')(3) + '</main></body></html>\\n');",
    '',
].join('\n');

// The live-mode repository is built once per file and copied for each test
// (test-26): a build was seven git starts and a `node build.js`, a copy is
// none. The page is what build.js writes, computed here from the same
// view.js; the identity and line-ending settings sit in .git/config, so every
// copy and every git call tune.js makes in it keeps them.
let liveTemplate = null;
function liveRepo() {
    if (!liveTemplate) {
        const dir = tmp('fankeel-tune-tpl-');
        fs.mkdirSync(path.join(dir, 'src'));
        fs.mkdirSync(path.join(dir, 'site'));
        fs.writeFileSync(path.join(dir, 'src', 'view.js'), VIEW);
        fs.writeFileSync(path.join(dir, 'build.js'), BUILD);
        fs.writeFileSync(path.join(dir, 'other.txt'), 'untouched\n');
        fs.writeFileSync(path.join(dir, '.gitignore'), 'site/\n.fankeel/\n');
        const view = require(path.join(dir, 'src', 'view.js'));
        fs.writeFileSync(path.join(dir, 'site', 'page.html'), '<!DOCTYPE html><html><body><main data-block="page">' + view(3) + '</main></body></html>\n');
        git(dir, ['init', '-q']);
        fs.appendFileSync(path.join(dir, '.git', 'config'),
            '[user]\n\temail = test@example.invalid\n\tname = test\n[commit]\n\tgpgsign = false\n[core]\n\tautocrlf = false\n');
        git(dir, ['add', '-A']);
        git(dir, ['commit', '-qm', 'base']);
        liveTemplate = dir;
    }
    const cwd = tmp('fankeel-tune-live-');
    fs.cpSync(liveTemplate, cwd, { recursive: true, preserveTimestamps: true });
    return cwd;
}

test('live mode: wait names the source line; an edit outside --src is put back; a failed rebuild is refused; a clean one rebuilds @slow', async (t) => {
    const cwd = liveRepo();
    const view = path.join(cwd, 'src', 'view.js');
    const other = path.join(cwd, 'other.txt');
    const stray = path.join(cwd, 'stray.txt');
    const page = path.join(cwd, 'site', 'page.html');
    const base = await startServer(t, cwd, ['--src', 'src/view.js', '--rebuild', 'node build.js']);
    const events = [];
    const sse = http.get(base + '__live/events', (res) => res.on('data', (d) => events.push(String(d))));
    t.after(() => sse.destroy());
    const ask = (note) => request(base + '__live/request', 'POST', { page: '/page.html', block: 'now', note });
    const wait = () => spawnSync(process.execPath, [CLI, 'wait', '--timeout', '5'], { cwd, encoding: 'utf8' });
    const done = (id) => spawnSync(process.execPath, [CLI, 'done', id], { cwd, encoding: 'utf8' });

    await ask('改成 3 / 5');
    const job = JSON.parse(wait().stdout);
    assert.deepEqual(job.sources, ['src/view.js:2']);
    fs.writeFileSync(view, VIEW.replace(' 個 session', ' / 5 session'));
    fs.writeFileSync(other, 'changed\n');
    fs.writeFileSync(stray, 'new\n');
    const refused = done('r-0001');
    assert.equal(refused.status, 1);
    assert.match(refused.stderr, /other\.txt, stray\.txt outside --src/);
    assert.equal(fs.readFileSync(other, 'utf8'), 'untouched\n', 'the tracked file outside --src was not put back');
    assert.equal(fs.existsSync(stray), false, 'the new file outside --src was not moved aside');
    assert.equal(fs.readFileSync(view, 'utf8'), VIEW, 'the --src edit of a refused request was not put back');

    await ask('break it');
    wait();
    fs.writeFileSync(view, VIEW.replace(' 個 session', ' 個 session BREAK'));
    const broken = done('r-0002');
    assert.equal(broken.status, 1);
    assert.match(broken.stderr, /--rebuild `node build\.js` exited 1/);
    assert.equal(fs.readFileSync(view, 'utf8'), VIEW);
    assert.match(fs.readFileSync(page, 'utf8'), /3 個 session/, 'the page was not rebuilt from the restored source');

    await ask('改成 3 / 5');
    wait();
    fs.writeFileSync(view, VIEW.replace(' 個 session', ' / 5 session'));
    const ok = done('r-0003');
    assert.equal(ok.status, 0, ok.stderr);
    assert.match(fs.readFileSync(page, 'utf8'), /3 \/ 5 session/);

    await new Promise((r) => setTimeout(r, 200));
    const seen = events.join('');
    assert.match(seen, /"type":"rejected","id":"r-0001","block":"now","touched":\["other\.txt","stray\.txt"\]/);
    assert.match(seen, /"type":"rejected","id":"r-0002","block":"now","touched":\["\(rebuild\)"\]/);
    assert.match(seen, /"type":"done","id":"r-0003"/);
});

test('live mode: a new untracked file outside --src is moved aside, not restored, and the --src edit stands @slow', async (t) => {
    const cwd = liveRepo();
    const view = path.join(cwd, 'src', 'view.js');
    const stray = path.join(cwd, '.playwright-mcp', 'x.png');
    const base = await startServer(t, cwd, ['--src', 'src/view.js', '--rebuild', 'node build.js']);
    await request(base + '__live/request', 'POST', { page: '/page.html', block: 'now', note: '改成 3 / 5' });
    spawnSync(process.execPath, [CLI, 'wait', '--timeout', '5'], { cwd, encoding: 'utf8' });
    fs.writeFileSync(view, VIEW.replace(' 個 session', ' / 5 session'));
    fs.mkdirSync(path.dirname(stray), { recursive: true });
    fs.writeFileSync(stray, 'binary-ish');
    const ok = spawnSync(process.execPath, [CLI, 'done', 'r-0001'], { cwd, encoding: 'utf8' });
    assert.equal(ok.status, 0, ok.stderr);
    assert.equal(fs.existsSync(stray), false, 'the stray file was moved aside, not left in place');
    assert.match(fs.readFileSync(view, 'utf8'), /\/ 5 session/, 'the --src edit stands');
});

test('--src without --rebuild is refused before anything is served', () => {
    const cwd = liveRepo();
    const r = spawnSync(process.execPath, [CLI, 'serve', 'site', '--port', '0', '--src', 'src/view.js'], { cwd, encoding: 'utf8', timeout: 5000 });
    assert.equal(r.status, 2);
    assert.match(r.stderr, /--src and --rebuild go together/);
});

test('rankSources puts the block\'s own lines first, then lines by how many of the element\'s classes they name, ten at most', () => {
    const js = [
        "h += '<div class=\"rpcs\" data-block=\"cost-strip\">';",
        "h += '<button type=\"button\" class=\"rs\" data-rs=\"x\">';",
        "h += '<button class=\"rs big\">';",
        "var k = 'big';",
        "h += '<i class=\"fk-live-box\">';",
    ].join('\n');
    const css = '.rs{border:0}\n.rsx{color:red}\n.big .rs{flex:1}\n';
    const src = [{ file: 'a.js', text: js }, { file: 'a.css', text: css }];
    assert.deepEqual(rankSources(src, { block: 'cost-strip', classes: ['rs', 'big'] }),
        ['a.js:1', 'a.js:3', 'a.css:3', 'a.js:2', 'a.js:4', 'a.css:1']);
    assert.deepEqual(rankSources(src, { block: '', classes: ['fk-live-box'] }), [], 'the overlay\'s own classes are never a source');
    const many = Array.from({ length: 30 }, () => "h += '<b class=\"rs\">';").join('\n');
    assert.equal(rankSources([{ file: 'm.js', text: many }], { block: '', classes: ['rs'] }).length, 10);
});

// An upstream the proxy sits in front of: an HTML page, a script whose bytes
// must pass untouched, and a POST that echoes its body back.
function upstreamServer(t) {
    const js = Buffer.from([0x2f, 0x2f, 0x20, 0xe4, 0xb8, 0xad, 0x0a, 0x00, 0xff]);
    return new Promise((resolve) => {
        const server = http.createServer((req, res) => {
            if (req.url === '/') {
                res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'x-up': 'yes' });
                return res.end('<!DOCTYPE html><html><body><div data-block="now"><b class="rs">3 個 session</b></div></body></html>');
            }
            if (req.url === '/app.js') {
                res.writeHead(200, { 'content-type': 'text/javascript' });
                return res.end(js);
            }
            if (req.method === 'POST' && req.url === '/echo') {
                const chunks = [];
                req.on('data', (c) => chunks.push(c));
                return req.on('end', () => { res.writeHead(201, { 'content-type': 'text/plain' }); res.end(Buffer.concat(chunks)); });
            }
            res.writeHead(404, { 'content-type': 'text/plain' });
            return res.end('nope');
        });
        t.after(() => server.close());
        server.listen(0, '127.0.0.1', () => resolve({ url: 'http://127.0.0.1:' + server.address().port, js }));
    });
}

function startProxy(t, cwd, args) {
    return new Promise((resolve, reject) => {
        const child = spawn(process.execPath, [CLI, 'serve', '--port', '0'].concat(args), { cwd });
        t.after(() => child.kill());
        let out = '';
        child.stdout.on('data', (d) => {
            out += d;
            if (out.includes('\n')) resolve(out.trim());
        });
        child.on('exit', (code) => reject(new Error('tune serve exited ' + code)));
    });
}

function getBytes(url) {
    return new Promise((resolve, reject) => {
        http.get(url, { agent: false }, (res) => {
            const chunks = [];
            res.on('data', (c) => chunks.push(c));
            res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
        }).on('error', reject);
    });
}

test('--proxy: HTML gets the overlay, everything else passes byte for byte, a POST reaches the server, /__live stays local', async (t) => {
    const cwd = liveRepo();
    const up = await upstreamServer(t);
    const base = await startProxy(t, cwd, ['--proxy', up.url, '--src', 'src/view.js']);
    const page = await getBytes(base);
    assert.equal(page.status, 200);
    assert.equal(page.headers['x-up'], 'yes', 'the upstream headers were dropped');
    assert.match(page.body.toString('utf8'), /<script src="\/__live\/overlay\.js"><\/script><\/body>/);
    assert.equal(Number(page.headers['content-length']), page.body.length);
    const js = await getBytes(base + 'app.js');
    assert.ok(js.body.equals(up.js), 'a non-HTML body changed on the way through');
    const echo = await request(base + 'echo', 'POST', { a: 1 });
    assert.deepEqual([echo.status, echo.text], [201, '{"a":1}']);
    assert.equal((await getBytes(base + 'missing')).status, 404);
    assert.equal(JSON.parse((await request(base + '__live/queue', 'GET')).text).pending, 0);
});

test('rankSources reads a Vite CSS Modules class back to the name the source writes', () => {
    const src = [{ file: 'a.jsx', text: "x\nconst c = styles.tlcaList;\nconst d = styles['tlcaList'];\nconst e = styles.tlcaListX;" }];
    assert.deepEqual(rankSources(src, { block: '', classes: ['_tlcaList_1x2y3'] }), ['a.jsx:2', 'a.jsx:3']);
});

test('rankSources reads a webpack CSS Modules class back to the name the source writes', () => {
    const src = [{ file: 'a.jsx', text: 'x\nconst c = styles.tlcaList;' }];
    assert.deepEqual(rankSources(src, { block: '', classes: ['Page__tlcaList___1x2y3'] }), ['a.jsx:2']);
});

test('rankSources reads a styled-components class back to the component declaration', () => {
    const src = [{ file: 'a.js', text: 'x\nconst Button = styled.button``;\nconst Buttons = styled.a``;' }];
    assert.deepEqual(rankSources(src, { block: '', classes: ['Button-sc-ab12'] }), ['a.js:2']);
});

test('rankSources finds a data-block built from a prefix and an id once the id is stripped', () => {
    const src = [{ file: 'a.jsx', text: 'x\n<tr data-block={`row-${id}`}>\n<td data-block="row-\' + id + \'">\n<td data-block={`col-${id}`}>' }];
    assert.deepEqual(rankSources(src, { block: 'row-42', classes: [] }), ['a.jsx:2', 'a.jsx:3']);
    assert.deepEqual(rankSources(src, { block: 'row-0f3a9c1e-1111-2222-3333-444455556666', classes: [] }), ['a.jsx:2', 'a.jsx:3']);
    assert.deepEqual(rankSources(src, { block: 'row-deadbeef', classes: [] }), ['a.jsx:2', 'a.jsx:3']);
});

test('rankSources still finds nothing for a pure Emotion hash', () => {
    const src = [{ file: 'a.js', text: 'const c = css;\nconst d = styles.css;\nconst e = styled.div' }];
    assert.deepEqual(rankSources(src, { block: '', classes: ['css-1x2y3'] }), []);
});

test('rankSources still finds a hand-written class that looks hashed', () => {
    const src = [{ file: 'a.html', text: '<p>x</p>\n<div class="_btn_primary">' }];
    assert.deepEqual(rankSources(src, { block: '', classes: ['_btn_primary'] }), ['a.html:2']);
});

test('--proxy warns on stderr that the cookie follows the host name, and stdout stays the url', async (t) => {
    const up = await upstreamServer(t);
    const child = spawn(process.execPath, [CLI, 'serve', '--port', '0', '--proxy', up.url, '--src', 'src/view.js'], { cwd: liveRepo() });
    t.after(() => child.kill());
    let out = '';
    let err = '';
    child.stderr.on('data', (d) => (err += d));
    await new Promise((resolve) => child.stdout.on('data', (d) => {
        out += d;
        if (out.includes('\n')) resolve();
    }));
    assert.match(out, /^http:\/\/127\.0\.0\.1:\d+\/\n$/);
    assert.match(err, /主機名稱/);
    assert.match(err, /localStorage/);
});

test('--proxy: a request with classes and no block gets the class lines as sources, and done needs no --rebuild', async (t) => {
    const cwd = liveRepo();
    fs.writeFileSync(path.join(cwd, 'src', 'view.js'), VIEW.replace('<b>', '<b class="rs">'));
    git(cwd, ['commit', '-qam', 'class']);
    const up = await upstreamServer(t);
    const base = await startProxy(t, cwd, ['--proxy', up.url, '--src', 'src/view.js']);
    const made = JSON.parse((await request(base + '__live/request', 'POST', { page: '/', block: '', selector: 'body > div:nth-of-type(1) > b:nth-of-type(1)', classes: ['rs'], text: '3 個 session', note: '粗一點' })).text);
    assert.equal(made.id, 'r-0001');
    const waited = spawnSync(process.execPath, [CLI, 'wait', '--timeout', '5'], { cwd, encoding: 'utf8' });
    const job = JSON.parse(waited.stdout);
    assert.deepEqual([job.sources, job.selector, job.classes, job.text], [['src/view.js:2'], 'body > div:nth-of-type(1) > b:nth-of-type(1)', ['rs'], '3 個 session']);
    fs.writeFileSync(path.join(cwd, 'src', 'view.js'), VIEW.replace('<b>', '<b class="rs big">'));
    const ok = spawnSync(process.execPath, [CLI, 'done', 'r-0001'], { cwd, encoding: 'utf8' });
    assert.equal(ok.status, 0, ok.stderr);
    assert.match(ok.stdout, /no --rebuild/);
    assert.equal((await request(base + '__live/request', 'POST', { page: '/', note: 'x' })).status, 400, 'neither a block nor a selector');
});

test('--proxy: a selector-only item beside one block still holds the edit to that one block', async (t) => {
    const cwd = liveRepo();
    const up = await upstreamServer(t);
    const base = await startProxy(t, cwd, ['--proxy', up.url, '--src', 'src/view.js']);
    const made = await request(base + '__live/request', 'POST', { page: '/', items: [{ note: 'a', selector: 'body > b' }, { note: 'b', block: 'b' }] });
    assert.equal(made.status, 200, made.text);
    const job = JSON.parse(spawnSync(process.execPath, [CLI, 'wait', '--timeout', '5'], { cwd, encoding: 'utf8' }).stdout);
    assert.deepEqual(job.blocks, ['b']);
});

// docs/plans/2026-09-26-ready-five-design.md §3, editing-pulse: the overlay
// rings the block tune is working on, so the queue has to say which it is.
test('the queue names the block being edited and which round of it this is', async (t) => {
    const cwd = tmp('fankeel-tune-');
    fs.mkdirSync(path.join(cwd, 'site'));
    fs.writeFileSync(path.join(cwd, 'site', 'page.html'), PAGE);
    const base = await startServer(t, cwd);
    const queue = async () => JSON.parse((await request(base + '__live/queue', 'GET')).text);
    await request(base + '__live/request', 'POST', { page: '/page.html', block: 'now', note: 'one' });
    assert.deepEqual((await queue()).editing, [], 'queued is not being edited yet');
    take(cwd, 'r-0001');
    assert.deepEqual((await queue()).editing, [{ id: 'r-0001', block: 'now', round: 1 }]);
    settled(cwd, 'r-0001');
    await request(base + '__live/request', 'POST', { page: '/page.html', block: 'now', note: 'two' });
    take(cwd, 'r-0002');
    assert.deepEqual((await queue()).editing, [{ id: 'r-0002', block: 'now', round: 2 }]);
});

test('--proxy and <dir> are one or the other, and --proxy needs --src', () => {
    const cwd = liveRepo();
    const both = spawnSync(process.execPath, [CLI, 'serve', 'site', '--port', '0', '--proxy', 'http://127.0.0.1:1', '--src', 'src/view.js'], { cwd, encoding: 'utf8', timeout: 5000 });
    assert.equal(both.status, 2);
    assert.match(both.stderr, /--proxy or a directory, not both/);
    const bare = spawnSync(process.execPath, [CLI, 'serve', '--port', '0', '--proxy', 'http://127.0.0.1:1'], { cwd, encoding: 'utf8', timeout: 5000 });
    assert.equal(bare.status, 2);
    assert.match(bare.stderr, /--proxy needs --src/);
});

test('a request with items: wait hands out every item, and done holds the edit to the blocks of all of them', async (t) => {
    const cwd = tmp('fankeel-tune-');
    fs.mkdirSync(path.join(cwd, 'site'));
    const file = path.join(cwd, 'site', 'page.html');
    const page = '<!DOCTYPE html><html><body>'
        + '<section data-block="a"><p>1</p></section><section data-block="b"><p>2</p></section>'
        + '<section data-block="c"><p>3</p></section><section data-block="d"><p>4</p></section>'
        + '</body></html>\n';
    fs.writeFileSync(file, page);
    const base = await startServer(t, cwd);
    const events = [];
    const sse = http.get(base + '__live/events', (res) => res.on('data', (d) => events.push(String(d))));
    t.after(() => sse.destroy());
    const items = [
        { note: '第一則', block: 'a', selector: 'section:nth-of-type(1)', classes: [], text: '1' },
        { note: '第二則', block: 'b', blocks: ['b', 'c'], selector: 'section:nth-of-type(2)', selectors: ['section:nth-of-type(2)', 'section:nth-of-type(3)'], classes: [], text: '2' },
    ];
    const ask = () => request(base + '__live/request', 'POST', { page: '/page.html', items });
    const wait = () => JSON.parse(spawnSync(process.execPath, [CLI, 'wait', '--timeout', '5'], { cwd, encoding: 'utf8' }).stdout);
    const done = (id) => spawnSync(process.execPath, [CLI, 'done', id], { cwd, encoding: 'utf8' });

    assert.equal(JSON.parse((await ask()).text).id, 'r-0001');
    const job = wait();
    assert.deepEqual(job.items.map((it) => it.note), ['第一則', '第二則']);
    assert.deepEqual(job.items[1].blocks, ['b', 'c']);
    assert.deepEqual(job.items[1].selectors, ['section:nth-of-type(2)', 'section:nth-of-type(3)']);
    assert.deepEqual(job.blocks, ['a', 'b', 'c']);
    assert.equal(job.note, '1. 第一則\n2. 第二則');

    const inside = page.replace('<p>1</p>', '<p>one</p>').replace('<p>3</p>', '<p>three</p>');
    fs.writeFileSync(file, inside);
    const kept = done('r-0001');
    assert.equal(kept.status, 0, kept.stderr);
    assert.equal(fs.readFileSync(file, 'utf8'), inside);

    await ask();
    take(cwd, 'r-0002');
    fs.writeFileSync(file, inside.replace('<p>4</p>', '<p>four</p>'));
    const refused = done('r-0002');
    assert.equal(refused.status, 1);
    assert.match(refused.stderr, /changed d;/);
    assert.equal(fs.readFileSync(file, 'utf8'), inside, 'the edit outside every item was not put back');

    await new Promise((r) => setTimeout(r, 200));
    assert.match(events.join(''), /"type":"done","id":"r-0001","block":"a","selector":"section:nth-of-type\(1\)","blocks":\["a","b","c"\]/);
});

test('items are refused when empty, over twenty, or missing a note or an element, and on a static page every item needs a block', async (t) => {
    const cwd = tmp('fankeel-tune-');
    fs.mkdirSync(path.join(cwd, 'site'));
    fs.writeFileSync(path.join(cwd, 'site', 'page.html'), PAGE);
    const base = await startServer(t, cwd);
    const ask = (items) => request(base + '__live/request', 'POST', { page: '/page.html', items });
    const one = { note: 'x', block: 'now' };
    assert.equal((await ask([])).status, 400);
    assert.match((await ask(Array(21).fill(one))).text, /1 to 20/);
    assert.equal((await ask([one, { note: '', block: 'now' }])).text, 'item 2: a note, and a block or a selector, are required');
    const loose = await ask([one, { note: 'y', selector: 'main > footer:nth-of-type(1)', classes: ['fine', 'print'] }]);
    assert.equal(loose.status, 400);
    assert.equal(loose.text, 'item 2: footer.fine.print 不在任何 data-block 內；按這一則的編號重新圈選，往外或往內一層');
    const ok = await ask(Array(20).fill(one));
    assert.equal(ok.status, 200, ok.text);
    assert.equal(JSON.parse((await request(base + '__live/queue', 'GET')).text).pending, 1);
});

// tune-3: an item whose first element sat in no block arrives with an empty
// `block` and the rest in `blocks`; the item is held to the first of those.
test('a static item with an empty block takes the first of its blocks', async (t) => {
    const cwd = tmp('fankeel-tune-');
    fs.mkdirSync(path.join(cwd, 'site'));
    fs.writeFileSync(path.join(cwd, 'site', 'page.html'), PAGE);
    const base = await startServer(t, cwd);
    const made = await request(base + '__live/request', 'POST', { page: '/page.html', items: [{ note: 'z', block: '', blocks: ['now'], selector: 'main > footer' }] });
    assert.equal(made.status, 200, made.text);
    const job = JSON.parse(spawnSync(process.execPath, [CLI, 'wait', '--timeout', '5'], { cwd, encoding: 'utf8' }).stdout);
    assert.equal(job.block, 'now');
    assert.equal(job.items[0].block, 'now');
});

test('the queue names every block of an items request it is editing', async (t) => {
    const cwd = tmp('fankeel-tune-');
    fs.mkdirSync(path.join(cwd, 'site'));
    fs.writeFileSync(path.join(cwd, 'site', 'page.html'), PAGE);
    const base = await startServer(t, cwd);
    await request(base + '__live/request', 'POST', { page: '/page.html', items: [{ note: 'x', block: 'now' }, { note: 'y', block: 'sessions' }] });
    take(cwd, 'r-0001');
    const q = JSON.parse((await request(base + '__live/queue', 'GET')).text);
    assert.deepEqual(q.editing, [{ id: 'r-0001', block: 'now', round: 1, blocks: ['now', 'sessions'] }]);
});

test('live mode: wait ranks the sources of every item', async (t) => {
    const cwd = liveRepo();
    const base = await startServer(t, cwd, ['--src', 'src/view.js', '--rebuild', 'node build.js']);
    await request(base + '__live/request', 'POST', { page: '/page.html', items: [{ note: 'x', block: 'now' }, { note: 'y', block: 'page', classes: [] }] });
    const waited = spawnSync(process.execPath, [CLI, 'wait', '--timeout', '5'], { cwd, encoding: 'utf8' });
    assert.equal(waited.status, 0, waited.stderr);
    const job = JSON.parse(waited.stdout);
    assert.deepEqual(job.items[0].sources, ['src/view.js:2']);
    assert.deepEqual(job.items[1].sources, []);
});

test('a request item carries the opener of an element a click revealed, and the queue row keeps it', async (t) => {
    const cwd = tmp('fankeel-tune-opener-');
    fs.mkdirSync(path.join(cwd, 'site'));
    fs.writeFileSync(path.join(cwd, 'site', 'page.html'), PAGE);
    const base = await startServer(t, cwd);
    const made = await request(base + '__live/request', 'POST', { page: '/page.html', items: [{ note: '選項改兩欄', block: 'now', selector: 'dialog > button', opener: 'main > div:nth-of-type(1)' }] });
    assert.equal(made.status, 200, made.text);
    const waited = spawnSync(process.execPath, [CLI, 'wait', '--timeout', '5'], { cwd, encoding: 'utf8' });
    assert.equal(waited.status, 0, waited.stderr);
    const job = JSON.parse(waited.stdout);
    assert.equal(job.opener, 'main > div:nth-of-type(1)');
    assert.equal(job.items[0].opener, 'main > div:nth-of-type(1)');
});

// tune-8: an item's marks are hints beside its note: kept when they are one
// of the seven kinds with whole-pixel points, dropped otherwise, never a
// reason to refuse the request.
test('marksOf keeps the seven kinds of mark with whole-pixel points, and drops the rest', () => {
    assert.deepEqual(marksOf([
        { type: 'pen', points: [[1.4, 2.6], [3, 'x'], [5, 6]] },
        { type: 'step', points: [[10, 20]], n: 2 },
        { type: 'text', points: [[0, 0]], text: '  太矮  ' },
        { type: 'text', points: [[0, 0]], text: '   ' },
        { type: 'blob', points: [[0, 0]] },
        { type: 'rect', points: [] },
        null,
    ]), [
        { type: 'pen', points: [[1, 3], [5, 6]] },
        { type: 'step', points: [[10, 20]], n: 2 },
        { type: 'text', points: [[0, 0]], text: '太矮' },
    ]);
    assert.deepEqual(marksOf('no'), []);
    assert.equal(marksOf(Array(150).fill({ type: 'line', points: [[0, 0], [1, 1]] })).length, 100);
    assert.equal(marksOf([{ type: 'pen', points: Array(900).fill([1, 1]) }])[0].points.length, 500);
    assert.deepEqual(pairOf([0, 812.6]), [0, 813]);
    assert.equal(pairOf([1]), null);
    assert.equal(pairOf(['a', 1]), null);
});

test('queueState keeps an item\'s marks when the request moves on', () => {
    const marks = [{ type: 'arrow', points: [[0, 0], [10, 10]] }];
    const rows = queueState(JSON.stringify({ id: 'r-0001', status: 'queued', items: [{ note: 'x', block: 'a', marks, scroll: [0, 40], viewport: [1280, 800] }] }) + '\n'
        + JSON.stringify({ id: 'r-0001', status: 'taken' }) + '\n');
    assert.equal(rows[0].status, 'taken');
    assert.deepEqual(rows[0].items[0].marks, marks);
});

test('an item\'s marks, scroll and viewport reach wait; a bad mark is dropped and an item that drew nothing carries none', async (t) => {
    const cwd = tmp('fankeel-tune-marks-');
    fs.mkdirSync(path.join(cwd, 'site'));
    fs.writeFileSync(path.join(cwd, 'site', 'page.html'), PAGE);
    const base = await startServer(t, cwd);
    const made = await request(base + '__live/request', 'POST', { page: '/page.html', items: [
        { note: '照 1 到 3 排', block: 'now', marks: [{ type: 'step', points: [[712.4, 212]], n: 1 }, { type: 'blob', points: [[0, 0]] }], scroll: [0, 120], viewport: [1280, 800] },
        { note: '不用畫', block: 'sessions', scroll: [0, 120], viewport: [1280, 800] },
    ] });
    assert.equal(made.status, 200, made.text);
    const waited = spawnSync(process.execPath, [CLI, 'wait', '--timeout', '5'], { cwd, encoding: 'utf8' });
    assert.equal(waited.status, 0, waited.stderr);
    const job = JSON.parse(waited.stdout);
    assert.deepEqual(job.items[0].marks, [{ type: 'step', points: [[712, 212]], n: 1 }]);
    assert.deepEqual(job.items[0].scroll, [0, 120]);
    assert.deepEqual(job.items[0].viewport, [1280, 800]);
    assert.equal(job.items[1].marks, undefined);
    assert.equal(job.items[1].scroll, undefined);
});
