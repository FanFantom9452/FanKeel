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
// fanout-length (2026-11-29 todo-patrol §6): a Bash command over MEASURED_MAX
// (lib/workflow-fanout.js) is cut before this script runs, so a long list goes
// in parts. Each `add` appends to fanout-<stage>-pending.json beside the
// handoffs; `write --pending` takes the whole list from there and empties it.
//
//   node scripts/fanout.js write --session <id> --stage <stage> --inflight <n|unlimited> (--items <file|-> | --pending) [--root <dir>]
//   node scripts/fanout.js write --agents --session <id> --stage <stage> (--items <file|-> | --pending) [--root <dir>]
//   node scripts/fanout.js add --session <id> --stage <stage> --items <file|-> [--root <dir>]

const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');
const registry = require('../lib/registry.js');
const { dirFor } = require('../lib/handoff.js');
const { fanoutScript, checkItems, tooLongHint } = require('../lib/workflow-fanout.js');

const USAGE = 'usage: fanout.js write --session <id> --stage <stage> --inflight <n|unlimited> --items <file|-> | fanout.js write --agents --session <id> --stage <stage> --items <file|-> | fanout.js add --session <id> --stage <stage> --items <file|-> (then write --pending in place of --items)';

function main(argv, stdin) {
    let parsed;
    try {
        parsed = parseArgs({ args: argv, allowPositionals: true, strict: true, options: {
            session: { type: 'string' }, stage: { type: 'string' }, inflight: { type: 'string' }, items: { type: 'string' }, root: { type: 'string' },
            agents: { type: 'boolean' }, pending: { type: 'boolean' },
        } });
    } catch (e) {
        return { text: 'fanout: ' + e.message + '. ' + USAGE, code: 2 };
    }
    const { values, positionals } = parsed;
    const verb = positionals[0];
    if (verb !== 'write' && verb !== 'add') return { text: 'fanout: ' + USAGE, code: 2 };
    if (verb === 'add' && values.pending) return { text: 'fanout: add takes --items, not --pending. ' + USAGE, code: 2 };
    if (values.items && values.pending) return { text: 'fanout: --items and --pending are one or the other. ' + USAGE, code: 2 };
    const need = verb === 'add' || values.agents ? ['session', 'stage'] : ['session', 'stage', 'inflight'];
    if (!values.pending) need.push('items');
    for (const k of need) {
        if (!values[k]) return { text: 'fanout: --' + k + ' is required. ' + USAGE, code: 2 };
    }
    if (!/^[a-z]+$/.test(values.stage)) return { text: 'fanout: --stage is one lower-case word, got ' + values.stage, code: 2 };
    const root = values.root ? registry.resolveRoot(values.root) : registry.rootFor({ cwd: process.cwd(), session: values.session });
    const mine = registry.readSession(root, values.session);
    const dir = mine ? dirFor(root, mine) : null;
    if (!dir) return { text: 'fanout: no task with a readable start for session ' + values.session + ' under ' + root, code: 2 };
    const pendingFile = path.join(dir, 'fanout-' + values.stage + '-pending.json').replace(/\\/g, '/');
    let items;
    if (values.pending) {
        const got = readPending(pendingFile);
        if (got.error) return { text: got.error, code: 2 };
        if (!got.items.length) return { text: 'fanout: nothing pending for stage ' + values.stage + ' — add the items first with fanout.js add', code: 2 };
        items = got.items;
    } else {
        const got = readItems(values.items, stdin);
        if (got.error) return { text: got.error, code: 2 };
        items = got.items;
    }
    if (verb === 'add') return addPending(dir, pendingFile, items);
    const out = values.agents ? writeAgents(dir, values.stage, items) : writeScript(dir, values, items);
    if (out.code === 0 && values.pending) fs.writeFileSync(pendingFile, '[]\n');
    return out;
}

// The items as JSON, from a file or stdin. A stdin that does not parse may be
// one the Bash tool cut, so its message names the length it read.
function readItems(from, stdin) {
    let raw;
    try {
        raw = from === '-' ? stdin() : fs.readFileSync(from, 'utf8');
    } catch (e) {
        return { error: 'fanout: --items is not a readable JSON array: ' + e.message };
    }
    try {
        return { items: JSON.parse(raw) };
    } catch (e) {
        return { error: 'fanout: --items is not a readable JSON array: ' + e.message + (from === '-' ? '; ' + tooLongHint(raw.length) : '') };
    }
}

// The list `add` has built so far: none yet is an empty list, a file that
// does not parse is refused rather than written over.
function readPending(file) {
    let raw;
    try {
        raw = fs.readFileSync(file, 'utf8');
    } catch (e) {
        if (e.code === 'ENOENT') return { items: [] };
        return { error: 'fanout: cannot read ' + file + ': ' + e.message };
    }
    try {
        const got = JSON.parse(raw);
        if (Array.isArray(got)) return { items: got };
    } catch (e) {
        // falls through to the refusal below
    }
    return { error: 'fanout: ' + file + ' is not a JSON array — write it as [] to start over' };
}

// One item or an array of them, checked by the same rules the script form
// applies, appended to the stage's pending list.
function addPending(dir, file, items) {
    const part = Array.isArray(items) ? items : [items];
    try {
        checkItems(part);
    } catch (e) {
        return { text: e.message, code: 2 };
    }
    const got = readPending(file);
    if (got.error) return { text: got.error, code: 2 };
    const all = got.items.concat(part);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(file, JSON.stringify(all, null, 2) + '\n');
    return { text: 'pending: ' + file + ' — ' + all.length + ' items', code: 0 };
}

function writeScript(dir, values, items) {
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
        checkItems(items);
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
