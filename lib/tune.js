'use strict';
// lib/tune.js: the pure half of `scripts/tune.js` — where a `data-block`
// element starts and ends in a file's text, whether an edit stayed inside
// it, the overlay tag spliced into served HTML, a short diff, and the request
// queue read back from its JSONL. No file, socket or clock here.
//
// Blocks are found in the file's text, not a DOM: `data-block="<name>"` has to
// be written literally in the served file, and the element carrying it has to
// close with a matching tag (a void element such as <img> cannot be a block).

const { escape } = require('./reviewcheck.js');
const OVERLAY_TAG = '<script src="/__live/overlay.js"></script>';

// Spliced before the last `</body>`, or appended when there is none. Applied
// to the bytes being served; the file on disk is never touched.
function inject(html) {
    const at = html.toLowerCase().lastIndexOf('</body>');
    return at === -1 ? html + OVERLAY_TAG : html.slice(0, at) + OVERLAY_TAG + html.slice(at);
}

// Every `data-block` name in the text, in document order, once each.
function blockNames(html) {
    return [...new Set([...html.matchAll(/data-block\s*=\s*["']([^"']+)["']/g)].map((m) => m[1]))];
}

// [start, end) of the element carrying data-block="<name>": from its `<` to
// just past its matching close tag, counting nested tags of the same name.
// null when the name is absent or the element never closes.
function blockRange(html, name) {
    const hit = new RegExp('data-block\\s*=\\s*["\']' + escape(name) + '["\']').exec(html);
    return hit ? rangeAt(html, hit.index) : null;
}

// The text of every element carrying data-block="<name>", in document order —
// a phone frame reuses the desktop frame's names, so one name can mean two.
function blockRanges(html, name) {
    const re = new RegExp('data-block\\s*=\\s*["\']' + escape(name) + '["\']', 'g');
    return [...html.matchAll(re)].map((m) => rangeAt(html, m.index));
}

function blockTexts(html, name) {
    return blockRanges(html, name).map((r) => (r ? html.slice(r[0], r[1]) : null));
}

function rangeAt(html, at) {
    const start = html.lastIndexOf('<', at);
    const tag = /^<([A-Za-z][\w-]*)/.exec(html.slice(start));
    if (!tag) return null;
    const re = new RegExp('<(/?)' + tag[1] + '\\b[^>]*>', 'gi');
    re.lastIndex = start;
    let depth = 0;
    let m;
    while ((m = re.exec(html))) {
        if (!m[1] && m[0].endsWith('/>')) continue;
        depth += m[1] ? -1 : 1;
        if (depth === 0) return [start, re.lastIndex];
    }
    return null;
}

// What an edit to block `name` — or to any of a list of them — did outside it.
// `ok` when the text around the block is byte-identical before and after;
// otherwise `touched` names every other block whose own text (with `name` cut
// out of it) changed, or `(區塊外)` when the change sits in markup no block
// owns. A block that vanished or no longer closes is reported as itself.
function outside(before, after, name) {
    const list = [].concat(name);
    for (const n of list) {
        if (!blockRange(before, n) || !blockRange(after, n)) return { ok: false, touched: [n] };
    }
    // Cut every selected block out, every copy of it — a phone frame reuses the
    // desktop frame's names; one nested in another is gone with it.
    const cut = (html) => list.reduce((s, n) => {
        for (let r = blockRange(s, n); r; r = blockRange(s, n)) s = s.slice(0, r[0]) + s.slice(r[1]);
        return s;
    }, html);
    const restA = cut(before);
    const restB = cut(after);
    if (restA === restB) return { ok: true, touched: [] };
    const names = blockNames(restA);
    for (const n of blockNames(restB)) if (!names.includes(n)) names.push(n);
    const changed = names.filter((n) => {
        const x = blockTexts(restA, n);
        const y = blockTexts(restB, n);
        return !x.length || x.length !== y.length || x.some((t, i) => t === null || t !== y[i]);
    });
    // A block that only changed because a block inside it changed is not news.
    const touched = changed.filter((n) => !changed.some((m) => m !== n && contains(restB, n, m)));
    return { ok: false, touched: touched.length ? touched : ['(區塊外)'] };
}

function contains(html, outer, inner) {
    const os = blockRanges(html, outer);
    return blockRanges(html, inner).some((i) => i && os.some((o) => o && o[0] < i[0] && i[1] <= o[1]));
}

// The lines that differ between two texts, after trimming the lines they
// share at both ends: `- ` for the old, `+ ` for the new. Enough to show one
// edit; not a general diff.
function diffLines(a, b) {
    const x = String(a).split('\n');
    const y = String(b).split('\n');
    let head = 0;
    while (head < x.length && head < y.length && x[head] === y[head]) head++;
    let tail = 0;
    while (tail < x.length - head && tail < y.length - head && x[x.length - 1 - tail] === y[y.length - 1 - tail]) tail++;
    const gone = x.slice(head, x.length - tail).map((l) => '- ' + l);
    const came = y.slice(head, y.length - tail).map((l) => '+ ' + l);
    return gone.concat(came).map((l) => l + '\n').join('');
}

// The queue is append-only JSONL: one line when a request arrives
// (`status: 'queued'`, with page, file, block and note), one more each time it
// moves (`taken`, `done`, `rejected`). A request's state is its lines merged
// in order, so the last status wins and the first line's fields stay.
function queueState(text) {
    const byId = new Map();
    for (const line of String(text).split('\n')) {
        if (!line.trim()) continue;
        let row;
        try {
            row = JSON.parse(line);
        } catch (e) {
            continue;
        }
        if (!row || !row.id) continue;
        byId.set(row.id, Object.assign({}, byId.get(row.id), row));
    }
    return [...byId.values()];
}

// A request `wait` hands out stays `taken` until `done` or `drop` settles it;
// one nobody settled for a day is stale — the session that took it is gone —
// and stops counting as in progress (station-50, tune-7). The taken line's own
// `at` is the take time, because a later line's fields win in `queueState`. A
// row whose `at` does not parse is kept, never expired.
const TAKEN_TTL_MS = 24 * 60 * 60 * 1000;
function statusOf(row, now) {
    if (!row || row.status !== 'taken') return row ? row.status : undefined;
    const at = Date.parse(row.at);
    return Number.isFinite(at) && now - at > TAKEN_TTL_MS ? 'expired' : 'taken';
}

// A page as one comparable string: what the static server records for a
// request (`page.html`) and what the browser sends (`/page.html?x=1`) name the
// same page. `/` and a trailing `/` mean that directory's index.html, as
// `resolveInside` in scripts/tune.js has it.
function pageKey(p) {
    let s = String(p === undefined || p === null ? '' : p).split(/[?#]/)[0].replace(/\\/g, '/');
    try {
        s = decodeURIComponent(s);
    } catch (e) {
        // keep it as written
    }
    s = s.replace(/^\/+/, '');
    return s === '' || s.endsWith('/') ? s + 'index.html' : s;
}


// Every `file:line` whose text holds `data-block="<name>"` literally, over
// `sources` — `[{ file, text }]`, `file` as it should be printed. A name built
// by concatenation is not found, and that is the rule: a block live mode can
// point at is one whose source spells its name. The one allowance: when no line
// spells it, the name with its trailing id (digits, a uuid, hex) cut off —
// `row-42` to `row-` — is looked for as the start of a template, `row-${id}`
// or `row-' + id`, on a line with a data-block.
function sourcesOf(sources, name) {
    const needle = 'data-block="' + name + '"';
    const find = (hit) => {
        const out = [];
        for (const { file, text } of sources) {
            String(text).split('\n').forEach((line, i) => {
                if (hit(line)) out.push(file + ':' + (i + 1));
            });
        }
        return out;
    };
    const out = find((line) => line.includes(needle));
    const prefix = String(name).replace(/(?:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|\d+|[0-9a-f]{6,})$/i, '');
    if (out.length || !prefix || prefix === name) return out;
    const re = new RegExp('data-block\\s*=[^>]*?' + escape(prefix) + '(?:\\$\\{|[\'"]\\s*\\+)');
    return find((line) => re.test(line));
}

// The paths whose hash differs between two `{ path: hash }` maps — a path in
// one map only counts as changed — sorted, so a message lists them in one order.
function changedPaths(before, after) {
    const paths = new Set([...Object.keys(before), ...Object.keys(after)]);
    return [...paths].filter((p) => before[p] !== after[p]).sort();
}


// The name a bundler's hashed class goes by in the source: `_tlcaList_1x2y3`
// (Vite CSS Modules) and `Page__tlcaList___1x2y3` (webpack) are `tlcaList`,
// `Button-sc-1x2y3` (styled-components) is `Button`. Any other class, an
// Emotion `css-1x2y3` included, comes back as it is.
function localOf(c) {
    const m = /^_([A-Za-z]\w*?)_[\w-]{5,}$/.exec(c) || /^\w+?__([A-Za-z]\w*?)___[\w-]+$/.exec(c) || /^([A-Za-z]\w*)-sc-\w+$/.exec(c);
    return m ? m[1] : c;
}

// Whether `line` names class `c`: inside a `class="..."` attribute, as a
// quoted literal on its own, or — in a stylesheet — as a `.c` selector. A
// hashed class is named by its source name instead: `styles.tlcaList`,
// `styles['tlcaList']`, `const Button = styled`.
function classHit(line, c, css) {
    const local = localOf(c);
    if (local !== c) {
        const l = escape(local);
        if (new RegExp('styles\\.' + l + '(?![\\w$])|styles\\[[\'"]' + l + '[\'"]\\]|const\\s+' + l + '\\s*=\\s*styled\\b').test(line)) return true;
    }
    const q = escape(c);
    const word = '(?<![\\w-])' + q + '(?![\\w-])';
    if (new RegExp('class="[^"]*' + word).test(line)) return true;
    if (new RegExp('[\'"]' + q + '[\'"]').test(line)) return true;
    return css && new RegExp('\\.' + q + '(?![\\w-])').test(line);
}

// Where to look for an element picked on the page, best first: every line
// that writes its block's `data-block="<block>"` literally, then every line
// naming one of its classes, the lines naming more of them first and the
// earlier of two equal ones first. `max` of them, ten by default. The
// overlay's own `fk-live-` classes are never looked for.
function rankSources(sources, want, max) {
    const limit = max || 10;
    const out = want && want.block ? sourcesOf(sources, want.block) : [];
    const classes = ((want && want.classes) || []).filter((c) => typeof c === 'string' && /^[A-Za-z_][\w-]*$/.test(c) && !c.startsWith('fk-live-'));
    const scored = [];
    for (const { file, text } of classes.length ? sources : []) {
        const css = /\.css$/i.test(file);
        String(text).split('\n').forEach((line, i) => {
            const n = classes.filter((c) => classHit(line, c, css)).length;
            if (n) scored.push({ at: file + ':' + (i + 1), n, order: scored.length });
        });
    }
    scored.sort((a, b) => b.n - a.n || a.order - b.order);
    for (const s of scored) if (!out.includes(s.at)) out.push(s.at);
    return out.slice(0, limit);
}

module.exports = { inject, outside, diffLines, queueState, sourcesOf, changedPaths, rankSources, TAKEN_TTL_MS, statusOf, pageKey };
