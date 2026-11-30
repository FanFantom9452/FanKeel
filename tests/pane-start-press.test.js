'use strict';
// task-20261130T051302 design R1-R4: with no station up the Pane's foot is a start button. A press runs
// `station.js serve --detach` through $.process.run; the foot says 啟動中… (no target, a second press runs nothing)
// until it returns, then is the station button once serve.json is there, or says why it did not start and can be pressed again.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

globalThis.h = (tag, props, ...children) => ({ tag, props: props || {}, children: children.flat() });
const load = (name) => import(pathToFileURL(path.join(__dirname, '..', 'hooks', name + '.ts')).href);
const ID = 'abcdef12-0000-4000-8000-0000000000e8';
const ROOT = 'F:/proj';
const CFG = 'F:/cfg';
const SERVE = CFG + '/fankeel/serve.json';
const live = { task: 'start task', stage: 'build', class: 'bounded', active: true, guard: 'deny', route: ['plan', 'build', 'land'], started: '2026-11-18T05:00:00.000Z', claims: ['a.js'], configDir: CFG };
const DESK = { surface: 'desktop', props: { bodyColumns: 41, scroll: { bodyRows: 80 } } };
const nodes = (n) => [n, ...(n.children || []).filter((c) => c && c.tag).flatMap(nodes)];
const flush = () => new Promise((r) => setImmediate(r));
const words = (source) => [...source.matchAll(/<text [^>]*>([^<]*)<\/text>/g)].map((m) => m[1]);

async function rig(t, run) {
    const store = { [ROOT + '/.fankeel/sessions/' + ID + '.json']: JSON.stringify(live) };
    const ticks = [];
    const calls = [];
    const afters = [];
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
        process: { run: async (argv, opts) => { calls.push({ argv, opts }); return run(store, calls.length); } },
        clock: { now: async () => Date.now(), every: (ms, fn) => { ticks.push(fn); return { cancel() {} }; }, after: (ms, fn) => { afters.push({ ms, fn }); return { cancel() {} }; } },
        command: { register: async () => ({}), run: async () => ({}) },
        ui: { open: async () => ({ isPlaced: true }), close: async () => {}, panes: async () => [], toast() {}, invalidate() {}, log() {}, resolve: () => ({ Box: 'Box', Text: 'Text', Button: 'Button', Svg: 'Svg', Client: 'Client' }) },
    };
    t.mock.method(Date, 'now', () => Date.parse('2026-11-18T06:00:00.000Z'));
    const { register } = await load('pane');
    const hooks = {};
    register((event, a, b) => { hooks[event] = typeof a === 'function' ? a : b; });
    await hooks['session.start']($, {}, async () => ({}));
    await ticks[0]();
    const send = (data) => hooks['ui.message']($, { element: 'hit-' + data.id, data }, async () => 'next');
    // The foot's drawing: its svg words and the targets its hit layer carries.
    const foot = async () => {
        const tree = await hooks['ui.render']($, DESK);
        for (const n of nodes(tree)) {
            const svg = (n.children || []).find((c) => c && c.tag === 'Svg');
            const hit = (n.children || []).flatMap((c) => (c && c.children) || []).find((c) => c && c.tag === 'Client' && c.props.props.id === 'foot');
            if (svg && hit) return { id: 'foot', words: words(svg.props.source), targets: hit.props.props.targets };
        }
        return null;
    };
    const press = async (f, re) => {
        const at = f.targets.findIndex((x) => re.test(x.name));
        assert.ok(at >= 0, 'a target named ' + re);
        await send({ id: 'foot', at });
    };
    const buttons = async () => nodes(await hooks['ui.render']($, { surface: 'terminal', props: { bodyColumns: 41 } })).filter((n) => n.tag === 'Button');
    const texts = async () => nodes(await hooks['ui.render']($, { surface: 'terminal', props: { bodyColumns: 41 } })).filter((n) => n.tag === 'Text').map((n) => n.children.join(''));
    return { $, foot, press, calls, afters, store, ticks, buttons, texts };
}

const START = /啟動監控站/;
const STATION = /打開監控站/;

test('no station: the foot has a start target; a press runs station.js serve --detach once and says 啟動中… with no target; a second press runs nothing; serve.json turns it into the station button', async (t) => {
    let release = () => {};
    const { foot, press, calls, buttons } = await rig(t, (st) => new Promise((r) => { release = () => { st[SERVE] = JSON.stringify({ url: 'http://127.0.0.1:28888/' }); r({ exitCode: 0, stderr: '' }); }; }));
    const stale = (await buttons()).find((b) => b.props.label === '啟動監控站');
    assert.ok(stale, 'the terminal has a start Button');
    const idle = await foot();
    assert.ok(idle.words.includes('啟動監控站'));
    assert.ok(idle.targets.some((x) => START.test(x.name) && x.key === 's'), 'a start target');
    assert.ok(!idle.targets.some((x) => STATION.test(x.name)));
    const first = press(idle, START);
    await flush();
    assert.equal(calls.length, 1);
    assert.deepEqual(calls[0].argv, ['node', 'F:/plugin/scripts/station.js', 'serve', '--detach']);
    assert.equal(calls[0].opts.timeoutMs, 10000);
    assert.equal(calls[0].opts.env.CLAUDE_CONFIG_DIR, CFG);
    const busy = await foot();
    assert.ok(busy.words.includes('啟動中…'));
    assert.ok(!busy.targets.some((x) => START.test(x.name)), 'no start target while it starts');
    await stale.props.onPress({ surface: 'terminal' });
    assert.equal(calls.length, 1, 'a press while starting runs nothing');
    release();
    await first;
    const up = await foot();
    assert.ok(up.targets.some((x) => STATION.test(x.name)), 'the station button');
    assert.ok(!up.targets.some((x) => START.test(x.name)));
    assert.ok(up.words.includes('監控站'));
});

test('a start that exits non-zero says 沒啟動：<first stderr line> on the button, which can be pressed again to run it again', async (t) => {
    const { foot, press, calls } = await rig(t, () => ({ exitCode: 1, stderr: '\nstation: did not start\nstack line' }));
    await press(await foot(), START);
    const failed = await foot();
    assert.ok(failed.words.includes('沒啟動：station: did not start'), failed.words.join('|'));
    assert.ok(!failed.words.some((w) => w.includes('stack line')));
    assert.equal(calls.length, 1);
    await press(failed, /沒啟動|啟動監控站/);
    assert.equal(calls.length, 2, 'the failed button runs it again');
});

test('a failure is forgotten once a later press starts the station: when it goes down again the foot is the idle button, not the old reason', async (t) => {
    const { foot, press, store, ticks } = await rig(t, (st, n) => {
        if (n === 1) return { exitCode: 1, stderr: 'port busy' };
        st[SERVE] = JSON.stringify({ url: 'http://127.0.0.1:28888/' });
        return { exitCode: 0, stderr: '' };
    });
    await press(await foot(), START);
    assert.ok((await foot()).words.includes('沒啟動：port busy'));
    await press(await foot(), START);
    assert.ok((await foot()).targets.some((x) => STATION.test(x.name)));
    delete store[SERVE];
    await ticks[0]();
    const down = await foot();
    assert.ok(down.words.includes('啟動監控站'), down.words.join('|'));
});

test('exit 0 with no readable serve.json is a failure, 找不到站台紀錄, not a station button', async (t) => {
    const { foot, press } = await rig(t, () => ({ exitCode: 0, stderr: '' }));
    await press(await foot(), START);
    const f = await foot();
    assert.ok(f.words.includes('沒啟動：找不到站台紀錄'), f.words.join('|'));
    assert.ok(!f.targets.some((x) => STATION.test(x.name)));
});

test('a run that throws, or that the 12 s cap outlives, fails instead of staying on 啟動中…, and the late reply changes nothing', async (t) => {
    const thrown = await rig(t, () => { throw new Error('spawn node ENOENT'); });
    await press_(thrown);
    assert.ok((await thrown.foot()).words.includes('沒啟動：spawn node ENOENT'));

    let release = () => {};
    const slow = await rig(t, (st) => new Promise((r) => { release = () => { st[SERVE] = JSON.stringify({ url: 'http://127.0.0.1:28888/' }); r({ exitCode: 0, stderr: '' }); }; }));
    const going = press_(slow);
    await flush();
    const cap = slow.afters.find((a) => a.ms === 12000);
    assert.ok(cap, 'a 12000 ms cap is set');
    cap.fn();
    const f = await slow.foot();
    assert.ok(f.words.includes('沒啟動：逾時'), f.words.join('|'));
    assert.ok(f.targets.some((x) => START.test(x.name)));
    release();
    await going;
    assert.ok((await slow.foot()).words.includes('沒啟動：逾時'), 'a reply after the cap is dropped');
});

test('the terminal: 啟動監控站 is a Button, 啟動中… plain text, a failure a Button carrying the reason, then the station Button', async (t) => {
    let go = () => {};
    let n = 0;
    const { buttons, texts } = await rig(t, (st) => {
        n += 1;
        if (n === 1) return { exitCode: 2, stderr: 'port busy' };
        return new Promise((r) => { go = () => { st[SERVE] = JSON.stringify({ url: 'http://127.0.0.1:28888/' }); r({ exitCode: 0, stderr: '' }); }; });
    });
    const label = async () => (await buttons()).map((b) => b.props.label);
    assert.ok((await label()).includes('啟動監控站'));
    await (await buttons()).find((b) => b.props.label === '啟動監控站').props.onPress({ surface: 'terminal' });
    assert.ok((await label()).includes('沒啟動：port busy'), (await label()).join('|'));
    const again = (await buttons()).find((b) => b.props.label === '沒啟動：port busy').props.onPress({ surface: 'terminal' });
    await flush();
    assert.ok((await texts()).includes('啟動中…'));
    assert.ok(!(await label()).some((l) => /啟動/.test(l)), 'no button while it starts');
    go();
    await again;
    assert.ok((await label()).includes('開啟 station'));
});

async function press_(r) {
    const f = await r.foot();
    await r.press(f, START);
}
