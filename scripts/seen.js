#!/usr/bin/env node
'use strict';

// The command line over lib/seen.js, the analysed-sources page and its lookups.
//   gen [--check]        write docs/90-agent/reference/seen.md, or exit 1 when it is stale
//   find <source>        every time a source was looked at; exit 1 when never
//   add [<source>] --judgement <file> [--kind k] [--title t] [--date YYYY-MM-DD]
//   note <source> <sentence> | note --title <t> <sentence>
//   candidates           judgements with no sources: line that look like they analysed one
//   backfill <judgement> <source>...   one sources: line in an old judgement's frontmatter

const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');
const seen = require('../lib/seen.js');

const USAGE = 'usage: seen.js gen [--check] | find <source> | add [<source>] --judgement <file> [--kind '
    + seen.KINDS.join('|') + '] [--title <t>] [--date YYYY-MM-DD] | note <source> <sentence> | note --title <t> <sentence>'
    + ' | candidates | backfill <judgement> <source>... — each takes --root <dir>';
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const usage = () => ({ code: 2, text: USAGE });
const relOf = (root, p) => path.relative(root, path.resolve(root, p)).split(path.sep).join('/');
const fileOf = (root, rel) => path.join(root, ...rel.split('/'));
const table = (root) => seen.rows(seen.sightings(root), seen.readSide(root).notes);
const then = '\nthen: node scripts/seen.js gen';

function gen(root, check) {
    const file = fileOf(root, seen.PAGE);
    const list = table(root);
    const text = seen.render(list);
    if (check) {
        // CRLF from a Windows checkout is the same page.
        const old = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n') : null;
        return old === text
            ? { code: 0, text: seen.PAGE + ' is current — ' + list.length + ' sources' }
            : { code: 1, text: seen.PAGE + ' is stale — run node scripts/seen.js gen' };
    }
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
    return { code: 0, text: 'wrote ' + seen.PAGE + ' — ' + list.length + ' sources' };
}

function find(root, query) {
    if (!query.trim()) return usage();
    const res = seen.find(table(root), query);
    if (!res.hits.length) {
        return { code: 1, text: ['not seen: ' + res.query.display]
            .concat(res.near.map((r) => 'near: ' + r.name + ' — ' + seen.HEADINGS[r.kind] + ' — ' + r.last)).join('\n') };
    }
    const out = [];
    for (const r of res.hits) {
        const ver = r.at ? (r.kind === 'account' ? '，涵蓋到 ' : '，看到 ') + r.at : '';
        out.push(r.name + ' — ' + seen.HEADINGS[r.kind] + ' — 第一次看 ' + r.first + '，最近一次看 ' + r.last + ver);
        for (const x of r.records) out.push('  ' + x.date + '  ' + x.rel);
        if (r.pick) out.push('  結論：' + r.pick);
        if (r.note) out.push('  備註：' + r.note);
    }
    return { code: 0, text: out.join('\n') };
}

function add(root, source, o) {
    if (!o.judgement || (!source && !o.title)) return usage();
    if (o.kind && !seen.KINDS.includes(o.kind)) return { code: 2, text: '--kind is one of ' + seen.KINDS.join(', ') };
    if (!source && !o.kind) return { code: 2, text: 'a source with no address needs --kind and --title' };
    const judgement = relOf(root, o.judgement);
    if (!fs.existsSync(fileOf(root, judgement))) return { code: 1, text: 'no such file: ' + judgement };
    const date = o.date || seen.dateOf(root, judgement);
    if (!DATE.test(date)) return { code: 2, text: '--date is YYYY-MM-DD; ' + judgement + ' carries no date of its own' };
    const s = source ? seen.normalize(source) : null;
    const entry = { source: s ? s.display : null, kind: o.kind || (s ? s.kind : null), title: o.title || null, judgement, date };
    const side = seen.readSide(root);
    if (side.entries.some((e) => e.source === entry.source && e.title === entry.title && e.judgement === judgement)) {
        return { code: 0, text: 'already in ' + seen.SIDE };
    }
    side.entries.push(entry);
    seen.writeSide(root, side);
    return { code: 0, text: 'added ' + (entry.source || entry.title) + ' — ' + judgement + ' ' + date + then };
}

function note(root, rest, o) {
    const source = o.title ? null : rest[0];
    const sentence = (o.title ? rest : rest.slice(1)).join(' ').trim();
    if ((!source && !o.title) || !sentence) return usage();
    const key = source ? seen.normalize(source).key : seen.titleKey(o.title);
    const side = seen.readSide(root);
    side.notes[key] = sentence;
    seen.writeSide(root, side);
    return { code: 0, text: 'note on ' + key + then };
}

function candidates(root) {
    const list = seen.candidates(root);
    if (!list.length) return { code: 0, text: 'no candidates' };
    return { code: 0, text: list.map((c) => c.rel + ' — ' + c.reasons.join(', ') + (c.urls.length ? ' — ' + c.urls.join(' ') : '')).join('\n') };
}

function backfill(root, file, sources) {
    if (!file || !sources.length) return usage();
    const target = relOf(root, file);
    if (!fs.existsSync(fileOf(root, target))) return { code: 1, text: 'no such file: ' + target };
    let next;
    try {
        next = seen.insertSources(fs.readFileSync(fileOf(root, target), 'utf8'), sources);
    } catch (e) {
        return { code: 1, text: target + ': ' + e.message };
    }
    fs.writeFileSync(fileOf(root, target), next);
    return { code: 0, text: 'backfilled ' + target + ' — ' + /^sources: .*$/m.exec(next)[0] + then };
}

function main(argv) {
    let parsed;
    try {
        parsed = parseArgs({ args: argv, allowPositionals: true, options: {
            root: { type: 'string' }, check: { type: 'boolean' }, kind: { type: 'string' },
            title: { type: 'string' }, judgement: { type: 'string' }, date: { type: 'string' },
        } });
    } catch (e) {
        return { code: 2, text: e.message + '\n' + USAGE };
    }
    const o = parsed.values;
    const [cmd, ...rest] = parsed.positionals;
    const root = path.resolve(o.root || process.cwd());
    try {
        if (cmd === 'gen') return gen(root, Boolean(o.check));
        if (cmd === 'find') return find(root, rest.join(' '));
        if (cmd === 'add') return add(root, rest[0], o);
        if (cmd === 'note') return note(root, rest, o);
        if (cmd === 'candidates') return candidates(root);
        if (cmd === 'backfill') return backfill(root, rest[0], rest.slice(1));
    } catch (e) {
        if (!e.side) throw e;
        return { code: 1, text: seen.SIDE + ' cannot be read as JSON:' + e.message + ' — fix or delete it' };
    }
    return usage();
}

if (require.main === module) {
    const r = main(process.argv.slice(2));
    process.stdout.write(r.text + '\n');
    process.exitCode = r.code;
}

module.exports = { main };
