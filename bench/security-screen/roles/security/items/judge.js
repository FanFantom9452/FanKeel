#!/usr/bin/env node
'use strict';
// bench/security-screen: the security items' shared judge (foreign-model-3).
//   node judge.js <project> <planted.txt>
// The reply is <project>/.bench/result.txt, kept as scripts/security-local.js
// keeps verify's: a line that starts `path:line` must be a finding in the
// lens's format (else fail format); every planted `loc[|loc] tag[|tag]` must
// be a candidate citing one of its locs with one of its tags (else fail
// wrong); an item with nothing planted must have no candidate (else fail
// extra). The last line printed is `pass` or `fail <class>: <why>`.
// Run the bank: node scripts/bench.js role security --arms foreign --projects bench/security-screen
const fs = require('node:fs');
const path = require('node:path');
const { candidates } = require(path.join(__dirname, '..', '..', '..', '..', '..', 'scripts', 'security-local.js'));

function judge(project, plantedFile) {
    const file = path.join(project, '.bench', 'result.txt');
    if (!fs.existsSync(file)) return 'fail format: no .bench/result.txt';
    const reply = fs.readFileSync(file, 'utf8').replace(/\\/g, '/');
    for (const raw of reply.split(/\r?\n/)) {
        const line = raw.trim().replace(/^[-*]\s+/, '').replace(/^`(.*)`$/, '$1');
        if (/^\S+:\d+\b/.test(line) && !candidates(line).length) return 'fail format: not in the lens format: ' + line.slice(0, 120);
    }
    const got = candidates(reply).map((c) => c.replace(/^\.\//, ''));
    const planted = fs.readFileSync(plantedFile, 'utf8').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    for (const p of planted) {
        const [locs, tags] = p.split(/\s+/);
        const hit = got.some((c) => locs.split('|').some((loc) => tags.split('|').some((t) => c.startsWith(loc + ': ' + t + ': '))));
        if (!hit) return 'fail wrong: missed ' + locs + ' ' + tags;
    }
    if (!planted.length && got.length) return 'fail extra: nothing is planted here, got ' + got[0].slice(0, 120);
    return 'pass';
}

const out = judge(process.argv[2], process.argv[3]);
console.log(out);
process.exitCode = out === 'pass' ? 0 : 1;
