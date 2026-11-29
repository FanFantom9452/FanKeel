'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

globalThis.h = (tag, props, ...children) => ({ tag, props: props || {}, children: children.flat() });
const hook = (f) => import(pathToFileURL(path.join(__dirname, '..', 'hooks', f)).href);

const ID = 'abcdef12-0000-4000-8000-000000000001';
const ROOT = 'F:/proj';
const live = { task: 'demo task', stage: 'design', class: 'bounded', active: true, guard: 'deny', route: ['survey', 'design', 'build'], started: '2026-10-10T20:33:51.000Z', claims: ['a.js'] };
const DESK = { surface: 'desktop', props: { bodyColumns: 41, scroll: { bodyRows: 30 } } };
const nodes = (n) => [n, ...(n.children || []).filter((c) => c && c.tag).flatMap(nodes)];

async function rig(env) {
    const { register } = await hook('mod.ts');
    const hooks = {};
    register((event, a, b) => { hooks[event] = typeof a === 'function' ? a : b; });
    const store = { [ROOT + '/.fankeel/sessions/' + ID + '.json']: JSON.stringify(live) };
    const log = { ticks: [], invalidated: 0 };
    const stat = (p) => ({ kind: 'file', size: String(store[p]).length, mtimeMs: 1, isLink: false });
    const $ = {
        plugin: { root: 'F:/plugin', name: 'fankeel' },
        session: { id: async () => ID, root: async () => ROOT + '/sub', usage: async () => ({ startedAt: 0, context: { tokens: 1, window: 1000000, percent: 1 }, rateLimits: [] }), surfaces: async () => ['desktop'], surface: async () => 'desktop', model: async () => undefined },
        env: { get: async (n) => env[n] },
        fs: {
            exists: async (p) => Object.keys(store).some((k) => k === p || k.startsWith(p + '/')),
            read: async (p) => store[p], write: async (p, t) => { store[p] = t; },
            stat: async (p) => { if (!(p in store)) throw new Error('ENOENT ' + p); return stat(p); },
            list: async (dir) => Object.keys(store).filter((p) => p.startsWith(dir + '/') && !p.slice(dir.length + 1).includes('/')).map((p) => Object.assign({ name: p.slice(dir.length + 1) }, stat(p))),
        },
        clock: { now: async () => Date.parse('2026-10-12T00:00:00.000Z'), every: (ms, fn) => { log.ticks.push({ ms, fn }); return { cancel() {} }; } },
        command: { register: async () => ({}) },
        ui: { open: async () => ({ isPlaced: true }), close: async () => {}, panes: async () => [{ id: 'fankeel', isPlaced: true }], toast() {}, invalidate: () => { log.invalidated += 1; }, log() {},
            resolve: () => ({ Box: 'Box', Text: 'Text', Button: 'Button', Svg: 'Svg', Client: 'Client' }) },
    };
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    return { hooks, $, log };
}
const strings = (tree) => nodes(tree).flatMap((n) => [n.props && n.props.alt, n.props && n.props.source, ...(n.children || []).filter((c) => typeof c === 'string')].filter(Boolean));

test('rulerSvg has explicit width and height and one stripe per row', async () => {
    const { rulerSvg } = await hook('pane-svg.ts');
    const svg = rulerSvg(7, 16);
    assert.match(svg, /<svg[^>]* width="40"/);
    assert.match(svg, /<svg[^>]* height="112"/);
    assert.equal((svg.match(/<rect /g) || []).length, 7);
});

test('the ruler is absent without FANKEEL_PANE_PROBE and present with it', async () => {
    const off = await rig({});
    const offTree = await off.hooks['ui.render'](off.$, DESK);
    assert.ok(!nodes(offTree).some((n) => n.props && n.props.alt === 'probe ruler'));
    const on = await rig({ FANKEEL_PANE_PROBE: '1' });
    const onTree = await on.hooks['ui.render'](on.$, DESK);
    assert.ok(nodes(onTree).some((n) => n.props && n.props.alt === 'probe ruler'));
    assert.ok(nodes(onTree).some((n) => n.tag === 'Client' && n.props.props.id === 'ruler' && n.props.props.probe === true));
});

test('the probe line prints the hovered cell, fine and the body size', async () => {
    const { hooks, $, log } = await rig({ FANKEEL_PANE_PROBE: '1' });
    await hooks['ui.render']($, DESK);
    const before = log.invalidated;
    await hooks['ui.message']($, { element: 'hit-ruler', data: { id: 'ruler', hover: -1, x: 12, y: 7, fine: { x: 12.5, y: 7.25 } } }, async () => 'next');
    assert.equal(log.invalidated, before + 1);
    const line = strings(await hooks['ui.render']($, DESK)).join('\n');
    assert.match(line, /hover 12,7 \{"x":12\.5,"y":7\.25\}/);
    assert.match(line, /41×30/);
});

test('pane-tabs posts x, y and fine on every move with probe, the old payload without it', async () => {
    const { default: Hit } = await hook('pane-tabs.ts');
    const run = (probe) => {
        const posted = [];
        let on = null;
        const surface = { elements: { Box: 'Box', Text: 'Text' }, state: undefined, setState(s) { this.state = s; }, onPointer(fn) { on = fn; }, post: (d) => posted.push(d) };
        Hit({ id: 'r', columns: 10, rows: 5, targets: [], probe }, surface);
        on({ type: 'move', x: 1, y: 2, fine: { x: 1.5, y: 2.5 } });
        on({ type: 'move', x: 1, y: 3, fine: { x: 1.5, y: 3.5 } });
        return posted;
    };
    assert.deepEqual(run(true), [{ id: 'r', hover: -1, x: 1, y: 2, fine: { x: 1.5, y: 2.5 } }, { id: 'r', hover: -1, x: 1, y: 3, fine: { x: 1.5, y: 3.5 } }]);
    assert.deepEqual(run(undefined), []);
});
