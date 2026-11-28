'use strict';

// TODO entries, and the one reader every consumer shares.
//
// A project whose `.fankeel/docs.json` declares a bucket with role `todo`, and
// has that folder, keeps one file per entry there and nothing else: no
// `TODO.md` is generated. A project that does not keeps a hand-written
// `TODO.md`. `load` reads either and returns the shapes `entries()` and
// `timings()` give for the hand-written file, so orient, todo-check and the
// station compute what they computed before. Design:
// docs/90-agent/plans/2026-10-02-todo-folder-only-design.md.
//
// The text readers below moved here from `scripts/todo-check.js` unchanged:
// nothing in `lib/` may require `scripts/`, and the station needs them.

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const os = require('node:os');

const docs = require('./docs.js');
const { width } = require('./handoff.js');
const { DONE_HEADING } = require('./plain.js');

// The least an open entry's body holds: where it came from (an incident, a
// session or a sha), what it should become, and what counts as done — enough
// that a reader weeks later need not go to git for the reason. Counted in
// characters once whitespace runs fold to one space; a CJK character is one.
const MIN_BODY_CHARS = 200;

function bodyChars(text) {
    return Array.from(String(text || '').replace(/\s+/g, ' ').trim()).length;
}

// A ready or decision entry says what counts as done on a line of its own.
const DONE_LINE = /^[ \t]*完成條件：/m;

function hasDoneLine(text) {
    return DONE_LINE.test(String(text || ''));
}

// The three buckets, in the order a reader wants them: what can be started now,
// what needs a person before anyone can start, what nobody can move yet. The
// heading carries the classification, so it costs one line of structure per group
// rather than a field on every bullet — and `entries()` was already recording it
// while nothing read it back.
//
// By decision state and not by topic, on purpose. Topic groups read well and
// answer the wrong question: what `init` needs to know is which entries can
// become a task today, and two bullets about one file are as often one that is
// ready and one that is still an argument.
const SECTIONS = ['Ready', 'Needs a decision', 'Blocked', 'Watch'];

// Under these two a `###` is a timing, not a heading, and each takes its own
// conditions. `Waiting` is the heading both replaced on 2026-09-27: a `###`
// under it still groups (so its entries report as unclassified under
// "Waiting", not under the timing's title), and it is never spared as another
// vocabulary.
const TIMED = ['Blocked', 'Watch'];

const RETIRED = 'Waiting';

// A Watch timing is never due: nobody can check its event. What can go stale
// is the decision to keep watching, and sixty days is when it is asked again.
const STALE_DAYS = 60;

// Seven days, and it is a re-read interval rather than an age.
//
// `## Waiting` has shrunk five times in this repository's history — c50a5d5,
// a62863e, 811219c, 3fadc08 and 0004ad5. Four were somebody re-reading the
// section and finding an entry misfiled, and one a question Claude Code's docs
// answered first; none of the five was the thing it named actually happening.
// On 2026-09-18 two did leave that way (cdb240e), and both were found by
// somebody reading the section. It is drained by being read, so the interval
// to measure is the one between readings.
//
// Seven and not the fortnight the documentation sweep runs on, because the
// fortnight caught nothing: on 2026-09-01 the four oldest entries had sat
// eleven days untouched and a fourteen-day window would have reported none of
// them. A window that misses the backlog it was written for is the wrong
// window. Seven reports those four and the one behind them, which is the set
// that prompted this.
const REREAD_DAYS = 7;

// `MM-DD` at the end of the entry, which is what twelve of the sixteen entries
// already carried before anything read them back. No year: it is written by
// hand, and a year is noise 364 days out of 365.
const STAMP = /(?:^|\s)(\d{2})-(\d{2})\.?$/;

// The condition line: a key naming the kind of wait, then what it waits for,
// then the stamp. Anchored at the start of the line — a key buried mid-sentence
// is prose, not a condition. The stamp is stripped off the tail the same way
// `STAMP` finds it. What this cannot do: grade whether the text names anything
// real. `after: it seems worth revisiting.` passes.
const CONDITION = /^(on|after|upstream|if):\s*(.*)$/i;

function conditionAt(text) {
    const m = CONDITION.exec(text.replace(/\s+/g, ' ').trim());
    if (!m) return null;
    const event = m[2].replace(STAMP, '').trim().replace(/\.$/, '').trim();
    return { kind: m[1].toLowerCase(), event: event || null };
}

// A timing's title, in terminal columns rather than characters. A CJK or
// full-width character takes two, so a cap in characters would let a Chinese
// title run twice as wide as an English one. 28 is fourteen Chinese characters
// or twenty-eight letters — the arithmetic AskUserQuestion's header already
// uses, twelve characters or six in CJK.
const MAX_TITLE_WIDTH = 28;

function mmdd(t) {
    const d = new Date(t);
    return String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

// An event that opens with `MM-DD` is a date, and its timing is due from that
// day rather than a week after its stamp — the one kind of event a script can
// judge. The day is the first one on or after the stamp: a `01-05` stamped
// `12-20` is next January.
const DATE = /^(\d{2})-(\d{2})(?!\d)/;

function dateAt(event, stamped) {
    const m = event === null ? null : DATE.exec(event);
    if (!m || stamped === null) return null;
    const month = Number(m[1]);
    const day = Number(m[2]);
    const year = new Date(stamped).getFullYear();
    for (const y of [year, year + 1]) {
        const at = new Date(y, month - 1, day);
        if (at.getMonth() !== month - 1 || at.getDate() !== day) continue;
        if (at.getTime() >= stamped) return at.getTime();
    }
    return null;
}

// Whether the day arithmetic slips a day across a DST transition is untested.
// It matches `docs-audit.js`'s `daysBetween`, and every machine this has run on
// keeps one offset all year, so there has been nothing to observe rather than
// something observed and dismissed.
//
// The most recent `MM-DD` that is not in the future. Read on 5 January, a
// `12-15` is three weeks back and not eleven months forward, and that rollover
// is the only case where a missing year can be got wrong.
function stampAt(text, now) {
    const m = STAMP.exec(text.replace(/\s+/g, ' ').trim());
    if (!m) return null;
    const month = Number(m[1]);
    const day = Number(m[2]);
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    const year = new Date(now).getFullYear();
    for (const y of [year, year - 1]) {
        const at = new Date(y, month - 1, day);
        // A month that rolled over is not a date in *this* year, which is not
        // the same as not being a date. `02-29` is both: invalid in 2025 and
        // the right answer in 2024, so the next candidate still has to be
        // tried. Returning here read a valid leap-day stamp as no stamp at all
        // and failed the run on it.
        if (at.getMonth() !== month - 1 || at.getDate() !== day) continue;
        if (at.getTime() <= now) return at.getTime();
    }
    return null;
}

// A deleted entry leaves no record of what happened to it, and a nobody-said
// deletion is the same failure `entries()` already catches for a stray
// heading — one step earlier. `docs/90-agent/reference/todo-completions.md`
// is where the record goes in TODO.md mode (folder mode keeps it in the entry's `done:`); this page's own role (`reference`) is never
// checked here, only its content.
const COMPLETIONS_PAGE = 'docs/90-agent/reference/todo-completions.md';

// A project whose agent docs live elsewhere says where in its docs.json
// (`completions`); one that says nothing, or whose file does not parse, keeps
// the page above. The default stays a constant because it is the fallback.
function completionsPage(root) {
    try {
        const data = JSON.parse(fs.readFileSync(path.join(root, docs.STATE_DIR, 'docs.json'), 'utf8').replace(/^﻿/, ''));
        const p = data && typeof data.completions === 'string' ? data.completions.replace(/\\/g, '/').replace(/^\.\//, '') : '';
        if (p && !p.startsWith('/') && !p.includes('..')) return p;
    } catch (e) { /* no config, or one that does not parse: the default */ }
    return COMPLETIONS_PAGE;
}

const LINK = /\[[^\]]*\]\(([^)]+)\)/g;
// A scheme, or a bare in-page anchor. Neither is a file in this repository, so
// neither is something this can check.
const EXTERNAL = /^(?:[a-z][a-z0-9+.-]*:|#|\/\/)/i;

// Top-level bullets only. An indented bullet is a continuation of the entry
// above it and is measured as part of it, not as an entry of its own.
//
// `end` is the last line actually folded into the entry — its own bullet line
// until a continuation line extends it — not the line before whatever comes
// next in the file. A caller wanting "this entry's lines, however many it
// wraps over" needs that distinction: the gap between one entry and the next
// can hold a blank line, or the heading that opens the following section, and
// neither belongs to the entry that happens to sit above it.
function entries(text) {
    const lines = text.split(/\r?\n/);
    const out = [];
    let section = '';
    let current = null;
    const close = () => {
        if (current) out.push(current);
        current = null;
    };
    let timing = null;
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (/^#{1,6}\s/.test(line)) {
            close();
            // Under `## Blocked` or `## Watch` a `###` is a timing, not a
            // section: the entries below it wait for the same thing and lift
            // together. Under the retired `## Waiting` it groups too, so its
            // entries are reported under "Waiting". Anywhere else it is a
            // heading like any other, and still unclassified.
            if (/^#{3,6}\s/.test(line) && (TIMED.includes(section) || section === RETIRED)) {
                timing = i + 1;
                continue;
            }
            section = line.replace(/^#+\s*/, '').trim();
            timing = null;
            continue;
        }
        if (/^[-*]\s+\S/.test(line)) {
            close();
            current = { line: i + 1, end: i + 1, section, timing, text: line.replace(/^[-*]\s+/, '') };
            continue;
        }
        if (current && /^\s+\S/.test(line)) {
            current.text += ' ' + line.trim();
            current.end = i + 1;
            continue;
        }
        if (!line.trim()) continue;
        close();
    }
    close();
    return out;
}

function linksIn(text) {
    const out = [];
    LINK.lastIndex = 0;
    let m;
    while ((m = LINK.exec(text)) !== null) {
        const target = m[1].trim().split(/\s+/)[0].replace(/^<|>$/g, '');
        if (!target || EXTERNAL.test(target)) continue;
        out.push(target.split('#')[0]);
    }
    return out;
}

// Every `###` under `## Blocked` or `## Watch`, with the line after it read as
// its condition: the kind of wait, what it waits for, and the day somebody last
// agreed it still does. The first non-blank line is taken whatever it says, so
// a line with a stamp and no key is `unconditioned` rather than `undated` too.
// Blocked is due — `on:` from its date, the others seven days after the stamp;
// Watch is never due and goes stale sixty days after the stamp.
function timings(text, now) {
    const at = now === undefined ? Date.now() : now;
    const lines = text.split(/\r?\n/);
    const found = entries(text);
    const out = [];
    let section = '';
    for (let i = 0; i < lines.length; i++) {
        const h = /^(#{1,6})\s+(.*)$/.exec(lines[i]);
        if (!h) continue;
        if (h[1].length >= 3 && (TIMED.includes(section) || section === RETIRED)) {
            if (section === RETIRED) continue;
            let j = i + 1;
            while (j < lines.length && !lines[j].trim()) j++;
            const next = j < lines.length && !/^#{1,6}\s|^[-*]\s/.test(lines[j]) ? lines[j] : '';
            const cond = next ? conditionAt(next) : null;
            const kind = cond ? cond.kind : null;
            const event = cond ? cond.event : null;
            const stamp = next ? stampAt(next, at) : null;
            const date = kind === 'on' ? dateAt(event, stamp) : null;
            const days = stamp === null ? null : Math.floor((at - stamp) / 86400000);
            const watch = section === 'Watch';
            const due = watch ? false : date !== null ? at >= date : days !== null && days >= REREAD_DAYS;
            const stale = watch && days !== null && days >= STALE_DAYS;
            out.push({ line: i + 1, section, title: h[2].trim(), kind, event, stamp, date, days, due, stale,
                items: found.filter((e) => e.timing === i + 1) });
            continue;
        }
        section = h[2].trim();
    }
    return out;
}

// One entry's due rule, the one `timings` applies to a Blocked heading: an
// `on: MM-DD` condition is due from that day, anything else seven days after
// the stamp. Only Blocked is ever due. `timing` is the entry's condition line
// without its stamp, `stamp` its ISO day; the line is rebuilt the way the index
// writes it (`render`: `<timing>. <MM-DD>.`) and read by the same
// `conditionAt` / `dateAt`: the same rule applied to the entry's own stamp, so a
// heading whose group holds an older stamp can be due in todo-check while one
// entry is not.
// `dueAt` is the moment it falls due, local midnight; null when it never does.
function dueOf(state, timing, stamp, now) {
    const none = { due: false, dueAt: null };
    if (state !== 'blocked' || !ISO.test(String(stamp || ''))) return none;
    const [y, m, d] = stamp.split('-').map(Number);
    const stamped = new Date(y, m - 1, d).getTime();
    const line = String(timing || '').replace(/\s+/g, ' ').trim().replace(/\.$/, '');
    const cond = conditionAt((line ? line + '. ' : '') + stamp.slice(5) + '.');
    const date = cond && cond.kind === 'on' ? dateAt(cond.event, stamped) : null;
    const dueAt = date !== null ? date : stamped + REREAD_DAYS * 86400000;
    return { due: (now === undefined ? Date.now() : now) >= dueAt, dueAt };
}

// ---- entry files -----------------------------------------------------------

// The five states an entry file can carry, and the heading each open one is
// filed under in the generated index.
const STATES = ['ready', 'decision', 'blocked', 'watch', 'done'];
const HEADING = { ready: SECTIONS[0], decision: SECTIONS[1], blocked: SECTIONS[2], watch: SECTIONS[3] };
const STATE_OF = { [SECTIONS[0]]: 'ready', [SECTIONS[1]]: 'decision', [SECTIONS[2]]: 'blocked', [SECTIONS[3]]: 'watch' };
const DISPOSITIONS = ['done', 'measured-no-change', 'abandoned'];
const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const SHA = /^[0-9a-f]{7,40}$/;
const FRONT = /^---\r?\n[\s\S]*?\r?\n---\r?(?:\n|$)/;

function isoDay(ms) {
    const d = new Date(ms);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

// The declared bucket, whether or not the folder exists yet: `migrate` makes it.
function bucketPath(root) {
    const { tree } = docs.read(root);
    const b = tree ? tree.buckets.find((x) => x.role === 'todo') : null;
    return b ? b.path : null;
}

// Folder mode is a declared bucket whose folder exists. Either missing is
// TODO.md mode, the rules a project had before this.
function folderOf(root) {
    const rel = bucketPath(root);
    if (!rel) return null;
    try {
        return fs.statSync(path.join(root, rel)).isDirectory() ? rel : null;
    } catch (e) {
        return null;
    }
}

// `docs.frontmatter` reads `done:`'s indented fields as `done.at` and so on.
// `accept:` is the sha256 of the three sections lint passed (lib/todolint.js
// `acceptHash`); `done.reason` and `done.measured` are what a close without
// a change said and measured.
function parse(text) {
    const fm = docs.frontmatter(text) || {};
    const m = FRONT.exec(text);
    const body = (m ? text.slice(m[0].length) : text).trim();
    const done = fm['done.at'] || fm['done.sha'] || fm['done.disposition']
        ? { at: fm['done.at'] || '', sha: fm['done.sha'] || '', disposition: fm['done.disposition'] || '', session: fm['done.session'] || '',
            reason: fm['done.reason'] || '', measured: fm['done.measured'] || '' }
        : null;
    return {
        label: fm.label || '', title: fm.title || '', description: fm.description || '', state: fm.state || '',
        link: fm.link || '', group: fm.group || '', timing: fm.timing || '', stamp: fm.stamp || '',
        accept: fm.accept || '', done, body,
    };
}

function serialize(e) {
    const lines = ['---'];
    const put = (key, value) => {
        const v = String(value || '').replace(/\s+/g, ' ').trim();
        if (v) lines.push(key + ': ' + v);
    };
    put('label', e.label);
    put('title', e.title);
    put('description', e.description);
    put('state', e.state);
    put('link', e.link);
    put('group', e.group);
    put('timing', e.timing);
    put('stamp', e.stamp);
    put('accept', e.accept);
    if (e.done) {
        lines.push('done:');
        for (const k of ['at', 'sha', 'disposition', 'session', 'reason', 'measured']) {
            const v = String(e.done[k] || '').replace(/\s+/g, ' ').trim();
            if (v) lines.push('  ' + k + ': ' + v);
        }
    }
    lines.push('---');
    const body = String(e.body || '').trim();
    return lines.join('\n') + '\n' + (body ? '\n' + body + '\n' : '');
}

const byId = (a, b) => a.id.localeCompare(b.id, 'en', { numeric: true });

function readFolder(root, folder) {
    let names;
    try {
        names = fs.readdirSync(path.join(root, folder));
    } catch (e) {
        // A folder that is not there holds nothing. Anything else (no permission,
        // an I/O error, a race with something replacing the folder) is not
        // "empty": returning [] would let add pick an id already on disk.
        if (e && e.code === 'ENOENT') return [];
        throw e;
    }
    return names.filter((n) => n.endsWith('.md')).map((n) => Object.assign(
        { id: n.slice(0, -3), file: folder + '/' + n },
        parse(fs.readFileSync(path.join(root, folder, n), 'utf8')),
    )).sort(byId);
}

function slug(s) {
    return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

// `<label>-<n>`, one past the highest `n` that label has in `list`.
function newId(list, label) {
    const base = slug(label) || 'entry';
    const re = new RegExp('^' + base + '-(\\d+)$');
    let n = 0;
    for (const e of list) {
        const m = re.exec(e.id);
        if (m) n = Math.max(n, Number(m[1]));
    }
    return base + '-' + (n + 1);
}

// A title out of a description: its first clause, markdown dropped, cut to
// fit MAX_TITLE_WIDTH with an ellipsis.
function titleOf(text) {
    const plain = String(text || '').replace(/^〔[^〕]*〕/, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
        .replace(/`/g, '').replace(/\s+/g, ' ').trim();
    const head = plain.split(/：| — |: /)[0].trim() || plain;
    let out = '';
    for (const c of head) {
        if (width(out + c) > MAX_TITLE_WIDTH - 1) return out.trim() + '…';
        out += c;
    }
    return out;
}

// The description an open entry carries, in three parts on one line: what is
// there now, what is missing, and what happens if nobody fills it in
// (docs/99-archive/2026-11-13-todo-gap-design.md §1). Each marker once, in
// this order, the first at the very start; every part non-empty once trimmed.
const GAP_MARKERS = ['現在：', '缺什麼：', '不補會怎樣：'];

function gapOf(description) {
    const t = String(description || '').replace(/\s+/g, ' ').trim();
    if (!t.startsWith(GAP_MARKERS[0])) return null;
    const at = [];
    for (const m of GAP_MARKERS) {
        const i = t.indexOf(m);
        if (i === -1 || t.indexOf(m, i + m.length) !== -1) return null;
        at.push(i);
    }
    if (!(at[0] < at[1] && at[1] < at[2])) return null;
    const part = (k) => t.slice(at[k] + GAP_MARKERS[k].length, k + 1 < at.length ? at[k + 1] : t.length).trim();
    const out = { now: part(0), gap: part(1), cost: part(2) };
    return out.now && out.gap && out.cost ? out : null;
}

// A title is `<對象>｜<狀態>`: exactly one full-width bar (U+FF5C) with text on
// both sides.
function barTitle(title) {
    const parts = String(title || '').split('｜');
    return parts.length === 2 && parts[0].trim() !== '' && parts[1].trim() !== '';
}

// One line in TODO.md's shape — an optional `〔label〕`, then the text — as the
// fields of an entry. The station's 記成 TODO and `migrate` both come here. Text
// holding `現在：` after something else is `<title> 現在：… 缺什麼：… 不補會怎樣：…`:
// what comes before the marker is the title, the rest the description.
function fromLine(text, link, state) {
    const t = String(text || '').replace(/\s+/g, ' ').trim();
    const m = /^〔([^〕]+)〕\s*/.exec(t);
    const rest = m ? t.slice(m[0].length) : t;
    const at = rest.indexOf(GAP_MARKERS[0]);
    const title = at > 0 ? rest.slice(0, at).trim() : '';
    const description = at > 0 ? rest.slice(at) : rest;
    return { label: m ? m[1] : '', title: title || titleOf(description), description, state, link: String(link || '').trim() };
}

// The bullet the index prints: the label, the description, and the link
// unless the description already carries it. Never empty — an empty bullet is
// no entry to `entries()`, and `load` pairs bullets with files by position.
function bulletOf(e) {
    const link = e.link && !e.description.includes('](' + e.link)
        ? ' — [' + (e.link.split('#')[0].split('/').pop() || e.link) + '](' + e.link + ').'
        : '';
    return ((e.label ? '〔' + e.label + '〕' : '') + e.description + link).trim() || e.id;
}

// The index `load()` reads in memory and never writes: the four headings
// always, open entries by id under their state's heading, Blocked and Watch
// entries under one `### <group>` per group and timing, whose next line is the
// timing and the oldest stamp as MM-DD. An entry with a state outside the five
// is not printed; todo-check names it. `order` is the ids in bullet order.
function render(root, list, folder) {
    const open = list.filter((e) => e.state !== 'done');
    const out = ['# TODO', ''];
    const order = [];
    const bullet = (e) => {
        order.push(e.id);
        return '- ' + bulletOf(e);
    };
    for (const state of ['ready', 'decision']) {
        out.push('## ' + HEADING[state], '');
        for (const e of open.filter((x) => x.state === state)) out.push(bullet(e), '');
    }
    for (const state of ['blocked', 'watch']) {
        out.push('## ' + HEADING[state], '');
        const mine = open.filter((x) => x.state === state);
        const loose = mine.filter((e) => !e.group);
        for (const e of loose) out.push(bullet(e));
        if (loose.length) out.push('');
        const groups = [];
        for (const e of mine.filter((x) => x.group)) {
            const key = e.group + '\n' + (e.timing || '');
            let g = groups.find((x) => x.key === key);
            if (!g) {
                g = { key, group: e.group, timing: e.timing || '', items: [] };
                groups.push(g);
            }
            g.items.push(e);
        }
        for (const g of groups) {
            const stamps = g.items.map((e) => e.stamp).filter((s) => ISO.test(s)).sort();
            const cond = [g.timing ? g.timing.replace(/\.$/, '') + '.' : '', stamps.length ? stamps[0].slice(5) + '.' : '']
                .filter(Boolean).join(' ');
            out.push('### ' + g.group);
            if (cond) out.push(cond);
            out.push('');
            for (const e of g.items) out.push(bullet(e));
            out.push('');
        }
    }
    while (out[out.length - 1] === '') out.pop();
    return { text: out.join('\n') + '\n', order };
}

// The one way an entry file is made. Ids are never reused: an existing file
// is a refusal, and a deleted one is todo-check's.
function add(root, fields) {
    const folder = folderOf(root);
    if (!folder) throw new Error('no todo folder under ' + root);
    const state = fields.state || 'decision';
    if (!STATES.includes(state) || state === 'done') {
        throw new Error('state is one of ready, decision, blocked, watch — not "' + state + '"');
    }
    const description = String(fields.description || '').replace(/\s+/g, ' ').trim();
    if (!description) throw new Error('a description is required: it is the line the index shows');
    const title = String(fields.title || titleOf(description)).trim();
    if (width(title) > MAX_TITLE_WIDTH) {
        throw new Error('title is ' + width(title) + ' columns, cap is ' + MAX_TITLE_WIDTH + ' — a CJK character counts two');
    }
    const id = fields.id || newId(readFolder(root, folder), fields.label);
    if (!ID.test(id)) throw new Error('"' + id + '" is not a lowercase kebab id');
    const file = folder + '/' + id + '.md';
    const full = path.join(root, file);
    if (fs.existsSync(full)) throw new Error(id + ' already exists; ids are never reused');
    const accept = String(fields.accept || '');
    if (accept && !ACCEPT.test(accept)) throw new Error('accept: is a 64-hex sha256, not "' + accept + '"');
    fs.writeFileSync(full, serialize({
        label: fields.label || '', title, description, state, link: fields.link || '', group: fields.group || '',
        timing: fields.timing || '', stamp: fields.stamp || '', accept, done: null, body: fields.body || '',
    }));
    return { id, file, path: full };
}

// todo-acceptance §4 (docs/90-agent/plans/2026-11-28-todo-acceptance-design.md):
// an entry in the three sections closes only on evidence. Every check runs,
// every one that fails is a line of the refusal, and nothing is written; the
// diff checks run over whichever named commits exist and have a parent, so
// only a close with no such commit skips them.
const ACCEPT = /^[0-9a-f]{64}$/;
const ACCEPT_HEADING = /^## 驗收[ \t]*$/m;
const PLUGIN_ROOT = path.resolve(__dirname, '..');
const SKIP_ADDED = /\.skip\b|\.todo\b|\bskip:|--no-verify/;
const TEST_CALL = /\b(?:test|it)\(/g;
const LIMIT_LINE = /^\s*(?:(?:const|let|var)\s+)?([A-Za-z_$][\w$.]*)\s*[:=]\s*(\d+(?:\.\d+)?)\s*[,;]?\s*(?:\/\/.*)?$/;
// Git's own message when discovery found no repository, whether it ran out of
// parents or stopped at a mount point; LC_ALL=C keeps it English. Not the bare
// "not a git repository": a GIT_DIR naming nothing says that too, and that is
// unread history.
const NO_REPO = /not a git repository \(or any (?:of the parent directories|parent up to mount point)/;

function git(root, args) {
    return execFileSync('git', args, { cwd: root, encoding: 'utf8', windowsHide: true,
        env: Object.assign({}, process.env, { LC_ALL: 'C' }),
        stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 });
}

function gitOk(root, args) {
    try {
        git(root, args);
        return true;
    } catch (e) {
        return false;
    }
}

const short = (sha) => String(sha).slice(0, 9);
const firstLine = (err) => String((err && err.stderr) || (err && err.message) || err).trim().split(/\r?\n/)[0];
const norm = (p) => String(p || '').replace(/\\/g, '/').replace(/^\.\//, '').replace(/\/+$/, '');
const under = (file, p) => file === p || file.startsWith(p + '/');

// Under the acceptance rules once it has an `accept:`, a `## 驗收`, or any
// commit of its file ever carried an `accept:` line: deleting both from the
// working copy does not turn a locked entry back into a legacy one. Only git's
// repository-discovery failure ("not a git repository (or any of the parent
// directories" / "(or any parent up to mount point") means no history; any
// other git failure, including the bare "not a git repository", is unread history.
function lockedOf(root, file, e) {
    if (e.accept || ACCEPT_HEADING.test(e.body)) return true;
    try {
        return git(root, ['log', '--format=%H', '-G', '^accept: [0-9a-f]{64}', '--', file]).trim() !== '';
    } catch (err) {
        if (NO_REPO.test(String(err.stderr || ''))) return false;
        throw new Error('accept: could not read the history of ' + file + ' (' + firstLine(err) + '), so it may once have been locked');
    }
}

// The commits a close names, oldest first; `base` is the first parent of the
// oldest, and `paths` every file the range changed with its status letter.
// Each diff is `<c>^ <c>`, so a merge commit counts as its whole branch.
function rangeOf(root, file, sha, commits) {
    const fails = [];
    const named = Array.from(new Set([sha].concat(commits || []).map((s) => String(s || '').trim()).filter(Boolean)));
    const full = [];
    for (const n of named) {
        if (!SHA.test(n)) {
            fails.push('commit ' + n + ': not a commit sha');
            continue;
        }
        if (!gitOk(root, ['cat-file', '-e', n + '^{commit}'])) {
            fails.push('commit ' + n + ': no such commit (git cat-file -e ' + n + '^{commit} failed)');
            continue;
        }
        const id = git(root, ['rev-parse', n + '^{commit}']).trim();
        if (!gitOk(root, ['merge-base', '--is-ancestor', id, 'HEAD'])) {
            fails.push('commit ' + short(id) + ': not an ancestor of HEAD');
            continue;
        }
        full.push(id);
    }
    if (!full.length) return { fails: fails.length ? fails : ['--sha <commit> is required: the durable link to the work'] };
    const depth = new Map(full.map((id) => [id, Number(git(root, ['rev-list', '--count', id]).trim())]));
    full.sort((a, b) => depth.get(a) - depth.get(b));
    const start = full[0];
    const parented = full.filter((id) => {
        if (gitOk(root, ['cat-file', '-e', id + '^{commit}^'])) return true;
        fails.push('commit ' + short(id) + ': ' + (id === start ? 'the range starts at the root commit' : 'a root commit')
            + ', so there is no base to check against');
        return false;
    });
    const base = parented[0] === start ? git(root, ['rev-parse', start + '^']).trim() : '';
    const filedBy = git(root, ['log', '--format=%H', '--diff-filter=A', '--', file]).trim().split(/\r?\n/).filter(Boolean);
    const first = filedBy[filedBy.length - 1];
    if (!first) fails.push(file + ': never committed, so no commit can be later than it');
    else if (first === start || !gitOk(root, ['merge-base', '--is-ancestor', first, start])) {
        fails.push('commit ' + short(start) + ': not later than ' + short(first) + ', the commit that filed ' + file);
    }
    // -z: without it git quotes a non-ASCII path ("docs/\350\252\252...") and
    // a CJK 要做的 path never matches.
    const paths = new Map();
    for (const id of parented) {
        const f = git(root, ['diff', '--name-status', '--no-renames', '-z', id + '^', id]).split('\0');
        for (let i = 0; i + 1 < f.length; i += 2) if (/^[A-Z]/.test(f[i])) paths.set(norm(f[i + 1]), f[i][0]);
    }
    return { fails, commits: parented, start, base, paths };
}

// One commit's change to one file as -U0 hunks, removed and added lines apart.
function hunks(root, id, file) {
    const out = [];
    let h = null;
    for (const line of git(root, ['diff', '-U0', '--no-color', '--no-renames', id + '^', id, '--', file]).split(/\r?\n/)) {
        if (line.startsWith('@@')) {
            h = { removed: [], added: [] };
            out.push(h);
        } else if (h && line.startsWith('-')) h.removed.push(line.slice(1));
        else if (h && line.startsWith('+')) h.added.push(line.slice(1));
    }
    return out;
}

// limit: within a hunk a line carrying a number may only move unchanged, or
// lower the plain literal assigned to the same name. Pairing the i-th removed
// line with the i-th added one let `1e3`, `100 * 2`, `Infinity`, a line
// inserted above and a deleted cap through.
function raised(list) {
    const digit = (s) => /\d/.test(s);
    const take = (arr, i) => arr.splice(i, 1)[0];
    const out = [];
    for (const h of list) {
        const removed = h.removed.slice();
        const added = h.added.slice();
        for (let i = removed.length - 1; i >= 0; i--) {
            const j = added.indexOf(removed[i]);
            if (j >= 0) {
                take(removed, i);
                take(added, j);
            }
        }
        for (let i = removed.length - 1; i >= 0; i--) {
            const was = LIMIT_LINE.exec(removed[i]);
            const j = was ? added.findIndex((a) => {
                const now = LIMIT_LINE.exec(a);
                return now && now[1] === was[1] && Number(now[2]) < Number(was[2]);
            }) : -1;
            if (j >= 0) {
                take(removed, i);
                take(added, j);
            }
        }
        const left = removed.filter(digit);
        const now = added.map((s) => s.trim()).filter(Boolean).join(' | ') || '(deleted)';
        for (const r of left) out.push(r.trim() + ' → ' + now);
        if (!left.length) for (const a of added.filter(digit)) out.push('added ' + a.trim());
    }
    return out;
}

// skip: an added .skip / .todo / skip: / --no-verify, or fewer test( and it(
// calls than before.
function skipped(list) {
    const out = [];
    const calls = (lines) => lines.reduce((s, l) => s + (l.match(TEST_CALL) || []).length, 0);
    let lost = 0;
    for (const h of list) {
        for (const a of h.added) if (SKIP_ADDED.test(a)) out.push('added ' + a.trim());
        lost += calls(h.removed) - calls(h.added);
    }
    if (lost > 0) out.push('removed ' + lost + ' test(/it( call' + (lost === 1 ? '' : 's'));
    return out;
}

// 要做的 has to be touched; touch:, limit: and skip: must not be.
function workFails(root, range, sec) {
    const fails = [];
    const changed = Array.from(range.paths.keys());
    const counted = sec.todo.filter((t) => t.counts).map((t) => norm(t.path));
    if (!changed.some((f) => counted.some((p) => under(f, p)))) {
        fails.push('要做的: the range ' + range.commits.map(short).join(',') + ' changes none of '
            + (counted.length ? counted.join(', ') : '(no path that counts)'));
    }
    for (const f of sec.forbid) {
        const p = norm(f.path);
        const hit = range.commits.filter((id) => git(root, ['diff', '--name-only', '--no-renames', '-z', id + '^', id, '--', p]).trim() !== '');
        if (!hit.length) continue;
        if (f.kind === 'touch') {
            fails.push('touch: ' + p + ' — changed by ' + hit.map(short).join(','));
            continue;
        }
        const list = [].concat(...hit.map((id) => hunks(root, id, p)));
        for (const x of (f.kind === 'limit' ? raised(list) : skipped(list))) fails.push(f.kind + ': ' + p + ' — ' + x);
    }
    return fails;
}

const TEST_FILE = /(^|\/)(tests?|__tests__)\/|\.(test|spec)\.[cm]?[jt]sx?$/;

// runCheck hands back `node` as process.execPath; the entry's own words name it.
const cmdOf = (item) => (item.argv || [item.raw]).join(' ');

// run: green and measure: met, in the tree as it is now.
function acceptFails(root, sec) {
    const { runCheck } = require('./todolint.js');
    const fails = [];
    for (const item of sec.accept) {
        if (item.kind !== 'run' && item.kind !== 'measure') continue;
        const r = runCheck(item, { root, plugin: PLUGIN_ROOT });
        if (r.ok) continue;
        fails.push(item.kind === 'run'
            ? 'run: ' + cmdOf(item) + ' — exit ' + r.exit + ', needs 0'
            : 'measure: ' + cmdOf(item) + ' — printed ' + (r.number === null ? 'no number' : r.number) + ', needs ' + item.op + ' ' + item.num);
    }
    return fails;
}

// 基準要紅: the base with only the range's added or changed test files laid
// on it. A run: still green there tests nothing the range changed — the
// assert(true) a commit adds to certify itself.
function baseRed(root, range, runs) {
    const { runCheck } = require('./todolint.js');
    if (!runs.length) return [];
    const fails = [];
    const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'fankeel-todo-base-'));
    const tree = path.join(scratch, 'tree');
    const link = path.join(tree, 'node_modules');
    let linked = false;
    try {
        git(root, ['worktree', 'add', '--detach', '--quiet', tree, range.base]);
        for (const [p, status] of range.paths) {
            if (status === 'D' || !TEST_FILE.test(p)) continue;
            const src = path.join(root, p);
            if (!fs.existsSync(src)) continue;
            fs.mkdirSync(path.dirname(path.join(tree, p)), { recursive: true });
            fs.copyFileSync(src, path.join(tree, p));
        }
        const modules = path.join(root, 'node_modules');
        if (fs.existsSync(modules) && !fs.existsSync(link)) {
            fs.symlinkSync(modules, link, 'junction');
            linked = true;
        }
        const plugin = path.resolve(PLUGIN_ROOT) === path.resolve(root) ? tree : PLUGIN_ROOT;
        for (const item of runs) {
            if (runCheck(item, { root: tree, plugin }).ok) {
                fails.push('run: ' + cmdOf(item) + ' — green on the base ' + short(range.base)
                    + ' with only the range\'s test files, so it does not test the change');
            }
        }
    } catch (err) {
        fails.push('base: could not check out ' + short(range.base) + ' — ' + firstLine(err));
    } finally {
        // The junction goes first: a recursive remove that follows it would
        // empty the project's own node_modules.
        if (linked) try { fs.unlinkSync(link); } catch (err) { /* removed with the tree */ }
        try { git(root, ['worktree', 'remove', '--force', tree]); } catch (err) { /* removed below */ }
        try { fs.rmSync(scratch, { recursive: true, force: true }); } catch (err) { /* the next npm run clean */ }
        try { git(root, ['worktree', 'prune']); } catch (err) { /* nothing registered */ }
    }
    return fails;
}

// What the user said in one transcript: each message they typed, and each
// AskUserQuestion answer from the `answers` map Claude Code records on the
// tool result — never the question, the options' text Claude wrote, or a
// subagent's lines. The typed messages come from the caller's `turnsOf`
// (lib/conversation.js); without one, only the answers are heard.
function heardIn(file, turnsOf) {
    const entries = [];
    for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
        if (!line.trim()) continue;
        try {
            entries.push(JSON.parse(line));
        } catch (err) { /* a torn last line */ }
    }
    const out = typeof turnsOf !== 'function' ? [] : turnsOf(entries).turns.filter((t) => t.kind === 'user').map((t) => t.text);
    const asked = new Set();
    for (const en of entries) {
        if (!en || en.isSidechain === true || !en.message || !Array.isArray(en.message.content)) continue;
        for (const b of en.message.content) {
            if (!b) continue;
            if (en.type === 'assistant' && b.type === 'tool_use' && b.name === 'AskUserQuestion') asked.add(b.id);
            if (en.type !== 'user' || b.type !== 'tool_result' || !asked.has(b.tool_use_id)) continue;
            const map = en.toolUseResult && en.toolUseResult.answers;
            if (map && typeof map === 'object') for (const v of Object.values(map)) if (typeof v === 'string') out.push(v);
        }
    }
    return out;
}

// A quote or a title is heard only whole: some occurrence in one thing the
// user said has the start or end of that message, whitespace or punctuation
// on both sides. 「回答功能改版」 does not say 「回答功能」 — a decision
// entry's user: quote is its title, and a longer different phrase that
// happens to contain it is not the user's word on it.
const flat = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const BOUND = /[\s，。、！？；：,.!?;:「」『』"'()（）[\]【】《》<>]/;
const edge = (ch) => ch === undefined || BOUND.test(ch);
function heard(list, words) {
    const w = flat(words);
    if (!w) return false;
    return list.some((t) => {
        const s = flat(t);
        for (let i = s.indexOf(w); i !== -1; i = s.indexOf(w, i + 1)) {
            if (edge(s[i - 1]) && edge(s[i + w.length])) return true;
        }
        return false;
    });
}

// The transcript is the one Claude Code wrote under <config>/projects/:
// a file anywhere else — .fankeel/build/, a record — is no evidence. Both
// sides are compared as real paths, so a link inside projects/ to a file
// outside it is outside. A session is looked up through the caller's
// `o.transcriptOf` (lib/detail.js), and without one finds no transcript:
// requiring detail.js, conversation.js or live.js from here closes an import
// cycle through lib/handoff.js (tests/map-reading-order.test.js), so the
// config dir is live.js liveConfigDir's one line.
function transcriptFor(o) {
    const real = (p) => {
        try {
            return fs.realpathSync(p);
        } catch (err) {
            return path.resolve(p);
        }
    };
    const config = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');
    const projects = path.resolve(config, 'projects');
    let file = o.transcript ? path.resolve(String(o.transcript)) : null;
    if (!file && o.session && typeof o.transcriptOf === 'function') file = o.transcriptOf(config, String(o.session));
    if (!file) {
        return { fails: [o.session
            ? 'user: no transcript for session ' + o.session + ' under ' + projects
            : 'user: --session <id> is required — user: lines and abandoned / measured-no-change are checked against that session\'s transcript'] };
    }
    const rel = path.relative(real(projects), real(file));
    if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) {
        return { fails: ['user: ' + file + ' is not under ' + projects + ' — only a transcript Claude Code wrote counts'] };
    }
    try {
        return { fails: [], said: heardIn(file, o.turnsOf) };
    } catch (err) {
        return { fails: ['user: cannot read ' + file + ' — ' + firstLine(err)] };
    }
}

// Every check a locked entry's close runs. `done` runs the whole of §4;
// abandoned and measured-no-change run no run: and need the user to have
// named the entry, and measured-no-change a measure: that printed a number.
function verifyClose(root, file, e, o, disposition) {
    const { sections, acceptHash, runCheck } = require('./todolint.js');
    const fails = [];
    if (!ACCEPT.test(e.accept)) fails.push('accept: missing — file the entry through todo.js new or rewrite');
    else if (acceptHash(e.body) !== e.accept) {
        fails.push('accept: ' + e.accept.slice(0, 12) + '… does not match the three sections — they changed after lint; use todo.js rewrite');
    }
    const sec = sections(e.body);
    const range = rangeOf(root, file, o.sha, o.commits);
    fails.push(...range.fails);
    const users = sec.accept.filter((a) => a.kind === 'user');
    let said = null;
    if (disposition !== 'done' || users.length) {
        const t = transcriptFor(o);
        fails.push(...t.fails);
        said = t.said || null;
    }
    let measured = '';
    if (disposition === 'done') {
        const diffed = range.commits && range.commits.length;
        if (diffed) fails.push(...workFails(root, range, sec));
        const red = acceptFails(root, sec);
        fails.push(...red);
        if (diffed && range.base && !red.length) fails.push(...baseRed(root, range, sec.accept.filter((a) => a.kind === 'run')));
        if (said) {
            for (const u of users) {
                if (!heard(said, u.quote)) {
                    fails.push('user: 「' + u.quote + '」 (' + u.path + ') — not in anything the user typed or answered in '
                        + (o.session ? 'session ' + o.session : 'the transcript'));
                }
            }
        }
    } else {
        if (said && !heard(said, e.title)) {
            fails.push(disposition + ': the user never named 「' + e.title + '」 in the transcript — closing it '
                + (disposition === 'abandoned' ? 'as abandoned' : 'without a change') + ' needs their words');
        }
        if (disposition === 'measured-no-change') {
            const got = [];
            for (const m of sec.accept.filter((a) => a.kind === 'measure')) {
                const r = runCheck(m, { root, plugin: PLUGIN_ROOT });
                if (r.number !== null) got.push(cmdOf(m) + ' = ' + r.number);
            }
            if (!got.length) fails.push('measured-no-change: no measure: line printed a number');
            measured = got.join('; ');
        }
    }
    return { fails, measured };
}

// Closing is a state, not a deletion: the file stays, with the commit that
// closed it and, where known, the session. A locked entry (`lockedOf`) is
// closed only when `verifyClose` finds nothing; its refusal is one line per
// check that failed.
function close(root, id, opts) {
    const folder = folderOf(root);
    if (!folder) throw new Error('no todo folder under ' + root);
    const file = folder + '/' + id + '.md';
    const full = path.join(root, file);
    let text;
    try {
        text = fs.readFileSync(full, 'utf8');
    } catch (e) {
        throw new Error('no entry ' + id + ' in ' + folder);
    }
    const e = parse(text);
    const o = opts || {};
    const hasRecord = typeof o.record === 'string' && o.record.trim() !== '';
    const wasDone = e.state === 'done';
    if (wasDone) {
        if (!hasRecord) throw new Error(id + ' is already done');
        if (recordOf(e.body)) throw new Error(id + ' is already done and already has a 完成紀錄');
    }
    if (!SHA.test(String(o.sha || ''))) throw new Error('--sha <commit> is required: the durable link to the work');
    const disposition = o.disposition || 'done';
    if (!DISPOSITIONS.includes(disposition)) throw new Error('disposition is one of ' + DISPOSITIONS.join(', '));
    let measured = '';
    if (!wasDone && lockedOf(root, file, e)) {
        const v = verifyClose(root, file, e, o, disposition);
        if (v.fails.length) throw Object.assign(new Error(v.fails.join('\n')), { checks: true });
        measured = v.measured;
    }
    if (!wasDone) {
        e.state = 'done';
        e.done = { at: o.at || isoDay(Date.now()), sha: o.sha, disposition, session: o.session || '',
            reason: o.reason || '', measured };
    }
    if (hasRecord) {
        const commits = (Array.isArray(o.commits) && o.commits.length ? o.commits : [o.sha]);
        for (const s of commits) if (!SHA.test(String(s))) throw new Error('--commits entry is not a commit sha: ' + s);
        e.body = (e.body ? e.body + '\n\n' : '') + DONE_HEADING + '\n\n' + o.record.trim() + '\n\n' + commits.map((s) => '- commit ' + s).join('\n');
    }
    fs.writeFileSync(full, serialize(e));
    return { id, file, done: !wasDone };
}

// The kinds of timing each timed state takes — the split todo-check's
// CONDITIONS makes under ## Blocked and ## Watch.
const TIMING_KINDS = { blocked: ['on', 'after', 'upstream'], watch: ['if'] };

// Changes an open entry in place: its timing, group or stamp, and a paragraph
// `YYYY-MM-DD <text>` appended after its body. The body's existing text is
// never rewritten and a closed entry is never touched. Every check runs before
// anything is written. `before` is the file as it was, so a caller that
// refuses the result can put it back.
function amend(root, id, opts) {
    const folder = folderOf(root);
    if (!folder) throw new Error('no todo folder under ' + root);
    if (!ID.test(String(id || ''))) throw new Error('"' + id + '" is not a lowercase kebab id');
    const file = folder + '/' + id + '.md';
    const full = path.join(root, file);
    let before;
    try {
        before = fs.readFileSync(full, 'utf8');
    } catch (e) {
        throw new Error('no entry ' + id + ' in ' + folder);
    }
    const e = parse(before);
    if (e.state === 'done') throw new Error(id + ' is already done; amend changes only an open entry');
    const o = opts || {};
    const given = (k) => typeof o[k] === 'string' && o[k].trim() !== '';
    if (!['timing', 'group', 'stamp', 'append'].some(given)) {
        throw new Error('nothing to amend: give --timing, --group, --stamp or --append');
    }
    const kinds = TIMING_KINDS[e.state];
    for (const k of ['timing', 'group', 'stamp']) {
        if (given(k) && !kinds) throw new Error('--' + k + ' is for a blocked or watch entry; ' + id + ' is ' + e.state);
    }
    if (given('timing')) {
        // CONDITION, not conditionAt: conditionAt strips a trailing MM-DD as
        // a stamp, which would read `on: 12-01` as naming no date.
        const timing = o.timing.replace(/\s+/g, ' ').trim().replace(/\.$/, '').trim();
        const m = CONDITION.exec(timing);
        const kind = m ? m[1].toLowerCase() : '';
        if (!kinds.includes(kind)) {
            throw new Error('a ' + e.state + ' entry\'s --timing is ' + kinds.map((k) => k + ':').join(' ')
                + ' — not "' + timing + '"');
        }
        const event = m[2].trim();
        if (!event) throw new Error('--timing "' + timing + '" names nothing to wait for');
        if (kind === 'on' && !DATE.test(event)) throw new Error('on: needs MM-DD first — not "' + event + '"');
        e.timing = timing;
    }
    if (given('group')) {
        const group = o.group.replace(/\s+/g, ' ').trim();
        if (width(group) > MAX_TITLE_WIDTH) {
            throw new Error('--group is ' + width(group) + ' columns, cap is ' + MAX_TITLE_WIDTH + ' — a CJK character counts two');
        }
        e.group = group;
    }
    if (given('stamp')) {
        const stamp = o.stamp.trim();
        if (!ISO.test(stamp)) throw new Error('--stamp is YYYY-MM-DD — not "' + stamp + '"');
        e.stamp = stamp;
    }
    if (given('append')) {
        const day = ISO.test(String(o.at || '')) ? o.at : isoDay(Date.now());
        const para = day + ' ' + o.append.replace(/\s+/g, ' ').trim();
        e.body = (e.body ? e.body + '\n\n' : '') + para;
    }
    fs.writeFileSync(full, serialize(e));
    return { id, file, path: full, before };
}

// The plain-language record land wrote under an entry, without its heading;
// '' when the entry has none.
function recordOf(body) {
    const text = String(body || '');
    const at = text.indexOf(DONE_HEADING);
    return at === -1 ? '' : text.slice(at + DONE_HEADING.length).trim();
}

// Both modes, one shape. Folder mode renders the index and reads it with the
// same `entries()` and `timings()` a hand-written file gets, then pairs each
// bullet with its file by position.
function load(root, now) {
    const at = now === undefined ? Date.now() : now;
    const folder = folderOf(root);
    if (!folder) {
        let text;
        try {
            text = fs.readFileSync(path.join(root, 'TODO.md'), 'utf8');
        } catch (e) {
            // No TODO.md is "no TODO"; a TODO.md that cannot be read (a folder,
            // no permission) is a failure the callers report.
            if (e && e.code === 'ENOENT') return null;
            throw e;
        }
        return { mode: 'file', folder: null, text, all: [], entries: entries(text), timings: timings(text, at), done: [] };
    }
    const all = readFolder(root, folder);
    const { text, order } = render(root, all, folder);
    const known = new Map(all.map((e) => [e.id, e]));
    const found = entries(text).map((e, i) => {
        const f = known.get(order[i]) || {};
        return Object.assign(e, { id: f.id, file: f.file, label: f.label, title: f.title, state: f.state,
            condition: f.timing, stamp: f.stamp });
    });
    const done = all.filter((e) => e.state === 'done').map((e) => ({
        id: e.id, file: e.file, label: e.label, title: e.title, description: e.description, link: e.link,
        at: e.done ? e.done.at : '', sha: e.done ? e.done.sha : '', disposition: e.done ? e.done.disposition : '',
        session: e.done ? e.done.session : '',
    })).sort((a, b) => b.at.localeCompare(a.at) || b.id.localeCompare(a.id, 'en', { numeric: true }));
    return { mode: 'folder', folder, text, all, entries: found, timings: timings(text, at), done };
}

// ---- migrate ---------------------------------------------------------------

const RECORD = /^- original:\s*(.*)\r?\n\s+disposition:\s*(.*)\r?\n\s+sha:\s*(\S+)/gm;

// The completions page's records, newest first as the page keeps them. A
// record whose sha is not a commit is the page's own format example.
function completions(root) {
    let text;
    const page = completionsPage(root);
    try {
        text = fs.readFileSync(path.join(root, page), 'utf8');
    } catch (e) {
        // No page is no records. A page that is there and cannot be read is not:
        // migrate would go on to write entries from nothing and print success.
        if (e && e.code === 'ENOENT') return [];
        throw new Error('cannot read ' + page + ': ' + (e && e.message));
    }
    const out = [];
    for (const m of text.matchAll(RECORD)) {
        if (!SHA.test(m[3])) continue;
        out.push({ original: m[1].trim(), disposition: m[2].trim(), sha: m[3] });
    }
    return out;
}

// `day` is null when git could not date the commit; `warn` says why, so the
// caller reports the fallback instead of silently using today.
function commitDay(root, sha) {
    try {
        const day = execFileSync('git', ['show', '-s', '--format=%cs', sha], { windowsHide: true,
            cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
        }).trim();
        return { day: day || null, warn: day ? null : 'git printed no date' };
    } catch (e) {
        const said = String((e && e.stderr) || '').trim();
        return { day: null, warn: said || (e && e.message) || 'git failed' };
    }
}

// The commit a migration read TODO.md at, for each entry's source line.
function headSha(root) {
    try {
        const sha = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { windowsHide: true,
            cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
        }).trim();
        return sha || 'no commit';
    } catch (e) {
        return 'no commit';
    }
}

// Once: a hand-written TODO.md and its completions page become entry files,
// each body the original line and a source line, and TODO.md is removed.
// `left` is every bullet under no known heading, which no entry carries —
// printed for a person to re-add.
function migrate(root, now) {
    const at = now === undefined ? Date.now() : now;
    const folder = bucketPath(root);
    if (!folder) throw new Error('declare a bucket with role "todo" in .fankeel/docs.json first');
    const dir = path.join(root, folder);
    if (fs.existsSync(dir) && fs.readdirSync(dir).some((n) => n.endsWith('.md'))) {
        throw new Error(folder + ' already holds entries; migrate runs once');
    }
    const text = fs.readFileSync(path.join(root, 'TODO.md'), 'utf8');
    const records = completions(root).reverse();
    const source = '從 TODO.md 遷移，' + isoDay(at) + '，' + headSha(root);
    const bodyOf = (line) => line.replace(/\s+/g, ' ').trim() + '\n\n' + source;
    fs.mkdirSync(dir, { recursive: true });
    const made = [];
    const write = (entry) => {
        const id = newId(made, entry.label);
        made.push({ id });
        fs.writeFileSync(path.join(dir, id + '.md'), serialize(entry));
    };
    const left = [];
    const found = timings(text, at);
    for (const e of entries(text)) {
        const state = STATE_OF[e.section];
        if (!state) {
            left.push({ line: e.line, text: e.text });
            continue;
        }
        const f = fromLine(e.text, linksIn(e.text)[0] || '', state);
        const t = e.timing === null ? null : found.find((x) => x.line === e.timing);
        write(Object.assign(f, {
            group: t ? t.title : '',
            timing: t && t.kind ? t.kind + ': ' + (t.event || '') : '',
            stamp: t && t.stamp !== null ? isoDay(t.stamp) : '',
            done: null, body: bodyOf(e.text),
        }));
    }
    const warned = [];
    for (const r of records) {
        const f = fromLine(r.original, linksIn(r.original)[0] || '', 'done');
        const dated = commitDay(root, r.sha);
        if (dated.warn) warned.push({ sha: r.sha, why: dated.warn });
        write(Object.assign(f, {
            group: '', timing: '', stamp: '', body: bodyOf(r.original),
            done: { at: dated.day || isoDay(at), sha: r.sha, disposition: r.disposition, session: '' },
        }));
    }
    // Every entry is on disk; the hand-written file goes, and its text stays
    // in git history and in each entry's body.
    fs.unlinkSync(path.join(root, 'TODO.md'));
    return { open: made.length - records.length, done: records.length, left, warned };
}

module.exports = {
    MIN_BODY_CHARS, SECTIONS, TIMED, RETIRED, STALE_DAYS, REREAD_DAYS, MAX_TITLE_WIDTH, COMPLETIONS_PAGE, completionsPage,
    STATES, ID, ISO, DATE, conditionAt, mmdd, linksIn, entries, timings, dueOf, bodyChars, hasDoneLine,
    isoDay, folderOf, parse, serialize, readFolder, render, fromLine, add, close, recordOf, load, migrate,
    GAP_MARKERS, gapOf, barTitle, amend,
};
