#!/usr/bin/env node
'use strict';

// dispatch.workflow (docs/90-agent/plans/2026-11-16-dispatch-workflow-design.md §3):
// a stage agent or a judge holds no Workflow tool, so it pipes the fan-out it
// would have sent as Agent calls here. This writes the script beside the
// task's handoffs and prints the line its report carries; scripts/await.js
// reads that line back (`workflowOf`, lib/handoff.js) for the controller.
//
//   node scripts/fanout.js write --session <id> --stage <stage> --inflight <n|unlimited> --items <file|-> [--root <dir>]

const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');
const registry = require('../lib/registry.js');
const { dirFor } = require('../lib/handoff.js');
const { fanoutScript } = require('../lib/workflow-fanout.js');

const USAGE = 'usage: fanout.js write --session <id> --stage <stage> --inflight <n|unlimited> --items <file|->';

function main(argv, stdin) {
    let parsed;
    try {
        parsed = parseArgs({ args: argv, allowPositionals: true, strict: true, options: {
            session: { type: 'string' }, stage: { type: 'string' }, inflight: { type: 'string' }, items: { type: 'string' }, root: { type: 'string' },
        } });
    } catch (e) {
        return { text: 'fanout: ' + e.message + '. ' + USAGE, code: 2 };
    }
    const { values, positionals } = parsed;
    if (positionals[0] !== 'write') return { text: 'fanout: ' + USAGE, code: 2 };
    for (const k of ['session', 'stage', 'inflight', 'items']) {
        if (!values[k]) return { text: 'fanout: --' + k + ' is required. ' + USAGE, code: 2 };
    }
    if (!/^[a-z]+$/.test(values.stage)) return { text: 'fanout: --stage is one lower-case word, got ' + values.stage, code: 2 };
    const root = values.root ? registry.resolveRoot(values.root) : registry.rootFor({ cwd: process.cwd(), session: values.session });
    const mine = registry.readSession(root, values.session);
    const dir = mine ? dirFor(root, mine) : null;
    if (!dir) return { text: 'fanout: no task with a readable start for session ' + values.session + ' under ' + root, code: 2 };
    let items;
    try {
        items = JSON.parse(values.items === '-' ? stdin() : fs.readFileSync(values.items, 'utf8'));
    } catch (e) {
        return { text: 'fanout: --items is not a readable JSON array: ' + e.message, code: 2 };
    }
    const inflight = values.inflight === 'unlimited' ? 'unlimited' : Number(values.inflight);
    const fileOf = (n) => path.join(dir, 'workflow-' + values.stage + '-' + n + '.js').replace(/\\/g, '/');
    let n = 1;
    while (fs.existsSync(fileOf(n))) n++;
    let script;
    try {
        script = fanoutScript(items, {
            name: 'fankeel-' + values.stage + '-fanout-' + n,
            description: values.stage + ' fan-out: ' + (Array.isArray(items) ? items.length : 0) + ' agents',
            inflight,
        });
    } catch (e) {
        return { text: e.message, code: 2 };
    }
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(fileOf(n), script);
    return { text: 'workflow: ' + fileOf(n), code: 0 };
}

if (require.main === module) {
    const r = main(process.argv.slice(2), () => fs.readFileSync(0, 'utf8'));
    process.stdout.write(r.text + '\n');
    process.exit(r.code);
}

module.exports = { main };
