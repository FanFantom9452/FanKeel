#!/usr/bin/env node
'use strict';
// scripts/rejected.js: proposals a user turned down at a gate, kept so the agent
// that made them does not put them in front of the user again (TODO retro-2) —
// the retro's skill edits and the slimmer's cuts, merges and deletions, the way
// scripts/docs-audit.js rejectRun keeps the audit's in .fankeel/audit.json.
//
//   node scripts/rejected.js add --agent retro|slimmer [--why <text>] [--root <dir>]   < the turned-down hunks or needs approval: lines
//   node scripts/rejected.js filter --agent retro|slimmer [--root <dir>]               < the agent's return
//   node scripts/rejected.js list --agent retro|slimmer [--root <dir>]
//
// add prints `rejected: <n> new, <m> already recorded — <file>`, and refuses input
// holding no proposal with exit 2, writing nothing. filter prints its input
// without every proposal the record holds and, when it dropped any, a last line
// `rejected earlier: <n>`. list prints `rejected earlier — <agent>: none`, or that
// head with `: <n>` and one `- <kind> <target> — <summary> (<date>)` line per
// entry: the block the session puts in the brief that sends the agent.
//
// The record is .fankeel/rejected.json, committed like audit.json:
//   { "retro": [{ kind, target, text, date, why }], "slimmer": [...] }
// A proposal is one unified-diff hunk — kind `edit`, target the `+++` path, text
// its changed lines; an `evidence:` line right above its `@@` goes with it — or one
// `needs approval: <merge|delete|correct> <path>[, <path>] — <reason>` line, keyed
// on its kind and paths alone, a merge's two in either order being one proposal.
// add and filter read both through proposals(), so what is recorded and what is
// dropped are always the same key.
const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');
const registry = require('../lib/registry.js');

const AGENTS = ['retro', 'slimmer'];
const VERBS = ['add', 'filter', 'list'];
const USAGE = 'rejected.js add|filter|list --agent retro|slimmer [--why <text>] [--root <dir>]';
const APPROVAL = /^needs approval: (merge|delete|correct) (.+?)(?: — (.*))?$/;
const HUNK_LINE = /^[ +\-\\]/;
const SUMMARY = 100;

const rejectedFile = (root) => path.join(root, '.fankeel', 'rejected.json');
const norm = (s) => String(s).replace(/\s+/g, ' ').trim();

function readRejected(root) {
    try {
        const parsed = JSON.parse(fs.readFileSync(rejectedFile(root), 'utf8'));
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch {
        return {};
    }
}

function writeRejected(root, data) {
    const file = rejectedFile(root);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
    return file;
}

// An edit is its file and its changed lines, spacing aside; the other kinds are
// their paths, as docs-audit.js rejectKey keys a merge.
function keyOf(p) {
    const target = p.kind === 'merge'
        ? String(p.target).split(',').map((s) => s.trim()).filter(Boolean).sort().join(',')
        : norm(p.target);
    return p.kind + '\u0000' + target + (p.kind === 'edit' ? '\u0000' + norm(p.text) : '');
}

// Every proposal in an agent's return, in order: { kind, target, text, from, to },
// from and to the first and last line it covers. A hunk runs from its `@@` to the
// last line before the next `@@`, `--- `, `diff ` or a line that is not part of a
// hunk; blank lines inside it stay in, blank lines after it do not.
function proposals(text) {
    const lines = String(text).split(/\r?\n/);
    const out = [];
    let file = null;
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const plus = /^\+\+\+ (?:b\/)?(.+?)\s*$/.exec(line);
        if (plus && i > 0 && lines[i - 1].startsWith('--- ')) {
            file = plus[1];
            continue;
        }
        const ask = APPROVAL.exec(line.trim());
        if (ask) {
            out.push({ kind: ask[1], target: ask[2].split(',').map((s) => s.trim()).join(','), text: ask[3] || '', from: i, to: i });
            continue;
        }
        if (!line.startsWith('@@') || !file) continue;
        let to = i;
        for (let j = i + 1; j < lines.length; j++) {
            const l = lines[j];
            if (l.startsWith('@@') || l.startsWith('--- ') || l.startsWith('diff ')) break;
            if (l !== '' && !HUNK_LINE.test(l)) break;
            if (l !== '') to = j;
        }
        const changed = lines.slice(i + 1, to + 1).filter((l) => /^[+-]/.test(l));
        const from = i > 0 && lines[i - 1].startsWith('evidence:') ? i - 1 : i;
        if (changed.length) out.push({ kind: 'edit', target: file, text: changed.join('\n'), from, to });
        i = to;
    }
    return out;
}

const recorded = (root, agent) => {
    const list = readRejected(root)[agent];
    return (Array.isArray(list) ? list : []).filter((e) => e && typeof e.kind === 'string' && e.target);
};

function reject(root, agent, text, why, at = Date.now()) {
    const found = proposals(text);
    if (!found.length) return { found: 0, added: 0, already: 0, file: rejectedFile(root) };
    const data = readRejected(root);
    const list = Array.isArray(data[agent]) ? data[agent] : [];
    const have = new Set(recorded(root, agent).map(keyOf));
    let added = 0;
    for (const p of found) {
        const key = keyOf(p);
        if (have.has(key)) continue;
        have.add(key);
        list.push({ kind: p.kind, target: p.target, text: p.text, date: new Date(at).toISOString().slice(0, 10), why: why || '' });
        added++;
    }
    data[agent] = list;
    return { found: found.length, added, already: found.length - added, file: writeRejected(root, data) };
}

// A `--- `/`+++ ` pair left with no `@@` under it, once its hunks are gone, goes too.
function dropBareHeaders(lines) {
    const out = [];
    for (let i = 0; i < lines.length; i++) {
        if (lines[i].startsWith('--- ') && /^\+\+\+ /.test(lines[i + 1] || '')) {
            let j = i + 2;
            while (j < lines.length && !lines[j].startsWith('@@') && !lines[j].startsWith('--- ') && !lines[j].startsWith('diff ')) j++;
            if (j >= lines.length || !lines[j].startsWith('@@')) {
                i++;
                continue;
            }
        }
        out.push(lines[i]);
    }
    return out;
}

function filter(root, agent, text) {
    const have = new Set(recorded(root, agent).map(keyOf));
    const drop = new Set();
    let dropped = 0;
    for (const p of proposals(text)) {
        if (!have.has(keyOf(p))) continue;
        dropped++;
        for (let i = p.from; i <= p.to; i++) drop.add(i);
    }
    if (!dropped) return { text: String(text), dropped: 0 };
    const kept = String(text).split(/\r?\n/).filter((_, i) => !drop.has(i));
    return { text: dropBareHeaders(kept).join('\n'), dropped };
}

function listLines(root, agent) {
    const list = recorded(root, agent);
    if (!list.length) return ['rejected earlier — ' + agent + ': none'];
    return ['rejected earlier — ' + agent + ': ' + list.length].concat(list.map((e) => {
        const first = String(e.text || '').split(/\r?\n/).find((l) => l.trim()) || e.why || '';
        const summary = norm(first).slice(0, SUMMARY);
        return '- ' + e.kind + ' ' + e.target + (summary ? ' — ' + summary : '') + ' (' + e.date + ')';
    }));
}

function readStdin() {
    try {
        return fs.readFileSync(0, 'utf8');
    } catch {
        return '';
    }
}

// input stands in for stdin and now for the clock, so a test needs neither.
function main(argv, input, now = Date.now()) {
    let parsed;
    try {
        parsed = parseArgs({ args: argv, allowPositionals: true, strict: true, options: { agent: { type: 'string' }, why: { type: 'string' }, root: { type: 'string' } } });
    } catch (e) {
        return { text: USAGE, code: 2 };
    }
    const { values, positionals } = parsed;
    const verb = positionals[0];
    if (!VERBS.includes(verb) || !AGENTS.includes(values.agent)) return { text: USAGE, code: 2 };
    const root = registry.resolveRoot(values.root || undefined);
    if (verb === 'list') return { text: listLines(root, values.agent).join('\n'), code: 0 };
    const text = input === undefined ? readStdin() : input;
    if (verb === 'filter') {
        const r = filter(root, values.agent, text);
        return { text: r.dropped ? r.text.replace(/\s+$/, '') + '\n\nrejected earlier: ' + r.dropped : r.text, code: 0 };
    }
    const r = reject(root, values.agent, text, values.why, now);
    if (!r.found) return { text: 'rejected: nothing recorded — the input holds no diff hunk and no `needs approval:` line', code: 2 };
    return { text: 'rejected: ' + r.added + ' new, ' + r.already + ' already recorded — ' + r.file, code: 0 };
}

if (require.main === module) {
    const r = main(process.argv.slice(2));
    process.stdout.write(r.text + (r.text.endsWith('\n') ? '' : '\n'));
    process.exit(r.code);
}

module.exports = { main, proposals, reject, filter, listLines, readRejected, keyOf, rejectedFile };
