'use strict';
// The gate's mockup page for a paired phone (docs/90-agent/todo/phone-html-2.md):
// the files an HTML page under .fankeel/build/ loads, served by the station at
// /station/page/<session>/<path from the project root> so a phone on the
// tailnet can open what tune.js serves on 127.0.0.1 only. The path after the
// session is the project-relative one, so a relative `href="../../assets/x.css"`
// in the page resolves to the same file it does on disk.
const fs = require('node:fs');
const path = require('node:path');
const { readText } = require('./json.js');
const docs = require('./docs.js');
const { readAnswer } = require('./handoff.js');

// View only: no script runs in these pages. That is also why they carry no tune
// overlay, and why a mockup's own code never runs with a paired phone's cookie.
const CSP = "script-src 'none'";
const TYPES = {
    '.html': 'text/html; charset=utf-8', '.htm': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
    '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp',
    '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2',
};
const ROUTE = /^\/station\/page\/([0-9A-Za-z-]+)\/(.+)$/;
const JUDGED_IMG = /-img-\d+\.(?:png|jpe?g|webp|gif)$/i;
const BUILD_URL = /https?:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?\/(?:[^\s"'<>`)\]]*?\/)?(\.fankeel\/build\/[^\s"'<>`)\]]+)/g;

// A task's records (todo-batch design §4): <records bucket>/task-<stamp>/<name>.md, the
// bucket scripts/record.js files them under, shown as plain text so a phone reads it in place.
const RECORD_DIR = /^task-\d{8}T\d{6}$/;
const RECORD_FILE = /^[A-Za-z0-9][A-Za-z0-9._-]*\.md$/;
const TEXT = 'text/plain; charset=utf-8';
const recordsDir = (root) => docs.bucketFor(root, 'records').rel;
function recordMd(root, parts) {
    const dir = recordsDir(root).split('/');
    const n = dir.length;
    return parts.length === n + 2 && dir.every((p, i) => parts[i] === p) && RECORD_DIR.test(parts[n]) && RECORD_FILE.test(parts[n + 1]);
}

function within(base, file) {
    const r = path.relative(base, file);
    return r !== '' && r !== '..' && !r.startsWith('..' + path.sep) && !path.isAbsolute(r);
}

// The file a request for `rel` may read, or null. Under .fankeel/build/ any
// of TYPES; elsewhere in the project only a stylesheet, and not one in a hidden
// directory or node_modules, and a task's records md (recordMd), as plain text.
// A symlink that leads out of the root is out.
function pageFile(root, rel) {
    if (typeof rel !== 'string' || !rel || rel.includes('\0') || rel.includes('\\')) return null;
    const base = path.resolve(root);
    const file = path.resolve(base, rel);
    if (!within(base, file)) return null;
    const parts = path.relative(base, file).split(path.sep);
    const record = recordMd(base, parts);
    const type = record ? TEXT : TYPES[path.extname(file).toLowerCase()];
    if (!type) return null;
    const build = parts[0] === '.fankeel' && parts[1] === 'build';
    const hidden = parts.some((p) => p.startsWith('.') || p === 'node_modules');
    // A judgement's page (scripts/judge.js record) sits beside its record in a
    // directory named judgements, wherever the project's docs bucket puts it,
    // and so do the images record copied there (ask-4 A12, judgement 108:176):
    // `<name>-img-<n>.<png|jpg|jpeg|webp|gif>`, never an svg.
    const near = parts.length > 1 && parts[parts.length - 2] === 'judgements' && !hidden;
    const judged = near && (type === TYPES['.html'] || JUDGED_IMG.test(parts[parts.length - 1]));
    if (!build && !judged && !record && (type !== TYPES['.css'] || hidden)) return null;
    let real;
    try {
        real = fs.realpathSync(file);
        if (!fs.statSync(real).isFile() || !within(fs.realpathSync(base), real)) return null;
    } catch (e) {
        return null;
    }
    return { file: real, type };
}

function pagePath(id, rel) {
    return '/station/page/' + encodeURIComponent(id) + '/' + String(rel).split('/').map(encodeURIComponent).join('/');
}

// The route a file is served at, relative to the root the station serves from,
// or null where the file is the root itself, outside it or on another drive:
// a route that climbs out is one `pageFile` refuses, so none is printed.
function routeOf(root, file) {
    const r = path.relative(path.resolve(root), path.resolve(file));
    if (!within(path.resolve(root), path.resolve(file))) return null;
    return r.split(path.sep).join('/');
}

function parseRoute(pathname) {
    const m = ROUTE.exec(String(pathname || ''));
    if (!m) return null;
    try {
        return { id: m[1], rel: decodeURIComponent(m[2]) };
    } catch (e) {
        return null;
    }
}

// Chat and gate text names a page by the url tune.js printed. When that url's
// path holds .fankeel/build/ it names a file the station can serve; the rest
// of the text, and any url that does not, is left as written.
function rewriteLinks(text, id) {
    return String(text).replace(BUILD_URL, (all, rel) => {
        const m = /^(.*?)([.,;:!?]*)$/.exec(rel);
        let clean = m[1];
        try {
            clean = decodeURIComponent(clean);
        } catch (e) {
            clean = m[1];
        }
        return pagePath(id, clean) + m[2];
    });
}

// The design report's `spec:` page, as the route that serves it.
function mockupHref(id, spec) {
    return /^\.fankeel\/build\/.+\.html$/.test(String(spec || '')) ? pagePath(id, spec) : null;
}

// ---- task record (todo-batch design §4: the session page's 任務卡 tab) ----
// <records bucket>/task-<stamp>/, the directory where a task's stage
// reports, gate answers, land.md, context.md and card.md are filed (the
// task-record flow of todo-batch group D).

// The registry's `started` cut to the directory's stamp: no `-` or `:`, 15 characters.
function recordStamp(started) {
    if (typeof started !== 'string') return null;
    const s = started.replace(/[-:]/g, '').slice(0, 15);
    return /^\d{8}T\d{6}$/.test(s) ? s : null;
}

function cardSections(text) {
    const out = {};
    let at = null;
    for (const line of String(text).split(/\r?\n/)) {
        const h = /^##\s+(.+?)\s*$/.exec(line);
        if (h) { at = h[1]; out[at] = []; continue; }
        if (at !== null) out[at].push(line);
    }
    return out;
}
// `<n>m` or `<h>h<m>m`, as card.md writes a stage's time.
function cardMins(cell) {
    const m = /^(?:(\d+)h)?(\d+)m$/.exec(String(cell).trim());
    return m ? Number(m[1] || 0) * 60 + Number(m[2]) : null;
}
function cardUsd(cell) {
    const m = /(\d+(?:\.\d+)?)/.exec(String(cell));
    return m ? Number(m[1]) : null;
}
function cardCells(line) {
    return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
}
// 檔案 is a list or an indented tree: a line ending in `/` is a directory the
// deeper lines under it sit in. Fence lines and blank lines are not files.
function cardFiles(lines) {
    const out = [];
    const stack = [];
    for (const raw of lines) {
        if (!raw.trim() || /^\s*```/.test(raw)) continue;
        const lead = /^[\s│├└─|*+-]*/.exec(raw)[0].length;
        const name = raw.slice(lead).replace(/`/g, '').trim();
        if (!name) continue;
        while (stack.length && stack[stack.length - 1].lead >= lead) stack.pop();
        const full = stack.map((d) => d.name).join('') + name;
        if (name.endsWith('/')) stack.push({ lead, name });
        else out.push(full);
    }
    return out;
}

// handoff-sweep 共用介面 (F2 writes these). The head is the lines between the
// title and the first `##`: 狀態, then 停下原因 and 最後一題 when not landed.
// null when there is no 狀態 line or its word is not one of the three.
function cardStatus(src) {
    const head = src.split(/^##\s/m)[0];
    const st = /^狀態：\s*(.+?)\s*$/m.exec(head);
    if (!st) return null;
    const stop = /^停在\s+(\S+)$/.exec(st[1]);
    const kind = st[1] === '已收尾' ? 'landed' : st[1] === '收尾沒記錄' ? 'unrecorded' : stop ? 'stopped' : null;
    if (!kind) return null;
    const why = /^停下原因：\s*(.*?)\s*$/m.exec(head);
    const last = /^最後一題：\s*(.*?)\s*$/m.exec(head);
    // A header often holds → itself (Design→Plan): the answer is after the last one.
    const cut = last ? last[1].lastIndexOf('→') : -1;
    return {
        kind, stage: stop ? stop[1] : null, why: why && why[1] ? why[1] : null,
        last: cut > 0 ? { head: last[1].slice(0, cut).trim(), picked: last[1].slice(cut + 1).trim() } : null,
    };
}
// `- a｜b｜c` lines of a section, split on the full-width bar.
function cardBullets(lines) {
    return lines.map((l) => /^\s*[-*]\s+(.*\S)\s*$/.exec(l)).filter(Boolean).map((m) => m[1].split('｜').map((c) => c.trim()));
}
const PROMISE_STATE = { 有實跑: 'run', '只有 commit': 'commit', 沒做: 'none', 劃掉: 'cut' };
// `## 做到了沒`: `- R<n>｜<狀態>｜<承諾原文>｜<證據>`. null when the card has no
// such section (written before it); [] when it says no promise was listed.
function cardPromises(lines) {
    if (!lines) return null;
    const out = [];
    for (const c of cardBullets(lines)) {
        if (c.length < 4 || !/^R\d+$/.test(c[0]) || !Object.hasOwn(PROMISE_STATE, c[1])) continue;
        out.push({ r: c[0], state: PROMISE_STATE[c[1]], text: c.slice(2, -1).join('｜'), evidence: c[c.length - 1] });
    }
    return out;
}
// F2 writes `- 讀不到承諾的證據：<msg>` when it could not read the evidence; the page shows that, not "no promises".
function cardPromisesError(lines) {
    for (const c of cardBullets(lines || [])) {
        const m = /^讀不到承諾的證據：(.*)$/.exec(c.join('｜'));
        if (m) return m[1].trim() || '讀不到';
    }
    return null;
}
// `## 還欠`: `- <你|agent>｜<內容>｜<連結或 無>`.
function cardOwed(lines) {
    if (!lines) return null;
    const out = [];
    for (const c of cardBullets(lines)) {
        if (c.length < 3 || (c[0] !== '你' && c[0] !== 'agent')) continue;
        const link = c[c.length - 1];
        out.push({ who: c[0] === '你' ? 'you' : 'agent', text: c.slice(1, -1).join('｜'), link: link && link !== '無' ? link : null });
    }
    return out;
}
// `設計重來：<n> 次（<停留|退回>）` under the 各站 table; absent when redoCount was null.
function cardRedo(lines) {
    for (const l of lines || []) {
        const m = /^\s*設計重來：(\d+)\s*次（(停留|退回)）/.exec(l);
        if (m) return { n: Number(m[1]), by: m[2] === '停留' ? 'stays' : 'moves' };
    }
    return null;
}

// card.md as the session page draws it. A section it does not find is empty; a
// line it cannot read is skipped.
function parseCardMd(text) {
    const src = String(text || '');
    const sec = cardSections(src);
    const para = (k) => (sec[k] || []).map((l) => l.trim()).filter(Boolean).join('\n');
    const title = /^#\s+任務卡：(.*)$/m.exec(src);
    const stops = (sec['各站'] || []).filter((l) => /^\s*\|/.test(l)).map(cardCells)
        .filter((c) => c.length >= 5 && c[0] !== '站' && !/^:?-+:?$/.test(c[0]))
        .map((c) => {
            const r = /\[[^\]]*\]\(([^)]+)\)/.exec(c[4]);
            return { stage: c[0], date: /^\d{4}-\d{2}-\d{2}$/.test(c[1]) ? c[1] : null, mins: cardMins(c[2]), usd: cardUsd(c[3]), report: r ? r[1] : null };
        });
    const ic = /(\d+)/.exec(para('攔截'));
    const split = /拆出任務：(\d+)/.exec(src);
    const commits = [];
    for (const l of sec.Commit || []) {
        const m = /^\s*[-*]?\s*`?([0-9a-f]{7,40})`?\s+(.+?)\s*$/.exec(l);
        if (m) commits.push({ sha: m[1], subject: m[2] });
    }
    return {
        title: title ? title[1].trim() : '', ask: para('要求'), decide: para('決定'),
        split: split ? Number(split[1]) : null, intercepts: ic ? Number(ic[1]) : null,
        stops, commits, files: cardFiles(sec['檔案'] || []),
        status: cardStatus(src), promises: cardPromises(sec['做到了沒']), promisesError: cardPromisesError(sec['做到了沒']), owed: cardOwed(sec['還欠']), redo: cardRedo(sec['各站']),
    };
}

// One stage's `<stage>-answer.md`: lib/handoff.js readAnswer reads the answer written
// last (one block per gate since handoff-sweep R23; an old file is that object alone).
// The first answer, its question's header, how many more.
function recordAnswer(file) {
    const got = readAnswer(file);
    const a = got && got.answers;
    if (!a || typeof a !== 'object' || Array.isArray(a)) return null;
    const keys = Object.keys(a);
    if (!keys.length) return null;
    const q = Array.isArray(got.questions) ? got.questions.find((x) => x && x.question === keys[0]) : null;
    const v = a[keys[0]];
    return { head: q && typeof q.header === 'string' ? q.header : keys[0], answer: Array.isArray(v) ? v.join(', ') : String(v), more: keys.length - 1 };
}

// What the records directory holds for the task that started at `started`, or
// null when nothing is filed there yet. A directory that is there and cannot be
// read is `error`, kept apart from one that is not there.
function taskRecordOf(root, started) {
    const stamp = recordStamp(started);
    if (!stamp || typeof root !== 'string' || !root) return null;
    const dir = recordsDir(root) + '/task-' + stamp;
    const abs = path.join(root, ...dir.split('/'));
    let names;
    try {
        names = fs.readdirSync(abs);
    } catch (e) {
        return e && (e.code === 'ENOENT' || e.code === 'ENOTDIR') ? null : { dir, files: [], card: null, answers: {}, error: String((e && e.message) || e) };
    }
    const files = names.filter((n) => /\.md$/.test(n)).sort();
    const answers = {};
    for (const n of files) {
        const m = /^(.+)-answer\.md$/.exec(n);
        const got = m ? recordAnswer(path.join(abs, n)) : null;
        if (got) answers[m[1]] = got;
    }
    let card = null;
    let error = null;
    if (files.includes('card.md')) {
        const text = readText(path.join(abs, 'card.md'));
        if (text === null) error = 'card.md could not be read';
        else card = parseCardMd(text);
    }
    return { dir, files, card, answers, error };
}

module.exports = { CSP, pageFile, pagePath, parseRoute, rewriteLinks, mockupHref, routeOf, recordStamp, parseCardMd, taskRecordOf };
