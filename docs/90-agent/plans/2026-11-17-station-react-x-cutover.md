---
status: design-intent
last_verified: 2026-11-17
---

# Station React cutover (group X) Implementation Plan

**Goal:** `/` and `/m` serve station v2, `/clear` and `/clear-stale` answer JSON to `Accept: application/json`, `/station/weekly/<until>.html` answers the bare report for an iframe, with neither weekly-nav nor the old reply editor, and the old vanilla page (`assets/station/`, `lib/station.js` `MODULES`, the focus shell, the vm tests) is removed.
**Architecture:** Three tasks in one chain. Task 1 moves every route in `scripts/station.js` off the old page while the old files still exist. Task 2 makes `lib/station.js` `write()` emit the v2 build instead of the old shell, and removes `MODULES`, `focusShell`, `FOCUS_TABS` and `lib/mobile.js` `shell()`. Task 3 runs `git rm` on the old assets and on the tests that exercise them, trims the mixed tests, and writes the decision page and the `layout.md` row.
**Tech Stack:** Node `>=22.13` (`package.json` `engines`), `node:test`, no runtime dependencies (root `package.json` has no `dependencies`). The station v2 build is committed under `assets/station-v2/` (`index.html`, `app.js`, `app.css`, a vite IIFE). W rebuilds it, and no task here runs vite.
**Spec:** [2026-11-17-station-react-design.md](2026-11-17-station-react-design.md)
**Planned at:** e9a7cd3e7

Index: [2026-11-17-station-react-index.md](2026-11-17-station-react-index.md), row `X cutover`. This group produces the 共用介面 row 「JSON 端點與 `/`、`/m`」 and runs after W, Y and S3: every page group and the rebuilt `assets/station-v2/` are already in the tree, Y has repointed the doc pages, `.fankeel/render.json` and `tests/render-json-repo.test.js` that cite `assets/station/` files, P2 has repointed `docs/02-architecture/users.md`, and S3's `lib/registry.js` has landed (the fixtures here call its existing functions only, index 共用介面 `lib/registry.js`).

## Global Constraints

- Tests: `node --test tests/<file>`. The full suite is `npm test` = `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`. The fast suite skips `@slow` (`package.json` `test:fast`). A test that starts a server or spawns git puts ` @slow` at the end of its name (`tests/ab-pin.test.js:47`).
- Every exported name needs an importer, and a name only a test reaches counts as imported (`tests/source.test.js:144`). A new test file must be staged (`git add`) before `tests/source.test.js` can see it (CONTRIBUTING.md, Tests row).
- Every route `scripts/station.js` answers with `url.pathname === '<route>'` must appear on `docs/90-agent/reference/station.md` (`tests/station-doc.test.js:30`). No task here adds a new `url.pathname === '…'` literal. `/`, `/v2`, `/m` and `/sw.js` already have one.
- `lib/` never requires `scripts/` or `hooks/` (CONTRIBUTING.md, Core logic row). Every hook exits `0` on every path, and `hooks/leave.js:164-166` and `hooks/inject.js:169` already wrap `station.write()` in `try`.
- Generated station output: never hand-edit a file `station.js serve` writes. When a name stops being emitted, remove it from the committed `.fankeel/.gitignore` by hand. Appending happens automatically (`registry.ensureIgnored`); removing does not (CONTRIBUTING.md, Generated station output row).
- `READ_CAP` 1500 lines, `FILE_CAP` 3 `Modify:` files per task (`lib/plantasks.js`). `scripts/station.js` (1729 lines) and `lib/station.js` (1575 lines) are therefore modified by range.
- A new or renamed doc page gets its `docs/README.md` index row in the same change (CONTRIBUTING.md, Documentation row). Task 3 adds the decision page's rows: `docs/README.md` is not a shared file, and no other group writes it.
- Version moves through `scripts/version.js` only, at land, not in any task here.
- Through the tailnet, `lib/remote.js` `OPEN_GET` (`lib/remote.js:29`) opens `/`, `/v2`, `/m`, the manifest, the icon and `/sw.js`. `/station-v2/*` is `device`. This group does not change `lib/remote.js`.

## Risks

- W's rebuild changes the two tag shapes in `assets/station-v2/index.html` (`<link rel="stylesheet" href="app.css">`, `<script src="app.js"></script>`, read at e9a7cd3e7). Task 1's `/m` inlining replaces those exact strings. This hits Task 1. Before writing `v2Phone`, it opens `assets/station-v2/index.html` and checks that both strings are there byte for byte.
- `/m` through the tailnet: `/station-v2/app.js` is `device` in `lib/remote.js`, so an unpaired phone could not fetch it. That is why Task 1 inlines `app.js` and `app.css` into `/m` rather than linking them. If W's `App` also needs `/station-v2/…` on `/m`, the phone breaks. This hits Task 1. Its test asserts that `/m` carries no `<script src=` and no stylesheet link.
- The suite is red between tasks. After Task 1, old-page tests that fetch removed `STATIC` names fail. After Task 2, tests that read `MODULES`, `focusShell` or `render` fail, until Task 3 deletes them. This hits Tasks 1 and 2. Each runs only its own `Test:` files. The fast suite (`suite.js --fast`) runs once, after Task 3, and the three tasks land together.
- The v2 page's data URL under `file://`. `write()` now copies v2's `index.html`, `app.js` and `app.css` beside `station/station-data.js`, but `station-ui/src/lib/poll.js:30` reads the absolute `/station/station-data.js`, which does not resolve from `file://`. This hits Task 2 only as a behaviour note, because the URL belongs to A/W. Task 2's test asserts the files are written, not that the page draws data offline.
- `tests/source.test.js` orphans. Deleting about 220 tests can leave an exported name in some `lib/*.js` that only a deleted test imported. This hits Task 3. It runs `node --test tests/source.test.js` after the deletions. It removes orphans in its own files from `module.exports`. Orphans in files this group does not own go back to the session as a blocker, not into a fourth file.
- The weekly report's reply editor. `GET /station/weekly/<until>.html` stops calling `replies.injectEditor` (`scripts/station.js:738`): I's 週報 page draws the questions and posts the reply itself, so an editor inside its iframe would be a second one (I's Risks). The served page then carries no nonce either. This hits Task 1. It rewrites `tests/station-weekly-reply.test.js` to take the nonce from `station/station-data.js`, and keeps one unit test of `injectEditor` so `tests/source.test.js` does not call it an orphan. Removing `injectEditor` and `assets/weekly/reply.js` is a follow-up, because `lib/weekly-reply.js` and `assets/weekly/` are not in this row's `owns`.
- `assets/station/vendor/jsqr.js` stays served: K2's `ScanQr` loads `/station/vendor/jsqr.js` at runtime with a `<script src>` and reads the global `jsQR` (index 共用介面 `/station/vendor/jsqr.js`). This hits Tasks 1 and 3. Task 1 keeps `vendor/jsqr.js` in `SERVED`, and `tests/station-root.test.js` asserts it answers 200. Task 3 keeps `assets/station/vendor/`.

## Task 1: Every route off the old page

**Files:**
- Modify: `scripts/station.js:60-1300` — drop `view` and the old `STATIC` names. `/`, `/v2` and `/station-v2/*` become one route. `/m` becomes v2 with its assets inlined, `/sw.js` an inline worker, `/f/<id>/<tab>` a redirect. `/clear` and `/clear-stale` answer JSON on `Accept: application/json`. The weekly report loses its nav bar and its reply editor. `todoEntry` moves here.
- Read: `assets/station-v2/index.html` — the two tag strings `v2Phone` replaces
- Read: `assets/station/sw.js` — the worker body copied into `SW`
- Read: `assets/station/dispatch-table.js:578-586` — `todoEntry`, copied verbatim
- Read: `lib/remote.js:29` — `OPEN_GET`, why `/m` is inlined
- Read: `lib/weekly-store.js` — `htmlPath`, unchanged
- Read: `lib/weekly-reply.js` — `cspFor`, still applied; `injectEditor`, no longer called by the weekly route
- Read: `lib/registry.js` — `writeSession`, `readSession`, `ensureLayout` for the fixtures
- Read: `tests/tmp.js` — the scratch-directory helper
- Test: `tests/station-root.test.js`
- Test: `tests/station-v2-serve.test.js`
- Test: `tests/station-weekly-route.test.js`
- Test: `tests/station-weekly-reply.test.js`
- Test: `tests/station-focus-route.test.js`
- Test: `tests/station-mobile-route.test.js`
- Test: `tests/station-serve.test.js`
- Test: `tests/station-post.test.js`

**Interfaces:**
- Consumes: `assets/station-v2/index.html`, `app.js`, `app.css` as W built them; `remote.deviceFor`, `remote.tokenOf` (`lib/remote.js`); `clearEntry` (already in `scripts/station.js`)
- Produces: the index's 共用介面 row 「JSON 端點與 `/`、`/m`」 — `POST /clear` with `Accept: application/json` → `200 {"ok":true}`, or `409 {"ok":false,"why":"<reason>"}`; `POST /clear-stale` with that header → `200 {"cleared":<n>,"refused":[]}`, or `409 {"cleared":<n>,"refused":["<id>: <reason>"]}`; without the header, the redirects as before. `GET /station/weekly/<until>.html` → `200 text/html`, the archived file without `weekly-nav` and without the reply editor (`replies.injectEditor` does not run on it), 404 when there is no report. `GET /` → `assets/station-v2/index.html` with `app.` references under `/station-v2/`. `GET /m` → the same file with `app.css` and `app.js` inlined. `GET /f/<id>/<tab>` → `303 /#/s/<id>/<tab>`. `SERVED` is `['vendor/jsqr.js', 'flows.json']`.

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. Write the failing test. Create `tests/station-root.test.js`:

In `tests/station-root.test.js`, the whole file:

```js
'use strict';
// station-react cutover (docs/03-decisions/2026-11-17-station-react-cutover.md; index 共用介面
// 「JSON 端點與 `/`、`/m`」): `/` is station v2 as `/v2` serves it, `/m` is v2 with its two assets
// inlined, the old page's files are 404, `/f/<id>/<tab>` opens the v2 session, and `/clear`,
// `/clear-stale` answer JSON to `Accept: application/json`. Fixture copied from tests/station-post.test.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const BUILT = path.join(__dirname, '..', 'assets', 'station-v2');
const DAY = 24 * 3600e3;
const LIVE = 'aaaaaaaa-9999-4999-8999-999999999991';
const OLD_A = 'bbbbbbbb-9999-4999-8999-999999999992';
const OLD_B = 'bbbbbbbb-9999-4999-8999-999999999993';
const FRESH = 'cccccccc-9999-4999-8999-999999999994';

// One live row, two thirty days old, and with `withFresh` a fourth five minutes old: stale on the
// page, too fresh for clearEntry without force.
function fixture(withFresh) {
    const base = tmp('fankeel-station-root-');
    const cfg = path.join(base, 'cfg');
    const r1 = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    registry.ensureLayout(r1);
    const now = Date.now();
    const at = (ms) => new Date(ms).toISOString();
    const row = (id, task, stage, ms) => registry.writeSession(r1, id, { task, stage, route: ['survey', stage], active: true,
        claims: [], started: at(ms), updated: at(ms), configDir: cfg });
    row(LIVE, 'live', 'build', now - DAY);
    row(OLD_A, 'old-a', 'design', now - 30 * DAY);
    row(OLD_B, 'old-b', 'design', now - 30 * DAY);
    if (withFresh) row(FRESH, 'fresh', 'design', now - 5 * 60e3);
    fs.writeFileSync(path.join(cfg, 'sessions', process.pid + '.json'), JSON.stringify({
        pid: process.pid, sessionId: LIVE, cwd: r1, startedAt: at(now), procStart: 0, version: '2.0.0',
        kind: 'interactive', entrypoint: 'cli', status: 'idle',
    }));
    // Seeded so the server never runs its once-only auto-scan of this machine's drives.
    fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
    fs.writeFileSync(path.join(cfg, 'fankeel', 'roots.json'), JSON.stringify({ [path.resolve(r1)]: at(now) }, null, 2) + '\n');
    return { cfg, r1 };
}

const request = (url, opts, body) => new Promise((resolve, reject) => {
    const req = http.request(url, Object.assign({ agent: false }, opts), (res) => {
        let text = '';
        res.setEncoding('utf8');
        res.on('data', (c) => { text += c; });
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, text }));
    });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
});

async function served(withFresh, fn) {
    const f = fixture(withFresh);
    const { serve } = require('../scripts/station.js');
    const s = await serve({ configDir: f.cfg, port: 0, idleMs: 60e3, open: false });
    try {
        const get = (p) => request(s.url + p, { method: 'GET' });
        const nonce = /"nonce":"([^"]+)"/.exec((await get('station/station-data.js')).text)[1];
        const post = (route, fields, json) => request(s.url + route, {
            method: 'POST',
            headers: Object.assign({ 'content-type': 'application/x-www-form-urlencoded' }, json ? { accept: 'application/json' } : {}),
        }, new URLSearchParams(Object.assign({ root: f.r1, nonce }, fields)).toString());
        await fn({ get, post, f });
    } finally {
        s.close();
    }
}
const v2 = (name) => fs.readFileSync(path.join(BUILT, name), 'utf8');

test('GET / answers assets/station-v2/index.html with its references under /station-v2/, as /v2 does @slow', () => served(false, async ({ get }) => {
    const home = await get('');
    assert.equal(home.status, 200);
    assert.match(home.headers['content-type'], /^text\/html/);
    assert.equal(home.text, v2('index.html').replace(/(src|href)="app\./g, '$1="/station-v2/app.'));
    assert.equal(home.text, (await get('v2')).text);
}));

test('the old page is gone: /station/sessions-page.js and the old shell\'s files answer 404 @slow', () => served(false, async ({ get }) => {
    for (const p of ['station/sessions-page.js', 'station/station.js', 'station/mobile.js', 'station/i18n.js', 'station/station.css', 'station/index.html']) {
        assert.equal((await get(p)).status, 404, p);
    }
    assert.equal((await get('station/vendor/jsqr.js')).status, 200, 'the QR decoder stays served');
}));

test('GET /m is v2 with app.css and app.js inlined and the manifest linked, fetching nothing under /station-v2/ @slow', () => served(false, async ({ get }) => {
    const m = await get('m');
    assert.equal(m.status, 200);
    assert.match(m.headers['content-type'], /^text\/html/);
    assert.ok(m.text.includes('<div id="root"></div>'));
    assert.doesNotMatch(m.text, /<script src=|<link rel="stylesheet"/);
    assert.ok(m.text.includes('<link rel="manifest" href="/m/manifest.webmanifest">'));
    assert.ok(m.text.includes(v2('app.css').slice(0, 200)));
    assert.ok(m.text.includes(v2('app.js').slice(0, 200).replace(/<\/script/gi, '<\\/script')));
    assert.ok(m.text.includes("navigator.serviceWorker.register('/sw.js')"));
}));

test('/sw.js caches /m, its manifest and its icon under a new cache name, nothing of the old page @slow', () => served(false, async ({ get }) => {
    const sw = await get('sw.js');
    assert.equal(sw.status, 200);
    assert.match(sw.headers['content-type'], /^text\/javascript/);
    assert.equal(sw.headers['service-worker-allowed'], '/');
    assert.match(sw.text, /var CACHE = 'fankeel-m-2';/);
    assert.match(sw.text, /var FILES = \['\/m', '\/m\/manifest\.webmanifest', '\/m\/icon\.svg'\];/);
    assert.doesNotMatch(sw.text, /\/station\//);
}));

test('/f/<id>/<tab> opens that tab of the v2 session page @slow', () => served(false, async ({ get }) => {
    for (const tab of ['plan', 'gate', 'dispatch']) {
        const r = await get('f/' + OLD_A + '/' + tab);
        assert.equal(r.status, 303, tab);
        assert.equal(r.headers.location, '/#/s/' + OLD_A + '/' + tab, tab);
    }
}));

test('POST /clear with Accept: application/json answers {"ok":true} or 409 {"ok":false,"why"}; a plain form still redirects @slow', () => served(true, async ({ post, f }) => {
    const ok = await post('clear', { id: OLD_A }, true);
    assert.equal(ok.status, 200);
    assert.match(ok.headers['content-type'], /^application\/json/);
    assert.deepEqual(JSON.parse(ok.text), { ok: true });
    assert.equal(registry.readSession(f.r1, OLD_A).active, false);
    const live = await post('clear', { id: LIVE }, true);
    assert.equal(live.status, 409);
    assert.deepEqual(JSON.parse(live.text), { ok: false, why: 'that session is running; nothing to clear' });
    const fresh = await post('clear', { id: FRESH }, true);
    assert.equal(fresh.status, 409);
    const body = JSON.parse(fresh.text);
    assert.equal(body.ok, false);
    assert.match(body.why, /^not cleared: fresh\b/);
    const form = await post('clear', { id: OLD_B }, false);
    assert.equal(form.status, 303);
    assert.equal(form.headers.location, '/');
}));

test('POST /clear-stale with Accept: application/json answers {"cleared":n,"refused":[]}, and 409 naming the refused rows @slow', async () => {
    await served(false, async ({ post }) => {
        const r = await post('clear-stale', {}, true);
        assert.equal(r.status, 200);
        assert.match(r.headers['content-type'], /^application\/json/);
        assert.deepEqual(JSON.parse(r.text), { cleared: 2, refused: [] });
    });
    await served(true, async ({ post }) => {
        const r = await post('clear-stale', {}, true);
        assert.equal(r.status, 409);
        const body = JSON.parse(r.text);
        assert.equal(body.cleared, 2);
        assert.equal(body.refused.length, 1);
        assert.match(body.refused[0], new RegExp('^' + FRESH + ': fresh'));
    });
});
```

2. Run it and watch it fail:

```
node --test tests/station-root.test.js
```

Every test fails: `/` is the old shell, `/m` is `mobile.shell()`, `/f/<id>/plan` is 200, and `/clear` answers 303.

3. Write the implementation in `scripts/station.js`.

In `scripts/station.js`, the require at :69 (`const view = require('../assets/station/station.js');`) is deleted. In its place, below the requires, add:

```js
// One TODO line, an entry's description or a TODO.md bullet, in the shape todo-check reads: the text,
// then the link it points at. `POST /todo` writes it. Moved here verbatim from the old page's
// assets/station/dispatch-table.js when that page went (docs/03-decisions/2026-11-17-station-react-cutover.md).
function todoEntry(text, link) {
    const l = String(link || '').trim();
    const label = l ? (l.split('#')[0].split('/').pop() || l) : '';
    return String(text || '').replace(/\s+/g, ' ').trim() + (l ? ' — [' + label + '](' + l + ')' : '');
}
```

In `scripts/station.js`, the `/todo` route at :1295 changes `view.todoEntry(form.get('text') || '', form.get('link') || '')` to:

```js
                : addTodo(path.join(dir, 'TODO.md'), todoEntry(form.get('text') || '', form.get('link') || ''));
```

In `scripts/station.js`, the comment at :74-78 and the `SERVED` line at :79 become:

```js
// The files `serve` still answers from ASSETS, by name, now that the old page is gone
// (docs/03-decisions/2026-11-17-station-react-cutover.md): the QR decoder the phone's scanner loads,
// and the flow diagrams scripts/flows.js generates (flows.json, todo-batch index 共用介面). A list, so
// nothing else under the plugin directory is reachable by url.
const SERVED = ['vendor/jsqr.js', 'flows.json'];
```

In `scripts/station.js`, directly below `const STATIC_V2 = …` at :86, add:

```js
// The v2 page as `/`, `/v2` and `/m` answer it. `v2Shell` points index.html's two relative references
// at /station-v2/. `v2Phone` inlines them instead: through the tailnet /m is open (lib/remote.js OPEN_GET)
// and /station-v2/* needs a paired device, yet a phone that has not paired still has to draw the pairing
// screen. A `</script` inside the bundle is escaped so it cannot close the inline tag early.
const v2File = (name) => fs.readFileSync(path.join(V2_ASSETS, name), 'utf8');
function v2Shell() {
    return v2File('index.html').replace(/(src|href)="app\./g, '$1="/station-v2/app.');
}
function v2Phone() {
    const css = v2File('app.css');
    const js = v2File('app.js').replace(/<\/script/gi, '<\\/script');
    return v2File('index.html')
        .replace('<link rel="stylesheet" href="app.css">', () => '<link rel="manifest" href="/m/manifest.webmanifest">\n'
            + '<link rel="icon" href="/m/icon.svg" type="image/svg+xml">\n<style>' + css + '</style>')
        .replace('<script src="app.js"></script>', () => '<script>' + js + '</script>\n'
            + '<script>if (\'serviceWorker\' in navigator) navigator.serviceWorker.register(\'/sw.js\');</script>');
}
const V2_MISSING = 'no such asset: station v2 is not built (npm --prefix station-ui run build)';

// The phone's service worker, served at /sw.js so its scope can be the whole origin
// (docs/90-agent/plans/2026-10-21-station-remote-design.md §4). It caches the shell only: /m, which
// carries its script and stylesheet inline, plus the manifest and the icon. It serves those network
// first and falls back to the cached copy. fankeel-m-2, because fankeel-m-1 held the old page's files.
const SW = `'use strict';
var CACHE = 'fankeel-m-2';
var FILES = ['/m', '/m/manifest.webmanifest', '/m/icon.svg'];

self.addEventListener('install', function (e) {
    e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
    e.waitUntil(caches.keys().then(function (keys) {
        return Promise.all(keys.filter(function (k) { return k !== CACHE && k.indexOf('fankeel-m-') === 0; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
    var req = e.request;
    if (req.method !== 'GET') return;
    var u = new URL(req.url);
    if (u.origin !== self.location.origin || FILES.indexOf(u.pathname) < 0) return;
    e.respondWith(fetch(req).then(function (res) {
        if (res.ok) {
            var copy = res.clone();
            caches.open(CACHE).then(function (c) { return c.put(u.pathname, copy); });
        }
        return res;
    }).catch(function () {
        return caches.match(u.pathname).then(function (hit) { return hit || Response.error(); });
    }));
});
`;
```

In `scripts/station.js`, inside `handler` directly below `const redirect = …` at :531, add:

```js
        // The v2 pages post with `Accept: application/json` and read the answer (index 共用介面
        // 「JSON 端點」); a plain form post keeps its redirect.
        const wantsJson = /application\/json/.test(String(req.headers.accept || ''));
        const json = (code, value) => send(code, 'application/json; charset=utf-8', JSON.stringify(value));
```

In `scripts/station.js`, the two blocks at :615-627 (`/` via `station.render()`) and :628-644 (`/v2` and `/station-v2/*`) become this one block:

```js
        // Station v2 at the root (docs/03-decisions/2026-11-17-station-react-cutover.md): `/` and `/v2` are
        // index.html with its two relative references pointed at /station-v2/, so the one file opens from
        // file:// and from here. /station-v2/ answers the three built files by name. Through the tailnet `/`
        // went to /m above unless a paired phone asked `?full=1`; `/v2` follows the same rule here, and the
        // assets need a device.
        if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/v2' || STATIC_V2.test(url.pathname))) {
            if (kind === 'tailnet' && url.pathname === '/v2'
                && !(url.searchParams.get('full') === '1' && remote.deviceFor(configDir, remote.tokenOf(req.headers.cookie), Date.now()))) return redirect('/m');
            const page = url.pathname === '/' || url.pathname === '/v2';
            let body;
            try {
                body = page ? v2Shell() : v2File(STATIC_V2.exec(url.pathname)[1]);
            } catch (e) {
                return fail(404, V2_MISSING);
            }
            return send(200, page ? TYPES['.html'] : TYPES[path.extname(url.pathname)], body, noStore);
        }
```

In `scripts/station.js`, the weekly report route's body at :727-739 (the comment through `return send(…)`) becomes:

```js
            // One archived report, exactly as it is on disk: the v2 週報 page draws the list, the neighbours
            // and the reply box around it in an iframe (index 共用介面 「JSON 端點與 `/`、`/m`」), so this
            // answer carries neither the weekly-nav bar nor the reply editor. The policy lets the report's
            // own inline script run, by hash.
            const weekly = require('../lib/weekly-store.js');
            const replies = require('../lib/weekly-reply.js');
            const file = weekly.htmlPath(configDir, wk[1]);
            if (!file) return fail(404, 'no weekly report ends on ' + wk[1]);
            const html = fs.readFileSync(file, 'utf8');
            return send(200, 'text/html; charset=utf-8', html, Object.assign({}, replies.cspFor(html), noStore));
```

In `scripts/station.js`, the focus page route at :810-819 (the comment and `focusPage` block, not the `focusData` block below it) becomes:

```js
        // The focus page went with the old station (docs/03-decisions/2026-11-17-station-react-cutover.md):
        // every `/f/<id>/<tab>` a hook or an old link printed opens that tab of the v2 session page.
        // `/station/focus/<id>.js` below still answers the one session's data.
        const focusPage = /^\/f\/([0-9A-Za-z-]+)\/([a-z]+)\/?$/.exec(url.pathname);
        if (req.method === 'GET' && focusPage) return redirect('/#/s/' + focusPage[1] + '/' + focusPage[2]);
```

In `scripts/station.js`, the `/m` and `/sw.js` routes at :1048-1069 become (the manifest and icon routes between them stay as they are):

```js
        // The phone station: /m is station v2 with its assets inlined (v2Phone above), and `App` draws
        // `Mobile` on this path. The manifest and the icon are built, not files; the service worker is SW
        // above, served from the root so its scope can be the whole origin.
        if (req.method === 'GET' && url.pathname === '/m') {
            let body;
            try {
                body = v2Phone();
            } catch (e) {
                return fail(404, V2_MISSING);
            }
            return send(200, 'text/html; charset=utf-8', body, noStore);
        }
```

In `scripts/station.js`, the `/sw.js` route becomes:

```js
        if (req.method === 'GET' && url.pathname === '/sw.js') {
            return send(200, 'text/javascript; charset=utf-8', SW, Object.assign({ 'service-worker-allowed': '/' }, noStore));
        }
```

In `scripts/station.js`, the `/clear` route at :1248-1255 (the two refusals and the redirect) becomes:

```js
            if (row.state === 'live') {
                const why = 'that session is running; nothing to clear';
                return wantsJson ? json(409, { ok: false, why }) : fail(409, why);
            }
            const out = clearEntry(reg.root, id, { force: form.get('force') === '1' });
            if (!out.ok && out.reason !== 'inactive') {
                const why = 'not cleared: ' + out.reason + (out.age ? ' (last seen ' + out.age + ' ago; tick force)' : '');
                return wantsJson ? json(409, { ok: false, why }) : fail(409, why);
            }
            return wantsJson ? json(200, { ok: true }) : redirect('/');
```

In `scripts/station.js`, the `/clear-stale` route, directly above `if (refused.length) {` at :1273, add:

```js
            if (wantsJson) return json(refused.length ? 409 : 200, { cleared, refused });
```

In `scripts/station.js`, the `ASSETS` comment at :74 now reads as the `SERVED` comment above. `ASSETS` itself stays for `STATIC`. No other line in the file names `view`, `station.render`, `station.focusShell`, `station.MODULES`, `mobile.shell`, `injectEditor` or `injectNav` after this task:

```
grep -nE "view\.|station\.render|focusShell|station\.MODULES|mobile\.shell|injectEditor|injectNav" scripts/station.js
```

That prints nothing.

4. Update the server tests this task changes.

In `tests/station-v2-serve.test.js`, line 4 of the header comment becomes `// /station-v2/ is reachable, and / answers what /v2 answers. Fixture and request() copied from`. The unreadable-build test's path list at :97 becomes `['', 'v2', 'm', 'station-v2/app.js']`. The test at :105-110 is replaced by:

```js
test('/ answers what /v2 answers, and /m is v2 too', () => served(async (get) => {
    const home = await get('');
    assert.equal(home.status, 200);
    assert.equal(home.text, (await get('v2')).text);
    const m = await get('m');
    assert.equal(m.status, 200);
    assert.ok(m.text.includes('<div id="root"></div>'));
}));
```

In `tests/station-weekly-route.test.js`, the header comment's lines :5-7 become:

```js
// /station/weekly/<until>.html answers one archived report exactly as it is on
// disk: no weekly-nav and no reply editor (station-react cutover). The v2 週報 page draws both.
```

In `tests/station-weekly-route.test.js`, the `navOf` and `hrefs` helpers at :55-60 are deleted. The test at :95-102 (newest and oldest neighbours) is deleted. The test at :78-93 is replaced by:

```js
test('a report is served as archived, with no weekly-nav and no reply editor: the v2 週報 page draws both around the iframe', () => served(async (s, f) => {
    const res = await get(s.url + 'station/weekly/2026-01-02.html');
    assert.equal(res.status, 200);
    assert.match(res.headers['content-type'], /text\/html/);
    assert.match(res.headers['content-security-policy'], /default-src 'none'/);
    assert.doesNotMatch(res.text, /weekly-nav/);
    assert.doesNotMatch(res.text, /wk-reply/);
    const disk = fs.readFileSync(ws.htmlPath(f.cfg, '2026-01-02'), 'utf8');
    assert.equal(disk, page('2026-01-02'));
    assert.equal(res.text, disk);
}));
```

In `tests/station-weekly-reply.test.js`, the header comment at :2-6 becomes:

```js
// The station's reply to a weekly report's question
// (docs/90-agent/plans/2026-10-30-weekly-facets-design.md §3): the v2 週報 page posts it, saved by POST
// into <configDir>/fankeel/weekly/<until>.json and redrawn into <until>.html. Since the station-react
// cutover /station/weekly/<until>.html answers the archived file as it is, with no editor in it.
```

In `tests/station-weekly-reply.test.js`, the `nonceOf` helper at :62 becomes:

```js
const nonceOf = async (s) => /"nonce":"([^"]+)"/.exec((await request(s.url + 'station/station-data.js')).text)[1];
```

In `tests/station-weekly-reply.test.js`, the nonce lines at :87 and :105 both become:

```js
    const nonce = await nonceOf(s);
```

In `tests/station-weekly-reply.test.js`, the test at :65-77 is replaced by these two:

```js
test('a served report with questions is the archived file: no editor, and a CSP that lets exactly its own script run', () => served(async (s, f) => {
    const res = await request(s.url + 'station/weekly/' + WITH + '.html');
    assert.equal(res.status, 200);
    assert.doesNotMatch(res.text, /wk-reply/, 'the v2 週報 page carries the reply box; the iframe must not draw a second one');
    assert.equal(res.text, files(f.cfg, WITH)[1]);
    const csp = res.headers['content-security-policy'];
    assert.match(csp, /^default-src 'none'; style-src 'unsafe-inline'; script-src /);
    const scripts = [...res.text.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
    assert.equal(scripts.length, 1, 'the report\'s own script only');
    assert.ok(csp.includes("'sha256-" + crypto.createHash('sha256').update(scripts[0], 'utf8').digest('base64') + "'"));
}));

// The station no longer calls it. lib/weekly-reply.js is another row's, so the function is removed in a
// follow-up; until then its shape is held here.
test('injectEditor still puts the editor right before </body>', () => {
    const out = reply.injectEditor(plain, { until: WITHOUT, nonce: 'n' });
    assert.match(out, /<div id="wk-reply" hidden data-until="2026-01-02" data-nonce="n"><\/div><script>[\s\S]*<\/script><\/body><\/html>$/);
});
```

In `tests/station-focus-route.test.js`, the header comment at :2-4 becomes `// /station/focus/<id>.js answers one session's data inside 200 ms with no gather() behind it, and /f/<id>/<tab> (the old focus page) opens the v2 session page.` Both tests at :43-86 are replaced by:

```js
test('the focus script answers inside 200 ms with that session alone', async () => {
    const f = fixture();
    const prev = process.cwd();
    process.chdir(f.root);
    const s = await serve({ configDir: f.cfg, roots: [f.root], port: 0, idleMs: 60e3, open: false });
    try {
        const idle = await control(s.url);
        const t0 = performance.now();
        const data = await get(s.url + 'station/focus/' + SID + '.js');
        const ms = performance.now() - t0;
        assert.equal(data.status, 200);
        assert.match(data.type, /^text\/javascript/);
        assert.ok(ms < ceilingFor(idle), 'took ' + Math.round(ms) + ' ms, ceiling ' + Math.round(ceilingFor(idle)) + ' (control ' + Math.round(idle) + ' ms)');
        const box = { window: {} };
        vm.runInNewContext(data.text, box);
        assert.equal(box.window.STATION.sessions[0].id, SID);
        assert.equal(box.window.STATION_DETAIL[SID].tasks[0].tasks.length, plantasks.parseTasks(fs.readFileSync(REAL, 'utf8')).length);
    } finally {
        s.close();
        process.chdir(prev);
    }
});

test('/f/<id>/<tab> opens the v2 session page on that tab; a session with no entry is 404 on its focus script', async () => {
    const f = fixture();
    const prev = process.cwd();
    process.chdir(f.root);
    const s = await serve({ configDir: f.cfg, roots: [f.root], port: 0, idleMs: 60e3, open: false });
    try {
        assert.equal((await get(s.url + 'station/focus/cdcdcdcd-8888-4888-8888-888888888888.js')).status, 404);
        for (const tab of ['plan', 'gate', 'dispatch']) {
            const r = await get(s.url + 'f/' + SID + '/' + tab);
            assert.equal(r.status, 303, tab);
            assert.equal(r.location, '/#/s/' + SID + '/' + tab, tab);
        }
    } finally {
        s.close();
        process.chdir(prev);
    }
});
```

In tests/station-mobile-route.test.js: at :112 and at :119, the old shell's script name in the includes() check becomes /station-v2/app.js. At :162, the comparison against the old worker file becomes a match on var CACHE = 'fankeel-m-2'. The tests at :197-203 and :205-218 (they load the old phone script) are deleted. Then `ASSETS`, `file`, and any of `GONE` and `pendingPath` that no remaining test uses are removed from the head. In `tests/station-mobile-route.test.js`, the test at :128-138 is replaced by:

```js
test('a paired phone link /?full=1 is the v2 page, its two files answer with the cookie, and its health poll gets an answer, not a redirect (station-58)', () => served(true, async (s) => {
    const p = Object.assign({ 'x-forwarded-for': '100.64.0.7', 'tailscale-user-login': 'me@example.com' }, phone(s.cfg));
    const page = await get(s.port, '/?full=1', p);
    assert.equal(page.status, 200);
    assert.ok(page.text.includes('<div id="root"></div>'), 'the v2 page, not /m');
    const files = [...page.text.matchAll(/(?:src|href)="\/(station-v2\/app\.(?:js|css))"/g)].map((m) => m[1]);
    assert.deepEqual(files.sort(), ['station-v2/app.css', 'station-v2/app.js']);
    for (const f of files) assert.equal((await get(s.port, '/' + f, p)).status, 200, f);
    const health = await get(s.port, '/station/health', p);
    assert.equal(health.status, 403, 'the page poll sees 403; the page treats it as the server being up');
}));
```

In `tests/station-mobile-route.test.js`, the test at :140-146 is replaced by:

```js
test('/m is station v2 with its assets inlined, open through the tailnet without a phone paired', () => served(true, async (s) => {
    const page = await get(s.port, '/m', TAILNET);
    assert.equal(page.status, 200);
    assert.match(page.headers['content-type'], /^text\/html/);
    assert.ok(page.text.includes('<div id="root"></div>'));
    assert.doesNotMatch(page.text, /<script src=/, 'an unpaired phone cannot fetch /station-v2/app.js (lib/remote.js: device)');
}));
```

In `tests/station-mobile-route.test.js`, the test at :165-177 is replaced by:

```js
test('the old phone page\'s files and the card\'s module are 404; STATIC is still a list', () => served(true, async (s) => {
    for (const name of ['mobile.js', 'mobile.css', 'remote-card.js', 'not-a-module.js']) {
        assert.equal((await get(s.port, '/station/' + name)).status, 404, name);
    }
}));
```

In `tests/station-serve.test.js`, lines :105-108 of `serve answers the shell and its three siblings` (the four asserts on the old stylesheet and script) become:

```js
        for (const p of ['station-v2/app.js', 'station-v2/app.css']) {
            const got = await request(s.url + p, { method: 'GET' });
            assert.equal(got.status, 200, p);
            assert.equal(got.headers['cache-control'], 'no-store', p);
        }
```

In `tests/station-serve.test.js`, the test at :115-135 is replaced by:

```js
test('GET / answers 404 naming the build when assets/station-v2/ cannot be read', async () => {
    const f = fixture();
    const { serve } = require('../scripts/station.js');
    // V2_ASSETS is a constant, so a missing build is stood in for by failing reads under it, as
    // tests/station-v2-serve.test.js does, without touching the real plugin directory.
    const built = path.join(__dirname, '..', 'assets', 'station-v2');
    const real = fs.readFileSync;
    fs.readFileSync = function (p, ...rest) {
        if (typeof p === 'string' && path.resolve(p).startsWith(built + path.sep)) throw Object.assign(new Error('ENOENT: ' + p), { code: 'ENOENT' });
        return real.call(this, p, ...rest);
    };
    let s = null;
    try {
        s = await serve({ configDir: f.cfg, port: 0, idleMs: 60e3, open: false });
        const res = await request(s.url, { method: 'GET' });
        assert.equal(res.status, 404);
        assert.match(res.headers['content-type'], /text\/plain/);
        assert.match(res.text, /station v2 is not built/);
    } finally {
        fs.readFileSync = real;
        if (s) s.close();
    }
});
```

In `tests/station-serve.test.js`, the comment at :249-253 and the test at :254-275 are replaced by:

```js
// The one check neither half had: a page that asks for a path the server never answers renders blank
// while both the page's test and the route's test stay green.
test('every asset the v2 page references answers from the server', async () => {
    const f = fixture();
    const { serve } = require('../scripts/station.js');
    const s = await serve({ configDir: f.cfg, port: 0, idleMs: 60e3, open: false });
    try {
        const page = await request(s.url, { method: 'GET' });
        const refs = [...page.text.matchAll(/(?:src|href)="\/([^"]+)"/g)].map((m) => m[1]);
        assert.ok(refs.length >= 2, 'the page names only ' + refs.length + ' local assets');
        for (const ref of refs) {
            const got = await request(s.url + ref, { method: 'GET' });
            assert.equal(got.status, 200, ref + ' answered ' + got.status);
        }
    } finally {
        s.close();
    }
});
```

In `tests/station-post.test.js`, the test at :274-294 asks for a file no longer served. It becomes:

```js
test('GET /station/flows.json answers 404 when the asset cannot be read', async (t) => {
    const f = fixture();
    const { s } = await served(f);
    try {
        // `scripts/station.js` reads STATIC files through the same cached `node:fs` this file required,
        // at request time, so failing that one read stands in for an unreadable assets directory.
        const realRead = fs.readFileSync;
        t.mock.method(fs, 'readFileSync', (p, ...rest) => {
            if (path.basename(String(p)) === 'flows.json') throw new Error('EACCES: permission denied');
            return realRead(p, ...rest);
        });
        const res = await request(s.url + 'station/flows.json', { method: 'GET' });
        assert.equal(res.status, 404);
        assert.match(res.headers['content-type'], /text\/plain/);
        assert.equal(res.text, 'no such asset\n');
    } finally {
        s.close();
    }
});
```

5. Run it and watch it pass:

```
node --test tests/station-root.test.js tests/station-v2-serve.test.js tests/station-weekly-route.test.js tests/station-weekly-reply.test.js tests/station-focus-route.test.js tests/station-mobile-route.test.js tests/station-serve.test.js tests/station-post.test.js tests/station-doc.test.js tests/station-flows-json.test.js tests/station-jsqr-served.test.js
```

`tests/station-doc.test.js`, `tests/station-flows-json.test.js` and `tests/station-jsqr-served.test.js` are not edited here. They have to stay green: the route list, `flows.json` in `STATIC`, `vendor/jsqr.js` in `STATIC`.

6. Commit: `git add tests/station-root.test.js` and the changed files. Message: `feat(station): / and /m serve v2, JSON clear, bare weekly report without nav or editor`.

## Task 2: write() emits station v2; the old shell's names go

**Files:**
- Modify: `lib/station.js:1395-1575` — `render()` reads v2's `index.html`. `FOCUS_NEEDS`, `FOCUS_TABS`, `focusShell`, `SHELL` and `MODULES` are deleted. `modulesOf()` names the v2 files. `EMITTED` and `write()`'s `emit` copy v2's three files. `ensureIgnored` adds `app.js` and `app.css`. `module.exports` drops `render`, `MODULES`, `focusShell` and `FOCUS_TABS`.
- Modify: `lib/mobile.js` — `shell()` is deleted (:376-393), along with its export at :408 and its mention in the header comment at :6-7
- Read: `lib/serve.js:61-76` — `diskFingerprint` joins `modulesOf()` names onto `assets/station/`. Unchanged.
- Read: `hooks/leave.js:164-166` — calls `station.write()` unchanged and needs no edit
- Read: `hooks/inject.js:169` — calls `station.write()` unchanged and needs no edit
- Read: `scripts/task.js:175` — calls `station.write()` unchanged and needs no edit
- Read: `lib/registry.js` — `ensureIgnored`
- Read: `tests/tmp.js` — the scratch-directory helper
- Test: `tests/station.test.js`
- Test: `tests/serve-fingerprint.test.js`
- Test: `tests/station-stale.test.js`
- Test: `tests/station-v2-stale.test.js`
- Test: `tests/station-focus.test.js`
- Test: `tests/mobile-data.test.js`
- Test: `tests/mobile-model.test.js`
- Test: `tests/mobile-diagrams.test.js`
- Delete: `tests/station-module-lists.test.js` — holds the three `MODULES` lists to one another, and none is left
- Delete: `tests/station-modules.test.js` — the old shell's module loading through `MODULES` and `focusShell`
- Delete: `tests/station-focus-shell-load.test.js` — runs `focusShell` without `require`, and `focusShell` is gone

**Interfaces:**
- Consumes: Task 1's `scripts/station.js`, which no longer reads `station.render`, `station.MODULES`, `station.focusShell` or `mobile.shell`
- Produces: `station.EMITTED` = `['index.html', 'app.js', 'app.css', 'station/station-data.js', 'station/flows.json', 'station/detail']`; `station.modulesOf(_ignored) → ['../station-v2/index.html', '../station-v2/app.js', '../station-v2/app.css']`; `station.write(opts)`, whose signature and return value are unchanged. `hooks/leave.js`, `hooks/inject.js` and `scripts/task.js` keep calling it as they do. Each write now leaves v2's page plus `station/station-data.js`, `station/flows.json` and `station/detail/` in `<configDir>/fankeel/` and in the registry's `.fankeel/`.

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. Write the failing tests.

In `tests/serve-fingerprint.test.js`, the whole file:

```js
'use strict';
// station-55, station-97 after the station-react cutover: diskFingerprint watches station v2's three
// built files (lib/station.js modulesOf, names under assets/station/), lib/station.js and the version.
// Edits go to a copy, never to this checkout.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { diskFingerprint } = require('../lib/serve.js');
const station = require('../lib/station.js');
const tmp = require('./tmp.js');

const PLUGIN = path.join(__dirname, '..');
const V2 = ['index.html', 'app.js', 'app.css'];

function copy() {
    const dir = tmp('fankeel-fingerprint-');
    fs.cpSync(path.join(PLUGIN, 'assets', 'station-v2'), path.join(dir, 'assets', 'station-v2'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'lib'));
    fs.copyFileSync(path.join(PLUGIN, 'lib', 'station.js'), path.join(dir, 'lib', 'station.js'));
    fs.copyFileSync(path.join(PLUGIN, 'package.json'), path.join(dir, 'package.json'));
    return dir;
}

test('modulesOf names the three v2 files under assets/station/, whatever it is handed', () => {
    const want = V2.map((n) => '../station-v2/' + n);
    assert.deepEqual(station.modulesOf(''), want);
    assert.deepEqual(station.modulesOf('<script src="station/x.js"></script>'), want);
});

test('an edit to any of v2\'s built files moves the fingerprint', () => {
    const dir = copy();
    for (const name of V2) {
        const before = diskFingerprint(dir);
        fs.appendFileSync(path.join(dir, 'assets', 'station-v2', name), '\n/* edited */\n');
        assert.notEqual(diskFingerprint(dir), before, name);
    }
});

test('lib/station.js and the package version still move it', () => {
    const dir = copy();
    let before = diskFingerprint(dir);
    fs.appendFileSync(path.join(dir, 'lib', 'station.js'), '\n// edited\n');
    assert.notEqual(diskFingerprint(dir), before, 'lib/station.js');
    before = diskFingerprint(dir);
    const pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
    fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify(Object.assign(pkg, { version: '99.0.0' })));
    assert.notEqual(diskFingerprint(dir), before, 'package.json version');
});
```

In `tests/station.test.js`, in `write returns the counts and both paths…` at :293, both name lists at :302 and :307 become `['index.html', 'app.js', 'app.css', 'station/']`. The test at :581-586 is replaced by:

```js
test('the page write() leaves is station v2 as built, its two files beside it', () => {
    const f = fixture();
    station.write({ configDir: f.cfg, root: f.r1 });
    const built = (n) => fs.readFileSync(path.join(__dirname, '..', 'assets', 'station-v2', n), 'utf8');
    for (const n of ['index.html', 'app.js', 'app.css']) {
        assert.equal(fs.readFileSync(path.join(f.cfg, 'fankeel', n), 'utf8'), built(n), n);
        assert.equal(fs.readFileSync(path.join(f.r1, '.fankeel', n), 'utf8'), built(n), n + ' in the registry copy');
    }
});
```

In `tests/station.test.js`, in `a second write with the same model rewrites only station/station-data.js` at :618, the `copied` line becomes:

```js
    const copied = ['index.html', 'app.js', 'app.css', 'station/flows.json'];
```

In `tests/station.test.js`, the comment at :655-658, `INDEX` at :659, `writtenSrc` at :661-673 and the test at :675-682 are deleted, because the old shell's inline data-tag writer is gone. The `vm` require is deleted if nothing else in the file uses it.

In `tests/station-v2-stale.test.js`, the `station` require at :13 is deleted. Line :65 becomes:

```js
        fs.appendFileSync(path.join(plugin, 'assets', 'station-v2', 'app.css'), '\n/* station-97 */\n');
```

In `tests/station-stale.test.js`, the `station` require at :13 and `TAG` at :17 are deleted. The header comment's first line becomes `// station-55: a station whose code or v2 build changed on disk after it`. The test at :51-96 is replaced by:

```js
test('a page load after v2 was rebuilt is answered by a fresh station on the same port', async () => {
    const plugin = copyPlugin();
    const cfg = tmp('fankeel-stale-cfg-');
    const env = Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg });
    const first = spawn(process.execPath, [path.join(plugin, 'scripts', 'station.js'), 'serve', '--port', '0', '--idle', '2'],
        { cwd: cfg, env, stdio: 'ignore', windowsHide: true });
    const pids = [first.pid];
    const built = path.join(plugin, 'assets', 'station-v2');
    try {
        const one = await recordFrom(cfg, null, 10000);
        assert.ok(one, 'no serve.json ten seconds after serve started');
        pids.push(one.pid);
        const unchanged = await get(one.url);
        assert.equal(unchanged.status, 200);
        assert.doesNotMatch(unchanged.body, /data-fankeel-restart/, 'a station nobody changed restarted');

        fs.appendFileSync(path.join(built, 'app.css'), '\n/* station-55 */\n');
        const asked = await get(one.url);
        assert.equal(asked.status, 200);
        assert.match(asked.body, /data-fankeel-restart/, 'the old station served the page as if nothing had changed');
        const two = await recordFrom(cfg, one.pid, 15000);
        assert.ok(two, 'no fresh station took over');
        pids.push(two.pid);
        assert.equal(two.port, one.port, 'the fresh station is on another port');
        const health = JSON.parse((await get(two.url + 'station/health')).body);
        assert.equal(health.fingerprint, serve.diskFingerprint(plugin));
        assert.doesNotMatch((await get(two.url)).body, /data-fankeel-restart/);

        // The script changing is the same restart, and the fresh station serves the new bytes.
        fs.appendFileSync(path.join(built, 'app.js'), '\n// station-55\n');
        assert.match((await get(two.url)).body, /data-fankeel-restart/);
        const three = await recordFrom(cfg, two.pid, 15000);
        assert.ok(three, 'no fresh station after app.js changed');
        pids.push(three.pid);
        const js = await get(three.url + 'station-v2/app.js');
        assert.equal(js.status, 200);
        assert.match(js.body, /\/\/ station-55\n$/);
    } finally {
        for (const pid of pids) {
            try { process.kill(pid); } catch (e) { /* already gone */ }
        }
    }
});
```

In `tests/station-focus.test.js`, the test at :83-94 (`focusShell loads the focus script…`) is deleted. The header comment's mention of `focusShell` at :5 becomes `` `serializeFocus` is what /station/focus/<id>.js answers.``.

In `tests/mobile-data.test.js`, the test at :64-70 is replaced by:

```js
test('the manifest takes the dark ground for its theme and the light ground for its background', () => {
    const man = JSON.parse(mobile.manifest());
    assert.equal(man.theme_color, '#10151d');
    assert.equal(man.background_color, '#f2f4f3');
});
```

In `tests/mobile-model.test.js`, the test at :118-130 (`the /m shell: …`) is deleted. In `tests/mobile-diagrams.test.js`, the test at :58-63 (`the /m shell loads diagram.css…`) is deleted.

2. Run them and watch them fail:

```
node --test tests/serve-fingerprint.test.js tests/station.test.js
```

`modulesOf('')` still returns the six old names, and `write()` still copies the old shell's script.

3. Write the implementation in `lib/station.js` and `lib/mobile.js`.

In `lib/station.js`, the comment at :1398-1402, `FOCUS_NEEDS` at :1403, `FOCUS_TABS` at :1405-1406, `focusShell` at :1408-1433 and `render` at :1435-1440 are replaced by:

```js
// The page write() leaves for file:// (docs/03-decisions/2026-11-17-station-react-cutover.md): station v2's
// three built files as `npm --prefix station-ui run build` left them under assets/station-v2/. index.html
// names the other two by relative path, so the copy opens beside them. The focus shell went with the old
// page: scripts/station.js answers /f/<id>/<tab> with a redirect to the v2 session page.
const V2 = path.join(__dirname, '..', 'assets', 'station-v2');
const PAGE = ['index.html', 'app.js', 'app.css'];
function render() {
    return fs.readFileSync(path.join(V2, 'index.html'), 'utf8');
}
```

In `lib/station.js`, the comment at :1464-1469, `modulesOf` at :1470-1476, `SHELL` at :1477, `MODULES` at :1478 and `EMITTED` at :1479 are replaced by:

```js
// What a served page is made of, as names under assets/station/. lib/serve.js `diskFingerprint` joins each
// onto that directory and stamps it, so a station started before a v2 rebuild restarts on the next page
// load (station-55, station-97). The argument was the old shell's text and is ignored.
function modulesOf() {
    return PAGE.map((n) => '../station-v2/' + n);
}
const EMITTED = [...PAGE, 'station/station-data.js', 'station/flows.json', 'station/detail'];
```

In `lib/station.js`, inside `write()`, the comment at :1507-1509 and the opening of `emit` through its copy loop at :1510-1526 become:

```js
    // The four copied files are compared before they are written, so a prompt that changed nothing
    // rewrites the data and nothing else. `hooks/inject.js` calls this on every prompt.
    const emit = (into) => {
        fs.mkdirSync(path.join(into, 'station'), { recursive: true });
        const same = (file, text) => {
            try {
                return fs.readFileSync(file, 'utf8') === text;
            } catch (e) {
                return false;
            }
        };
        for (const [name, text] of [
            ['index.html', html],
            ['app.js', fs.readFileSync(path.join(V2, 'app.js'), 'utf8')],
            ['app.css', fs.readFileSync(path.join(V2, 'app.css'), 'utf8')],
            ['station/flows.json', flowsText()],
        ]) {
```

In `lib/station.js`, the `ensureIgnored` call at :1552 becomes:

```js
            registry.ensureIgnored(root, ['index.html', 'app.js', 'app.css', 'station/']);
```

In `lib/station.js`, `module.exports` at :1575 becomes:

```js
module.exports = { discover, gather, serialize, accountQuota, serializeDetail, write, flowsText, scanRoots, readRoots, rootsPath, boardPath, rememberRoots, EMITTED, modulesOf, hiddenPkeys, pkeyOf, unregisteredOf, parseMapCard, DETAIL_BUDGET_MS, focusOf, serializeFocus, todoOf, tuneOf, awayFieldsOf };
```

In `lib/mobile.js`, `shell()` and its comment at :376-393 are deleted. The header comment at :6-8 now ends `…and the /m manifest and icon. Pure: the server passes the model, the clock, this`. The export at :408 becomes:

```js
module.exports = { mobileModel, phoneModel, diagramsOf, contextOf, limitsOf, manifest, icon, unregOf, rcLive, unregModel };
```

The hooks need no change. `hooks/leave.js:165` and `hooks/inject.js:169` call `station.write()` with the same options and still catch whatever it throws. A plugin whose `assets/station-v2/` is missing throws from `render()`, and the hook swallows it, as it did before for a missing `assets/station/index.html`.

4. Run them and watch them pass:

```
node --test tests/serve-fingerprint.test.js tests/station.test.js tests/station-stale.test.js tests/station-v2-stale.test.js tests/station-focus.test.js tests/mobile-data.test.js tests/mobile-model.test.js tests/mobile-diagrams.test.js tests/station-flows-json.test.js tests/station-root.test.js
```

`tests/station-flows-json.test.js` is unchanged and stays green, because `EMITTED` still lists `station/flows.json`.

5. Commit with `git rm tests/station-module-lists.test.js tests/station-modules.test.js tests/station-focus-shell-load.test.js` and the changed files. Message: `feat(station): write() emits station v2; MODULES, focusShell and mobile.shell go`.

## Task 3: The old page leaves the tree; the decision is written

**Files:**
- Modify: `docs/03-decisions/*` — one new page, `docs/03-decisions/2026-11-17-station-react-cutover.md`; no existing decision page is edited
- Modify: `docs/02-architecture/layout.md` — the `assets/` row at :108
- Modify: `docs/README.md` — the new decision page's row in the decisions table (below :350) and in the decisions list (below :818); the 11-12 list entry at :794 names what replaced it
- Read: `docs/03-decisions/2026-11-12-station-react-v2.md` — the clause superseded
- Read: `docs/03-decisions/2026-10-12-fankeel-panel.md` — the Band clause superseded
- Read: `docs/03-decisions/2026-10-15-pane-svg.md` — the Band clauses superseded (:14-17)
- Read: `scripts/judge.js` — reads `assets/station/station.css`, so the file stays
- Read: `scripts/weekly.js` — requires `assets/station/quota-share.js`, so the file stays
- Read: `scripts/flows.js` — writes `assets/station/flows.json`, so the file stays
- Read: `scripts/docs-check.js` — run once after the deletions
- Test: `tests/plantasks-lint-cap.test.js`
- Test: `tests/station-doc.test.js`
- Test: `tests/account-record.test.js`
- Test: `tests/css-dead.test.js`
- Test: `tests/erd-neighbours.test.js`
- Test: `tests/gate-redline.test.js`
- Test: `tests/render-json-cells.test.js`
- Test: `tests/pane-state.test.js`
- Test: `tests/archive-cited.test.js`
- Test: `tests/station-answer.test.js`
- Test: `tests/station-todo.test.js`
- Delete: `assets/station/board-edit.css`
- Delete: `assets/station/board-edit.js`
- Delete: `assets/station/chart.js`
- Delete: `assets/station/dash.js`
- Delete: `assets/station/days-page.css`
- Delete: `assets/station/days-page.js`
- Delete: `assets/station/detail-html.js`
- Delete: `assets/station/diagram.css`
- Delete: `assets/station/diagram.js`
- Delete: `assets/station/dispatch-table.js`
- Delete: `assets/station/docs-page.css`
- Delete: `assets/station/docs-page.js`
- Delete: `assets/station/float.js`
- Delete: `assets/station/fmt.js`
- Delete: `assets/station/focus-page.js`
- Delete: `assets/station/gate-frame.css`
- Delete: `assets/station/gate-frame.js`
- Delete: `assets/station/gate-tab.js`
- Delete: `assets/station/i18n.js`
- Delete: `assets/station/index.html`
- Delete: `assets/station/list-page.js`
- Delete: `assets/station/list-state.js`
- Delete: `assets/station/live-page.css`
- Delete: `assets/station/live-page.js`
- Delete: `assets/station/mobile.css`
- Delete: `assets/station/mobile.js`
- Delete: `assets/station/nav.js`
- Delete: `assets/station/project-page.css`
- Delete: `assets/station/project-page.js`
- Delete: `assets/station/projects-page.css`
- Delete: `assets/station/projects-page.js`
- Delete: `assets/station/remote-card.js`
- Delete: `assets/station/search.js`
- Delete: `assets/station/session-body.js`
- Delete: `assets/station/session-dispatch.css`
- Delete: `assets/station/session-dispatch.js`
- Delete: `assets/station/session-page.css`
- Delete: `assets/station/session-page.js`
- Delete: `assets/station/session-talk.css`
- Delete: `assets/station/session-talk.js`
- Delete: `assets/station/sessions-page.css`
- Delete: `assets/station/sessions-page.js`
- Delete: `assets/station/settings-detail.css`
- Delete: `assets/station/settings-detail.js`
- Delete: `assets/station/settings-page.css`
- Delete: `assets/station/settings-page.js`
- Delete: `assets/station/settings-steps.css`
- Delete: `assets/station/settings-steps.js`
- Delete: `assets/station/spend-kinds.js`
- Delete: `assets/station/spend-panel.js`
- Delete: `assets/station/spend-range.js`
- Delete: `assets/station/spend-talk.js`
- Delete: `assets/station/station.js`
- Delete: `assets/station/sw.js`
- Delete: `assets/station/talk-acts.js`
- Delete: `assets/station/tip.css`
- Delete: `assets/station/tip.js`
- Delete: `assets/station/weekly-page.css`
- Delete: `assets/station/weekly-page.js`
- Delete: `tests/board-edit-client.test.js`
- Delete: `tests/board-edit-drill.test.js`
- Delete: `tests/board-edit-legend.test.js`
- Delete: `tests/board-edit-loop.test.js`
- Delete: `tests/diagram-drill.test.js`
- Delete: `tests/focus-board.test.js`
- Delete: `tests/gate-frame-css.test.js`
- Delete: `tests/gate-frame-phone-css.test.js`
- Delete: `tests/gate-frame-phone.test.js`
- Delete: `tests/gate-frame-stem.test.js`
- Delete: `tests/gate-frame-steps.test.js`
- Delete: `tests/ime-guard.test.js`
- Delete: `tests/mobile-away.test.js`
- Delete: `tests/mobile-cta-context.test.js`
- Delete: `tests/mobile-dom.js`
- Delete: `tests/mobile-spacing.test.js`
- Delete: `tests/notify-gone-settings.test.js`
- Delete: `tests/removed-tour-page.test.js`
- Delete: `tests/session-card-tab.test.js`
- Delete: `tests/station-account-absent.test.js`
- Delete: `tests/station-bell-header.test.js`
- Delete: `tests/station-board-link.test.js`
- Delete: `tests/station-boards-card.test.js`
- Delete: `tests/station-cards.test.js`
- Delete: `tests/station-claims-keep.test.js`
- Delete: `tests/station-contrast-faint.test.js`
- Delete: `tests/station-contrast-toggle.test.js`
- Delete: `tests/station-css-floor.test.js`
- Delete: `tests/station-days-module.test.js`
- Delete: `tests/station-days-scroll.test.js`
- Delete: `tests/station-days-tabs.test.js`
- Delete: `tests/station-dead-dash.test.js`
- Delete: `tests/station-dead-wizard.test.js`
- Delete: `tests/station-diagram-full.test.js`
- Delete: `tests/station-diagram-room.test.js`
- Delete: `tests/station-diagram.test.js`
- Delete: `tests/station-dispatch-peak.test.js`
- Delete: `tests/station-dispatch-redesign.test.js`
- Delete: `tests/station-dispatch-view.test.js`
- Delete: `tests/station-docs-page.test.js`
- Delete: `tests/station-effort.test.js`
- Delete: `tests/station-english-copy.test.js`
- Delete: `tests/station-estimated.test.js`
- Delete: `tests/station-float-box.test.js`
- Delete: `tests/station-float-drag.test.js`
- Delete: `tests/station-float-free.test.js`
- Delete: `tests/station-float-gone.test.js`
- Delete: `tests/station-float-read.test.js`
- Delete: `tests/station-float-scroll.test.js`
- Delete: `tests/station-float.test.js`
- Delete: `tests/station-focus-doc.test.js`
- Delete: `tests/station-focus-module.test.js`
- Delete: `tests/station-focus-page.test.js`
- Delete: `tests/station-focus-repaint.test.js`
- Delete: `tests/station-focus-ring-mobile.test.js`
- Delete: `tests/station-footer-version.test.js`
- Delete: `tests/station-gate-decisions.test.js`
- Delete: `tests/station-gate-donow.test.js`
- Delete: `tests/station-gate-frame-one.test.js`
- Delete: `tests/station-gate-frame.test.js`
- Delete: `tests/station-gate-free.test.js`
- Delete: `tests/station-gate-layout.test.js`
- Delete: `tests/station-gate-mark.test.js`
- Delete: `tests/station-gate-pick-style.test.js`
- Delete: `tests/station-gate-route.test.js`
- Delete: `tests/station-gate-send-render.test.js`
- Delete: `tests/station-gate-send.test.js`
- Delete: `tests/station-gate-tab.test.js`
- Delete: `tests/station-gate-talk.test.js`
- Delete: `tests/station-hdl-a.test.js`
- Delete: `tests/station-hdl-b.test.js`
- Delete: `tests/station-hdl-c.test.js`
- Delete: `tests/station-hdl-d.test.js`
- Delete: `tests/station-hdl-e.test.js`
- Delete: `tests/station-hdl-f.test.js`
- Delete: `tests/station-hdl-g.test.js`
- Delete: `tests/station-hdl-h.test.js`
- Delete: `tests/station-hdl-i.test.js`
- Delete: `tests/station-hdl-j.test.js`
- Delete: `tests/station-hdl-k.test.js`
- Delete: `tests/station-header.test.js`
- Delete: `tests/station-hide.test.js`
- Delete: `tests/station-home.test.js`
- Delete: `tests/station-i18n.test.js`
- Delete: `tests/station-intercepts-page.test.js`
- Delete: `tests/station-intercepts.test.js`
- Delete: `tests/station-keel-live.test.js`
- Delete: `tests/station-keel.test.js`
- Delete: `tests/station-kind-notes.test.js`
- Delete: `tests/station-kinds.test.js`
- Delete: `tests/station-kit.test.js`
- Delete: `tests/station-lang-menu.test.js`
- Delete: `tests/station-list-state.test.js`
- Delete: `tests/station-live-accounts.test.js`
- Delete: `tests/station-live-clear.test.js`
- Delete: `tests/station-live-fit.test.js`
- Delete: `tests/station-live-gone.test.js`
- Delete: `tests/station-live-redesign.test.js`
- Delete: `tests/station-live-subs.test.js`
- Delete: `tests/station-live-unregistered.test.js`
- Delete: `tests/station-live.test.js`
- Delete: `tests/station-mast.test.js`
- Delete: `tests/station-memo-static.test.js`
- Delete: `tests/station-mobile-account-ui.test.js`
- Delete: `tests/station-mobile-cards.test.js`
- Delete: `tests/station-mobile-compact-flow.test.js`
- Delete: `tests/station-mobile-compact-lists.test.js`
- Delete: `tests/station-mobile-diagram-marks.test.js`
- Delete: `tests/station-mobile-diagram.test.js`
- Delete: `tests/station-mobile-fallback-scan.test.js`
- Delete: `tests/station-mobile-gate-detail.test.js`
- Delete: `tests/station-mobile-gate-page.test.js`
- Delete: `tests/station-mobile-gate-plain.test.js`
- Delete: `tests/station-mobile-harness-turns.test.js`
- Delete: `tests/station-mobile-labels.test.js`
- Delete: `tests/station-mobile-machines.test.js`
- Delete: `tests/station-mobile-others.test.js`
- Delete: `tests/station-mobile-page.test.js`
- Delete: `tests/station-mobile-peer-links.test.js`
- Delete: `tests/station-mobile-peer-read.test.js`
- Delete: `tests/station-mobile-photos.test.js`
- Delete: `tests/station-mobile-polish.test.js`
- Delete: `tests/station-mobile-refresh.test.js`
- Delete: `tests/station-mobile-resize.test.js`
- Delete: `tests/station-mobile-rows.test.js`
- Delete: `tests/station-mobile-say-clear.test.js`
- Delete: `tests/station-mobile-send-disabled.test.js`
- Delete: `tests/station-mobile-sheet-fit.test.js`
- Delete: `tests/station-mobile-shell.test.js`
- Delete: `tests/station-mobile-shots-css.test.js`
- Delete: `tests/station-mobile-shots.test.js`
- Delete: `tests/station-mobile-skeleton.test.js`
- Delete: `tests/station-mobile-sources-list.test.js`
- Delete: `tests/station-mobile-touch.test.js`
- Delete: `tests/station-mobile-unreg.test.js`
- Delete: `tests/station-mod-chart.test.js`
- Delete: `tests/station-mod-dash.test.js`
- Delete: `tests/station-mod-detail-html.test.js`
- Delete: `tests/station-mod-dispatch-table.test.js`
- Delete: `tests/station-mod-float-live.test.js`
- Delete: `tests/station-mod-float.test.js`
- Delete: `tests/station-mod-fmt.test.js`
- Delete: `tests/station-mod-gate-tab.test.js`
- Delete: `tests/station-mod-list-page.test.js`
- Delete: `tests/station-mod-nav.test.js`
- Delete: `tests/station-mod-search.test.js`
- Delete: `tests/station-mod-session-body.test.js`
- Delete: `tests/station-module.js`
- Delete: `tests/station-moved.js`
- Delete: `tests/station-nav.test.js`
- Delete: `tests/station-pages.test.js`
- Delete: `tests/station-panel.test.js`
- Delete: `tests/station-pg-stale-error.test.js`
- Delete: `tests/station-plan-route.test.js`
- Delete: `tests/station-plan-tab.test.js`
- Delete: `tests/station-poll.test.js`
- Delete: `tests/station-probe.js`
- Delete: `tests/station-probe.test.js`
- Delete: `tests/station-project-redesign.test.js`
- Delete: `tests/station-projects-redesign.test.js`
- Delete: `tests/station-quota-chart.test.js`
- Delete: `tests/station-quota-tab.test.js`
- Delete: `tests/station-range-panel.test.js`
- Delete: `tests/station-range.test.js`
- Delete: `tests/station-record.test.js`
- Delete: `tests/station-redesign-routes.test.js`
- Delete: `tests/station-reflow-305.test.js`
- Delete: `tests/station-remote-card.test.js`
- Delete: `tests/station-remote-mount.test.js`
- Delete: `tests/station-repaint.test.js`
- Delete: `tests/station-routes-docs-settings.test.js`
- Delete: `tests/station-routes-only.test.js`
- Delete: `tests/station-seen.test.js`
- Delete: `tests/station-session-redesign.test.js`
- Delete: `tests/station-sessions-redesign.test.js`
- Delete: `tests/station-settings-agents-narrow.test.js`
- Delete: `tests/station-settings-detail-fit.test.js`
- Delete: `tests/station-settings-detail.test.js`
- Delete: `tests/station-settings-narrow.test.js`
- Delete: `tests/station-settings-quick.test.js`
- Delete: `tests/station-settings-scope.test.js`
- Delete: `tests/station-settings-steps.test.js`
- Delete: `tests/station-shell-size.test.js`
- Delete: `tests/station-shell.test.js`
- Delete: `tests/station-shells-fit.test.js`
- Delete: `tests/station-shells-fold.test.js`
- Delete: `tests/station-shells.test.js`
- Delete: `tests/station-skel.test.js`
- Delete: `tests/station-skeleton-body.test.js`
- Delete: `tests/station-skeleton-stalk.test.js`
- Delete: `tests/station-spend-page.test.js`
- Delete: `tests/station-spend-route.test.js`
- Delete: `tests/station-src.js`
- Delete: `tests/station-talk-acts-wire.test.js`
- Delete: `tests/station-talk-acts.test.js`
- Delete: `tests/station-talk-oldlist-act.test.js`
- Delete: `tests/station-talk-page.test.js`
- Delete: `tests/station-talk-redesign.test.js`
- Delete: `tests/station-talk-spend.test.js`
- Delete: `tests/station-talk-view.test.js`
- Delete: `tests/station-task-card.test.js`
- Delete: `tests/station-tip.test.js`
- Delete: `tests/station-today-intercepts.test.js`
- Delete: `tests/station-todo-cap-copy.test.js`
- Delete: `tests/station-todo-gap.test.js`
- Delete: `tests/station-todo-modal.test.js`
- Delete: `tests/station-todo-panel.test.js`
- Delete: `tests/station-token-usd.test.js`
- Delete: `tests/station-tune.test.js`
- Delete: `tests/station-turn-cost.test.js`
- Delete: `tests/station-unreadable-copy.test.js`
- Delete: `tests/station-view.test.js`
- Delete: `tests/station-waiting-desktop.test.js`
- Delete: `tests/station-waiting-mobile.test.js`
- Delete: `tests/station-weekly-mount.test.js`
- Delete: `tests/station-weekly-page.test.js`
- Delete: `tests/station-weekly-tap.test.js`

What stays under `assets/station/`, and why: `station.css` (`scripts/judge.js:23` reads it, and `tests/station-css-dead.test.js`, `station-breathe`, `station-eyebrow`, `station-header-css`, `station-kind-colours`, `station-resize-css`, `weekly-facets`, `weekly-render` and `judge-page` read it); `quota-share.js` (`lib/station.js:1136` and `scripts/weekly.js:23` require it); `flows.json` (`scripts/flows.js:75` writes it, `/station/flows.json` serves it); and `vendor/` (`jsqr.js`, served for the phone's scanner, with `JSQR-LICENSE`, `pele.js` and `PELE-LICENSE`, the vendored pair `tests/station-jsqr-served.test.js` and the licence checks read). `assets/station/*` is the Files-table row this task covers through those `Delete:` lines. How each Delete list was drawn: a test file is deleted when it loads a deleted `assets/station/` file (by `require`, `readFileSync` or `vm`) or one of the five helpers that do (`tests/station-src.js`, `station-module.js`, `station-probe.js`, `station-moved.js`, `mobile-dom.js`). The exceptions are the eleven `Test:` files above, whose subject is a lib, a script or a route that survives.

**Interfaces:**
- Consumes: Task 1's `scripts/station.js` and Task 2's `lib/station.js` and `lib/mobile.js`, neither of which reads a deleted file. After them, `grep -rnE "assets/station/(?!station\.css|quota-share|flows\.json|vendor)" lib scripts hooks` names comments only.
- Produces: none

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. Delete first, then watch the edited tests fail.

```
git rm assets/station/board-edit.css assets/station/board-edit.js   # … every assets/station/ and tests/ path on this task's Delete: lines, one git rm
node --test tests/plantasks-lint-cap.test.js tests/station-doc.test.js tests/pane-state.test.js tests/archive-cited.test.js
```

`plantasks-lint-cap` throws at load because `assets/station/station.js` is gone. `station-doc` fails reading it. `pane-state` and `archive-cited` throw at load, because the station-module helper is gone.

2. Write the test edits.

In `tests/plantasks-lint-cap.test.js`, the comment and the two constants at :25-29 become:

```js
// The count `readSize` makes, taken from disk. scripts/station.js is the file over READ_CAP since the old
// assets/station/station.js went (station-react cutover). Its next edit must not turn this red, and a
// split that takes it below READ_CAP must, because the test would then be measuring nothing.
const STATION = path.join(ROOT, 'scripts', 'station.js');
const STATION_LINES = fs.readFileSync(STATION, 'utf8').replace(/\r?\n$/, '').split(/\r?\n/).length;
```

In the same file, the three `task(1, ['assets/station/station.js…'])` calls at :33, :39 and :50 name `'scripts/station.js'`, `'scripts/station.js:1-100'` and `'scripts/station.js'`.

In `tests/station-doc.test.js`, the comment and test at :38-48 (`every localStorage key station.js stores…`) are deleted. The old page's `stored('station.…')` keys have no file left to read, and v2's keys belong to the page groups.

In each of `tests/account-record.test.js`, `tests/css-dead.test.js`, `tests/erd-neighbours.test.js`, `tests/gate-redline.test.js`, `tests/render-json-cells.test.js`, `tests/pane-state.test.js`, `tests/archive-cited.test.js`, `tests/station-answer.test.js` and `tests/station-todo.test.js`:

- Delete every `test(…)` block that reads a deleted `assets/station/` file or calls something taken from one, together with the `require` or `readFileSync` lines that only those blocks used. That covers `page(`, `stringsLeft(`, `SRC`, `V.`, `P.` and anything `require('../assets/station/…')` returned.
- Keep every block whose subject is the lib, script or route (`lib/panestate.js`, `scripts/archive.js`, `lib/quota.js`, `scripts/css-dead.js`, `lib/erd.js`, `lib/board-look.js`, `lib/act.js`/`flows.js`/`shots.js`, `POST /answer`, `POST /todo`).
- A block that mixes both keeps its lib assertions and loses the page ones.
- If a file would be left with no block, stop and report it as a blocker. Do not delete it: it is not on a `Delete:` line. `tests/station-todo.test.js` keeps at least its `POST /todo` route block, which now exercises the `todoEntry` that Task 1 moved into `scripts/station.js`.

Find the blocks with:

```
grep -nE "^test\(|page\(|stringsLeft|\bSRC\b|\bV\.|\bP\.|assets/station/|'assets', 'station'" tests/<file>
```

3. Write the decision page and the layout row.

In `docs/03-decisions/*`, the new page 2026-11-17-station-react-cutover.md, whole:

```md
---
status: decision
last_verified: 2026-11-17
---

# station 換成 React：`/` 與 `/m` 改服務 v2，舊頁退場，Band 拿掉（11-17）

一句話：station v2（`station-ui/`，build 進 `assets/station-v2/`）追上了舊頁，所以 `scripts/station.js` 的 `/` 與 `/m` 改服務 v2，舊的 vanilla 頁（`assets/station/` 的頁面檔、`lib/station.js` 的 `MODULES` 與 focus shell、`lib/mobile.js` 的 `shell()`、讀它們的 vm 測試）刪除；Pane 吸收 Band 的資訊，Band 不再畫。

設計在 [../90-agent/plans/2026-11-17-station-react-design.md](../90-agent/plans/2026-11-17-station-react-design.md)，計畫索引在 [../90-agent/plans/2026-11-17-station-react-index.md](../90-agent/plans/2026-11-17-station-react-index.md)。

## 決定

- `GET /` 與 `GET /v2` 回 `assets/station-v2/index.html`，兩個相對參照指到 `/station-v2/`；`GET /m` 回同一份檔，`app.css` 與 `app.js` 直接內嵌，因為經 tailnet 時 `/m` 是開放的、`/station-v2/*` 要配對過的裝置，還沒配對的手機也要畫得出配對畫面。`App` 在 `location.pathname === '/m'` 時畫手機頁。
- `POST /clear`、`POST /clear-stale` 帶 `Accept: application/json` 時回 JSON（`{"ok":true}`、`{"ok":false,"why":…}`、`{"cleared":n,"refused":[…]}`，被拒時 409）；不帶時照舊 redirect。
- `GET /station/weekly/<until>.html` 回週報原檔，不再插 weekly-nav，也不再注入舊的回覆編輯器（`lib/weekly-reply.js` 的 `injectEditor`）：v2 的週報頁自己畫清單、前後份與回覆框，週報放在 iframe 裡。
- 舊的 `/f/<id>/<tab>` 一律 303 到 `/#/s/<id>/<tab>`；`/station/focus/<id>.js` 照舊回那個 session 的資料。
- `/sw.js` 由 `scripts/station.js` 直接給，快取 `/m`、manifest 與 icon，快取名換成 `fankeel-m-2`。
- `station.write()`（`hooks/inject.js`、`hooks/leave.js`、`scripts/task.js`、`station.js` 不帶 `serve`）照舊寫，內容換成 v2 的 `index.html`、`app.js`、`app.css` 加上 `station/station-data.js`、`station/flows.json`、`station/detail/`；hook 不用改。
- `assets/station/` 只留下別處還在讀的：`station.css`（`scripts/judge.js`）、`quota-share.js`（`lib/station.js`、`scripts/weekly.js`）、`flows.json`（`scripts/flows.js` 寫）、`vendor/`（手機掃 QR 的 `jsqr.js` 與授權檔）。
- `lib/serve.js` 的 `diskFingerprint` 改看 v2 的三個 build 檔（經 `lib/station.js` `modulesOf`），重新 build 之後下一次開頁就換新的 station。

## 取代了什麼

- [2026-11-12-station-react-v2.md](2026-11-12-station-react-v2.md) 的「舊的 vanilla 頁留在 `/`，直到各頁一段一段追上」與「`file://` 由舊頁繼續提供」：各頁追上了，`/` 換成 v2，`file://` 由 v2 的單檔頁提供。該頁其餘決定（`station-ui/` 只有 devDependencies、IIFE 產物、資料仍是 `/station/station-data.js`）不變。
- [2026-10-12-fankeel-panel.md](2026-10-12-fankeel-panel.md) 的「輸入框上方兩行」（band）：Band 不再畫，那兩行的資訊進 Pane 的總覽。
- [2026-10-15-pane-svg.md](2026-10-15-pane-svg.md) 的 band 條：band 第一列的遠端狀態、band 的 ctx 顏色與門檻提示，都移進 Pane 總覽（`lib/overview-fields.json` 是總覽欄位的唯一清單，Pane 與 `/m` 都讀它）。Pane 用 Svg、終端用文字的分流不變。
- [2026-11-15-pane-tab-menu.md](2026-11-15-pane-tab-menu.md) 的六分頁保留；[2026-10-13-pane-colour.md](2026-10-13-pane-colour.md) 不衝突。

## 放棄了什麼

- 舊頁的 vm 測試：約 220 個測試檔隨舊頁刪除，頁面行為改由 `station-ui/` 每頁的 vitest 斷言 flow 表的 `data-action`。
- 離線開 `file://` 時讀得到資料：v2 讀絕對路徑 `/station/station-data.js`，從 `file://` 打開時只畫得出外殼與讀取錯誤，要看資料就開 `station.js serve`。
- 手機頁的離線快取只剩 `/m` 本身；舊版分開快取的 `mobile.js`、`mobile.css`、`station.css` 不再存在。
```

In `docs/02-architecture/layout.md`, the row at :108 becomes:

```md
├── assets/            station/, what the old station page left that something still reads: station.css (scripts/judge.js), quota-share.js (lib/station.js, scripts/weekly.js), flows.json (written by scripts/flows.js, served at /station/flows.json) and vendor/jsqr.js, the phone's QR decoder; station-v2/, station v2's build — index.html, app.js, app.css — which the station serves at /, /v2 and /m and every write copies beside the data it produces; tune/overlay.js, which scripts/tune.js serve injects into every page it sends; weekly/report.css, the weekly report's stylesheet, which lib/weekly-render.js inlines into every report; weekly/report.js, the report's own script, inlined by lib/weekly-render.js; weekly/reply.js, the old reply editor's script, which lib/weekly-reply.js still wraps in injectEditor but the station no longer injects (the v2 週報 page carries the reply box); ci/nightly.yml, a Gitea Actions schedule that runs suite.js --nightly, which init points at and fankeel never copies into a project
```

In `docs/README.md`, below the 11-16 dispatch-workflow row at :350 of the decisions table, add:

```md
| station 換成 React（11-17）定了什麼：`/` 與 `/m` 改服務 station v2，`/m` 內嵌 app.js 與 app.css，`/clear`、`/clear-stale` 回 JSON，週報路由回原檔、不插導覽也不注入回覆編輯器，舊 vanilla 頁與 MODULES、focus shell 刪除，Band 不再畫；取代 11-12 的「舊頁留在 /」與 10-12、10-15 的 band 條；放棄了什麼 | [decisions/2026-11-17-station-react-cutover.md](03-decisions/2026-11-17-station-react-cutover.md) — *decision* |
```

In `docs/README.md`, the 11-12 entry at :794 becomes:

```md
- [station 改用 React + Vite，v2 先在 /v2（11-12）：「舊頁留在 /」被 11-17 的 cutover 取代](03-decisions/2026-11-12-station-react-v2.md)
```

In `docs/README.md`, below the 11-16 handover-profile-order entry at :818, add:

```md
- [station 換成 React（11-17）：`/` 與 `/m` 改服務 v2，舊頁與 Band 退場，取代 11-12 的「舊頁留在 /」](03-decisions/2026-11-17-station-react-cutover.md)
```

4. Run them and watch them pass, then the checks the deletions touch:

```
node --test tests/plantasks-lint-cap.test.js tests/station-doc.test.js tests/account-record.test.js tests/css-dead.test.js tests/erd-neighbours.test.js tests/gate-redline.test.js tests/render-json-cells.test.js tests/pane-state.test.js tests/archive-cited.test.js tests/station-answer.test.js tests/station-todo.test.js
node --test tests/source.test.js
node --test tests/render-json-repo.test.js tests/removed-pages.test.js tests/station-jsqr-served.test.js tests/quota-share.test.js tests/flows.test.js
node scripts/docs-check.js
```

Y repointed the doc pages, `.fankeel/render.json` and `tests/render-json-repo.test.js`, and P2 `docs/02-architecture/users.md`, before this group started, so `docs-check` and `render-json-repo` should come back clean. Report every orphan `tests/source.test.js` names (in `lib/station.js` too: Task 3 does not reopen it, so the session folds the export trim into a follow-up), and any `docs-check` finding or `render-json-repo` failure that remains, in the return as a cross-group blocker: those files are outside this row's `owns`.

5. Commit with every `Delete:` path removed through `git rm` and the changed files staged. Message: `chore(station): the old vanilla page leaves; decision 2026-11-17-station-react-cutover`.

## Coverage

| promise | task |
|---|---|
| `scripts/station.js` \| `/` 改服務 v2；`/clear-stale` 回 JSON；`/station/weekly/<until>.html` 給 iframe；舊 `STATIC` 退場 | Task 1 |
| `assets/station/*`、`lib/station.js` `MODULES`、舊頁 vm 測試 \| 全部搬完後刪除（git rm），測試改測 v2 | Task 2 (`MODULES`, `focusShell`, `mobile.shell`, the tests that hold them), Task 3 (`assets/station/*`, the vm tests) |
| `docs/03-decisions/*` \| 新決策取代 11-12 react-v2 的「舊頁留在 /」與 10-12、10-15 的 Band 條 | Task 3 |
| `tests/station-root.test.js`（新）：`GET /` 回 `assets/station-v2/index.html`，舊 `/station/sessions-page.js` 回 404。現在失敗，搬完後通過。 | Task 1 |
| against the map: 取代 `2026-11-12-station-react-v2.md` 的「舊頁留在 `/` 直到追上」——追上了，`/` 換 React；取代 `2026-10-12-fankeel-panel.md` 的「輸入框上方兩行」與 `2026-10-15-pane-svg.md` 的 band 條 | Task 3 |
| index 共用介面 「JSON 端點與 `/`、`/m`」（`/clear`、`/clear-stale` JSON；weekly html 不含 weekly-nav、不注入回覆編輯器；`/` 與 `/m` 回 v2） | Task 1 |
