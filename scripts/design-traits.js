#!/usr/bin/env node
'use strict';
// design-traits: the rule modules a mockup prompt carries, one per line —
// name, module path, why.
const path = require('node:path');
const { traits } = require('../lib/designtraits.js');

const args = process.argv.slice(2);
const opt = (k) => {
    const i = args.indexOf(k);
    return i >= 0 ? args[i + 1] : undefined;
};
const ni = args.indexOf('--nature');
if (ni >= 0 && (args[ni + 1] === undefined || args[ni + 1].startsWith('--'))) {
    console.error('--nature needs a value.');
    process.exit(1);
}
const dir =path.resolve(opt('--project') || process.cwd());
const RULES = path.join(__dirname, '..', 'skills', 'fankeel-design', 'rules');
for (const t of traits(dir, { surface: opt('--surface'), nature: opt('--nature'), motion: args.includes('--motion'), saas: args.includes('--saas') })) {
    console.log(`${t.name}\t${path.join(RULES, t.name + '.md')}\t${t.why}`);
}
