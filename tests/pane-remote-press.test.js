'use strict';
// design §4 / F10 (task-20261118T051205): the remote chip on the overview's first row
// (hooks/pane-svg.ts askSvg) is a press — Act { press: 'remote' } runs Claude Code's
// /remote-control through $.command.run, connected or not. A press while one is opening is dropped
// until that run settles or OPENING_MS (5 s) passes; after the 5 s a press runs again even if the
// first run never settled, so a run the host never answers cannot lock the chip.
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
    const afters = [];
    const toasts = [];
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
        clock: { now: async () => Date.now(), every: (ms, fn) => { ticks.push(fn); return { cancel() {} }; }, after: (ms, fn) => { afters.push({ ms, fn }); return { cancel() {} }; } },
        command: { register: async () => ({}), run: async (c) => { runs.push(c); return run ? run(c, runs) : {}; } },
        ui: { open: async () => ({ isPlaced: true }), close: async () => {}, panes: async () => [], toast: (text) => { toasts.push(String(text)); }, invalidate() {}, log: (text) => { logs.push(String(text)); }, resolve: () => ({ Box: 'Box', Text: 'Text', Button: 'Button', Svg: 'Svg', Client: 'Client' }) },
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
    // The Svg drawn under the chip's hit layer: where its state's word is.
    const chipSvg = async () => {
        const tree = await hooks['ui.render']($, DESK);
        for (const n of nodes(tree)) {
            const svg = (n.children || []).find((c) => c && c.tag === 'Svg');
            const hit = (n.children || []).flatMap((c) => (c && c.children) || []).find((c) => c && c.tag === 'Client');
            if (svg && hit && hit.props.props.targets.some((x) => /遠端|remote/i.test(x.name))) return svg.props.source;
        }
        return null;
    };
    return { $, send, chip, chipSvg, runs, logs, afters, toasts };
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

test('the chip says 開啟中… while a run is open; a run that never settles is let go after 5 s and the next press runs', async (t) => {
    const ends = [];
    const { send, chip, chipSvg, runs, afters } = await rig(t, () => new Promise((r) => { ends.push(r); }));
    const c = await chip();
    assert.doesNotMatch(await chipSvg(), /開啟中…/, 'at rest the chip reads its state');
    const first = send(c);
    await flush();
    assert.equal(runs.length, 1);
    assert.match(await chipSvg(), /開啟中…/, 'the chip is drawn opening while the run is pending');
    assert.deepEqual(afters.map((a) => a.ms), [5000]);
    await send(c);
    assert.equal(runs.length, 1, 'a press inside the 5 s is dropped');
    afters[0].fn();
    assert.doesNotMatch(await chipSvg(), /開啟中…/, 'the 5 s cap clears the chip though the run never settled');
    const second = send(c);
    await flush();
    assert.equal(runs.length, 2, 'after the cap a press runs again');
    assert.match(await chipSvg(), /開啟中…/);
    ends[0]({});
    await first;
    assert.match(await chipSvg(), /開啟中…/, 'the first run settling late leaves the second press showing');
    ends[1]({});
    await second;
    assert.doesNotMatch(await chipSvg(), /開啟中…/);
});

test('a refusal is said once, and said again after a run succeeds in between', async (t) => {
    const { send, chip, runs, logs } = await rig(t, (c, all) => { if (all.length !== 3) throw new Error('turn is waiting'); return {}; });
    const c = await chip();
    for (let i = 0; i < 5; i += 1) await send(c);
    assert.equal(runs.length, 5);
    assert.equal(logs.filter((l) => /Remote Control not opened/.test(l)).length, 2);
});

test('pane-30: a refused run says why on the screen at every press, while the debug log says it once', async (t) => {
    const { send, chip, logs, toasts } = await rig(t, () => { throw new Error('turn is waiting'); });
    const c = await chip();
    await send(c);
    await send(c);
    assert.equal(toasts.length, 2, 'one toast per press');
    for (const s of toasts) assert.match(s, /遠端沒打開：session 在跑，等它停下或打 \/remote-control/);
    assert.equal(logs.filter((l) => /Remote Control not opened/.test(l)).length, 1);
});

test('pane-30: a host with no command.run says to type /remote-control', async (t) => {
    const { $, send, chip, toasts } = await rig(t);
    delete $.command.run;
    const c = await chip();
    await send(c);
    assert.equal(toasts.length, 1);
    assert.match(toasts[0], /遠端沒打開：這裡不能代打指令，請打 \/remote-control/);
});

test('pane-30: a run that goes through shows no toast', async (t) => {
    const { send, chip, runs, toasts } = await rig(t);
    const c = await chip();
    await send(c);
    assert.equal(runs.length, 1);
    assert.deepEqual(toasts, []);
});

test('pane-30: a toast the host refuses leaves the press settled, and the next press runs', async (t) => {
    const { $, send, chip, runs } = await rig(t, () => { throw new Error('turn is waiting'); });
    $.ui.toast = () => { throw new Error('no toast here'); };
    const c = await chip();
    await send(c);
    await send(c);
    assert.equal(runs.length, 2);
});

// pane-30, the user's pick at the 2026-11-25 survey gate: a refused press says why on the chip itself for
// REMOTE_REFUSED_MS (4 s), the toast and the once-only debug log staying as they were.
const BUSY = /session 在跑，等它停下或打 \/remote-control/;

test('pane-30: a refused press draws the reason on the chip, and 4 s later the chip reads its state again', async (t) => {
    const { send, chip, chipSvg, afters } = await rig(t, () => { throw new Error('turn is waiting'); });
    const c = await chip();
    assert.doesNotMatch(await chipSvg(), BUSY, 'at rest the chip reads its state');
    await send(c);
    assert.match(await chipSvg(), BUSY, 'the refused press shows its reason on the chip');
    const later = afters.filter((a) => a.ms === 4000);
    assert.equal(later.length, 1, 'one 4 s timer for the reason');
    later[0].fn();
    assert.doesNotMatch(await chipSvg(), BUSY, 'after 4 s the chip reads its state again');
});

test('pane-30: a host with no command.run draws 請打 /remote-control on the chip', async (t) => {
    const { $, send, chip, chipSvg } = await rig(t);
    delete $.command.run;
    const c = await chip();
    await send(c);
    assert.match(await chipSvg(), /這裡不能代打，請打 \/remote-control/);
});

test('pane-30: a press while the reason shows runs again; the earlier press\'s timer leaves the later reason', async (t) => {
    const { send, chip, chipSvg, runs, afters } = await rig(t, () => { throw new Error('turn is waiting'); });
    const c = await chip();
    await send(c);
    await send(c);
    assert.equal(runs.length, 2, 'the reason does not hold the chip');
    const later = afters.filter((a) => a.ms === 4000);
    assert.equal(later.length, 2);
    later[0].fn();
    assert.match(await chipSvg(), BUSY, 'the first press\'s timer leaves the second press\'s reason');
    later[1].fn();
    assert.doesNotMatch(await chipSvg(), BUSY);
});

test('pane-30: a run that goes through draws no reason and sets no 4 s timer', async (t) => {
    const { send, chip, chipSvg, afters } = await rig(t);
    const c = await chip();
    await send(c);
    assert.doesNotMatch(await chipSvg(), BUSY);
    assert.deepEqual(afters.filter((a) => a.ms === 4000), []);
});

test('pane-30: askSvg refused spans the row, hides the gate and cuts a long reason with its <title>', async () => {
    const s = await load('pane-svg');
    const zh = s.askSvg({ gate: { label: '等你回答', secs: 30 }, remote: 'refused', why: 'session 在跑，等它停下或打 /remote-control' }, 328);
    assert.match(zh, BUSY);
    assert.doesNotMatch(zh, /等你回答/, 'the gate word gives the row to the reason');
    assert.match(zh, /<rect x="0.5" y="4.5" width="327"/, 'the chip spans the row');
    const long = s.askSvg({ gate: null, remote: 'refused', why: 'x'.repeat(80) }, 328);
    assert.match(long, /<title>x{80}<\/title>/, 'a cut reason keeps its whole text in <title>');
    const rest = s.askSvg({ gate: null, remote: 'off' }, 328);
    assert.doesNotMatch(rest, /<rect x="0.5" y="4.5" width="327"/, 'the other states keep the chip at the right end');
});
