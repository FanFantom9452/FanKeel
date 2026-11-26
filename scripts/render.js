#!/usr/bin/env node
'use strict';
// scripts/render.js: a screenshot and the DOM after JS ran, from whatever
// Chromium-family browser this machine already has. Zero dependencies, like
// everywhere else in this repository — package.json has no "dependencies".
//
//   node scripts/render.js <url-or-file> [--out <dir>] [--size 1600,1000]
//   node scripts/render.js --config [<render.json>] [--out <dir>] [--size W,H]
//   node scripts/render.js login <role> <url-or-file> [--out <dir>]
//   node scripts/render.js preflight [<render.json>] [--wait <seconds>]
//   node scripts/render.js <url-or-file> --act <steps.json> [--out <dir>] [--size W,H]
//   node scripts/render.js <url-or-file> [--viewport W,H] [--theme light|dark] [--contrast more|less] [--out <dir>]
//   node scripts/render.js <url-or-file> [--max <seconds>]   (stops the run after that long; default 540)
//   node scripts/render.js <url-or-file> [--session <id>]   (accepted and ignored)
//   node scripts/render.js <url-or-file> --layout [--out <dir>]
//   node scripts/render.js <url-or-file> --clip <x,y,w,h|selector> [--ready <selector>] [--out <dir>]
//
// `--clip` (render-12) crops the one shot to a region: `x,y,w,h` in CSS pixels
// of the page (w and h above 0), or a selector, the box of the first element it
// matches, in page coordinates. It shoots through DevTools like `--layout`, and
// `render.png` is then the crop alone. `--ready <selector>` waits for that
// selector before the shot on any single page shot through DevTools, as a
// render.json page's `ready` does under `--config`.
//
// `preflight` (render-7) checks and starts nothing: each origin render.json's
// pages are served from is polled once, or for `--wait` seconds, and printed
// `up:` or `down:` with the `start:` its `origins` declares and the narrow
// `allow:` rule for it, found or not in .claude/settings.local.json,
// .claude/settings.json or the config dir's settings.json; last comes `ask:`.
// It exits 0 whatever is down — the lines are the answer, and `task.js away`
// reads them. A script that started the server itself would run, out of the
// classifier's sight, a command it had refused
// (docs/90-agent/judgements/2026-11-17-six-fixes-design.md item 3).
//
// `--layout` shoots through DevTools and writes `<stem>.layout.json` beside the
// PNG: `overflow`, `clipped` and `overlap` for the page's top-level data-blocks,
// the `largest` of them by area and the `firstScreen` data-action controls (lib/layout.js). A page holding a drawn board also gets `svgText` (ids of nodes whose label box leaves their shape) and `svgOverlap` (`<a>|<b>` node pairs whose shapes cross). With `--config`, each row gets that object as `layout`.
//
// `--config` shoots every role × page `.fankeel/render.json` declares
// (`lib/shots.js` reads it) into `<out>/<role>/<page>.png|.html`, every cell
// through DevTools (runAct): an http(s) page is polled until it is up, the page
// is frozen (lib/stable.js), waited on until two shots match or its `ready`
// selector shows, and a blank page or a bounce to a login page fails the cell
// (lib/pageload.js). A failed cell is retried once. A login role runs on its own
// profile at `<out>/profiles/<role>`; guest on a throwaway one. It writes
// `<out>/index.json` listing every cell with `ok`, `attempts`, `evidence`
// (console errors, page errors, HTTP >= 400, crash), `settled: false` when the
// page never stopped moving and, when it failed, `error`.
// Each probe in lib/probes/ (`--a11y`, `--stress`, `--states`) adds
// `<stem>.<key>.json` and the row's `<key>`.
// It prints the index path, and exits 1 when any cell failed. `login` opens
// that role's profile in a window for a person to sign in once; the cookies
// stay in the profile, under `.fankeel/build/`, which git ignores.
//
// `--viewport W,H` lays the page out at that size by device-metrics emulation, so
// it can be narrower than headless Chrome's 500px window minimum (`--size` cannot:
// it is cropped from a 500px layout); `--theme light|dark` sets prefers-color-scheme;
// `--contrast more|less` sets prefers-contrast (render-15, the first of the user states).
// A page in render.json may carry the same three keys, `viewport`, `theme` and `contrast`;
// the index row then records them. `contrast` is read here (contrastOf), not by lib/shots.js.
//
// Two files land in `--out` (default `.fankeel/build/render/`): `render.png`,
// a `--headless=new` screenshot at `--size`, and `render.html`, the DOM
// `--dump-dom` prints after the page's own script has run — the second is
// what `fankeel-render-reviewer` reads for what the page's own script
// wrote. Both paths print on stdout, one per line, nothing else. Under
// `--act`, each `shot` step adds `<name>.png` in the same directory, and
// `--layout` adds `render.layout.json`; every file written prints one per
// line, nothing else — the shots in step order, then `render.png`,
// `render.html` and, under `--layout`, `render.layout.json`.
//
// `FANKEEL_BROWSER` names a browser directly and is tried first, ahead of
// every other lookup; then CHROME_PATH, PUPPETEER_EXECUTABLE_PATH, Edge,
// Chrome and the ms-playwright / puppeteer caches of each OS (lib/browser.js).
// `FANKEEL_NO_FALLBACK=1` turns off every lookup but
// that one, so a test can prove "no browser found" deterministically on a
// machine that may have a real one installed — without it, an invalid
// `FANKEEL_BROWSER` would simply fall through to Edge, Chrome or the
// ms-playwright cache, and the test's outcome would depend on what else
// happens to be on the machine running it.
const fs = require('node:fs');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');
const os = require('node:os');
const { pathToFileURL } = require('node:url');
const { parseArgsOrExit } = require('../lib/cli.js');
const { parseSteps, expectProbe, expectMet, KEYS } = require('../lib/act.js');
const { parseTargets, cells, NAME, originsOf, allowedIn, preflightLines } = require('../lib/shots.js');
const layout = require('../lib/layout.js');
const pageload = require('../lib/pageload.js');
const stable = require('../lib/stable.js');
const reap = require('../lib/reap.js');

// Each file in lib/probes/ exports { key, flag, order?, run(cdp, ctx) }; every one is a
// flag (--a11y, --stress, --states) whose result lands in <stem>.<key>.json
// and in that cell's index.json row; its `findings` are what the reviewer turns into fixes. They run after the last step, the shot and the
// DOM dump, in `order` (default 0; --stress is last because it rewrites the page).
function loadProbes(dir = path.join(__dirname, '..', 'lib', 'probes')) {
    let names = [];
    try { names = fs.readdirSync(dir).filter((n) => n.endsWith('.js')); } catch (e) { if (e.code !== 'ENOENT') throw e; }
    return names.map((n) => require(path.join(dir, n))).sort((a, b) => (a.order || 0) - (b.order || 0));
}
const PROBES = loadProbes();

const browserLookup = require('../lib/browser.js');
const findBrowser = () => browserLookup.findBrowser();

// `--out` and `--size` are the only flags; the target is the one positional
// argv carries. `lib/cli.js`'s `parseArgsOrExit` is the parser and the
// refusal, shared with `scripts/station.js`: an unrecognised flag becomes a
// `render: unknown argument <flag>` message and exit 2.
const OPTIONS = {
    out: { type: 'string' },
    size: { type: 'string' },
    config: { type: 'boolean' },
    act: { type: 'string' },
    viewport: { type: 'string' },
    theme: { type: 'string' },
    contrast: { type: 'string' },
    layout: { type: 'boolean' },
    max: { type: 'string' },
    wait: { type: 'string' },
    clip: { type: 'string' },
    ready: { type: 'string' },
    // Accepted and ignored: some scripts take --session <id>, and a dispatcher
    // passes the same argv to all of them.
    session: { type: 'string' },
};
for (const p of PROBES) OPTIONS[p.flag] = { type: 'boolean' };

// render-15: prefers-contrast is the first user state a page may declare; forced-colors,
// vision deficiency, locale and touch are not wired yet. Values are the CSS media
// feature's own, sent through Emulation.setEmulatedMedia.
const CONTRASTS = ['more', 'less'];

// The emulated media features for one shot: reduced motion always, then the theme and
// the contrast a page or the command line asked for. With neither, the list is what
// runAct sent before render-15.
function mediaFeatures(look) {
    const { theme, contrast } = look || {};
    const features = [{ name: 'prefers-reduced-motion', value: 'reduce' }];
    if (theme) features.push({ name: 'prefers-color-scheme', value: theme });
    if (contrast) features.push({ name: 'prefers-contrast', value: contrast });
    return features;
}

// Page name → declared contrast, out of render.json's own text; lib/shots.js keeps only
// viewport and theme per page. A value other than more or less is refused naming the page.
function contrastOf(text) {
    const conf = JSON.parse(text);
    const out = new Map();
    (Array.isArray(conf.pages) ? conf.pages : []).forEach((p, i) => {
        if (!p || p.contrast === undefined) return;
        if (!CONTRASTS.includes(p.contrast)) throw new Error('render.json: pages[' + i + '] ("' + p.name + '") has a `contrast` that is not more or less');
        out.set(p.name, p.contrast);
    });
    return out;
}

// `--clip x,y,w,h` or `--clip <selector>`: null when absent, `{ error }` when
// it is neither four numbers with a width and height above 0 nor a selector.
const CLIP_SAYS = 'render: --clip takes x,y,w,h with w and h above 0, or a CSS selector\n';
function parseClip(value) {
    if (value === undefined) return null;
    const v = String(value).trim();
    if (!v) return { error: CLIP_SAYS };
    if (/^[-0-9.,\s]+$/.test(v)) {
        const n = v.split(',').map((s) => Number(s.trim()));
        if (n.length !== 4 || n.some((x) => !Number.isFinite(x) || x < 0) || !(n[2] > 0) || !(n[3] > 0)) return { error: CLIP_SAYS };
        return { rect: n };
    }
    return { sel: v };
}

function parseArgs(argv) {
    const { values, positionals } = parseArgsOrExit('render', argv, OPTIONS);
    if (values.viewport !== undefined && !/^[0-9]+,[0-9]+$/.test(values.viewport)) {
        process.stderr.write('render: --viewport takes W,H, such as 412,900\n');
        process.exit(2);
    }
    if (values.theme !== undefined && values.theme !== 'light' && values.theme !== 'dark') {
        process.stderr.write('render: --theme takes light or dark\n');
        process.exit(2);
    }
    if (values.contrast !== undefined && !CONTRASTS.includes(values.contrast)) {
        process.stderr.write('render: --contrast takes more or less\n');
        process.exit(2);
    }
    const max = values.max === undefined ? 540 : Number(values.max);
    if (!Number.isFinite(max) || max <= 0) {
        process.stderr.write('render: --max takes seconds, more than 0\n');
        process.exit(2);
    }
    const wait = values.wait === undefined ? 0 : Number(values.wait);
    if (!Number.isFinite(wait) || wait < 0) {
        process.stderr.write('render: --wait takes seconds, 0 or more\n');
        process.exit(2);
    }
    const clip = parseClip(values.clip);
    if (clip && clip.error) {
        process.stderr.write(clip.error);
        process.exit(2);
    }
    return {
        out: values.out !== undefined ? values.out : null,
        size: values.size !== undefined ? values.size : '1600,1000',
        config: values.config === true,
        act: values.act !== undefined ? values.act : null,
        viewport: values.viewport,
        theme: values.theme,
        contrast: values.contrast,
        layout: values.layout === true,
        probes: PROBES.filter((p) => values[p.flag] === true),
        max,
        wait,
        clip,
        ready: values.ready,
        positionals,
    };
}

// A `#`/`?` suffix on a non-http(s) target is a URL fragment or query, not
// part of the filesystem path — `path.resolve` does not know that and folds
// it into the literal path it resolves, so `page.html#quickstart@330` used
// to become a file that does not exist. Split the suffix off before
// resolving, then re-append it to the resulting file:// URL untouched. A
// target with neither character behaves exactly as before.
function toUrl(target) {
    if (/^https?:\/\//.test(target)) return target;
    const cut = target.search(/[#?]/);
    const filePart = cut === -1 ? target : target.slice(0, cut);
    const suffix = cut === -1 ? '' : target.slice(cut);
    return pathToFileURL(path.resolve(filePart)).href + suffix;
}

function needBrowser() {
    const browser = findBrowser();
    if (!browser) {
        process.stderr.write(browserLookup.NONE_FOUND);
        process.exit(2);
    }
    return browser;
}

// Resolved to absolute before it ever reaches the browser: a relative
// `--out` handed straight to the browser's own `--screenshot=` flag can be
// resolved against the browser's working directory rather than this
// process's, so the PNG lands somewhere other than the path this tool
// prints — or nowhere at all.
function outDirOf(args) {
    return path.resolve(args.out || path.join(process.cwd(), '.fankeel', 'build', 'render'));
}

// Claude Desktop hands its children __COMPAT_LAYER; under it Edge relaunches
// itself, and the pid spawn() returned is no longer the browser
// (docs/90-agent/judgements/2026-11-10-agent-shell-residue.md).
function browserEnv(env) {
    const out = Object.assign({}, env);
    delete out.__COMPAT_LAYER;
    return out;
}

function launchArgs(browser, profileDir, size) {
    const args = ['--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=0',
        '--user-data-dir=' + profileDir, '--window-size=' + size];
    if (/msedge(\.exe)?$/i.test(path.basename(browser))) args.push('--edge-skip-compat-layer-relaunch');
    args.push('about:blank');
    return args;
}

// Profiles whose browser has not been collected yet. On any exit — the --max
// timer, a signal, a throw — every browser naming one of them is ended, found
// by its command line rather than the pid this process holds.
const open = new Set();
function collect(profileDir) {
    const left = reap.select(reap.processes(), { marker: profileDir });
    reap.kill(left);
    open.delete(profileDir);
    return left.length;
}
process.on('exit', () => {
    for (const dir of [...open]) {
        try { collect(dir); } catch (e) { process.stderr.write('render: could not end browser for ' + dir + ': ' + e.message + '\n'); }
    }
});
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => process.exit(130));

// `spawn` that settles instead of blocking: the event loop stays free, so the
// --max timer in main() can end the run while a browser is still working.
// `timeout` kills the child the way spawnSync's did (status null, `error` set).
function run(browser, argv, timeout) {
    return new Promise((resolve) => {
        const child = spawn(browser, argv, { windowsHide: true, env: browserEnv(process.env) });
        let stdout = '';
        let stderr = '';
        let error = null;
        let settled = false;
        const finish = (status) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            resolve({ status, stdout, stderr, error });
        };
        const timer = setTimeout(() => {
            error = new Error('timed out after ' + timeout + ' ms');
            child.kill();
        }, timeout);
        child.stdout.setEncoding('utf8');
        child.stderr.setEncoding('utf8');
        child.stdout.on('data', (d) => { stdout += d; });
        child.stderr.on('data', (d) => { stderr += d; });
        child.on('error', (e) => { error = e; finish(null); });
        child.on('close', (code) => finish(code));
    });
}

// One screenshot and one DOM dump of `url`. `extra` goes in front of both
// calls — `--user-data-dir=` for a role. A PNG left from an earlier run is
// removed first, so "exited 0 but wrote nothing" cannot pass on a stale file.
// Resolves to null, or `{ label, status, message }` for the first call that
// failed; the one-page mode exits on it.
async function shoot(browser, url, png, html, size, extra) {
    fs.rmSync(png, { force: true });
    const base = ['--headless=new', '--disable-gpu', ...extra];
    const shot = await run(browser, [...base, '--screenshot=' + png, '--window-size=' + size, url], 120000);
    if (shot.status !== 0) return { label: 'screenshot', status: shot.status || 1, message: shot.stderr || (shot.error && shot.error.message) || String(shot.status) };
    if (!fs.existsSync(png)) return { label: 'screenshot', status: 1, message: 'exited 0 but did not write ' + png };
    const dump = await run(browser, [...base, '--dump-dom', url], 120000);
    if (dump.status !== 0) return { label: 'dump-dom', status: dump.status || 1, message: dump.stderr || (dump.error && dump.error.message) || String(dump.status) };
    fs.writeFileSync(html, dump.stdout);
    return null;
}

// Width and height out of a PNG's IHDR chunk (bytes 16-23, big-endian), so
// index.json can say what size each shot actually came out at — the render
// reviewer holds that against `size` rather than trusting the flag was obeyed.
function pngSize(file) {
    const head = Buffer.alloc(24);
    const fd = fs.openSync(file, 'r');
    try {
        fs.readSync(fd, head, 0, 24, 0);
    } finally {
        fs.closeSync(fd);
    }
    return { width: head.readUInt32BE(16), height: head.readUInt32BE(20) };
}

// The config is read before a browser is looked for, so a bad render.json
// fails the same way on a machine with no browser at all.
async function runConfig(args) {
    const file = path.resolve(args.positionals[0] || path.join('.fankeel', 'render.json'));
    let targets;
    let contrasts;
    try {
        const text = fs.readFileSync(file, 'utf8');
        targets = parseTargets(text);
        contrasts = contrastOf(text);
    } catch (e) {
        process.stderr.write('render: ' + (e.code === 'ENOENT' ? 'no ' + file : e.message) + '\n');
        process.exit(2);
    }
    const browser = needBrowser();
    const outDir = outDirOf(args);
    let all;
    try {
        all = cells(targets, path.dirname(file));
    } catch (e) {
        process.stderr.write('render: ' + e.message + '\n');
        process.exit(2);
    }
    const rows = [];
    for (const c of all) {
        const dir = path.join(outDir, c.role);
        fs.mkdirSync(dir, { recursive: true });
        const png = path.join(dir, c.page + '.png');
        const html = path.join(dir, c.page + '.html');
        // A states cell is `<page>__<state>` and shoots in its page's contrast.
        const declared = c.state ? c.page.slice(0, c.page.length - c.state.length - 2) : c.page;
        const look = { viewport: c.viewport || args.viewport, theme: c.theme || args.theme, contrast: contrasts.get(declared) || args.contrast };
        const opts = Object.assign({ stem: c.page, layout: args.layout, ready: c.ready, probes: args.probes,
            profile: c.role === 'guest' ? null : path.join(outDir, 'profiles', c.role) }, look);
        let err = null;
        let got = null;
        let attempts = 0;
        let evidence = null;
        for (attempts = 1; attempts <= 2; attempts++) {
            try {
                got = await runAct(browser, toUrl(c.url), c.act || [], dir, args.size, opts);
                err = null;
                evidence = got.evidence;
                break;
            } catch (e) {
                const lock = c.role !== 'guest' && /DevTools port|closed the DevTools|exited before opening/.test(e.message);
                err = { label: 'screenshot', status: 1, message: (lock ? 'unmeasured: ' : '') + e.message };
                evidence = e.evidence || evidence;
            }
        }
        const row = { role: c.role, page: c.page, url: c.url, png, html, ok: !err, attempts: Math.min(attempts, 2) };
        if (c.state) row.state = c.state;
        if (look.viewport) row.viewport = look.viewport;
        if (look.theme) row.theme = look.theme;
        if (look.contrast) row.contrast = look.contrast;
        if (evidence) row.evidence = evidence;
        if (got && got.settled === false) row.settled = false;
        const read = (key) => JSON.parse(fs.readFileSync(path.join(dir, c.page + '.' + key + '.json'), 'utf8'));
        if (args.layout) row.layout = err ? null : read('layout');
        for (const p of args.probes) row[p.key] = err ? null : read(p.key);
        if (err) row.error = err.label + ': ' + String(err.message).trim();
        else Object.assign(row, pngSize(png));
        rows.push(row);
    }
    const index = path.join(outDir, 'index.json');
    fs.writeFileSync(index, JSON.stringify({ config: file, size: args.size, cells: rows }, null, 2) + '\n');
    process.stdout.write(index + '\n');
    if (rows.some((r) => !r.ok)) process.exit(1);
}

// A window, not headless: a person signs in, then closes it. The browser
// runs in the foreground with this role's own profile directory, so it is a
// separate instance from any browser already open, and this call returns
// when that window closes.
function runLogin(args) {
    const role = args.positionals[1];
    const target = args.positionals[2];
    if (!role || !NAME.test(role) || role === 'profiles' || !target) {
        process.stderr.write('render: login needs <role> <url-or-file>\n');
        process.exit(2);
    }
    const browser = needBrowser();
    const dir = path.join(outDirOf(args), 'profiles', role);
    fs.mkdirSync(dir, { recursive: true });
    process.stdout.write('render: sign in as ' + role + ' in the window that opened, then close it — the profile is ' + dir + '\n');
    const r = spawnSync(browser, ['--user-data-dir=' + dir, '--no-first-run', '--new-window', toUrl(target)], { stdio: 'inherit' });
    process.exit(r.status || 0);
}

// `--act <file>` (entry-4): the page driven before it is shot. The browser
// is started with `--remote-debugging-port=0` on a profile of its own and
// writes the port it picked to DevToolsActivePort in that profile; Node's own
// WebSocket (22.4 and later, so on the 22.13 floor) carries the DevTools
// Protocol to the page. No dependency, like everything else here.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function runPreflight(args) {
    const file = path.resolve(args.positionals[1] || path.join('.fankeel', 'render.json'));
    let text;
    try {
        text = fs.readFileSync(file, 'utf8');
    } catch (e) {
        if (e.code !== 'ENOENT') throw e;
        process.stdout.write('preflight: no ' + file + '\nask: none\n');
        return;
    }
    let targets;
    try {
        targets = parseTargets(text);
    } catch (e) {
        process.stderr.write('render: ' + e.message + '\n');
        process.exit(2);
    }
    const project = path.dirname(path.dirname(file));
    const configDir = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');
    const sources = [
        ['.claude/settings.local.json', path.join(project, '.claude', 'settings.local.json')],
        ['.claude/settings.json', path.join(project, '.claude', 'settings.json')],
        [path.join(configDir, 'settings.json'), path.join(configDir, 'settings.json')],
    ].map(([name, p]) => {
        try { return { name, text: fs.readFileSync(p, 'utf8') }; } catch (e) { return null; }
    }).filter(Boolean);
    const timeoutMs = args.wait * 1000;
    const rows = await Promise.all(originsOf(targets).map(async (o) => {
        const up = await pageload.pollUp(o.url, { sleep, timeoutMs });
        return Object.assign({}, o, { up: up.ok, reason: up.ok ? null : up.reason, allowedBy: o.start === null ? null : allowedIn(o.start, sources) });
    }));
    for (const l of preflightLines(rows)) process.stdout.write(l + '\n');
}

async function devtoolsPort(profileDir, ms, exited) {
    const file = path.join(profileDir, 'DevToolsActivePort');
    const until = Date.now() + ms;
    for (;;) {
        if (exited && exited()) throw new Error('the browser exited before opening a DevTools port');
        try {
            const port = Number(fs.readFileSync(file, 'utf8').split('\n')[0]);
            if (port) return port;
        } catch (e) { /* not written yet */ }
        if (Date.now() > until) throw new Error('the browser opened no DevTools port within ' + ms / 1000 + ' s');
        await sleep(100);
    }
}

// One DevTools session over `ws`: `send` resolves with a command's result or
// rejects with its error; `once` resolves on the next event of that method,
// or rejects after `ms`. When the socket closes — the browser died or was
// killed — everything still pending, and anything asked afterwards, rejects:
// a promise nothing settles would let the event loop drain and the process
// exit 0 with nothing printed.
function connect(ws) {
    let id = 0;
    let closed = false;
    const waiting = new Map();
    const listeners = [];
    const gone = () => new Error('the browser closed the DevTools connection');
    ws.addEventListener('close', () => {
        closed = true;
        for (const w of waiting.values()) w.reject(gone());
        waiting.clear();
        for (const l of listeners.splice(0)) { clearTimeout(l.timer); l.reject(gone()); }
    });
    const subs = [];
    ws.addEventListener('message', (m) => {
        const msg = JSON.parse(m.data);
        if (msg.id !== undefined && waiting.has(msg.id)) {
            const w = waiting.get(msg.id);
            waiting.delete(msg.id);
            if (msg.error) w.reject(new Error(msg.error.message));
            else w.resolve(msg.result);
            return;
        }
        for (const s of subs) if (s.method === msg.method) s.fn(msg.params);
        for (const l of listeners.slice()) if (l.method === msg.method) l.fire();
    });
    const send = (method, params) => new Promise((resolve, reject) => {
        if (closed) return reject(gone());
        id += 1;
        waiting.set(id, { resolve, reject });
        ws.send(JSON.stringify({ id, method, params: params || {} }));
    });
    const once = (method, ms) => new Promise((resolve, reject) => {
        if (closed) return reject(gone());
        const l = { method, reject, fire: () => { clearTimeout(l.timer); listeners.splice(listeners.indexOf(l), 1); resolve(); } };
        l.timer = setTimeout(() => { listeners.splice(listeners.indexOf(l), 1); reject(new Error(method + ' did not come within ' + ms / 1000 + ' s')); }, ms);
        listeners.push(l);
    });
    return new Promise((resolve, reject) => {
        ws.addEventListener('open', () => resolve({ send, once, on: (method, fn) => { subs.push({ method, fn }); } }));
        ws.addEventListener('error', () => reject(new Error('cannot reach the page over DevTools')));
    });
}

// The centre of the first element `sel` matches, scrolled into view, or null.
// A selector the page rejects throws, as itself rather than as "no element".
async function centre(cdp, sel) {
    const r = await cdp.send('Runtime.evaluate', {
        returnByValue: true,
        expression: '(() => { const e = document.querySelector(' + JSON.stringify(sel) + '); if (!e) return null;'
            + ' e.scrollIntoView({ block: "center", inline: "center" }); const b = e.getBoundingClientRect();'
            + ' return [b.left + b.width / 2, b.top + b.height / 2]; })()',
    });
    if (r.exceptionDetails) {
        const d = r.exceptionDetails;
        throw new Error('bad selector ' + sel + ': ' + ((d.exception && d.exception.description) || (r.result && r.result.description) || d.text));
    }
    return r.result.value;
}

const mouse = (cdp, type, x, y, buttons) => cdp.send('Input.dispatchMouseEvent', {
    type, x, y, buttons, button: type === 'mouseMoved' && !buttons ? 'none' : 'left', clickCount: type === 'mouseMoved' ? 0 : 1,
});

// A `key` step: one key down and up on whatever has focus, as a person pressing it.
async function press(cdp, key) {
    const code = KEYS[key];
    for (const type of ['keyDown', 'keyUp']) {
        await cdp.send('Input.dispatchKeyEvent', { type, key, code: key, windowsVirtualKeyCode: code, nativeVirtualKeyCode: code });
    }
}

// The region `--clip` names, as Page.captureScreenshot takes it: the rectangle
// as given, or the box of the first element the selector matches in page
// coordinates (scroll added), so a block below the fold is still that block.
async function clipRect(cdp, clip) {
    if (!clip) return null;
    if (clip.rect) {
        const [x, y, width, height] = clip.rect;
        return { x, y, width, height, scale: 1 };
    }
    const r = await cdp.send('Runtime.evaluate', {
        returnByValue: true,
        expression: '(() => { const e = document.querySelector(' + JSON.stringify(clip.sel) + '); if (!e) return null;'
            + ' const b = e.getBoundingClientRect(); return [b.left + scrollX, b.top + scrollY, b.width, b.height]; })()',
    });
    if (r.exceptionDetails) throw new Error('--clip: bad selector ' + clip.sel);
    const box = r.result.value;
    if (!box) throw new Error('--clip: no element matches ' + clip.sel);
    if (!(box[2] > 0) || !(box[3] > 0)) throw new Error('--clip: ' + clip.sel + ' has no size');
    return { x: box[0], y: box[1], width: box[2], height: box[3], scale: 1 };
}

async function shotTo(cdp, file, clip) {
    const r = await cdp.send('Page.captureScreenshot', clip ? { format: 'png', clip, captureBeyondViewport: true } : { format: 'png' });
    fs.writeFileSync(file, Buffer.from(r.data, 'base64'));
    return file;
}

// Every file it wrote, in order: each `shot`, then `<stem>.png`, `<stem>.html`
// and, when `look.layout` is set, `<stem>.layout.json`.
// A step whose selector matches nothing, or is not a selector, throws naming
// the step; so does the browser closing mid-run (see `connect`); so does a page
// that does not load (Page.navigate returns an errorText), message prefix 'page did not load'.
// `look` is the optional `{ viewport, theme, contrast, stem, layout }`: a `viewport` is laid out
// by device-metrics emulation, so it can be narrower than the browser's 500px
// window minimum; a `theme` sets prefers-color-scheme; a `contrast` (more or
// less) sets prefers-contrast; `stem` names the final
// shot, DOM and layout file (default `render`); `layout` measures the page
// after the last step (lib/layout.js); `ready` is a selector to wait for,
// `profile` a kept profile directory (else a throwaway one), `probes` the
// lib/probes/ modules to run. The array returned, and an error thrown, carry
// `.evidence`; the array also `.settled`.
async function runAct(browser, url, steps, outDir, size, look) {
    const { viewport, theme, contrast, stem = 'render', layout: measure, ready, profile, probes = [], clip = null } = look || {};
    if (viewport) size = viewport;
    const [w, h] = size.split(',').map(Number);
    if (profile) fs.mkdirSync(profile, { recursive: true });
    const profileDir = profile || fs.mkdtempSync(path.join(os.tmpdir(), 'fankeel-render-'));
    const watch = pageload.collector();
    const wrote = [];
    let ws = null;
    let child = null;
    let cdp = null;
    try {
        if (/^https?:\/\//.test(url)) {
            const up = await pageload.pollUp(url, { sleep });
            if (!up.ok) throw new Error('page did not load: ' + up.reason);
        }
        // A kept profile still holds the port file of the browser that used it
        // last; read before the new one writes its own, it names a dead port.
        fs.rmSync(path.join(profileDir, 'DevToolsActivePort'), { force: true });
        open.add(profileDir);
        child = spawn(browser, launchArgs(browser, profileDir, size), { stdio: 'ignore', windowsHide: true, env: browserEnv(process.env) });
        const port = await devtoolsPort(profileDir, 15000, () => child.exitCode !== null);
        const targets = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
        const target = targets.find((t) => t.type === 'page');
        if (!target) throw new Error('the browser opened no page');
        ws = new WebSocket(target.webSocketDebuggerUrl);
        cdp = await connect(ws);
        watch.attach(cdp);
        for (const domain of ['Page', 'Runtime', 'Network', 'Inspector']) await cdp.send(domain + '.enable');
        await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
        await cdp.send('Emulation.setEmulatedMedia', { features: mediaFeatures({ theme, contrast }) });
        await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: stable.INIT });
        const loaded = cdp.once('Page.loadEventFired', 30000);
        // A navigate that throws leaves `loaded` to reject when the socket closes,
        // with nothing awaiting it: unhandled, it killed --config before index.json.
        loaded.catch(() => {});
        const nav = await cdp.send('Page.navigate', { url });
        // Chrome's own error page fires load too, and would be measured as the page.
        if (nav.errorText) throw new Error('page did not load: ' + nav.errorText);
        await loaded;
        const settled = await pageload.waitReady(cdp, ready, { sleep });
        for (const [n, step] of steps.entries()) {
            const label = 'step ' + (n + 1) + ' (' + step.kind + (step.sel ? ' ' + step.sel : '') + ')';
            if (step.kind === 'wait') { await sleep(step.ms); continue; }
            if (step.kind === 'shot') { wrote.push(await shotTo(cdp, path.join(outDir, step.name + '.png'))); continue; }
            if (step.kind === 'key') { await press(cdp, step.key); continue; }
            if (step.kind === 'expect') {
                const until = Date.now() + step.within;
                let why;
                for (;;) {
                    const r = await cdp.send('Runtime.evaluate', { expression: expectProbe(step), returnByValue: true });
                    if (r.exceptionDetails) throw new Error(label + ': bad selector ' + step.sel);
                    why = expectMet(step, r.result.value);
                    if (why === null || Date.now() >= until) break;
                    await sleep(100);
                }
                if (why !== null) throw new Error(label + ': ' + why);
                continue;
            }
            const at = await centre(cdp, step.sel).catch((e) => { throw new Error(label + ': ' + e.message); });
            if (!at) throw new Error(label + ': no element matches');
            const [x, y] = at;
            await mouse(cdp, 'mouseMoved', x, y, 0);
            await mouse(cdp, 'mousePressed', x, y, 1);
            if (step.kind === 'drag') {
                for (let k = 1; k <= 10; k++) await mouse(cdp, 'mouseMoved', x + (step.dx * k) / 10, y + (step.dy * k) / 10, 1);
                await mouse(cdp, 'mouseReleased', x + step.dx, y + step.dy, 0);
            } else {
                await mouse(cdp, 'mouseReleased', x, y, 0);
                if (step.kind === 'type') await cdp.send('Input.insertText', { text: step.text });
            }
            await sleep(150);
        }
        const seen = (await cdp.send('Runtime.evaluate', { expression: pageload.PAGE_EXPRESSION, returnByValue: true })).result.value;
        const bad = pageload.failure(url, seen);
        if (bad) throw new Error(bad);
        wrote.push(await shotTo(cdp, path.join(outDir, stem + '.png'), await clipRect(cdp, clip)));
        const dom = await cdp.send('Runtime.evaluate', { expression: 'document.documentElement.outerHTML', returnByValue: true });
        const html = path.join(outDir, stem + '.html');
        fs.writeFileSync(html, '<!doctype html>\n' + dom.result.value);
        wrote.push(html);
        if (measure) {
            const got = await cdp.send('Runtime.evaluate', { expression: layout.EXPRESSION, returnByValue: true });
            if (got.exceptionDetails) throw new Error('layout: ' + ((got.result && got.result.description) || got.exceptionDetails.text));
            const file = path.join(outDir, stem + '.layout.json');
            fs.writeFileSync(file, JSON.stringify(layout.classify(got.result.value), null, 2) + '\n');
            wrote.push(file);
        }
        for (const p of probes) {
            const value = await p.run(cdp, { stem, outDir, size: [w, h], layout });
            const file = path.join(outDir, stem + '.' + p.key + '.json');
            fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
            wrote.push(file);
        }
        wrote.evidence = watch.ev;
        wrote.settled = settled.settled;
    } catch (e) {
        e.evidence = watch.ev;
        throw e;
    } finally {
        // Ask first: Browser.close ends the browser that is actually running,
        // whichever pid it ended up with.
        if (cdp) { try { await Promise.race([cdp.send('Browser.close'), sleep(3000)]); } catch (e) { /* gone already */ } }
        if (ws) { try { ws.close(); } catch (e) { /* closing anyway */ } }
        if (child) {
            child.kill();
            // The browser holds its profile's files until it has exited.
            await new Promise((r) => {
                if (child.exitCode !== null) return r();
                child.once('exit', r);
                setTimeout(r, 5000).unref();
            });
        }
        if (open.has(profileDir)) {
            // A failed sweep must not replace the error already in flight, nor
            // skip removing the profile below.
            try {
                if (collect(profileDir)) await sleep(500);
            } catch (e) {
                process.stderr.write('render: could not end browser for ' + profileDir + ': ' + e.message + '\n');
            }
        }
        if (!profile) fs.rmSync(profileDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 250 });
    }
    return wrote;
}

function main() {
    const args = parseArgs(process.argv.slice(2));
    // The whole run stops itself, so no caller wraps it in `timeout` and kills
    // node out from under the browsers it is holding.
    setTimeout(() => {
        process.stderr.write('render: stopped after ' + args.max + ' s (--max)\n');
        process.exit(1);
    }, args.max * 1000).unref();
    if (args.positionals[0] === 'login') return runLogin(args);
    if (args.positionals[0] === 'preflight') {
        runPreflight(args).catch((e) => {
            process.stderr.write('render: ' + e.message + '\n');
            process.exit(1);
        });
        return;
    }
    let steps = null;
    if (args.act !== null) {
        if (args.config) {
            process.stderr.write('render: --act takes one page, not --config\n');
            process.exit(2);
        }
        try {
            steps = parseSteps(fs.readFileSync(path.resolve(args.act), 'utf8'));
        } catch (e) {
            process.stderr.write('render: --act ' + (e.code === 'ENOENT' ? 'names no file: ' + args.act : e.message) + '\n');
            process.exit(2);
        }
    }
    if (args.clip && args.config) {
        process.stderr.write('render: --clip takes one page, not --config\n');
        process.exit(2);
    }
    if (args.config) {
        runConfig(args).catch((e) => {
            process.stderr.write('render: ' + e.message + '\n');
            process.exit(1);
        });
        return;
    }
    const target = args.positionals[0];
    if (!target) {
        process.stderr.write('render: give a URL or a file path\n');
        process.exit(2);
    }
    const browser = needBrowser();
    const outDir = outDirOf(args);
    fs.mkdirSync(outDir, { recursive: true });
    if (steps || args.viewport || args.theme || args.contrast || args.layout || args.probes.length || args.clip || args.ready) {
        runAct(browser, toUrl(target), steps || [], outDir, args.size, { viewport: args.viewport, theme: args.theme, contrast: args.contrast, layout: args.layout, probes: args.probes, clip: args.clip, ready: args.ready }).then((files) => {
            for (const f of files) process.stdout.write(f + '\n');
        }, (e) => {
            process.stderr.write('render: ' + e.message + '\n');
            process.exit(1);
        });
        return;
    }
    const png = path.join(outDir, 'render.png');
    const html = path.join(outDir, 'render.html');
    // A profile of its own for this run, removed after: two renders at once on
    // the default profile hand one URL to the other browser, and the second
    // exits having written nothing.
    const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'fankeel-render-'));
    open.add(profileDir);
    shoot(browser, toUrl(target), png, html, args.size, ['--user-data-dir=' + profileDir])
        .finally(() => {
            collect(profileDir);
            fs.rmSync(profileDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 250 });
        })
        .then((err) => {
            if (err) {
                process.stderr.write('render: ' + err.label + ' failed: ' + err.message + '\n');
                process.exit(err.status);
            }
            process.stdout.write(png + '\n');
            process.stdout.write(html + '\n');
        }, (e) => {
            process.stderr.write('render: ' + e.message + '\n');
            process.exit(1);
        });
}

if (require.main === module) main();
module.exports = { findBrowser, toUrl, connect, centre, loadProbes, browserEnv, launchArgs, parseClip, clipRect, pngSize, mediaFeatures, contrastOf };
