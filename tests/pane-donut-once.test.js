'use strict';
// design §4 (task-20261118T051205): a donut's sweep (hooks/pane-svg.ts DN_CSS) plays the first
// time one is drawn in a session; hooks/pane.ts remembers it (state.swept) and hands paneParts
// `swept: true` after, so a redraw four times a second does not replay it.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

globalThis.h = (tag, props, ...children) => ({ tag, props: props || {}, children: children.flat() });
const load = (name) => import(pathToFileURL(path.join(__dirname, '..', 'hooks', name + '.ts')).href);
const ID = 'abcdef12-0000-4000-8000-0000000000d1';
const ROOT = 'F:/proj';
const CFG = 'F:/cfg';
const MAIN = CFG + '/projects/slug/' + ID + '.jsonl';
const WF = CFG + '/projects/slug/' + ID + '/subagents/workflows/run1/agent-w1.jsonl';
const live = { task: 'donut task', stage: 'design', class: 'bounded', active: true, guard: 'deny', route: ['survey', 'design', 'build'], started: '2026-10-10T20:33:51.000Z', claims: ['a.js'], configDir: CFG };
const said = (rid, write) => JSON.stringify({ type: 'assistant', requestId: rid, message: { model: 'claude-opus-5-5', usage: { input_tokens: 0, cache_creation_input_tokens: write, cache_read_input_tokens: 0, output_tokens: 0 } } });
const DESK = { surface: 'desktop', props: { bodyColumns: 41, scroll: { bodyRows: 80 } } };
const TERM = { surface: 'terminal', props: { bodyColumns: 41, scroll: { bodyRows: 80 } } };
const nodes = (n) => [n, ...(n.children || []).filter((c) => c && c.tag).flatMap(nodes)];
const svgs = (tree) => nodes(tree).filter((n) => n.tag === 'Svg').map((n) => String(n.props.source)).join('\n');

// tests/pane-spend-donut.test.js rig: a main transcript and a workflow agent, so the spend tab draws its donut.
async function rig(t) {
    const store = { [ROOT + '/.fankeel/sessions/' + ID + '.json']: JSON.stringify(live), [MAIN]: said('m1', 100000), [WF]: said('w1', 200000) };
    const mtimes = { [WF]: Date.parse(live.started) + 3000 };
    const ticks = [];
    const stat = (p) => ({ kind: 'file', size: String(store[p]).length, mtimeMs: p in mtimes ? mtimes[p] : 1, isLink: false });
    const $ = {
        plugin: { root: 'F:/plugin', name: 'fankeel' },
        session: { id: async () => ID, root: async () => ROOT + '/sub', usage: async () => ({ startedAt: 0, context: { tokens: 1, window: 1000000, percent: 1 }, rateLimits: [] }), surfaces: async () => ['terminal'], surface: async () => 'terminal', model: async () => undefined },
        env: { get: async () => undefined },
        fs: {
            exists: async (p) => Object.keys(store).some((k) => k === p || k.startsWith(p + '/')),
            read: async (p) => store[p],
            write: async (p, text) => { store[p] = text; },
            stat: async (p) => { if (!(p in store)) throw new Error('ENOENT ' + p); return stat(p); },
            list: async (dir) => {
                const below = Object.keys(store).filter((p) => p.startsWith(dir + '/')).map((p) => p.slice(dir.length + 1));
                const dirs = [...new Set(below.filter((n) => n.includes('/')).map((n) => n.split('/')[0]))].map((name) => ({ name, kind: 'dir', size: 0, mtimeMs: 1, isLink: false }));
                return [...below.filter((n) => !n.includes('/')).map((n) => ({ name: n, ...stat(dir + '/' + n) })), ...dirs];
            },
        },
        clock: { now: async () => Date.now(), every: (ms, fn) => { ticks.push(fn); return { cancel() {} }; }, after: () => ({ cancel() {} }) },
        command: { register: async () => ({}) },
        ui: { open: async () => ({ isPlaced: true }), close: async () => {}, panes: async () => [], toast() {}, invalidate() {}, log() {}, resolve: () => ({ Box: 'Box', Text: 'Text', Button: 'Button', Svg: 'Svg', Client: 'Client' }) },
    };
    t.mock.method(Date, 'now', () => Date.parse('2026-11-14T00:00:00.000Z'));
    const { register } = await load('pane');
    const hooks = {};
    register((event, a, b) => { hooks[event] = typeof a === 'function' ? a : b; });
    await hooks['session.start']($, {}, async () => ({}));
    await ticks[0]();
    const render = (e = DESK) => hooks['ui.render']($, e);
    const send = (data) => hooks['ui.message']($, { element: 'hit-' + data.id, data }, async () => 'next');
    // The spend tab, found by its pill's name in the tab bar the last render laid.
    const toSpend = async () => {
        const tree = await render();
        const bar = nodes(tree).find((n) => n.tag === 'Client' && n.props.props.id === 'tabs');
        const at = bar.props.props.targets.findIndex((x) => /花費|spend/i.test(x.name));
        assert.ok(at >= 0, 'a spend pill in the tab bar');
        await send({ id: 'tabs', at });
    };
    return { render, toSpend };
}

const skipOff = async (t) => {
    const { SWEEP } = await load('pane-svg');
    if (!SWEEP) t.skip('SWEEP is off (hooks/pane-svg.ts): no drawing carries the sweep');
    return !SWEEP;
};

test('the first drawing with a donut carries the sweep; every later one draws the donut without it', async (t) => {
    if (await skipOff(t)) return;
    const { render, toSpend } = await rig(t);
    const drawn = [svgs(await render())];
    await toSpend();
    drawn.push(svgs(await render()), svgs(await render()));
    const first = drawn.findIndex((s) => s.includes('dn-arc'));
    assert.ok(first >= 0, 'a donut was drawn');
    assert.ok(drawn[first].includes('dn-sweep'), 'the first donut sweeps');
    for (const s of drawn.slice(first + 1)) assert.ok(!s.includes('dn-sweep'), 'no replay');
    assert.ok(drawn[drawn.length - 1].includes('dn-arc'), 'the donut is still drawn');
});

// 73ae9ed6e: the v3 overview draws the donut pair again, so the first desktop drawing is the one that sweeps.
test('a terminal drawing does not count as the sweep played', async (t) => {
    if (await skipOff(t)) return;
    const { render } = await rig(t);
    await render(TERM);
    const s = svgs(await render());
    assert.ok(s.includes('dn-arc'), 'the overview draws a donut');
    assert.ok(s.includes('dn-sweep'), 'the first desktop donut still sweeps');
});

test('a new session sweeps again: the flag is memory only', async (t) => {
    if (await skipOff(t)) return;
    const a = await rig(t);
    await a.render();
    assert.ok(!svgs(await a.render()).includes('dn-sweep'), 'the first session has played it');
    const b = await rig(t);
    assert.ok(svgs(await b.render()).includes('dn-sweep'));
});
