'use strict';

// ask-3 (docs/90-agent/todo/ask-3.md): an entry that has only run /fankeel-ask
// (scripts/judge.js open, lib/stages.js ASK) is active, so hooks/pane.ts opens
// the Pane on it (entry-9), but it is no task, so hooks/compact.ts never
// compacts it — not past compact.at and not when awayAt is set.

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const load = () => import(pathToFileURL(path.join(__dirname, '..', 'hooks', 'compact.ts')).href);
const ID = 'abcdef12-0000-4000-8000-0000000000a3';
const ROOT = 'F:/proj/sub';
const ask = { active: true, stage: 'ask', class: 'ask', task: '' };
const live = { active: true, stage: 'build', class: 'bounded', task: 'demo' };

function fake(entry, tokens) {
    const calls = [];
    const files = { [ROOT + '/.fankeel/sessions/' + ID + '.json']: JSON.stringify(entry) };
    const $ = {
        plugin: { root: 'F:/plugin', name: 'fankeel' },
        session: {
            usage: async () => ({ startedAt: 0, context: { tokens, window: 1000000 }, rateLimits: [] }),
            id: async () => ID,
            root: async () => ROOT,
            compact: async (input) => { calls.push(input); return {}; },
        },
        fs: {
            exists: async (p) => Object.prototype.hasOwnProperty.call(files, p),
            read: async (p) => files[p],
            stat: async (p) => {
                if (!Object.prototype.hasOwnProperty.call(files, p)) throw new Error('ENOENT');
                return { kind: 'file', size: 0, mtimeMs: 0, isLink: false };
            },
        },
        env: { get: async () => undefined },
        clock: { sleep: async () => {} },
        ui: { log: () => {}, invalidate: () => {} },
    };
    return { $, calls };
}

function handlerOf(mod) {
    let handler;
    mod.register((name, fn) => { if (name === 'turn.complete') handler = fn; });
    return handler;
}

async function fire(handler, $) {
    await handler($, { answer: '', durationMs: 1, isAborted: false, turnId: 't', reason: 'answer' }, async () => ({ text: 'ok' }));
    await new Promise((r) => setImmediate(r));
}

test('an ask entry stays active for the Pane but does not compact', async () => {
    const mod = await load();
    assert.equal(mod.isActive(ask), true);
    assert.equal(mod.compacts(ask), false);
    assert.equal(mod.compacts(live), true);
    assert.equal(mod.compacts({ active: true, stage: 'init', task: '' }), false);
    assert.equal(mod.compacts(null), false);
});

test('an ask-only session past compact.at is not compacted', async () => {
    const { $, calls } = fake(ask, 900000);
    await fire(handlerOf(await load()), $);
    assert.equal(calls.length, 0);
});

test('an ask-only session with awayAt is not compacted either', async () => {
    const { $, calls } = fake({ ...ask, awayAt: Date.now() }, 10);
    await fire(handlerOf(await load()), $);
    assert.equal(calls.length, 0);
});

test('a task session past compact.at still compacts', async () => {
    const { $, calls } = fake(live, 900000);
    await fire(handlerOf(await load()), $);
    assert.equal(calls.length, 1);
});
