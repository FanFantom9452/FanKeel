#!/usr/bin/env node
'use strict';

// docs-1: writes the generated pipeline diagrams into each page's
// <!-- flow:<name> --> regions and assets/station/flows.json (gen), or names
// the regions that no longer match without writing anything (check).
// lib/flows.js draws them; docs-audit is to call `check` once group J wires it in.
const fs = require('node:fs');
const path = require('node:path');
const { FULL_ROUTE } = require('../lib/stages.js');
const { flow, drill, regionsIn, renderRegions } = require('../lib/flows.js');

const REPO = path.join(__dirname, '..');
const USAGE = 'usage: node scripts/flows.js gen [--root <dir>] <page>... | check [--root <dir>] <page>...';

function parseArgs(argv) {
    const args = { cmd: argv[0] || '', root: REPO, pages: [] };
    for (let i = 1; i < argv.length; i++) {
        if (argv[i] === '--root') args.root = path.resolve(argv[++i] || '.');
        else args.pages.push(argv[i]);
    }
    return args;
}

// What the station's diagram drills into (group K reads it).
function flowsJson() {
    const stages = {};
    for (const stage of FULL_ROUTE) stages[stage] = drill(stage);
    return JSON.stringify({ version: 1, route: flow('route'), stages }, null, 2) + '\n';
}

// The regions whose body differs from what gen would write, in page order.
function staleIn(text) {
    const now = regionsIn(text);
    const want = regionsIn(renderRegions(text));
    return now.filter((r, i) => r.name !== 'hand' && r.body !== want[i].body);
}

function main(argv) {
    const a = parseArgs(argv);
    if (a.cmd !== 'gen' && a.cmd !== 'check') return { code: 2, lines: [USAGE] };
    const lines = [];
    let code = 0;
    let current = 0;
    for (const page of a.pages) {
        const file = path.resolve(a.root, page);
        let text;
        try {
            text = fs.readFileSync(file, 'utf8');
        } catch (e) {
            lines.push('flows: ' + page + ' unreadable');
            code = 1;
            continue;
        }
        let out;
        try {
            out = renderRegions(text);
        } catch (e) {
            lines.push('flows: ' + page + ' ' + e.message);
            code = 1;
            continue;
        }
        const drawn = regionsIn(text).filter((r) => r.name !== 'hand').length;
        if (a.cmd === 'gen') {
            if (out !== text) fs.writeFileSync(file, out);
            lines.push('flows: ' + page + ' ' + drawn + ' region(s) written');
        } else {
            const stale = staleIn(text);
            for (const r of stale) lines.push('flows: ' + page + ':' + r.line + ' ' + r.name + ' stale');
            if (stale.length) code = 1;
            current += drawn;
        }
    }
    if (a.cmd === 'gen') {
        const dest = path.join(a.root, 'assets', 'station', 'flows.json');
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.writeFileSync(dest, flowsJson());
        lines.push('flows: assets/station/flows.json written');
    } else if (!code) {
        lines.push('flows: ' + current + ' region(s) current');
    }
    return { code, lines };
}

if (require.main === module) {
    const { code, lines } = main(process.argv.slice(2));
    process.stdout.write(lines.join('\n') + '\n');
    process.exitCode = code;
}

module.exports = { main, flowsJson };
