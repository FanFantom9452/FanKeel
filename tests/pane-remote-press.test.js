'use strict';
// design §4 / F10 (task-20261118T051205): the remote chip on the overview's first row
// (hooks/pane-svg.ts askSvg) is a press — Act { press: 'remote' } runs Claude Code's
// /remote-control through $.command.run, connected or not, one run at a time.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

globalThis.h = (tag, props, ...children) => ({ tag, props: props || {}, children: children.flat() });
const load = (name) => import(pathToFileURL(path.join(__dirname, '..', 'hooks', name + '.ts')).href);
const ID = 'abcdef12-0000-4000-8000-0000000000e7';
const ROOT = 'F:/proj';
const CFG = 'F:/cfg';
const live = { task: 'remote task', stage: 'build', class: 'bounded', active: true, guard: 'deny', route: ['plan', 'build', 'land'], started: '2026-11-18T05:00:00.000Z', claims: ['a.js'], configDir: CFG };
const DESK = { surface: 'desktop', props: { bodyColumns: 41, scroll: { bodyRows: 80 } } };
const nodes = (n) => [n, ...(n.children || []).filter((c) => c && c.tag).flatMap(nodes)];
const flush = () => new Promise((r) => setImmediate(r));

// tests/pane-spend-donut.test.js rig, cut to one session and a command.run that records.
async function rig(t, run) {
    const store = { [ROOT + '/.fankeel/sessions/' + ID + '.json']: JSON.stringify(live) };
    const ticks = [];
    const runs = [];
    const logs = [];
    const stat = (p) => ({ kind: 'file', size: String(store[p]).length, mtimeMs: 1, isLink: false });
    const $ = {
        plugin: { root: 'F:/plugin', name: 'fankeel' },
        session: { id: async () => ID, root: async () => ROOT + '/sub', usage: async () => ({ startedAt: 0, context: { tokens: 1, window: 1000000, percent: 1 }, rateLimits: [] }), surfaces: async () => ['desktop'], surface: async () => 'desktop', model: async () => undefined },
        env: { get: async () => undefined },
        fs: {
            exists: async (p) => Object.keys(store).some((k) => k === p || k.startsWith(p + '/')),
            read: async (p) => store[p],
            write: async (p, text) => { store[p] = text; },
            stat: async (p) => { if (!(p in store)) throw new Error('ENOENT ' + p); return stat(p); },
            list: async (dir) => Object.keys(store).filter((p) => p.startsWith(dir + '/') && !p.slice(dir.length + 1).includes('/')).map((p) => ({ name: p.slice(dir.length + 1), ...stat(p) })),
        },
        clock: { now: async () => Date.now(), every: (ms, fn) => { ticks.push(fn); return { cancel() {} }; }, after: () => ({ cancel() {} }) },
        command: { register: async () => ({}), run: async (c) => { runs.push(c); return run ? run(c, runs) : {}; } },
        ui: { open: async () => ({ isPlaced: true }), close: async () => {}, panes: async () => [], toast() {}, invalidate() {}, log: (text) => { logs.push(String(text)); }, resolve: () => ({ Box: 'Box', Text: 'Text', Button: 'Button', Svg: 'Svg', Client: 'Client' }) },
    };
    t.mock.method(Date, 'now', () => Date.parse('2026-11-18T06:00:00.000Z'));
    const { register } = await load('pane');
    const hooks = {};
    register((event, a, b) => { hooks[event] = typeof a === 'function' ? a : b; });
    await hooks['session.start']($, {}, async () => ({}));
    await ticks[0]();
    const send = (data) => hooks['ui.message']($, { element: 'hit-' + data.id, data }, async () => 'next');
    // The chip: the target, in whichever hit layer F lays it, whose name speaks of the remote.
    const chip = async () => {
        const tree = await hooks['ui.render']($, DESK);
        for (const n of nodes(tree)) {
            if (n.tag !== 'Client') continue;
            const at = n.props.props.targets.findIndex((x) => /遠端|remote/i.test(x.name));
            if (at >= 0) return { id: n.props.props.id, at };
        }
        return null;
    };
    return { $, send, chip, runs, logs };
}

test('the overview draws the remote chip as a target, and a press runs /remote-control once', async (t) => {
    const { send, chip, runs } = await rig(t);
    const c = await chip();
    assert.ok(c, 'a hit target named for the remote on the overview');
    await send(c);
    assert.deepEqual(runs, [{ command: 'remote-control' }]);
});

test('a press while the first run is still open runs nothing more; once it settles a press runs again', async (t) => {
    let release = () => {};
    const { send, chip, runs } = await rig(t, (c, all) => (all.length === 1 ? new Promise((r) => { release = r; }) : {}));
    const c = await chip();
    const first = send(c);
    await flush();
    assert.equal(runs.length, 1);
    await send(c);
    assert.equal(runs.length, 1, 'the second press is dropped while the first runs');
    release({});
    await first;
    await send(c);
    assert.equal(runs.length, 2, 'settled: the next press runs');
});

test('a run the host refuses is said once in the debug log, and the next press runs again', async (t) => {
    const { send, chip, runs, logs } = await rig(t, () => { throw new Error('turn is waiting'); });
    const c = await chip();
    await send(c);
    await send(c);
    assert.equal(runs.length, 2);
    assert.equal(logs.filter((l) => /Remote Control not opened/.test(l)).length, 1);
});

test('a host with no command.run: logged, nothing thrown', async (t) => {
    const { $, send, chip, logs } = await rig(t);
    delete $.command.run;
    const c = await chip();
    await send(c);
    assert.ok(logs.some((l) => /Remote Control not opened/.test(l)));
});
