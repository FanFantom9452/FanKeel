#!/usr/bin/env node
'use strict';

// "Why is it like this": every page that records a moment — decisions, the
// archive, plans, reports, judgements, records, TODO — plus the current pages,
// the ask briefs and git log, newest first, one row per hit with
// the line above and below it. --projects runs it in every project on the registry's project list. No model is dispatched; the station's search
// (lib/docsearch.js) keeps to current pages, this command is the way into the rest.

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { parseArgs } = require('node:util');
const docs = require('../lib/docs.js');
const docsearch = require('../lib/docsearch.js');
const seen = require('../lib/seen.js');
const registry = require('../lib/registry.js');
const projectList = require('../lib/projects.js');

// survey-7: a term that reads as a link — a dotted host, then a path — is
// matched by lib/seen.js's key, so every way of writing one source hits the
// same pages. Any other term keeps the plain substring match.
const URLISH = /^(?:https?:\/\/)?(?:[a-z0-9-]+\.)+[a-z]{2,}\/\S*$/i;
const LINK = /(?:https?:\/\/)?(?:[a-z0-9-]+\.)+[a-z]{2,}\/[^\s)\]>'"`|,]+/gi;

function keyOf(term) {
    return URLISH.test(term) ? seen.normalize(term).key : null;
}

// The keys one line names: a `sources:` line through parseSources and, like
// any other line, its links also through normalize.
function keysOf(line) {
    const keys = [];
    const src = /^sources:\s*(.*)$/i.exec(line.trim());
    if (src) for (const s of seen.parseSources(src[1])) keys.push(s.key);
    for (const m of line.match(LINK) || []) keys.push(seen.normalize(m).key);
    return keys;
}

function lineHits(line, term, key) {
    if (line.toLowerCase().includes(term)) return true;
    return key !== null && keysOf(line).some((k) => k === key || k.startsWith(key + '/'));
}

// why-3 (judgement 2026-11-26-qmd-local-search.md:249): one positional is one
// group, and commas join the names one thing goes by — `search,搜尋`. A group
// is hit when any of its aliases is; every group must still be hit.
function groupsOf(raw) {
    return raw.map((t) => String(t).split(',').map((a) => a.trim()).filter(Boolean))
        .filter((g) => g.length)
        .map((g) => ({ raw: g, terms: g.map((a) => a.toLowerCase()), keys: g.map(keyOf) }));
}

// One boolean per group: does the page, its path included, hold any alias.
function groupHits(rel, text, lines, groups) {
    const hay = (rel + '\n' + text).toLowerCase();
    const has = (t, k) => hay.includes(t) || (k !== null && lines.some((l) => lineHits(l, t, k)));
    return groups.map((g) => g.terms.some((t, i) => has(t, g.keys[i])));
}

// An alias goes into git's -E pattern as itself.
const ERE = /[.*+?^${}()|[\]\\]/g;
const ere = (s) => s.replace(ERE, '\\$&');

const OPTIONS = {
    limit: { type: 'string' },
    project: { type: 'string' },
    projects: { type: 'boolean' },
    files: { type: 'boolean' },
};

const ROLES = ['reference', 'decision', 'archive', 'plan', 'report', 'todo'];
const KIND = { reference: '現行', guide: '現行', decision: '決策', archive: '封存', plan: '計畫', todo: 'TODO' };
const REPORT_KIND = { judgements: '判決', records: '紀錄' };
const LIMIT = 20;
const CUT = 120;
const MAX_BYTES = 512 * 1024;

function fail(msg) {
    process.stdout.write(msg + '\n');
    process.exit(1);
}

// A failed call returns '' but leaves its reason in notes, so format() can say
// the git log was not read instead of letting it pass for no hits.
function git(dir, args, notes) {
    try {
        return execFileSync('git', args, { windowsHide: true, cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 });
    } catch (e) {
        const reason = String(e.stderr || e.message || 'git failed').trim().split(/\r?\n/)[0];
        if (!notes.includes(reason)) notes.push(reason);
        return '';
    }
}

const cut = (s) => {
    const t = String(s).trim();
    return t.length > CUT ? t.slice(0, CUT) + '…' : t;
};

function frontmatterOf(text) {
    const m = /^﻿?---\r?\n([\s\S]*?)\r?\n---/.exec(text);
    return m ? m[1] : '';
}

function kindOf(p) {
    if (p.role !== 'report') return KIND[p.role] || p.role;
    const parts = p.rel.split('/');
    for (const [dir, kind] of Object.entries(REPORT_KIND)) if (parts.includes(dir)) return kind;
    return '報告';
}

// The file name's date, a task id's, a frontmatter date, else the file's
// mtime — no git per file, so a hundred hits stay inside five seconds.
function dateOf(dir, rel, text) {
    let m = /(\d{4}-\d{2}-\d{2})/.exec(rel);
    if (m) return m[1];
    m = /task-(\d{4})(\d{2})(\d{2})T/.exec(rel);
    if (m) return m[1] + '-' + m[2] + '-' + m[3];
    m = /^\s*(?:judged|date|at|last_verified):\s*["']?(\d{4}-\d{2}-\d{2})/m.exec(frontmatterOf(text));
    if (m) return m[1];
    try {
        return fs.statSync(path.join(dir, rel)).mtime.toISOString().slice(0, 10);
    } catch (e) {
        return '';
    }
}

function todoSha(text) {
    const m = /^done:[ \t]*\r?\n(?:[ \t]+.*\r?\n)*?[ \t]+sha:[ \t]*([0-9a-f]{7,40})/m.exec(frontmatterOf(text) + '\n');
    return m ? '→ ' + m[1] : null;
}

function readPage(dir, rel, skipped) {
    const file = path.join(dir, ...rel.split('/'));
    try {
        if (fs.statSync(file).size > MAX_BYTES) {
            skipped.push(rel + ' 過大');
            return null;
        }
        return fs.readFileSync(file, 'utf8');
    } catch (e) {
        skipped.push(rel + ' 讀不了');
        return null;
    }
}

function pageRow(dir, rel, kind, groups, skipped) {
    const text = readPage(dir, rel, skipped);
    if (text === null) return null;
    const lines = text.split(/\r?\n/);
    if (!groupHits(rel, text, lines, groups).every(Boolean)) return null;
    const first = groups[0];
    const at = lines.findIndex((l) => first.terms.some((t, i) => lineHits(l, t, first.keys[i])));
    const near = at < 0 ? [] : [lines[at - 1], lines[at + 1]].filter((l) => l !== undefined && l.trim() !== '').map(cut);
    // judge-8: a judgement's frontmatter `superseded_by:` names the newer one.
    // Real pages wrap it in backticks, which docs.frontmatter leaves on.
    const by = String((docs.frontmatter(text) || {}).superseded_by || '').replace(/[`'"]/g, '').trim();
    return {
        date: dateOf(dir, rel, text),
        kind,
        where: rel + ':' + (at < 0 ? 1 : at + 1),
        text: at < 0 ? docsearch.titleOf(text, rel) : cut(lines[at]),
        around: near,
        link: kind === 'TODO' ? todoSha(text) : null,
        superseded: by ? path.posix.basename(by.replace(/\\/g, '/')).replace(/\.md$/, '') : null,
        page: true,
    };
}

// why-4 (judgement 2026-11-26-qmd-local-search.md:250): one row per file that
// hits at least one group, so the answer page a common word pushed to row 26
// (docs/03-decisions/2026-11-10-why-and-followup.md:31) can rise. `title` is
// whether the file name, the first heading or a pick: line holds any alias.
function fileRow(dir, rel, groups, skipped) {
    const text = readPage(dir, rel, skipped);
    if (text === null) return null;
    const lines = text.split(/\r?\n/);
    const hit = groupHits(rel, text, lines, groups).filter(Boolean).length;
    if (!hit) return null;
    const aliases = groups.flatMap((g) => g.terms.map((t, i) => [t, g.keys[i]]));
    const lineHit = (l) => aliases.some(([t, k]) => lineHits(l, t, k));
    const heading = lines.find((l) => /^#\s/.test(l)) || '';
    const pick = lines.find((l) => /^pick:/i.test(l.trim())) || '';
    return {
        path: rel,
        hit,
        of: groups.length,
        title: [path.posix.basename(rel), heading, pick].some(lineHit),
        lines: lines.filter(lineHit).length,
        date: dateOf(dir, rel, text),
    };
}

// Descending on groups hit, then title, then lines, then date.
function ranked(a, b) {
    return b.hit - a.hit || Number(b.title) - Number(a.title) || b.lines - a.lines || (a.date === b.date ? 0 : a.date < b.date ? 1 : -1);
}

function filesOf(dir, raw) {
    const groups = groupsOf(raw);
    const rows = [];
    const skipped = [];
    if (!docs.read(dir).tree && !docs.detect(dir)) skipped.push('docs 樹（沒有 .fankeel/docs.json，也認不出 docs/ 的樣式）');
    for (const rel of docsearch.pagesOf(dir, ROLES).map((p) => p.rel).concat(briefs(dir))) {
        const r = fileRow(dir, rel, groups, skipped);
        if (r) rows.push(r);
    }
    rows.sort(ranked);
    rows.skipped = skipped;
    return rows;
}

// judge-10 (judgement 2026-11-26-qmd-local-search.md:251): a judgement names
// the older ones it argued from in its frontmatter `related:`, which
// scripts/judge.js copies from the brief. `none (<terms tried>)` names nothing.
const bare = (s) => path.posix.basename(String(s).replace(/[`'"]/g, '').trim().replace(/\\/g, '/')).replace(/\.md$/, '');

function citedBy(dir, rel) {
    const name = bare(rel);
    const out = [];
    for (const p of docsearch.pagesOf(dir, ['report'])) {
        if (kindOf(p) !== '判決' || p.rel === rel) continue;
        let text;
        try {
            text = fs.readFileSync(path.join(dir, ...p.rel.split('/')), 'utf8');
        } catch (e) {
            continue;
        }
        const related = String((docs.frontmatter(text) || {}).related || '').trim();
        if (!related || /^none\b/i.test(related)) continue;
        if (related.split(',').map(bare).includes(name)) out.push({ date: dateOf(dir, p.rel, text), where: p.rel });
    }
    return out.sort((a, b) => (a.date === b.date ? 0 : a.date < b.date ? 1 : -1));
}

// The first term, when it is one existing .md path under a judgements
// directory, is a judgement asked about by path.
function judgementPath(dir, groups) {
    if (!groups.length || groups[0].raw.length !== 1) return null;
    const rel = groups[0].raw[0].replace(/\\/g, '/');
    if (!rel.endsWith('.md') || !rel.split('/').includes('judgements')) return null;
    return fs.existsSync(path.join(dir, ...rel.split('/'))) ? rel : null;
}

function briefs(dir) {
    let names;
    try {
        names = fs.readdirSync(path.join(dir, '.fankeel', 'build', 'ask'));
    } catch (e) {
        return [];
    }
    return names.filter((n) => n.endsWith('-brief.md')).sort().map((n) => '.fankeel/build/ask/' + n);
}

function recordsDir(dir) {
    const { tree } = docs.read(dir);
    const bucket = tree && tree.buckets.find((b) => /(^|\/)records$/.test(b.path));
    return bucket ? bucket.path : null;
}

// A first group that is one tracked file reads that file's history, the other
// groups narrowing it; otherwise one alias of every group must be in the
// commit message. A directory or a bare word like docs is not a file, so it
// keeps its --grep.
function commitRows(dir, groups, notes) {
    const lone = groups[0].raw.length === 1 ? groups[0].raw[0] : null;
    const tracked = lone !== null && git(dir, ['ls-files', '--', lone], notes).split(/\r?\n/).includes(lone.replace(/\\/g, '/'));
    const greps = (tracked ? groups.slice(1) : groups).map((g) => '--grep=(' + g.raw.map(ere).join('|') + ')');
    const args = ['log', '-i', '-E', '--all-match', ...greps, '--format=%x1e%cs %h %s%x1f%(trailers:key=Fankeel-Task,valueonly)'];
    if (tracked) args.push('--follow', '--', lone);
    const records = recordsDir(dir);
    const rows = [];
    for (const chunk of git(dir, args, notes).split('\x1e')) {
        if (!chunk.trim()) continue;
        const [head, trailer = ''] = chunk.split('\x1f');
        const m = /^(\S+) (\S+) ?(.*)$/.exec(head.trim());
        if (!m) continue;
        const task = trailer.trim().split(/\r?\n/)[0];
        const linked = records && task && fs.existsSync(path.join(dir, ...records.split('/'), task));
        rows.push({ date: m[1], kind: 'commit', where: m[2], text: cut(m[3]), around: [], link: linked ? '→ ' + records + '/' + task + '/' : null, page: false });
    }
    return rows;
}

// Newest first; on one date a page sits above a commit.
function newestFirst(a, b) {
    return a.date === b.date ? Number(b.page) - Number(a.page) : a.date < b.date ? 1 : -1;
}

function why(dir, raw) {
    const groups = groupsOf(raw);
    const rows = [];
    const skipped = [];
    if (!docs.read(dir).tree && !docs.detect(dir)) skipped.push('docs 樹（沒有 .fankeel/docs.json，也認不出 docs/ 的樣式）');
    for (const p of docsearch.pagesOf(dir, ROLES)) {
        const r = pageRow(dir, p.rel, kindOf(p), groups, skipped);
        if (r) rows.push(r);
    }
    for (const rel of briefs(dir)) {
        const r = pageRow(dir, rel, 'brief', groups, skipped);
        if (r) rows.push(r);
    }
    const notes = [];
    rows.push(...commitRows(dir, groups, notes));
    rows.sort(newestFirst);
    const asked = judgementPath(dir, groups);
    if (asked) rows.citedBy = citedBy(dir, asked);
    rows.notes = notes;
    rows.skipped = skipped;
    return rows;
}

// why-2: --projects reads the project list beside the registry
// (lib/projects.js) and runs the same search in every listed project that
// keeps a .fankeel/docs.json, each row carrying its project's name. With no
// list it returns null, and main falls back to the one directory as before.
function whyAcross(registryRoot, raw) {
    const listed = projectList.readProjects(registryRoot);
    if (!listed) return null;
    const rows = [];
    const notes = [];
    const skipped = [];
    for (const p of listed) {
        if (!fs.existsSync(path.join(p.path, '.fankeel', 'docs.json'))) {
            skipped.push(p.name + '（沒有 .fankeel/docs.json）');
            continue;
        }
        const got = why(p.path, raw);
        for (const r of got) rows.push({ ...r, project: p.name });
        for (const n of got.notes) notes.push(p.name + ' ' + n);
        for (const k of got.skipped) skipped.push(p.name + ' ' + k);
    }
    rows.sort(newestFirst);
    rows.notes = notes;
    rows.skipped = skipped;
    return rows;
}

function format(raw, rows, limit) {
    const lines = ['why: ' + raw.join(' ') + ' — 最新在前；現行以外都是當時的紀錄'];
    if (!rows.length) lines.push('沒有命中');
    for (const r of rows.slice(0, limit)) {
        lines.push([r.date || '----------', r.kind, ...(r.project ? [r.project] : []), r.where, r.text].join('  ') + (r.link ? '  ' + r.link : '') + (r.superseded ? '  （已被 ' + r.superseded + ' 修正）' : ''));
        for (const a of r.around) lines.push('    ' + a);
    }
    if (rows.length > limit) lines.push('還有 ' + (rows.length - limit) + ' 筆沒列');
    if (rows.citedBy) {
        lines.push('後來引用它的判決：' + (rows.citedBy.length ? '' : '沒有'));
        for (const c of rows.citedBy) lines.push('    ' + c.date + '  ' + c.where);
    }
    const notes = rows.notes || [];
    const skipped = rows.skipped || [];
    lines.push('沒掃的：' + (notes.length ? 'git 紀錄（' + notes.join('；') + '）、' : '') + (skipped.length ? '頁（' + skipped.join('；') + '）、' : '') + '聊天裡的決定');
    return lines.join('\n');
}

// The 共用介面 shape group B's skill names: five columns, two spaces apart.
function formatFiles(raw, rows, limit) {
    const lines = ['why --files: ' + raw.join(' ') + ' — 一檔一列：路徑、命中群組/群組、檔名標題或 pick: 命中、命中行數、日期'];
    if (!rows.length) lines.push('沒有命中');
    for (const r of rows.slice(0, limit)) lines.push([r.path, r.hit + '/' + r.of, r.title ? 'y' : 'n', String(r.lines), r.date || '----------'].join('  '));
    if (rows.length > limit) lines.push('還有 ' + (rows.length - limit) + ' 個檔沒列');
    const skipped = rows.skipped || [];
    lines.push('沒掃的：' + (skipped.length ? '頁（' + skipped.join('；') + '）、' : '') + 'git 紀錄（--files 只列檔，去掉 --files 看 commit）、聊天裡的決定');
    return lines.join('\n');
}

function main(argv) {
    const { values, positionals } = parseArgs({ args: argv, strict: false, allowPositionals: true, options: OPTIONS });
    for (const f of Object.keys(OPTIONS)) {
        if (OPTIONS[f].type === 'string' && values[f] !== undefined && typeof values[f] !== 'string') fail('--' + f + ' needs a value.');
    }
    if (!positionals.length) fail('why.js <詞[,別稱...]或路徑>... [--files] [--limit 20] [--project <dir>] [--projects]');
    if (!groupsOf(positionals).length) fail('why.js: every term is empty — write a word, or aliases joined by commas such as search,搜尋.');
    const limit = values.limit === undefined ? LIMIT : Number(values.limit);
    if (!Number.isInteger(limit) || limit < 1) fail('--limit needs a whole number above 0.');
    const dir = path.resolve(values.project || process.cwd());
    if (values.files) {
        if (values.projects) fail('--files reads one project; drop --projects.');
        process.stdout.write(formatFiles(positionals, filesOf(dir, positionals), limit) + '\n');
        return;
    }
    // record-6's list sits beside the registry; weekly.js:153 finds it the same way.
    const across = values.projects ? whyAcross(registry.findStateRoot(dir) || dir, positionals) : null;
    process.stdout.write(format(positionals, across || why(dir, positionals), limit) + '\n');
}

if (require.main === module) main(process.argv.slice(2));

module.exports = { why, whyAcross, format, groupsOf, groupHits, filesOf, formatFiles, citedBy };
