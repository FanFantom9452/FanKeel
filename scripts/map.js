#!/usr/bin/env node
'use strict';

// Writes the map. Everything interesting is in lib/map.js; this owns the path,
// the ignore line, and saying what was found rather than only that a file was
// written — a script that reports "wrote map.md" has told the reader nothing
// they can act on.

const fs = require('node:fs');
const path = require('node:path');
const { parseArgs: parseArgv } = require('node:util');

const { buildMap, pagesByStatus, headHash } = require('../lib/map.js');
const registry = require('../lib/registry.js');

const MAP_REL = '.fankeel/map.md';

// A declared flag given no value comes back `true` rather than a string, so the
// default is restored by type; `strict: false` keeps an unknown flag silent.
function parseArgs(argv) {
    const { values } = parseArgv({ args: argv, strict: false, allowPositionals: true, options: { root: { type: 'string' }, print: { type: 'boolean' } } });
    return {
        root: registry.resolveRoot(typeof values.root === 'string' ? values.root : undefined),
        print: values.print === true,
    };
}

function main(argv) {
    const { root, print } = parseArgs(argv);

    // Read without writing. A reviewer told to change nothing can still ask
    // what the project's own documents say about itself.
    if (print) return buildMap(root);

    const stateDir = path.join(root, '.fankeel');
    fs.mkdirSync(stateDir, { recursive: true });
    // The map is generated, so committing it would put a file in review that
    // nobody wrote. sessions/ is the registry and build/ is one plan's ledger.
    registry.ensureIgnored(root, ['sessions/', 'build/', 'map.md']);

    const text = buildMap(root);
    const out = path.join(root, MAP_REL);
    fs.writeFileSync(out, text);

    const by = pagesByStatus(root);
    const total = Object.keys(by).reduce((n, k) => n + by[k].length, 0);
    const lines = ['fankeel map — ' + out];
    lines.push('');
    lines.push('  ' + total + ' markdown files'
        + ', ' + by.intent.length + ' planned, not built'
        + ', ' + by.retired.length + ' retired'
        + ', ' + by.undeclared.length + ' undeclared');
    lines.push('');
    lines.push('Read it before designing anything. It is a snapshot of HEAD ' + headHash(root) + '; re-run map.js if HEAD has moved since,');
    lines.push('and if it is wrong, the project\'s own documents are what is wrong.');
    return lines.join('\n');
}

if (require.main === module) {
    process.stdout.write(main(process.argv.slice(2)) + '\n');
}
