#!/usr/bin/env node
'use strict';

// dispatch.workflow (docs/99-archive/2026-11-16-dispatch-workflow-design.md §3):
// a stage agent or a judge holds no Workflow tool, so it pipes the fan-out it
// would have sent as Agent calls here. This writes the script beside the
// task's handoffs and prints the line its report carries; scripts/await.js
// reads that line back (`workflowOf`, lib/handoff.js) for the controller.
//
// cache-3 (task-20261118T155556 design): `--agents` writes the items alone,
// as JSON, for a stage agent that would otherwise wait on its own subagents
// and be woken once per child. Its report carries `fanout: <path>`
// (`fanoutOf`, lib/handoff.js); scripts/await.js prints one Agent call per
// item for the controller and brings every result back at once.
//
//   node scripts/fanout.js write --session <id> --stage <stage> --inflight <n|unlimited> --items <file|-> [--root <dir>]
//   node scripts/fanout.js write --agents --session <id> --stage <stage> --items <file|-> [--root <dir>]

const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');
const registry = require('../lib/registry.js');
const { dirFor } = require('../lib/handoff.js');
const { fanoutScript } = require('../lib/workflow-fanout.js');

const USAGE = 'usage: fanout.js write --session <id> --stage <stage> --inflight <n|unlimited> --items <file|-> | fanout.js write --agents --session <id> --stage <stage> --items <file|->';

function main(argv, stdin) {
    let parsed;
    try {
        parsed = parseArgs({ args: argv, allowPositionals: true, strict: true, options: {
            session: { type: 'string' }, stage: { type: 'string' }, inflight: { type: 'string' }, items: { type: 'string' }, root: { type: 'string' },
            agents: { type: 'boolean' },
        } });
    } catch (e) {
        return { text: 'fanout: ' + e.message + '. ' + USAGE, code: 2 };
    }
    const { values, positionals } = parsed;
    if (positionals[0] !== 'write') return { text: 'fanout: ' + USAGE, code: 2 };
    for (const k of values.agents ? ['session', 'stage', 'items'] : ['session', 'stage', 'inflight', 'items']) {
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
    if (values.agents) return writeAgents(dir, values.stage, items);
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

// The items as given, checked by the rules the script form applies — an
// array, every item a prompt, an agentType and a model — and numbered the
// same way, so two hand-overs in one stage never share a file.
function writeAgents(dir, stage, items) {
    try {
        fanoutScript(items, { inflight: 'unlimited' });
    } catch (e) {
        return { text: e.message, code: 2 };
    }
    const fileOf = (n) => path.join(dir, 'fanout-' + stage + '-' + n + '.json').replace(/\\/g, '/');
    let n = 1;
    while (fs.existsSync(fileOf(n))) n++;
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(fileOf(n), JSON.stringify(items, null, 2) + '\n');
    return { text: 'fanout: ' + fileOf(n), code: 0 };
}

if (require.main === module) {
    const r = main(process.argv.slice(2), () => fs.readFileSync(0, 'utf8'));
    process.stdout.write(r.text + '\n');
    process.exit(r.code);
}

module.exports = { main };
