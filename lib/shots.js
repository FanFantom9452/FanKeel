'use strict';
// lib/shots.js: `.fankeel/render.json` read into the cells
// `scripts/render.js --config` shoots — one per role × page. Pure: text in,
// cells out; the browser and the exit code stay in the script. `loadTargets`
// and `renderFileRefusal` read the one file they are named, and
// `pagesReached` the render.json files above the changed paths, so the ledger
// and `task.js stage` refuse a page change by one rule, in one wording.
//
//   { "pages": [{ "name": "home", "url": "http://127.0.0.1:28888/", "src": ["site/**"],
//                  "ready": "#app", "act": "steps.txt", "states": { "empty": "http://127.0.0.1:28888/?empty" } }],
//     "roles": [{ "name": "guest" }, { "name": "admin", "pages": ["home"] }],
//     "untraced": ["scripts/**"] }
//
// `ready` is a CSS selector to wait for, `act` a steps file path or array run
// before the shot, `states` an extra url per empty/loading/error state, and
// `untraced` globs of files that never draw a screen.
//
// A page may also carry `viewport` ("W,H") and `theme` ("light"|"dark"); such a
// cell shoots through DevTools without a saved login, so it fails for every role except the one named `guest`.
//
// `src`, optional on a page, is the globs of the files that draw it, relative
// to the directory holding `.fankeel/render.json` (not the repository root
// when that directory is a project under it): `pagesReached` reads each
// changed file against the nearest render.json above it. A file `src` names
// reaches that page; a file `lib/uidetect.js`'s `kindOf` detects as UI (css, html, tsx,
// a script with DOM evidence) reaches "(detected UI)" even with no `src`. The
// ledger and `task.js stage` refuse either without a render verdict.
//
// A name becomes a directory or a file name under `--out`, so it is held to
// letters, digits, `-` and `_`. A role with no `pages` gets every page.
// `profiles` is reserved: `<out>/profiles/<role>` is where `render.js login`
// keeps each role's browser profile, so a role of that name would shoot into it.
//
// `origins`, optional, lists each server the pages are served from with the
// command that starts it: `[{ "origin": "http://127.0.0.1:28890", "start":
// "node tests/fixtures/focus-station.js" }]`. `render.js preflight` polls each
// and prints the `start` of one that does not answer and the narrow allow rule
// for it; fankeel never runs it (render-7,
// docs/90-agent/judgements/2026-11-17-six-fixes-design.md item 3).
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { renderShips } = require('./ledger.js');
const { repoRoot, posix, within } = require('./tracked.js');

const { parseSteps } = require('./act.js');
const uidetect = require('./uidetect.js');

const NAME = /^[A-Za-z0-9_-]+$/;
const STATES = ['empty', 'loading', 'error'];

function fail(msg) {
    throw new Error('render.json: ' + msg);
}

const ORIGIN = /^https?:\/\/[^/?#]+$/;
const ORIGIN_KEYS = ['origin', 'start'];

function parseOrigins(list) {
    if (list === undefined) return [];
    if (!Array.isArray(list)) fail('`origins` must be an array of { origin, start }');
    const seen = new Set();
    return list.map((o, i) => {
        if (!o || typeof o !== 'object' || Array.isArray(o)) fail('origins[' + i + '] must be an object { origin, start }');
        const extra = Object.keys(o).filter((k) => !ORIGIN_KEYS.includes(k));
        if (extra.length) fail('origins[' + i + '] has unknown key ' + extra.map((k) => '`' + k + '`').join(', '));
        if (typeof o.origin !== 'string' || !ORIGIN.test(o.origin)) fail('origins[' + i + '] needs an `origin` of scheme, host and port only, such as http://127.0.0.1:28890');
        if (typeof o.start !== 'string' || !o.start.trim()) fail('origins[' + i + '] ("' + o.origin + '") needs a `start` command');
        const at = new URL(o.origin).origin;
        if (seen.has(at)) fail('origin ' + o.origin + ' is declared twice');
        seen.add(at);
        return { origin: o.origin, start: o.start.trim() };
    });
}

function parseTargets(text) {
    let conf;
    try {
        conf = JSON.parse(text);
    } catch (e) {
        fail('not JSON (' + e.message + ')');
    }
    if (!conf || !Array.isArray(conf.pages) || !conf.pages.length) fail('`pages` must be a non-empty array');
    if (!Array.isArray(conf.roles) || !conf.roles.length) fail('`roles` must be a non-empty array');
    const pages = new Map();
    const src = new Map();
    const look = new Map();
    const extra = new Map();
    if (conf.untraced !== undefined && (!Array.isArray(conf.untraced) || conf.untraced.some((g) => typeof g !== 'string' || !g))) fail('`untraced` must be an array of non-empty glob strings');
    const origins = parseOrigins(conf.origins);
    conf.pages.forEach((p, i) => {
        if (!p || !NAME.test(String(p.name || ''))) fail('pages[' + i + '] needs a `name` of letters, digits, - or _');
        if (typeof p.url !== 'string' || !p.url) fail('pages[' + i + '] ("' + p.name + '") needs a `url`');
        if (pages.has(p.name)) fail('page "' + p.name + '" is declared twice');
        if (p.src !== undefined) {
            if (!Array.isArray(p.src) || p.src.some((g) => typeof g !== 'string' || !g)) {
                fail('pages[' + i + '] ("' + p.name + '") has a `src` that is not an array of non-empty strings');
            }
            src.set(p.name, p.src);
        }
        if (p.viewport !== undefined && !/^[0-9]+,[0-9]+$/.test(String(p.viewport))) fail('pages[' + i + '] ("' + p.name + '") has a `viewport` that is not W,H');
        if (p.theme !== undefined && p.theme !== 'light' && p.theme !== 'dark') fail('pages[' + i + '] ("' + p.name + '") has a `theme` that is not light or dark');
        if (p.ready !== undefined && (typeof p.ready !== 'string' || !p.ready)) fail('pages[' + i + '] ("' + p.name + '") has a `ready` that is not a CSS selector string');
        if (p.act !== undefined && typeof p.act !== 'string' && !Array.isArray(p.act)) fail('pages[' + i + '] ("' + p.name + '") has an `act` that is neither a steps file path nor a steps array');
        if (p.states !== undefined) {
            const bad = !p.states || typeof p.states !== 'object' || Array.isArray(p.states)
                || Object.entries(p.states).some(([k, v]) => !STATES.includes(k) || typeof v !== 'string' || !v);
            if (bad) fail('pages[' + i + '] ("' + p.name + '") has a `states` that is not { empty|loading|error: url }');
        }
        if (p.ready !== undefined || p.act !== undefined || p.states !== undefined) extra.set(p.name, { ready: p.ready, act: p.act, states: p.states });
        if (p.viewport !== undefined || p.theme !== undefined) look.set(p.name, { viewport: p.viewport, theme: p.theme });
        pages.set(p.name, p.url);
    });
    const roles = [];
    conf.roles.forEach((r, i) => {
        if (!r || !NAME.test(String(r.name || ''))) fail('roles[' + i + '] needs a `name` of letters, digits, - or _');
        if (r.name === 'profiles') fail('role name "profiles" is reserved for the login profiles');
        if (roles.some((x) => x.name === r.name)) fail('role "' + r.name + '" is declared twice');
        const names = r.pages === undefined ? [...pages.keys()] : r.pages;
        if (!Array.isArray(names) || !names.length) fail('role "' + r.name + '" has a `pages` that is not a non-empty array');
        for (const n of names) if (!pages.has(n)) fail('role "' + r.name + '" names page "' + n + '" that `pages` does not declare');
        roles.push({ name: r.name, pages: names });
    });
    return { pages, roles, src, look, extra, untraced: conf.untraced || [], origins };
}

function readSteps(page, file) {
    try {
        return fs.readFileSync(file, 'utf8');
    } catch (e) {
        return fail('page "' + page + '" has an `act` file that cannot be read (' + e.code + '): ' + file);
    }
}

// A url that is not http(s) is a file path, resolved against the directory
// render.json sits in, so the file means the same thing from any cwd.
function cells(targets, baseDir) {
    const out = [];
    const resolve = (u) => (/^https?:\/\//.test(u) ? u : path.resolve(baseDir, u));
    for (const role of targets.roles) {
        for (const page of role.pages) {
            const x = targets.extra.get(page) || {};
            const base = Object.assign({ role: role.name, page, url: resolve(targets.pages.get(page)) }, targets.look.get(page));
            if (x.ready) base.ready = x.ready;
            out.push(x.act === undefined ? base : Object.assign(base, { act: parseSteps(typeof x.act === 'string' ? readSteps(page, path.resolve(baseDir, x.act)) : JSON.stringify(x.act)) }));
            for (const [state, u] of Object.entries(x.states || {})) {
                const cell = Object.assign({}, base, { page: page + '__' + state, url: resolve(u), state });
                delete cell.act;
                out.push(cell);
            }
        }
    }
    return out;
}

// design-4, narrowed 2026-11-19 (design-entry-gate §6): the phone width the
// project's render.json already shoots — the narrowest page whose `viewport`
// is PHONE_MAX wide or less — or null. It is the width 關卡 A 題 2 offers and
// the `phone <width>` of the `mockup:` line; it no longer says a phone is
// wanted, since a 412 page can be build's check and not a phone layout.
const PHONE_MAX = 480;
function mobileDeclared(root) {
    let targets;
    try {
        targets = parseTargets(fs.readFileSync(path.join(String(root), '.fankeel', 'render.json'), 'utf8'));
    } catch {
        return null;
    }
    let narrowest = null;
    for (const look of targets.look.values()) {
        const width = look.viewport === undefined ? NaN : Number(String(look.viewport).split(',')[0]);
        if (width <= PHONE_MAX && (narrowest === null || width < narrowest)) narrowest = width;
    }
    return narrowest;
}

// The names of the pages whose `src` globs match any of `paths`, in
// declaration order. Paths are relative to the directory holding
// `.fankeel/render.json`, as `src` is; a `\` is read as `/`, and
// the posix matcher is used so one glob means the same on every platform.
function pagesTouched(targets, paths) {
    const files = (paths || []).map((p) => String(p).replace(/\\/g, '/'));
    const out = [];
    for (const [name, globs] of targets.src) {
        if (files.some((f) => globs.some((g) => path.posix.matchesGlob(f, g)))) out.push(name);
    }
    return out;
}

// A render.json at `file`: `{ targets }`, `{ refusal }` when it cannot be
// read or parsed — the check fails closed — or null when there is none, since
// a project with no render.json is never checked.
function loadTargets(file) {
    let text;
    try {
        text = fs.readFileSync(file, 'utf8');
    } catch (e) {
        if (e.code === 'ENOENT') return null;
        return { refusal: 'render.json: could not read ' + file + ' (' + e.code + ').' };
    }
    try {
        return { targets: parseTargets(text) };
    } catch (e) {
        return { refusal: e.message };
    }
}

// The walk's `stuck:` lines in a render reviewer's return
// (agents/fankeel-render-reviewer.md ## Walkthrough): a flow of design.md's
// flow table it could not finish. Any one refuses the return, whatever its
// first line says — a `disposition: ship` above a stuck walk is a return
// that contradicts itself, and the walk is the part that was observed.
function stuckLines(text) {
    return String(text || '').split(/\r?\n/).map((l) => l.trim()).filter((l) => /^(?:[-*]\s+)?stuck:/.test(l));
}

// The flows a render reviewer's return walked to their end: every
// `walk F<n>: ok` line, bare, listed or with the id backticked, upper-cased,
// each once. A `walk F<n>:` line saying anything but ok walked nothing.
function walkedFlows(text) {
    const out = [];
    for (const raw of String(text || '').split(/\r?\n/)) {
        const m = /^(?:[-*]\s+)?walk\s+`?(F\d+)`?:\s*ok\b/i.exec(raw.trim());
        const id = m ? m[1].toUpperCase() : null;
        if (id && !out.includes(id)) out.push(id);
    }
    return out;
}

// `--render <file>`, the render reviewer's return: null when it ships, else
// the refusal. Relative to the cwd, as the flag was typed. `claimed` is the
// plan's `**Flows:**` for this record (`flowsClaimed`, lib/plantasks.js):
// each needs its `walk F<n>: ok`, because a flow the return leaves out is a
// flow nobody walked (design-19). None given asks for none, as before.
function renderFileRefusal(file, claimed) {
    let text;
    try {
        text = fs.readFileSync(path.resolve(file), 'utf8');
    } catch (e) {
        return '--render: no file at ' + path.resolve(file) + '.';
    }
    const stuck = stuckLines(text);
    if (stuck.length) {
        return '--render ' + file + ': the walk is stuck — ' + stuck.join('; ')
            + '. A flow that does not finish goes back to the implementer like a `fix`; no ruling stands in for it.';
    }
    const walked = walkedFlows(text);
    const want = [...new Set((claimed || []).map((f) => String(f).toUpperCase()))];
    const unwalked = want.filter((f) => !walked.includes(f));
    if (unwalked.length) {
        return '--render ' + file + ': the plan claims ' + unwalked.join(', ') + ' and the return has no `walk F<n>: ok` line for '
            + (unwalked.length > 1 ? 'them' : 'it') + '. Every flow a task\'s `**Flows:**` names is walked to its end before this is recorded; send the render reviewer back over the flows it left out.';
    }
    return renderShips(text) ? null
        : '--render ' + file + ': its first line is not `disposition: ship`, or its `quality:` line is not `quality: ship`. What it found goes back to the implementer before this is recorded.';
}

// The nearest `.fankeel/render.json` at or above `dir`, no higher than `stop`:
// `loadTargets`'s answer with the `dir` it sits in, or null when there is
// none. `cache` holds each directory's answer across calls.
function nearestTargets(dir, stop, cache) {
    if (!within(stop, dir)) return null;
    for (let d = path.resolve(dir); ; d = path.dirname(d)) {
        if (!cache.has(d)) cache.set(d, loadTargets(path.join(d, '.fankeel', 'render.json')));
        const got = cache.get(d);
        if (got) return Object.assign({ dir: d }, got);
        if (path.relative(stop, d) === '' || path.dirname(d) === d) return null;
    }
}

// Which pages the absolute `files` reach, each read against the nearest
// render.json above it with `src` relative to that file's directory:
// `{ pages, hits }`, or `{ refusal }` when one cannot be read or parsed. With
// more than one render.json reached, each page is qualified by its directory
// relative to `stop`, and each path is given relative to `stop`.
function pagesReached(files, stop) {
    const cache = new Map();
    const reached = new Map();
    for (const file of files) {
        const found = nearestTargets(path.dirname(path.resolve(file)), stop, cache);
        if (!found) continue;
        if (found.refusal) return { refusal: found.refusal };
        const rel = posix(path.relative(found.dir, path.resolve(file)));
        let detected = false;
        if (!pagesTouched(found.targets, [rel]).length) {
            const abs = path.resolve(file);
            const kind = uidetect.kindOf(rel, uidetect.readText(abs), { untraced: found.targets.untraced, scriptRefs: uidetect.scriptRefs(path.dirname(abs)) });
            if (kind === 'skip') continue;
            detected = true;
        }
        if (!reached.has(found.dir)) reached.set(found.dir, { targets: found.targets, rels: [], detected: false });
        const got = reached.get(found.dir);
        got.rels.push(rel);
        if (detected) got.detected = true;
    }
    const many = reached.size > 1;
    const pages = [];
    const hits = [];
    for (const [dir, { targets, rels, detected }] of reached) {
        const at = posix(path.relative(stop, dir));
        for (const p of pagesTouched(targets, rels)) pages.push(many ? p + ' (' + (at || '.') + ')' : p);
        if (detected) pages.push(many ? '(detected UI) (' + (at || '.') + ')' : '(detected UI)');
        for (const r of rels) hits.push(many && at ? at + '/' + r : r);
    }
    return { pages, hits };
}

// git names the toplevel by its real path, so the registry root is read the
// same way before the two are compared (a temp directory behind a symlink).
function realPath(p) {
    try { return fs.realpathSync.native(p); } catch (e) { return path.resolve(p); }
}

// The stop `pagesReached` walks up to: the registry root when it holds the
// git toplevel (a workspace of several repositories), else the toplevel; the
// registry root alone when there is no git.
function renderStop(root, top) {
    if (!top) return path.resolve(root);
    return within(root, top) ? path.resolve(root) : path.resolve(top);
}

// What both render seats start from: the registry root and git's toplevel
// by their real paths (null when `cwd` is in no repository), the stop
// between them, and `git`, run in `cwd` with `exec` added to its options,
// which throws as execFileSync does so each seat keeps its own handling.
function renderScope(root, cwd, exec) {
    const base = realPath(root);
    const git = (args) => execFileSync('git', args, Object.assign({ windowsHide: true, cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }, exec));
    // No repository: the registry root is the stop.
    const found = repoRoot(cwd);
    const top = found ? realPath(found) : null;
    return { base, git, top, stop: renderStop(base, top) };
}

// `pagesReached`'s pages and hits, with no render verdict: the refusal, or
// null when they reach none. `pass` is how the caller's command
// takes a `--render <file>`.
function verdictRefusal(reached, pass) {
    if (!reached.pages.length) return null;
    return 'fankeel — this change reaches ' + reached.pages.join(', ') + ' (' + reached.hits.join(', ') + ') and carries no render verdict.'
        + '\nPass ' + pass + ', the render reviewer\'s return, whose first line is `disposition: ship`, which carries `quality: ship` and no `stuck:` line. No ruling stands in for it.';
}

// render-7: every http(s) origin the pages and their states are served from,
// in declaration order, each with the first url seen on it (its `#` dropped:
// that is what gets polled) and the `start` `origins` declares, or null. An
// origin declared with no page on it is listed last, polled at its root.
function originsOf(targets) {
    const out = new Map();
    const add = (u) => {
        if (!/^https?:\/\//.test(u)) return;
        let at;
        try { at = new URL(u).origin; } catch (e) { return; }
        if (!out.has(at)) out.set(at, { origin: at, url: u.split('#')[0], start: null });
    };
    for (const [name, u] of targets.pages) {
        add(u);
        const x = targets.extra.get(name);
        for (const s of Object.values((x && x.states) || {})) add(s);
    }
    for (const o of targets.origins || []) {
        const at = new URL(o.origin).origin;
        if (out.has(at)) out.get(at).start = o.start;
        else out.set(at, { origin: at, url: at + '/', start: o.start });
    }
    return [...out.values()];
}

// The narrow rule a user adds to let a session run `start` with no classifier
// in the way: an allow rule is read before the classifier
// (docs/90-agent/reference/subagents.md:877, fankeel writes no settings).
function allowRule(start) {
    return 'Bash(' + start + ':*)';
}

// The name of the first settings source whose `permissions.allow` holds the
// rule for `start` (the prefix form or the exact form), or null. A source that
// is not JSON is skipped, as Claude Code would not read it either.
function allowedIn(start, sources) {
    const rules = [allowRule(start), 'Bash(' + start + ')'];
    for (const s of sources || []) {
        let conf;
        try { conf = JSON.parse(s.text); } catch (e) { continue; }
        const allow = conf && conf.permissions && conf.permissions.allow;
        if (Array.isArray(allow) && allow.some((r) => rules.includes(r))) return s.name;
    }
    return null;
}

// What `render.js preflight` prints: per origin `up:` or `down: … — <reason>`,
// then its `start:` and `allow:` lines (a down origin with no start says how
// to declare one), and last `ask:` — every origin that is down, or whose start
// no allow rule lets through; `task.js away` asks about those before leaving.
function preflightLines(rows) {
    const lines = [];
    const ask = [];
    for (const r of rows) {
        lines.push(r.up ? 'up: ' + r.origin : 'down: ' + r.origin + ' — ' + r.reason);
        if (r.start === null) {
            if (!r.up) lines.push('  start: none declared — add { "origin": "' + r.origin + '", "start": "<command>" } to render.json origins');
        } else {
            lines.push('  start: ' + r.start);
            lines.push('  allow: ' + allowRule(r.start) + ' — ' + (r.allowedBy ? 'in ' + r.allowedBy : 'not in settings'));
        }
        if (!r.up || (r.start !== null && !r.allowedBy)) ask.push(r.origin);
    }
    lines.push('ask: ' + (ask.length ? ask.join(', ') : 'none'));
    return lines;
}

module.exports = { parseTargets, cells, mobileDeclared, pagesTouched, loadTargets, renderFileRefusal, nearestTargets, pagesReached, renderScope, realPath, verdictRefusal, stuckLines, walkedFlows, originsOf, allowRule, allowedIn, preflightLines, NAME };
