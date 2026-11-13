'use strict';

// The outside sources fankeel has analysed — GitHub repos, videos, accounts
// and articles — keyed so every way of writing one address lands on one row,
// read from each judgement's `sources:` line and from .fankeel/seen.json, and
// drawn as one generated page. The design is Summary 三 of
// docs/90-agent/judgements/2026-11-13-analysed-sources-index.md.

const fs = require('node:fs');
const path = require('node:path');
const docs = require('./docs.js');

const KINDS = ['github', 'video', 'account', 'article'];
const HEADINGS = { github: 'GitHub 專案', video: '影片', account: '帳號、頻道與清單', article: '文章與網頁' };
const PAGE = 'docs/90-agent/reference/seen.md';
const SIDE = '.fankeel/seen.json';
// Query parameters that say who shared a link, not which page it is.
const TRACKING = new Set(['si', 'ref', 'ref_src', 'fbclid', 'gclid', 'feature', 'pp', '_r', '_t']);
const LEAD = /^[\s(<[{"'`（「『【]+/;
const TRAIL = /[\s)>\]}"'`.,;:!?，。、；：！？）」』】]+$/;
// The version suffix: the last `@`, not right after a `/`, then a sha or a date.
const AT = /^(.*[^/])@([0-9a-f]{7,40}|\d{4}-\d{2}-\d{2})$/i;
const SHA = /^[0-9a-f]{7,40}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TOPIC = /影片|文章|貼文|講座|TikTok|YouTube|\b(?:video|article|post|lecture)s?\b|@[A-Za-z0-9_.]{2,}/i;
const SELF = /localhost|127\.0\.0\.1|ntfy|tailscale|\.ts\.net|FanFantom9452/i;

function repo(rest, at) {
    const [owner = '', name = ''] = rest.replace(/[?#].*$/, '').split('/').filter(Boolean);
    const id = name ? owner + '/' + name.replace(/\.git$/i, '') : owner;
    const sha = at && SHA.test(at) ? at.toLowerCase() : null;
    return { kind: 'github', key: id.toLowerCase(), display: id + (sha ? '@' + sha : ''), at: sha };
}

function generic(host, p, params) {
    const kept = [...params].filter(([k]) => !TRACKING.has(k) && !/^utm_/i.test(k))
        .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return host + p + (kept.length ? '?' + kept.map(([k, v]) => k + '=' + v).join('&') : '');
}

// [kind, key] for an address whose host is already lower-cased and stripped.
function classify(host, p, params) {
    if (host === 'youtu.be' && p.length > 1) return ['video', 'youtube.com/watch?v=' + p.slice(1).split('/')[0]];
    if (host === 'youtube.com') {
        if (p === '/watch' && params.get('v')) return ['video', 'youtube.com/watch?v=' + params.get('v')];
        let m = /^\/(?:live|shorts|embed)\/([^/]+)/.exec(p);
        if (m) return ['video', 'youtube.com/watch?v=' + m[1]];
        if (p === '/playlist' && params.get('list')) return ['account', 'youtube.com/playlist?list=' + params.get('list')];
        m = /^\/@([^/]+)/.exec(p);
        if (m) return ['account', 'youtube.com/@' + m[1].toLowerCase()];
        m = /^\/channel\/([^/]+)/.exec(p);
        if (m) return ['account', 'youtube.com/channel/' + m[1]];
    }
    if (host === 'tiktok.com') {
        const m = /^\/@([^/]+)(?:\/(video|photo)\/(\d+))?$/.exec(p);
        if (m && m[2]) return ['video', 'tiktok.com/@' + m[1].toLowerCase() + '/' + m[2] + '/' + m[3]];
        if (m) return ['account', 'tiktok.com/@' + m[1].toLowerCase()];
    }
    // A short link cannot be expanded offline: kept as written, still a video.
    if (host === 'vt.tiktok.com' || host === 'vm.tiktok.com' || (host === 'tiktok.com' && p.startsWith('/t/'))) return ['video', host + p];
    if (host === 'x.com' || host === 'twitter.com') {
        const m = /^\/([^/]+)\/status\/(\d+)/.exec(p);
        if (m) return ['article', 'x.com/' + m[1] + '/status/' + m[2]];
    }
    if (host === 'arxiv.org') {
        const m = /^\/(?:abs|pdf)\/(.+?)(?:v\d+)?(?:\.pdf)?$/.exec(p);
        if (m) return ['article', 'arxiv.org/abs/' + m[1]];
    }
    return ['article', generic(host, p, params)];
}

function normalize(raw) {
    let s = String(raw || '').trim().replace(LEAD, '').replace(TRAIL, '');
    let at = null;
    const m = AT.exec(s);
    if (m) [s, at] = [m[1], m[2]];
    s = s.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '');
    const cut = s.search(/[/?#]/);
    const first = cut < 0 ? s : s.slice(0, cut);
    const host = first.toLowerCase().replace(/^(?:www|m|mobile)\./, '');
    if (host === 'github.com') return repo(s.slice(first.length), at);
    if (!first.includes('.')) return repo(s, at);
    // A sha belongs to a repo; on an address it was part of the path.
    if (at && !DATE.test(at)) [s, at] = [s + '@' + at, null];
    const rest = s.slice(first.length).replace(/#.*$/, '');
    const qi = rest.indexOf('?');
    const p = (qi < 0 ? rest : rest.slice(0, qi)).replace(/\/+$/, '');
    const [kind, key] = classify(host, p, new URLSearchParams(qi < 0 ? '' : rest.slice(qi + 1)));
    return { kind, key, display: key + (at ? '@' + at : ''), at };
}

function parseSources(line) {
    return String(line || '').replace(/^\s*sources\s*:/i, '').split(/,\s+/)
        .map((v) => v.trim()).filter(Boolean).map(normalize);
}

const full = (root, rel) => path.join(root, ...String(rel).split('/'));
const readText = (root, rel) => (rel && fs.existsSync(full(root, rel)) ? fs.readFileSync(full(root, rel), 'utf8') : '');

function judgementFiles(root) {
    const rel = docs.bucketFor(root, 'judgements').rel;
    if (!fs.existsSync(full(root, rel))) return [];
    return fs.readdirSync(full(root, rel)).filter((f) => f.endsWith('.md')).sort().map((f) => rel + '/' + f);
}

function titleOf(text) {
    const m = /^# (.+)$/m.exec(String(text).replace(/^---\r?\n[\s\S]*?\r?\n---/, ''));
    return m ? m[1].trim() : '';
}

function pickOf(text) {
    const at = text.indexOf('\n## Answer');
    const m = /^pick:\s*(.*)$/m.exec(at < 0 ? text : text.slice(at));
    return m ? m[1].trim() : '';
}

// The day a record was made: its `judged`, else the date its file name opens with.
function dateOf(root, rel) {
    const fm = docs.frontmatter(readText(root, rel)) || {};
    const m = /\d{4}-\d{2}-\d{2}/.exec(fm.judged || path.posix.basename(String(rel)));
    return m ? m[0] : '';
}

function readSide(root) {
    let data;
    try {
        data = JSON.parse(fs.readFileSync(full(root, SIDE), 'utf8'));
    } catch (e) {
        if (e.code === 'ENOENT') return { entries: [], notes: {} };
        e.side = true;
        throw e;
    }
    return {
        entries: Array.isArray(data.entries) ? data.entries : [],
        notes: data.notes && typeof data.notes === 'object' ? data.notes : {},
    };
}

function writeSide(root, side) {
    fs.mkdirSync(path.dirname(full(root, SIDE)), { recursive: true });
    fs.writeFileSync(full(root, SIDE), JSON.stringify(side, null, 2) + '\n');
}

// The key a source with no address goes by until its address is found.
const titleKey = (title) => 'title:' + title;

// One entry per time a source was looked at: each `sources:` value of each
// judgement, then each entry of the side file.
function sightings(root) {
    const out = [];
    for (const rel of judgementFiles(root)) {
        const text = readText(root, rel);
        const fm = docs.frontmatter(text) || {};
        if (!fm.sources) continue;
        for (const s of parseSources(fm.sources)) out.push({ ...s, title: null, rel, date: dateOf(root, rel), pick: pickOf(text) });
    }
    for (const e of readSide(root).entries) {
        const s = e.source ? normalize(e.source) : { kind: e.kind, key: titleKey(e.title), display: e.title, at: null };
        out.push({ ...s, kind: e.kind || s.kind, title: e.title || null, rel: e.judgement, date: e.date, pick: pickOf(readText(root, e.judgement)) });
    }
    return out;
}

const byDate = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0);

// One row per key: first and last seen, the newest version and pick, records newest first.
function rows(list, notes) {
    const by = new Map();
    for (const s of [...list].sort(byDate)) {
        if (!by.has(s.key)) {
            by.set(s.key, { kind: s.kind, key: s.key, name: s.at ? s.display.slice(0, -s.at.length - 1) : s.display,
                title: s.title, first: s.date, last: s.date, at: null, pick: '', note: (notes || {})[s.key] || '', records: [] });
        }
        const r = by.get(s.key);
        r.last = s.date;
        if (s.at) r.at = s.at;
        if (s.pick) r.pick = s.pick;
        if (!r.records.some((x) => x.rel === s.rel)) r.records.unshift({ rel: s.rel, date: s.date });
    }
    return [...by.values()].sort((a, b) => (a.last < b.last ? 1 : a.last > b.last ? -1 : a.key < b.key ? -1 : 1));
}

const cell = (s) => String(s || '').replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();
const clip = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

// A pick is a sentence, not a citation: docs-check reads path.ext:N as a cite and wants a quote beside it.
const unCite = (s) => String(s || '').replace(/`?([\w./-]+\.\w+):(\d+(?:-\d+)?)`?/g, '$1 第$2行');

function sourceCell(r) {
    if (r.key.startsWith('title:')) return cell(r.title);
    return '[' + cell(r.name) + '](https://' + (r.kind === 'github' ? 'github.com/' : '') + r.name + ')';
}

function render(list, pageRel) {
    const from = path.posix.dirname(pageRel || PAGE);
    const out = ['---', 'status: generated', 'source_of_truth: generated-by scripts/seen.js', '---', '', '# 看過的外部來源', '',
        '程式生成，不要手改：跑 `node scripts/seen.js gen` 重生。資料來自判決 frontmatter 的 `sources:` 行與 `.fankeel/seen.json`。'];
    for (const kind of KINDS) {
        const mine = list.filter((r) => r.kind === kind);
        if (!mine.length) continue;
        out.push('', '## ' + HEADINGS[kind], '',
            '| 來源 | 第一次看 | 最近一次看 | ' + (kind === 'account' ? '涵蓋到' : '看到哪版') + ' | 結論一句 | 備註 | 紀錄 |',
            '|---|---|---|---|---|---|---|');
        for (const r of mine) {
            const records = r.records.map((x) => '[' + x.date + '](' + path.posix.relative(from, x.rel) + ')').join('、');
            out.push('| ' + [sourceCell(r), r.first, r.last, r.at || '', cell(clip(unCite(r.pick), 160)), cell(r.note), records].join(' | ') + ' |');
        }
    }
    return out.join('\n') + '\n';
}

// Both directions of prefix: an account lists the videos under it, and a
// video with only its account on the table gets the account row.
function find(list, raw) {
    const q = normalize(raw);
    const hits = list.filter((r) => r.key === q.key || r.key.startsWith(q.key + '/') || q.key.startsWith(r.key + '/'));
    const word = String(raw || '').trim().toLowerCase();
    const host = (k) => k.split('/')[0];
    const near = hits.length ? [] : list.filter((r) => (q.kind !== 'github' && r.kind !== 'github' && host(r.key) === host(q.key))
        || (r.title && r.title.toLowerCase().includes(word)) || r.key.includes(word));
    return { query: q, hits, near };
}

// Judgements with no `sources:` line that look like they analysed one: an
// outside address in the first 25 lines of `## Question`, a topic word in the
// H1 or `task:`, or a link from the hand-kept TikTok page while it exists.
function candidates(root) {
    const ts = readText(root, 'docs/90-agent/reference/tiktok-sources.md');
    const listed = new Set(ts.match(/[\w.-]+\.md(?=\))/g) || []);
    const out = [];
    for (const rel of judgementFiles(root)) {
        const text = readText(root, rel);
        const fm = docs.frontmatter(text) || {};
        if (fm.sources) continue;
        const q = text.indexOf('## Question');
        const head = q < 0 ? '' : text.slice(q).split('\n').slice(0, 25).join('\n');
        const urls = [...new Set((head.match(/https?:\/\/[^\s)>\]`'"，。、）」]+/g) || []).filter((u) => !SELF.test(u)))];
        const reasons = [];
        if (urls.length) reasons.push('url');
        if (TOPIC.test(titleOf(text) + ' ' + (fm.task || ''))) reasons.push('topic');
        if (listed.has(path.posix.basename(rel))) reasons.push('tiktok-sources');
        if (reasons.length) out.push({ rel, reasons, urls });
    }
    return out;
}

// The frontmatter with one `sources:` line, merged with any already there; a
// value with the same key replaces the old one, so a backfill can add `@`.
function insertSources(text, raws) {
    const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
    if (!m) throw new Error('no frontmatter to put a sources: line in');
    const lines = m[1].split(/\r?\n/);
    const old = lines.find((l) => /^sources\s*:/i.test(l));
    const all = parseSources(old || '');
    for (const s of raws.map(normalize)) {
        const i = all.findIndex((x) => x.key === s.key);
        if (i < 0) all.push(s);
        else all[i] = s;
    }
    const kept = lines.filter((l) => l !== old);
    return '---\n' + kept.concat('sources: ' + all.map((s) => s.display).join(', ')).join('\n') + '\n---' + text.slice(m[0].length);
}

module.exports = {
    KINDS, HEADINGS, PAGE, SIDE, normalize, parseSources, sightings, rows, render, find, candidates,
    insertSources, readSide, writeSide, dateOf, titleKey,
};
