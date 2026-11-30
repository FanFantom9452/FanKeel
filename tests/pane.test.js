'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

// The engine gives a hooks module the global `h`; under node it is this.
globalThis.h = (tag, props, ...children) => ({ tag, props: props || {}, children: children.flat() });

const load = () => import(pathToFileURL(path.join(__dirname, '..', 'hooks', 'pane.ts')).href);
const ID = 'abcdef12-0000-4000-8000-000000000001';
const ROOT = 'F:/proj';
const DIR = ROOT + '/.fankeel/build/task-20261010T203351';
const live = { task: 'demo task', stage: 'design', class: 'bounded', active: true, guard: 'deny',
    route: ['survey', 'design', 'build'], started: '2026-10-10T20:33:51.000Z', claims: ['a.js'] };
const gate = { questions: [{ question: 'Go on?', header: 'design', options: [{ label: 'Yes (Recommended)' }, { label: 'Stay' }, { label: 'Pause' }] }], at: 1000, until: Date.now() + 600000 };

function fake({ files = {}, placed = true, surfaces = ['terminal'], tokens = 312400, env = {}, reason = 'narrow' } = {}) {
    const log = { opened: [], closed: [], toasts: [], invalidated: 0, commands: [], ticks: [], ids: 0, lists: [], reads: [], logs: [],
        tokens, now: Date.parse('2026-10-12T00:00:00.000Z') };
    const store = Object.assign({}, files);
    const mtimes = {};
    const stat = (p) => ({ kind: 'file', size: String(store[p]).length, mtimeMs: p in mtimes ? mtimes[p] : 1, isLink: false });
    const $ = {
        plugin: { root: 'F:/plugin', name: 'fankeel' },
        session: {
            id: async () => { log.ids += 1; await new Promise((r) => setTimeout(r, 10)); return ID; },
            root: async () => ROOT + '/sub',
            usage: async () => ({ startedAt: 0, context: { tokens: log.tokens === null ? undefined : log.tokens, window: 1000000, percent: 31 }, rateLimits: [] }),
            surfaces: async () => surfaces,
            surface: async () => (surfaces.length ? surfaces[0] : null),
            model: async () => log.model,
        },
        env: { get: async (name) => env[name] },
        fs: {
            exists: async (p) => Object.keys(store).some((k) => k === p || k.startsWith(p + '/')),
            read: async (p) => { log.reads.push(p); return store[p]; },
            write: async (p, text) => { store[p] = text; },
            stat: async (p) => {
                if (!(p in store)) throw new Error('ENOENT ' + p);
                return stat(p);
            },
            list: async (dir) => {
                log.lists.push(dir);
                const below = Object.keys(store).filter((p) => p.startsWith(dir + '/')).map((p) => p.slice(dir.length + 1));
                // A name with a slash left in it is a directory the files sit under.
                const dirs = [...new Set(below.filter((n) => n.includes('/')).map((n) => n.split('/')[0]))]
                    .map((name) => ({ name, kind: 'dir', size: 0, mtimeMs: 1, isLink: false }));
                return [...below.filter((n) => !n.includes('/')).map((n) => Object.assign({ name: n }, stat(dir + '/' + n))), ...dirs];
            },
        },
        clock: { now: async () => log.now, every: (ms, fn) => { log.ticks.push({ ms, fn }); return { cancel() {} }; } },
        command: { register: async (c) => { log.commands.push(c); return { command: c.name }; } },
        ui: {
            open: async (p) => { log.opened.push(p); return placed ? { isPlaced: true } : { isPlaced: false, reason }; },
            close: async (p) => { log.closed.push(p); },
            panes: async () => (log.opened.length > log.closed.length ? [{ id: 'fankeel', isPlaced: placed }] : []),
            toast: (t) => { log.toasts.push(t); },
            invalidate: () => { log.invalidated += 1; },
            log: (m) => { log.logs.push(m); },
            resolve: () => ({ Box: 'Box', Text: 'Text', Button: 'Button' }),
        },
    };
    return { $, log, store, mtimes };
}

async function drive(gen) {
    let r;
    do { r = await gen.next(); } while (!r.done);
    return r.value;
}

// The module's one turn.complete is compact.ts's, so the hooks come from mod.ts, which registers them all.
async function wired() {
    const { register } = await import(pathToFileURL(path.join(__dirname, '..', 'hooks', 'mod.ts')).href);
    const hooks = {};
    register((event, a, b) => {
        hooks[event] = typeof a === 'function' ? a : b;
        hooks[event + ':matcher'] = typeof a === 'function' ? null : a;
    });
    return hooks;
}
const entryFile = (data) => ({ [ROOT + '/.fankeel/sessions/' + ID + '.json']: JSON.stringify(data) });
const texts = (node) => (node.tag === 'Text' ? [String(node.children.join(''))] : node.tag === 'Button' ? [String(node.props.label)] : node.children.flatMap(texts));
// The station's Button, apart from the fold heads.
const stationButtons = (tree) => buttons(tree).filter((b) => b.props.key === 'station');
const buttons = (node) => (node.tag === 'Button' ? [node] : (node.children || []).filter((c) => c && c.tag).flatMap(buttons));
const leaves = (node) => (node.tag === 'Text' ? [node] : (node.children || []).filter((c) => c && c.tag).flatMap(leaves));
// The Pane row by row: a row is a Box of Text (and Button) children, or one blank Text.
const paneLines = (tree) => tree.children.map((row) => texts(row).join(''));
// The terminal Pane as one string, with rows enough for every block.
const paneText = async (hooks, $) => paneLines(await hooks['ui.render']($, { viewport: { columns: 44, rows: 120 } })).join('\n');
// F12: the terminal Pane carries the band's ctx row; the tests that pin the other rows read them without. Its 遠端 mark went with design §4.
const sansBand = (lines) => {
    const at = lines.findIndex((l) => l.startsWith('▌ctx '));
    return at < 0 ? lines : [...lines.slice(0, at), ...lines.slice(at + 2)];
};
const passed = async () => 'passed';

test('the constants the design names', async () => {
    const m = await load();
    assert.equal(m.PANE, 'fankeel');
    assert.equal(m.COMMAND, 'fankeel-panel');
    assert.equal(m.POLL_MS, 250);
});

test('session.start registers the command and a 250 ms poll, and opens nothing', async () => {
    const hooks = await wired();
    const { $, log } = fake({ files: entryFile(live) });
    let passed = false;
    await hooks['session.start']($, {}, async () => { passed = true; return {}; });
    assert.ok(passed, 'session.start did not call next');
    assert.deepEqual(log.commands.map((c) => c.name), ['fankeel-panel']);
    assert.deepEqual(log.ticks.map((t) => t.ms), [250]);
    assert.deepEqual(log.opened, []);
});

test('the command opens the pane, and closes it when it is open', async () => {
    const hooks = await wired();
    assert.deepEqual(hooks['command.run:matcher'], { command: 'fankeel-panel' });
    assert.notEqual(hooks['command.run:matcher'].command, 'fankeel-pane', 'the old name is still what the matcher names');
    const { $, log } = fake({ files: entryFile(live) });
    const first = await hooks['command.run']($, { command: 'fankeel-panel', args: '' });
    assert.deepEqual(log.opened.map((p) => p.id), ['fankeel']);
    assert.equal(typeof first.text, 'string');
    await hooks['command.run']($, { command: 'fankeel-panel', args: '' });
    assert.deepEqual(log.closed.map((p) => p.id), ['fankeel']);
});

test('the Pane draws the task block on top, then what is looked up, each block under one rail', async () => {
    const hooks = await wired();
    assert.deepEqual(hooks['ui.render:matcher'], { component: 'Pane', requestId: 'fankeel' });
    const { $, log } = fake({ files: entryFile(Object.assign({}, live, { notes: ['a note'] })), tokens: 400000 });
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const tree = await hooks['ui.render']($, { viewport: { columns: 44, rows: 40 } });
    assert.ok(paneLines(tree).some((l) => /^▌ctx .* 40%$/.test(l)), paneLines(tree).join('\n'));
    assert.deepEqual(sansBand(paneLines(tree)), [
        '▌▾ 任務',
        ' demo task',
        ' ▾ 路線 第 2/3 站',
        ' survey › design › build',
        ' ',
        '▌筆記',
        ' · a note',
        ' ',
        '▌abcdef12 · /fankeel-panel 關閉',
        ' fankeel v?',
        ' 啟動監控站',
        ' 換語言：中→EN',
    ]);
    assert.doesNotMatch(paneLines(tree).join('\n'), /touched|▸|本站|2 of 3|bounded|400k|450k/);
    assert.deepEqual(buttons(tree).map((b) => b.props.label), ['▾ 任務', '▾ 路線 第 2/3 站', '啟動監控站', '換語言：中→EN']);
});

test('the Pane speaks the machine profile ui.lang, and a switch shows on the next tick', async () => {
    const hooks = await wired();
    const PROFILE = 'F:/cfg/fankeel/profile.json';
    const files = Object.assign(entryFile(Object.assign({}, live, { configDir: 'F:/cfg' })), { [PROFILE]: JSON.stringify({ 'ui.lang': 'en' }) });
    const { $, log, store } = fake({ files });
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const pane = paneLines(await hooks['ui.render']($, { viewport: { columns: 44, rows: 40 } }));
    assert.ok(pane.includes('▌abcdef12 · /fankeel-panel to close'), pane.join('\n'));
    assert.ok(pane.includes(' Start station'), pane.join('\n'));
    assert.deepEqual(await hooks['command.run']($, { command: 'fankeel-panel', args: '' }), { text: 'fankeel panel closed.' });
    const before = log.invalidated;
    store[PROFILE] = JSON.stringify({ 'ui.lang': 'zh' });
    await log.ticks[0].fn();
    assert.ok(log.invalidated > before, 'the switch redraws on the next tick, with nothing else moved');
    assert.ok((await paneText(hooks, $)).includes(' 啟動監控站'));
});

test('no machine profile, or one without ui.lang, draws Chinese', async () => {
    const hooks = await wired();
    const files = Object.assign(entryFile(Object.assign({}, live, { configDir: 'F:/cfg' })), { 'F:/cfg/fankeel/profile.json': JSON.stringify({ guard: 'deny' }) });
    const { $, log } = fake({ files });
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    assert.ok((await paneText(hooks, $)).includes(' 啟動監控站'));
});

test('a session root ending in a backslash still finds the registry file', async () => {
    const hooks = await wired();
    const { $, log } = fake({ files: entryFile(live) });
    $.session.root = async () => ROOT + '\\';
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    assert.match(texts(await hooks['ui.render']($, { viewport: { columns: 44, rows: 40 } })).join('\n'), /abcdef12 · \/fankeel-panel/);
});

test('with no active entry the Pane draws the empty block', async () => {
    const hooks = await wired();
    const { $, log } = fake({ files: entryFile(Object.assign({}, live, { active: false })) });
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const tree = await hooks['ui.render']($, { viewport: { columns: 44, rows: 40 } });
    assert.match(texts(tree).join('\n'), /\/fankeel/);
    assert.doesNotMatch(texts(tree).join('\n'), /demo task|context|abcdef12/);
});

test('a tick redraws only when the registry file changed', async () => {
    const hooks = await wired();
    const { $, log, store } = fake({ files: entryFile(live) });
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const after = log.invalidated;
    await log.ticks[0].fn();
    assert.equal(log.invalidated, after);
    store[ROOT + '/.fankeel/sessions/' + ID + '.json'] = JSON.stringify(Object.assign({}, live, { stage: 'build' }));
    await log.ticks[0].fn();
    assert.equal(log.invalidated, after + 1);
});

test('neighbours are the other active entries in the same sessions directory, drawn as the files they share and who shares them', async () => {
    const hooks = await wired();
    const other = { task: 'someone else', stage: 'build', active: true, updated: new Date().toISOString(), claims: ['a.js'] };
    const files = Object.assign(entryFile(live), {
        [ROOT + '/.fankeel/sessions/11111111-0000-4000-8000-000000000002.json']: JSON.stringify(other),
        [ROOT + '/.fankeel/sessions/22222222-0000-4000-8000-000000000003.json']: JSON.stringify(Object.assign({}, other, { task: 'stood down', active: false, claims: ['a.js', 'gone.js'] })),
        [ROOT + '/.fankeel/sessions/broken.json']: '{ not json',
    });
    const { $, log } = fake({ files });
    await hooks['session.start']($, {}, async () => ({}));
    await hooks['command.run']($, { command: 'fankeel-panel', args: '' });
    await log.ticks[0].fn();
    const seen = paneLines(await hooks['ui.render']($, { viewport: { columns: 44, rows: 40 } }));
    assert.deepEqual(seen.filter((t) => t.startsWith('▌⚑')), ['▌⚑ 撞檔', '▌⚑ a.js']);
    assert.match(seen[seen.indexOf('▌⚑ a.js') + 1], /^▌ {2}someone else @ build · \d+m$/);
    assert.doesNotMatch(seen.join('\n'), /stood down|gone\.js|共用/);
});

test('narrow terminal: the unplaced pane opened for the task is not the gate\'s to close', async () => {
    const hooks = await wired();
    const files = Object.assign(entryFile(live), { [DIR + '/design-pending.json']: JSON.stringify(gate) });
    const { $, log, store } = fake({ files, placed: false });
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    delete store[DIR + '/design-pending.json'];
    await log.ticks[0].fn();
    assert.deepEqual(log.closed, [], 'the end of the gate closed the pane the task owns');
    store[SESSION] = JSON.stringify(Object.assign({}, live, { active: false }));
    await log.ticks[0].fn();
    assert.deepEqual(log.closed, [], 'the end of the task closed its pane');
});

test('a pane the user closed and reopened with the command is not closed when the gate ends', async () => {
    const hooks = await wired();
    const files = Object.assign(entryFile(live), { [DIR + '/design-pending.json']: JSON.stringify(gate) });
    const { $, log, store } = fake({ files });
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    await hooks['command.run']($, { command: 'fankeel-panel', args: '' });
    await hooks['command.run']($, { command: 'fankeel-panel', args: '' });
    assert.equal(log.opened.length, 2);
    assert.equal(log.closed.length, 1);
    delete store[DIR + '/design-pending.json'];
    await log.ticks[0].fn();
    assert.equal(log.closed.length, 1, 'the mod closed a pane the user reopened');
});

test('two overlapping ticks read the files once', async () => {
    const hooks = await wired();
    const { $, log } = fake({ files: entryFile(live) });
    await hooks['session.start']($, {}, async () => ({}));
    await Promise.all([log.ticks[0].fn(), log.ticks[0].fn()]);
    assert.equal(log.ids, 1);
});

test('neighbours are read with the pane closed, for the Pane file, and a file that has not changed is read once', async () => {
    const hooks = await wired();
    const OTHER = ROOT + '/.fankeel/sessions/11111111-0000-4000-8000-000000000002.json';
    const other = { task: 'someone else', stage: 'build', active: true, updated: new Date().toISOString(), claims: ['a.js'] };
    const { $, log, store, mtimes } = fake({ files: Object.assign(entryFile(live), { [OTHER]: JSON.stringify(other) }) });
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    await hooks['command.run']($, { command: 'fankeel-panel', args: '' });
    await log.ticks[0].fn();
    await log.ticks[0].fn();
    assert.equal(log.opened.length, 1, 'only the pane the task opened, and the user closed');
    assert.equal(log.closed.length, 1);
    assert.equal(log.reads.filter((p) => p === OTHER).length, 1, 'an unchanged neighbour was read again');
    assert.match(await paneText(hooks, $), /⚑/);
    const before = log.invalidated;
    store[OTHER] = JSON.stringify(Object.assign({}, other, { claims: ['z.js'] }));
    mtimes[OTHER] = 2;
    await log.ticks[0].fn();
    assert.equal(log.reads.filter((p) => p === OTHER).length, 2);
    assert.equal(log.invalidated, before + 1);
    assert.doesNotMatch(await paneText(hooks, $), /⚑/);
});

// The command is not under `busy`, so it can run while a tick is reading files.
function midTick($, run) {
    const id = $.session.id;
    let first = true;
    $.session.id = async () => { if (first) { first = false; await run(); } return id(); };
}

test('a pane the user opens while a tick reads is not opened again, nor closed with the gate', async () => {
    const hooks = await wired();
    const files = Object.assign(entryFile(live), { [DIR + '/design-pending.json']: JSON.stringify(gate) });
    const { $, log, store } = fake({ files });
    await hooks['session.start']($, {}, async () => ({}));
    midTick($, () => hooks['command.run']($, { command: 'fankeel-panel', args: '' }));
    await log.ticks[0].fn();
    assert.equal(log.opened.length, 1, 'the tick opened the pane the user had just opened');
    delete store[DIR + '/design-pending.json'];
    await log.ticks[0].fn();
    assert.deepEqual(log.closed, [], 'the end of the gate closed the pane the user opened');
});

test('a waiting gate opens no Pane and makes no toast, and the Pane draws no gate button or question', async () => {
    const hooks = await wired();
    const { $, log, store } = fake({ files: entryFile(live), placed: false });
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const opened = log.opened.length;
    store[DIR + '/design-pending.json'] = JSON.stringify(gate);
    await log.ticks[0].fn();
    await log.ticks[0].fn();
    assert.equal(log.opened.length, opened, 'the gate opened the Pane');
    assert.deepEqual(log.toasts, []);
    const tree = await hooks['ui.render']($, { viewport: { columns: 44, rows: 40 } });
    assert.deepEqual(buttons(tree).map((b) => b.props.key), ['fold-task', 'fold-route', 'start', 'lang']);
    assert.doesNotMatch(paneLines(tree).join('\n'), /Go on|Stay/);
});

test('the Pane redraws when a gate arrives and when it goes, with the minute unchanged', async () => {
    const hooks = await wired();
    const { $, log, store } = fake({ files: entryFile(live) });
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const before = log.invalidated;
    store[DIR + '/design-pending.json'] = JSON.stringify(gate);
    await log.ticks[0].fn();
    assert.equal(log.invalidated, before + 1, 'the arrival of a gate did not redraw');
    delete store[DIR + '/design-pending.json'];
    await log.ticks[0].fn();
    assert.equal(log.invalidated, before + 2, 'the end of a gate did not redraw');
});

test('the Pane names each session that shares one of its files, once', async () => {
    const hooks = await wired();
    const mine = Object.assign({}, live, { claims: ['a.js', 'b.js', 'c.js', 'd.js'] });
    const peer = (task, claims) => JSON.stringify({ task, stage: 'build', active: true, updated: new Date().toISOString(), claims });
    const files = Object.assign(entryFile(mine), {
        [ROOT + '/.fankeel/sessions/11111111-0000-4000-8000-000000000002.json']: peer('shares b', ['b.js']),
        [ROOT + '/.fankeel/sessions/22222222-0000-4000-8000-000000000003.json']: peer('shares c and a', ['c.js', 'a.js', 'b.js']),
        [ROOT + '/.fankeel/sessions/33333333-0000-4000-8000-000000000004.json']: peer('shares nothing', ['z.js']),
    });
    const { $, log } = fake({ files, tokens: 400000 });
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const pane = paneLines(await hooks['ui.render']($, { viewport: { columns: 44, rows: 60 } }));
    assert.deepEqual(pane.filter((t) => t.startsWith('▌⚑')), ['▌⚑ 撞檔', '▌⚑ a.js', '▌⚑ b.js', '▌⚑ c.js']);
    // The sessions the Pane names under its files, each once.
    const named = new Set(pane.map((t) => /^▌ {2}(.+) @ build · \d+m$/.exec(t)).filter(Boolean).map((m) => m[1]));
    assert.deepEqual([...named].sort(), ['shares b', 'shares c and a']);
    assert.doesNotMatch(pane.join('\n'), /shares nothing/);
});

test('a new token count redraws, FANKEEL_COMPACT_AT set', async () => {
    const hooks = await wired();
    const { $, log } = fake({ files: entryFile(live), env: { FANKEEL_COMPACT_AT: '300000' } });
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const after = log.invalidated;
    log.tokens = 250000;
    await log.ticks[0].fn();
    assert.equal(log.invalidated, after + 1);
    log.tokens = 239999;
    await log.ticks[0].fn();
});

const profileFile = (data) => ({ [ROOT + '/.fankeel/profile.json']: JSON.stringify(data) });

test('compact.at off: the Pane has no context block', async () => {
    const hooks = await wired();
    const { $, log } = fake({ files: Object.assign(entryFile(live), profileFile({ 'compact.at': 'off' })), tokens: 2000000 });
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const pane = paneLines(await hooks['ui.render']($, { viewport: { columns: 44, rows: 40 } }));
    assert.doesNotMatch(pane.join('\n'), /context|compact/);
});

test('a usage() that rejects stops nothing else of the tick', async () => {
    const hooks = await wired();
    const { $, log, store } = fake({ files: entryFile(live), tokens: 400000 });
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    $.session.usage = async () => { throw new Error('not yet'); };
    store[ROOT + '/.fankeel/sessions/' + ID + '.json'] = JSON.stringify(Object.assign({}, live, { stage: 'build' }));
    const before = log.invalidated;
    await log.ticks[0].fn();
    assert.equal(log.invalidated, before + 1, 'the tick stopped at the usage() that threw');
});

test('a usage() that rejects on three ticks is logged once', async () => {
    const hooks = await wired();
    const { $, log } = fake({ files: entryFile(live) });
    $.session.usage = async () => { throw new Error('not yet'); };
    await hooks['session.start']($, {}, async () => ({}));
    for (let i = 0; i < 3; i++) await log.ticks[0].fn();
    assert.equal(log.logs.filter((m) => /not yet/.test(m)).length, 1, JSON.stringify(log.logs));
});

test('a neighbour that first reads as unparsable is read again at the same mtime and size', async () => {
    const hooks = await wired();
    const OTHER = ROOT + '/.fankeel/sessions/11111111-0000-4000-8000-000000000002.json';
    const valid = JSON.stringify({ task: 'someone else', stage: 'build', active: true, updated: new Date().toISOString(), claims: ['a.js'] });
    const { $, log, store } = fake({ files: Object.assign(entryFile(live), { [OTHER]: 'x'.repeat(valid.length) }) });
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    assert.doesNotMatch(await paneText(hooks, $), /⚑/);
    store[OTHER] = valid;
    await log.ticks[0].fn();
    assert.match(await paneText(hooks, $), /⚑/, 'a read that failed was cached');
});

test('a neighbour registry file that does not read is logged once, and the entry is left out', async () => {
    const hooks = await wired();
    const OTHER = ROOT + '/.fankeel/sessions/11111111-0000-4000-8000-000000000002.json';
    const { $, log } = fake({ files: Object.assign(entryFile(live), { [OTHER]: '{' }) });
    await hooks['session.start']($, {}, async () => ({}));
    for (let i = 0; i < 3; i++) await log.ticks[0].fn();
    const said = log.logs.filter((m) => /neighbour registry file unreadable/.test(m));
    assert.deepEqual(said, ['fankeel pane: neighbour registry file unreadable, ' + OTHER], JSON.stringify(log.logs));
});

test('a pending file that is not JSON is logged once and draws no gate, and one that expired is not logged', async () => {
    const PENDING = DIR + '/design-pending.json';
    const hooks = await wired();
    const torn = fake({ files: Object.assign(entryFile(live), { [PENDING]: '{' }) });
    await hooks['session.start'](torn.$, {}, async () => ({}));
    for (let i = 0; i < 3; i++) await torn.log.ticks[0].fn();
    assert.deepEqual(torn.log.logs.filter((m) => /pending file/.test(m)), ['fankeel pane: pending file does not parse, ' + PENDING], JSON.stringify(torn.log.logs));
    assert.deepEqual(buttons(await hooks['ui.render'](torn.$, { viewport: { columns: 44, rows: 40 } })).map((b) => b.props.key), ['fold-task', 'fold-route', 'start', 'lang']);

    const hooks2 = await wired();
    const old = fake({ files: Object.assign(entryFile(live), { [PENDING]: JSON.stringify(Object.assign({}, gate, { until: Date.now() - 1000 })) }) });
    await hooks2['session.start'](old.$, {}, async () => ({}));
    for (let i = 0; i < 3; i++) await old.log.ticks[0].fn();
    assert.deepEqual(old.log.logs.filter((m) => /pending file/.test(m)), [], JSON.stringify(old.log.logs));
});

test('a claimed plan with a build ledger draws its tasks, and a line added to the ledger redraws', async () => {
    const hooks = await wired();
    const PLAN = 'docs/plans/2026-10-12-demo.md';
    const LEDGER = ROOT + '/.fankeel/build/2026-10-12-demo/progress.md';
    const HEAD = '# fankeel build ledger — plan: ';
    const files = Object.assign(entryFile(Object.assign({}, live, { claims: ['a.js', PLAN, 'notes.md'] })), {
        [ROOT + '/' + PLAN]: ['# Demo', '', '## Task 1: one', '', '**Dispatch:** implementer, sonnet — code.', '', '## Task 2: two', '', '**Dispatch:** user — look at it.', '', '## Coverage', ''].join('\n'),
        [LEDGER]: HEAD + PLAN + '\nTask 1: complete — one\n',
    });
    const { $, log, store } = fake({ files });
    const draw = async () => paneLines(await hooks['ui.render']($, { viewport: { columns: 44, rows: 40 } }));
    const tasks = (seen) => seen.slice(seen.indexOf(seen.find((t) => t.startsWith('▌▾ 計畫步驟 '))), seen.findIndex((t) => t.startsWith('▌abcdef12')) - 1);
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    assert.deepEqual(tasks(await draw()), ['▌▾ 計畫步驟 1/2', ' ● 1 one · sonnet', ' ◐ 2 two · 你的']);
    const after = log.invalidated;
    store[LEDGER] += 'Task 2: complete — two\n';
    await log.ticks[0].fn();
    assert.equal(log.invalidated, after + 1);
    assert.deepEqual(tasks(await draw()), ['▌▾ 計畫步驟 2/2', ' ● 1 one · sonnet', ' ● 2 two']);
    assert.equal(log.reads.filter((p) => p === ROOT + '/' + PLAN).length, 1, 'the plan file was read again though it had not changed');
    store[LEDGER] = HEAD + 'docs/plans/other.md\nTask 1: complete — one\n';
    await log.ticks[0].fn();
    assert.ok(!(await draw()).some((t) => t.startsWith('▌tasks ')), 'another plan\'s ledger was counted');
});

test('a pane that cannot open says what the engine said, or that nothing here draws panes', async () => {
    const none = 'fankeel 面板開不了：這裡畫不了面板，請在終端或 Claude Desktop 開。';
    for (const [surfaces, reason, said] of [
        [['terminal'], 'under 144 columns, now 100', 'fankeel 面板開不了：under 144 columns, now 100'],
        [['desktop'], 'under 144 columns, now 100', 'fankeel 面板開不了：under 144 columns, now 100'],
        [['terminal'], '', 'fankeel 面板開不了：終端太窄。'],
        [[], 'under 144 columns, now 100', none],
        [['mobile'], 'under 144 columns, now 100', none],
    ]) {
        const hooks = await wired();
        const { $ } = fake({ files: entryFile(live), placed: false, surfaces, reason });
        await hooks['session.start']($, {}, async () => ({}));
        const reply = await hooks['command.run']($, { command: 'fankeel-panel', args: '' });
        assert.equal(reply.text, said, JSON.stringify([surfaces, reason]));
    }
});

test('the Pane is laid out in its own body columns and rows, each block under one rail of its own colour', async () => {
    const { width } = await import(pathToFileURL(path.join(__dirname, '..', 'hooks', 'pane-status.ts')).href);
    const hooks = await wired();
    const mine = Object.assign({}, live, { task: '一個很長的任務標題，'.repeat(6), notes: ['一則很長的筆記，'.repeat(8)], claims: ['a.js', 'docs/a/very/long/path/that/goes/on/and/on/and/on/file.md'] });
    const files = Object.assign(entryFile(mine), {
        [ROOT + '/.fankeel/sessions/11111111-0000-4000-8000-000000000002.json']: JSON.stringify({ task: '另一個很長的任務標題，'.repeat(6), stage: 'build', active: true, updated: new Date().toISOString(), claims: mine.claims }),
    });
    const { $, log } = fake({ files, tokens: 400000 });
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const at = (bodyRows) => hooks['ui.render']($, { viewport: { columns: 200, rows: 50 }, props: { bodyColumns: 41, scroll: { offset: 0, bodyRows } } });
    const tree = await at(32);
    // A row after a blank one, or the first, opens its block; the clash is a warning (GUARD, F12) and keeps its rail on every row.
    let opens = true;
    for (const row of tree.children) {
        const cells = width(texts(row).join(''));
        assert.ok(cells <= 41, '41 < ' + cells + ': ' + texts(row).join(''));
        if (row.tag === 'Box') assert.equal(row.children[0].children.join(''), opens || row.children[0].props.color === '#d7af5f' ? '▌' : ' ', texts(row).join(''));
        opens = row.tag !== 'Box';
    }
    const title = leaves(tree).filter((n) => n.props.bold && n.props.color === undefined && n.children.join('') !== 'design').map((n) => n.children.join(''));
    assert.equal(title.join(''), mine.task, 'the title is not drawn whole');
    assert.equal(title.length, 3);
    const heads = (t) => leaves(t).filter((n) => n.props.bold && n.props.color === '#8a8a8a').map((n) => n.children.join(''));
    assert.deepEqual(heads(tree), ['筆記']);
    const rails = (t) => [...new Set(t.children.filter((row) => row.tag === 'Box').map((row) => row.children[0].props.color))];
    assert.deepEqual(rails(tree), [undefined, '#d7af5f', '#8a8a8a', '#585858']);
    const clash = leaves(tree).filter((n) => n.children.join('').startsWith('⚑ '));
    assert.equal(clash.length, 3);
    assert.deepEqual(clash.map((n) => [n.props.color, n.props.bold]), [['#d7af5f', true], ['#d7af5f', true], ['#d7af5f', true]]);
    assert.ok(clash[2].children.join('').startsWith('⚑ …') && clash[2].children.join('').endsWith('file.md'));
    assert.equal(paneLines(tree).filter((t) => /… @ build · \d+m$/.test(t)).length, 2);
    const foot = leaves(tree).find((n) => n.children.join('').startsWith('abcdef12'));
    assert.equal(foot.props.color, '#8a8a8a');
    // 22 rows in all: the task 6 (the route's head among them), the clash 5, ctx 1, notes 2, the foot 4 (the session, the version, the station, the language), and four blank rows between; design §4 took the lone 遠端 row off the task block.
    assert.equal(tree.children.length, 22);
    assert.deepEqual(heads(await at(14)), [], 'the room is the body rows the surface gave, not the viewport');
});

test('a new rate-limit figure redraws', async () => {
    const hooks = await wired();
    const { $, log } = fake({ files: entryFile(live) });
    // Half a minute over, so the minute a countdown shows does not turn while the test runs: hooks/pane.ts draws against Date.now().
    const soon = (ms) => new Date(Date.now() + ms + 30000).toISOString();
    const limits = [{ kind: 'five_hour', percentUsed: 66, resetsAt: soon(106 * 60000) }, { kind: 'seven_day', percentUsed: 58, resetsAt: soon(60.5 * 3600000) }];
    $.session.usage = async () => ({ startedAt: 0, context: { tokens: log.tokens, window: 1000000, percent: 31 }, rateLimits: limits });
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const after = log.invalidated;
    limits[0] = Object.assign({}, limits[0], { percentUsed: 67 });
    await log.ticks[0].fn();
    assert.equal(log.invalidated, after + 1);
    limits[1] = { kind: 'seven_day', percentUsed: 58 };
    await log.ticks[0].fn();
    $.session.usage = async () => ({ startedAt: 0, context: { tokens: log.tokens } });
    await log.ticks[0].fn();
});

test('while a gate waits a new second redraws, so the countdown moves; with none it does not', async () => {
    const hooks = await wired();
    const { $, log, store } = fake({ files: entryFile(live) });
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    let after = log.invalidated;
    log.now += 1000;
    await log.ticks[0].fn();
    assert.equal(log.invalidated, after, 'a second with no gate redrew');
    store[DIR + '/design-pending.json'] = JSON.stringify(gate);
    await log.ticks[0].fn();
    after = log.invalidated;
    await log.ticks[0].fn();
    assert.equal(log.invalidated, after, 'the same second redrew');
    log.now += 1000;
    await log.ticks[0].fn();
    assert.equal(log.invalidated, after + 1);
});

test('a new minute redraws, so the minutes and the neighbours ages move', async () => {
    const hooks = await wired();
    const { $, log } = fake({ files: entryFile(live) });
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const after = log.invalidated;
    log.now += 1000;
    await log.ticks[0].fn();
    assert.equal(log.invalidated, after);
    log.now += 60000;
    await log.ticks[0].fn();
    assert.equal(log.invalidated, after + 1);
});

const command = (hooks, $) => hooks['command.run']($, { command: 'fankeel-panel', args: '' });
const SESSION = ROOT + '/.fankeel/sessions/' + ID + '.json';

test('a session that comes to own a task has its pane opened, once', async () => {
    for (const placed of [true, false]) {
        const hooks = await wired();
        const { $, log } = fake({ files: entryFile(live), placed });
        await hooks['session.start']($, {}, async () => ({}));
        assert.equal(log.opened.length, 0, 'the pane opened before any tick');
        await log.ticks[0].fn();
        assert.deepEqual(log.opened, [{ id: 'fankeel', title: 'fankeel' }]);
        await log.ticks[0].fn();
        await log.ticks[0].fn();
        assert.equal(log.opened.length, 1, 'placed ' + placed + ': a later tick opened it again');
        assert.deepEqual(log.toasts, []);
    }
});

test('a pane the user closed with /fankeel-panel is not opened again for the same task', async () => {
    const hooks = await wired();
    const { $, log } = fake({ files: entryFile(live) });
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    await command(hooks, $);
    assert.equal(log.closed.length, 1);
    await log.ticks[0].fn();
    await log.ticks[0].fn();
    assert.equal(log.opened.length, 1, 'the task opened the pane the user had closed');
});

test('a pane opened for the task stays up when a gate comes and goes', async () => {
    const hooks = await wired();
    const { $, log, store } = fake({ files: entryFile(live) });
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    store[DIR + '/design-pending.json'] = JSON.stringify(gate);
    await log.ticks[0].fn();
    assert.equal(log.opened.length, 1, 'the gate opened a pane beside the task\'s');
    delete store[DIR + '/design-pending.json'];
    await log.ticks[0].fn();
    assert.deepEqual(log.closed, [], 'the end of the gate closed the task\'s pane');
});

test('the task ending leaves the pane up, the one the mod opened and the one the user opened', async () => {
    const ended = JSON.stringify(Object.assign({}, live, { active: false }));
    const hooks = await wired();
    const mine = fake({ files: entryFile(live) });
    await hooks['session.start'](mine.$, {}, async () => ({}));
    await mine.log.ticks[0].fn();
    mine.store[SESSION] = ended;
    await mine.log.ticks[0].fn();
    await mine.log.ticks[0].fn();
    assert.deepEqual(mine.log.closed, [], 'the end of the task closed the pane');

    const hooks2 = await wired();
    const theirs = fake({ files: entryFile(live) });
    await hooks2['session.start'](theirs.$, {}, async () => ({}));
    await theirs.log.ticks[0].fn();
    await command(hooks2, theirs.$);
    await command(hooks2, theirs.$);
    assert.equal(theirs.log.closed.length, 1);
    theirs.store[SESSION] = ended;
    await theirs.log.ticks[0].fn();
    assert.equal(theirs.log.closed.length, 1, 'the end of the task closed a pane the user opened');
});

test('a session that ran /fankeel init and has no task yet opens the pane on the first tick, once, and the task that follows does not close it', async () => {
    const hooks = await wired();
    const { $, log, store } = fake({ files: entryFile({ stage: 'init', active: true }) });
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    assert.equal(log.opened.length, 1);
    await log.ticks[0].fn();
    store[SESSION] = JSON.stringify(live);
    await log.ticks[0].fn();
    store[SESSION] = JSON.stringify(Object.assign({}, live, { active: false }));
    await log.ticks[0].fn();
    assert.equal(log.opened.length, 1, 'the task opened a second pane');
    assert.deepEqual(log.closed, []);
});

test('a registry file that cannot be read for a tick neither closes nor reopens the pane', async () => {
    const hooks = await wired();
    const { $, log, store } = fake({ files: entryFile(live) });
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    await command(hooks, $);
    assert.equal(log.closed.length, 1);
    const shown = async () => paneText(hooks, $);
    assert.match(await shown(), /demo task/);
    store[SESSION] = '{"task": "demo task", "stag';
    await log.ticks[0].fn();
    assert.match(await shown(), /demo task/, 'the Pane lost the task');
    store[SESSION] = JSON.stringify(live);
    await log.ticks[0].fn();
    assert.match(await shown(), /demo task/);
    assert.equal(log.opened.length, 1, 'the task appeared again after an unreadable tick');
    assert.equal(log.closed.length, 1, 'the unreadable tick ended the task');
});

test('the task ending leaves a pane that was registered but never placed', async () => {
    const hooks = await wired();
    const { $, log, store } = fake({ files: entryFile(live), placed: false });
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    assert.equal(log.opened.length, 1);
    store[SESSION] = JSON.stringify(Object.assign({}, live, { active: false }));
    await log.ticks[0].fn();
    await log.ticks[0].fn();
    assert.deepEqual(log.closed, []);
});

test('an open that rejects on the task edge is tried again on the next tick', async () => {
    const hooks = await wired();
    const { $, log } = fake({ files: entryFile(live) });
    const open = $.ui.open;
    let calls = 0;
    $.ui.open = async (p) => { calls += 1; if (calls === 1) throw new Error('busy'); return open(p); };
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    assert.equal(log.opened.length, 0);
    await log.ticks[0].fn();
    assert.equal(log.opened.length, 1);
    await log.ticks[0].fn();
    assert.equal(log.opened.length, 1);
});

test('an open that keeps rejecting does not keep the task off the screen', async () => {
    const hooks = await wired();
    const { $, log } = fake({ files: entryFile(live) });
    $.ui.open = async () => { throw new Error('busy'); };
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    assert.match(await paneText(hooks, $), /demo task/, 'the Pane waited on an open that never went through');
    assert.ok(log.invalidated >= 1, 'nothing was invalidated');
    await log.ticks[0].fn();
    await log.ticks[0].fn();
    assert.equal(log.logs.filter((m) => /pane not opened, .*busy/.test(m)).length, 1, JSON.stringify(log.logs));
});

test('a registry file that stays unreadable is logged once and, after twenty ticks, is no task', async () => {
    const hooks = await wired();
    const { $, log, store } = fake({ files: entryFile(live) });
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const shown = async () => paneText(hooks, $);
    store[SESSION] = '{"task": "demo task", "stag';
    for (let i = 0; i < 19; i++) await log.ticks[0].fn();
    assert.match(await shown(), /demo task/, 'the task went before the twentieth tick');
    assert.deepEqual(log.closed, []);
    await log.ticks[0].fn();
    assert.doesNotMatch(await shown(), /demo task/, 'the Pane still draws a task whose file stayed unreadable');
    assert.deepEqual(log.closed, []);
    assert.equal(log.logs.filter((m) => /registry file unreadable/.test(m)).length, 1, JSON.stringify(log.logs));
    assert.equal(log.logs.filter((m) => /tick skipped/.test(m)).length, 0);
    store[SESSION] = JSON.stringify(live);
    await log.ticks[0].fn();
    assert.match(await shown(), /demo task/, 'a file that parses again is not a task');
});

test('a readable tick starts the count of unreadable ticks again', async () => {
    const hooks = await wired();
    const { $, log, store } = fake({ files: entryFile(live) });
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const torn = '{"task": "demo task", "stag';
    store[SESSION] = torn;
    for (let i = 0; i < 19; i++) await log.ticks[0].fn();
    store[SESSION] = JSON.stringify(live);
    await log.ticks[0].fn();
    store[SESSION] = torn;
    await log.ticks[0].fn();
    assert.match(await paneText(hooks, $), /demo task/, 'the twentieth unreadable tick overall read as no task');
    assert.deepEqual(log.closed, []);
});

test('a registry file that fails, parses, and fails again is logged each time it starts failing', async () => {
    const hooks = await wired();
    const { $, log, store } = fake({ files: entryFile(live) });
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const torn = '{"task": "demo task", "stag';
    store[SESSION] = torn;
    await log.ticks[0].fn();
    await log.ticks[0].fn();
    store[SESSION] = JSON.stringify(live);
    await log.ticks[0].fn();
    store[SESSION] = torn;
    await log.ticks[0].fn();
    await log.ticks[0].fn();
    assert.equal(log.logs.filter((m) => /registry file unreadable/.test(m)).length, 2, JSON.stringify(log.logs));
});

test('FANKEEL_PANE_PROBE draws what the engine says the session draws on above the foot, and redraws when it changes', async () => {
    const hooks = await wired();
    const surfaces = ['terminal', 'desktop'];
    const { $, log } = fake({ files: entryFile(live), env: { FANKEEL_PANE_PROBE: '1' }, surfaces });
    const draw = async () => paneLines(await hooks['ui.render']($, { viewport: { columns: 60, rows: 40 } }));
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    assert.deepEqual((await draw()).slice(-6), [' ', '▌surfaces [terminal, desktop] · surface terminal', ' abcdef12 · /fankeel-panel 關閉', ' fankeel v?', ' 啟動監控站', ' 換語言：中→EN']);
    const after = log.invalidated;
    await log.ticks[0].fn();
    assert.equal(log.invalidated, after, 'the same surfaces redrew');
    surfaces.length = 0;
    await log.ticks[0].fn();
    assert.equal(log.invalidated, after + 1);
    assert.deepEqual((await draw()).slice(-5), ['▌surfaces [] · surface null', ' abcdef12 · /fankeel-panel 關閉', ' fankeel v?', ' 啟動監控站', ' 換語言：中→EN']);
    $.session.surface = async () => { throw new Error('gone'); };
    await log.ticks[0].fn();
    assert.deepEqual((await draw()).slice(-5), ['▌surfaces ? · Error: gone', ' abcdef12 · /fankeel-panel 關閉', ' fankeel v?', ' 啟動監控站', ' 換語言：中→EN']);
});

test('with no FANKEEL_PANE_PROBE the Pane draws no probe row and the engine is not asked', async () => {
    for (const env of [{}, { FANKEEL_PANE_PROBE: '' }]) {
        const hooks = await wired();
        const { $, log } = fake({ files: entryFile(live), env, surfaces: ['terminal', 'desktop'] });
        let asked = 0;
        $.session.surfaces = async () => { asked += 1; return ['terminal']; };
        $.session.surface = async () => { asked += 1; return 'terminal'; };
        await hooks['session.start']($, {}, async () => ({}));
        await log.ticks[0].fn();
        const seen = texts(await hooks['ui.render']($, { viewport: { columns: 60, rows: 40 } }));
        assert.ok(!seen.some((t) => t.startsWith('surfaces')), seen.join(' | '));
        assert.equal(asked, 0);
    }
});

test('an active neighbour that is not in live.json is no clash, unless its file moved since; with no list every active neighbour counts', async () => {
    const hooks = await wired();
    const LIVE = ROOT + '/.fankeel/build/live.json';
    const A = ROOT + '/.fankeel/sessions/11111111-0000-4000-8000-000000000002.json';
    const B = ROOT + '/.fankeel/sessions/22222222-0000-4000-8000-000000000003.json';
    const peer = (task) => JSON.stringify({ task, stage: 'build', active: true, updated: new Date().toISOString(), claims: ['a.js'] });
    const { $, log, store, mtimes } = fake({ files: Object.assign(entryFile(live), { [A]: peer('still here'), [B]: peer('long gone') }) });
    // The sessions the Pane names under the shared file, after a tick.
    const named = async () => { await log.ticks[0].fn(); const pane = await paneText(hooks, $); return ['still here', 'long gone'].filter((task) => pane.includes(task + ' @ build')); };
    const both = ['still here', 'long gone'];
    const list = (ids, at) => JSON.stringify({ at: at === undefined ? 5 : at, ids });
    await hooks['session.start']($, {}, async () => ({}));
    // No list: as it always was.
    assert.deepEqual(await named(), both);
    // Every registry file here has mtimeMs 1, older than the list's at of 5.
    store[LIVE] = list(['11111111-0000-4000-8000-000000000002']);
    assert.deepEqual(await named(), ['still here']);
    // A registry file newer than the list is a session that moved after it was written.
    mtimes[B] = 6;
    assert.deepEqual(await named(), both);
    mtimes[B] = 5;
    assert.deepEqual(await named(), ['still here'], 'a file as old as the list counted as newer');
    store[LIVE] = list([]);
    assert.deepEqual(await named(), []);
    assert.doesNotMatch(await paneText(hooks, $), /⚑/);
    // Cannot tell is not nobody: null ids, a file that does not parse, one with no at, and no file.
    for (const text of [list(null), '{ not json', JSON.stringify({ ids: [] }), JSON.stringify({ at: 'soon', ids: [] })]) {
        store[LIVE] = text;
        assert.deepEqual(await named(), both, text);
    }
    delete store[LIVE];
    assert.deepEqual(await named(), both);
});

test('a live.json that exists and does not parse is logged once across ticks, and a missing one is not logged', async () => {
    const hooks = await wired();
    const LIVE = ROOT + '/.fankeel/build/live.json';
    const { $, log, store } = fake({ files: entryFile(live) });
    const said = () => log.logs.filter((m) => /live list/.test(m));
    await hooks['session.start']($, {}, async () => ({}));
    for (let i = 0; i < 3; i++) await log.ticks[0].fn();
    assert.deepEqual(said(), [], 'a missing live.json was logged');
    store[LIVE] = '{ not json';
    for (let i = 0; i < 3; i++) await log.ticks[0].fn();
    assert.equal(said().length, 1, JSON.stringify(log.logs));
    assert.match(said()[0], /^fankeel pane: live list does not parse, /);
});


// Claude Code's own session files: <configDir>/sessions/<pid>.json.
// design §4: Remote Control is the Desktop overview ask row's chip (hooks/pane-svg.ts askSvg) — 遠端 then 已連, 未連
// or 不明 — and no longer a mark in the terminal Pane; the Remote Control tests read the chip's words.
const chipText = async (hooks, $) => {
    $.ui.resolve = () => ({ Box: 'Box', Text: 'Text', Button: 'Button', Svg: 'Svg', Client: 'Client' });
    const all = (n) => [n, ...(n.children || []).filter((c) => c && c.tag).flatMap(all)];
    const tree = await hooks['ui.render']($, { surface: 'desktop', props: { bodyColumns: 41, scroll: { bodyRows: 80 } } });
    const chip = all(tree).find((n) => n.tag === 'Svg' && n.props.source.includes('>遠端</text>'));
    return chip ? [...chip.props.source.matchAll(/<text [^>]*>([^<]*)<\/text>/g)].map((m) => m[1]).join(' ') : '';
};
const CLAUDE = 'F:/cfg/sessions/';
async function remoteWith(files, over = {}) {
    const hooks = await wired();
    const { $, log } = fake({ files: Object.assign(entryFile(Object.assign({}, live, { configDir: 'F:/cfg' }, over)), files) });
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    return { lines: [await chipText(hooks, $)], log };
}

test('Remote Control: the session file whose sessionId is this session, bridgeSessionId a string, puts 遠端 已連 in the Pane', async () => {
    const on = await remoteWith({ [CLAUDE + '100.json']: JSON.stringify({ sessionId: 'someone-else', bridgeSessionId: 'br_x' }), [CLAUDE + '200.json']: JSON.stringify({ sessionId: ID, bridgeSessionId: 'br_1' }) });
    assert.match(on.lines[0], /遠端 已連/);
    const first = await remoteWith({ [CLAUDE + '100.json']: JSON.stringify({ sessionId: ID, bridgeSessionId: 'br_x' }), [CLAUDE + '200.json']: JSON.stringify({ sessionId: 'someone-else', bridgeSessionId: null }) });
    assert.match(first.lines[0], /遠端 已連/);
    const other = await remoteWith({ [CLAUDE + '100.json']: JSON.stringify({ sessionId: 'someone-else', bridgeSessionId: 'br_x' }), [CLAUDE + '200.json']: JSON.stringify({ sessionId: ID, bridgeSessionId: null }) });
    assert.match(other.lines[0], /遠端 未連/);
});

test('Remote Control: bridgeSessionId null, absent or empty is not connected, 遠端 未連; a torn file, no file of this session and no sessions directory cannot be told, the chip reads 遠端 不明', async () => {
    for (const files of [
        { [CLAUDE + '1.json']: JSON.stringify({ sessionId: ID, bridgeSessionId: null }) },
        { [CLAUDE + '1.json']: JSON.stringify({ sessionId: ID }) },
        { [CLAUDE + '1.json']: JSON.stringify({ sessionId: ID, bridgeSessionId: '' }) },
    ]) assert.match((await remoteWith(files)).lines[0], /遠端 未連/, JSON.stringify(files));
    for (const files of [
        { [CLAUDE + '1.json']: '{"sessionId": ' },
        { [CLAUDE + '1.json']: JSON.stringify({ sessionId: 'someone-else', bridgeSessionId: 'br' }) },
        {},
    ]) assert.match((await remoteWith(files)).lines[0], /遠端 不明/, JSON.stringify(files));
});

test('Remote Control: the configDir is the registry entry\'s, else HOME/.claude', async () => {
    const hooks = await wired();
    const { $, log } = fake({ files: Object.assign(entryFile(live), { 'F:/home/.claude/sessions/9.json': JSON.stringify({ sessionId: ID, bridgeSessionId: 'br' }) }), env: { HOME: 'F:/home' } });
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    assert.match(await chipText(hooks, $), /遠端 已連/);
});

test('Remote Control: switching it off is seen on the next tick', async () => {
    const hooks = await wired();
    const { $, log, store, mtimes } = fake({ files: Object.assign(entryFile(Object.assign({}, live, { configDir: 'F:/cfg' })), { [CLAUDE + '1.json']: JSON.stringify({ sessionId: ID, bridgeSessionId: 'br' }) }) });
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    assert.match(await chipText(hooks, $), /遠端 已連/);
    store[CLAUDE + '1.json'] = JSON.stringify({ sessionId: ID, bridgeSessionId: null });
    mtimes[CLAUDE + '1.json'] = 99;
    await log.ticks[0].fn();
    assert.match(await chipText(hooks, $), /遠端 未連/);
});

// Claude Code's session files, driven tick by tick so the cache and the mtimes can be moved.
async function remoteRig(files) {
    const hooks = await wired();
    const rig = fake({ files: Object.assign(entryFile(Object.assign({}, live, { configDir: 'F:/cfg' })), files) });
    await hooks['session.start'](rig.$, {}, async () => ({}));
    const tick = async () => { await rig.log.ticks[0].fn(); return chipText(hooks, rig.$); };
    return { ...rig, tick };
}

test('Remote Control: a configDir that ends in a backslash finds the file', async () => {
    const hooks = await wired();
    const { $, log } = fake({ files: Object.assign(entryFile(Object.assign({}, live, { configDir: 'F:/cfg\\' })), { [CLAUDE + '1.json']: JSON.stringify({ sessionId: ID, bridgeSessionId: 'br' }) }) });
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    assert.match(await chipText(hooks, $), /遠端 已連/);
});

test('Remote Control: a connected file whose next read does not parse still shows 遠端 已連, and is read again after', async () => {
    const f = CLAUDE + '1.json';
    const { tick, store, mtimes } = await remoteRig({ [f]: JSON.stringify({ sessionId: ID, bridgeSessionId: 'br' }) });
    assert.match(await tick(), /遠端 已連/);
    store[f] = '{"sessionId": "' + ID + '", "bridge';
    mtimes[f] = 5;
    assert.match(await tick(), /遠端 已連/);
    store[f] = JSON.stringify({ sessionId: ID, bridgeSessionId: null });
    mtimes[f] = 6;
    assert.match(await tick(), /遠端 未連/);
});

test('Remote Control: a file gone from the listing is gone from the cache', async () => {
    const gone = CLAUDE + '1.json';
    const keep = CLAUDE + '2.json';
    const { tick, store, $ } = await remoteRig({ [gone]: JSON.stringify({ sessionId: 'x' }), [keep]: JSON.stringify({ sessionId: 'y' }) });
    await tick();
    let n = 0;
    const read = $.fs.read;
    $.fs.read = async (p) => { if (p === gone || p === keep) n += 1; return read(p); };
    await tick();
    assert.equal(n, 0, 'unchanged files were read again');
    delete store[gone];
    await tick();
    store[gone] = JSON.stringify({ sessionId: 'x' });
    await tick();
    assert.equal(n, 1, 'the removed file stayed cached, the kept one was read again');
});

test('Remote Control: of several files with this sessionId the newest decides', async () => {
    const a = CLAUDE + '1.json';
    const b = CLAUDE + '2.json';
    const old = await remoteRig({ [a]: JSON.stringify({ sessionId: ID, bridgeSessionId: 'br' }), [b]: JSON.stringify({ sessionId: ID, bridgeSessionId: null }) });
    old.mtimes[a] = 10;
    old.mtimes[b] = 20;
    assert.match(await old.tick(), /遠端 未連/);
    const fresh = await remoteRig({ [a]: JSON.stringify({ sessionId: ID, bridgeSessionId: null }), [b]: JSON.stringify({ sessionId: ID, bridgeSessionId: 'br' }) });
    fresh.mtimes[a] = 10;
    fresh.mtimes[b] = 20;
    assert.match(await fresh.tick(), /遠端 已連/);
});

test('Remote Control: the newest file decides whatever order the listing gives', async () => {
    const a = CLAUDE + '1.json';
    const b = CLAUDE + '2.json';
    const rig = await remoteRig({ [a]: JSON.stringify({ sessionId: ID, bridgeSessionId: null }), [b]: JSON.stringify({ sessionId: ID, bridgeSessionId: 'br' }) });
    rig.mtimes[a] = 20;
    rig.mtimes[b] = 10;
    assert.match(await rig.tick(), /遠端 未連/);
});

test('Remote Control: two files of this session with the same mtime are connected whichever the listing lists first', async () => {
    const a = CLAUDE + '1.json';
    const b = CLAUDE + '2.json';
    const on = JSON.stringify({ sessionId: ID, bridgeSessionId: 'br' });
    const off = JSON.stringify({ sessionId: ID, bridgeSessionId: null });
    for (const files of [{ [a]: on, [b]: off }, { [a]: off, [b]: on }]) {
        const rig = await remoteRig(files);
        rig.mtimes[a] = 10;
        rig.mtimes[b] = 10;
        assert.match(await rig.tick(), /遠端 已連/);
    }
});

test('turn.complete is hooked and passes the event on, and turn.start is not hooked', async () => {
    const hooks = await wired();
    const { $ } = fake({ files: entryFile(live) });
    assert.equal(hooks['turn.start'], undefined);
    assert.equal(typeof hooks['turn.complete'], 'function');
    assert.deepEqual(await hooks['turn.complete']($, { n: 1 }, async (e) => ({ got: e })), { got: { n: 1 } });
});

test('the session button opens the station on this session page', async () => {
    const hooks = await wired();
    const url = 'http://127.0.0.1:28888/';
    const cfg = 'C:/cfg';
    const files = Object.assign(entryFile(Object.assign({}, live, { configDir: cfg })), { [cfg + '/fankeel/serve.json']: JSON.stringify({ pid: 1, port: 28888, url, started: 1 }) });
    const { $, log } = fake({ files, env: { OS: 'Windows_NT' } });
    const ran = [];
    $.process = { run: async (argv) => { ran.push(argv); return { exitCode: 0, stdout: '', stderr: '' }; } };
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const tree = await hooks['ui.render']($, { viewport: { columns: 44, rows: 40 } });
    await buttons(tree).find((b) => b.props.label === '開啟 station').props.onPress({ surface: 'terminal' });
    assert.deepEqual(ran, [['cmd', '/c', 'start', '', url + '#/s/' + ID]]);
});

test('with a station up the Pane carries a button that opens its url, and copies it when nothing opens', async () => {
    const hooks = await wired();
    const url = 'http://127.0.0.1:28888/';
    const cfg = 'C:/cfg';
    const files = Object.assign(entryFile(Object.assign({}, live, { configDir: cfg })), { [cfg + '/fankeel/serve.json']: JSON.stringify({ pid: 1, port: 28888, url, started: 1 }) });
    const { $, log } = fake({ files, env: { OS: 'Windows_NT' } });
    const ran = [];
    const copied = [];
    $.process = { run: async (argv) => { ran.push(argv); return { exitCode: 0, stdout: '', stderr: '' }; } };
    $.ui.copy = async (c) => { copied.push(c); return { isCopied: true }; };
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const tree = await hooks['ui.render']($, { viewport: { columns: 44, rows: 40 } });
    const found = stationButtons(tree);
    assert.equal(found.length, 1);
    assert.equal(found[0].props.label, '開啟 station');
    // No url row: the toast below carries the url when nothing opens.
    assert.ok(!paneLines(tree).some((l) => l.includes(url)));
    await found[0].props.onPress({ surface: 'terminal' });
    assert.deepEqual(ran, [['cmd', '/c', 'start', '', url + '#/s/' + ID]]);
    $.process.run = async () => { throw new Error('CLI only'); };
    await found[0].props.onPress({ surface: 'terminal' });
    assert.deepEqual(copied, [{ text: url + '#/s/' + ID, surface: 'terminal' }]);
    assert.deepEqual(log.toasts, []);
    // Desktop's copy can answer no-clipboard: then a toast carries the url, so the press is never silent.
    $.ui.copy = async () => ({ isCopied: false, reason: 'no-clipboard' });
    await found[0].props.onPress({ surface: 'desktop' });
    assert.equal(log.toasts.length, 1);
    assert.ok(String(log.toasts[0]).includes(url));
    $.ui.copy = async () => { throw new Error('gone'); };
    await found[0].props.onPress({ surface: 'desktop' });
    assert.equal(log.toasts.length, 2);
});

test('a station record that cannot be read is said once in the debug log', async () => {
    const hooks = await wired();
    const cfg = 'C:/cfg';
    const { $, log } = fake({ files: entryFile(Object.assign({}, live, { configDir: cfg })) });
    const exists = $.fs.exists;
    $.fs.exists = async (f) => { if (String(f).endsWith('serve.json')) throw new Error('denied'); return exists(f); };
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    await log.ticks[0].fn();
    assert.equal(log.logs.filter((l) => String(l).includes('station record unreadable')).length, 1);
});

test('off Windows the button tries open, then xdg-open; a url that is not the local station draws no button', async () => {
    const hooks = await wired();
    const url = 'http://127.0.0.1:28888/';
    const cfg = 'C:/cfg';
    const serve = (u) => ({ [cfg + '/fankeel/serve.json']: JSON.stringify({ pid: 1, port: 28888, url: u, started: 1 }) });
    const { $, log, store } = fake({ files: Object.assign(entryFile(Object.assign({}, live, { configDir: cfg })), serve(url)) });
    const ran = [];
    $.process = { run: async (argv) => { ran.push(argv); return { exitCode: argv[0] === 'open' ? 1 : 0, stdout: '', stderr: '' }; } };
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const draw = async () => hooks['ui.render']($, { viewport: { columns: 44, rows: 40 } });
    await stationButtons(await draw())[0].props.onPress({ surface: 'terminal' });
    assert.deepEqual(ran, [['open', url + '#/s/' + ID], ['xdg-open', url + '#/s/' + ID]]);
    // The url is in the redraw key: a station that goes away redraws on the next tick.
    const after = log.invalidated;
    Object.assign(store, serve('https://example.com/'));
    await log.ticks[0].fn();
    assert.equal(log.invalidated, after + 1);
    const tree = await draw();
    assert.equal(stationButtons(tree).length, 0);
    assert.ok(paneLines(tree).includes(' 啟動監控站'));
});

// Claude Code's subagents files for ID under a config dir, and the stops hooks/agent-end.js wrote.
const CFG = 'F:/cfg';
const SUBS = CFG + '/projects/slug/' + ID + '/subagents';
const STARTED = Date.parse(live.started);
function agentRig(ended) {
    const files = Object.assign(entryFile(Object.assign({}, live, { configDir: CFG })), {
        [SUBS + '/agent-run1.meta.json']: JSON.stringify({ agentType: 'implementer', description: 'sonnet 5.5 · medium: building it' }),
        [SUBS + '/agent-run1.prefix.json']: JSON.stringify({ state: { model: 'claude-sonnet-5-5', effortValue: 'high' } }),
        [SUBS + '/agent-run1.jsonl']: JSON.stringify({ type: 'assistant', requestId: 'q1', message: { usage: { input_tokens: 2, cache_creation_input_tokens: 14759, cache_read_input_tokens: 900, output_tokens: 16 } } }),
        [SUBS + '/agent-stop1.meta.json']: JSON.stringify({ agentType: 'reviewer', description: 'checking it' }),
        [SUBS + '/agent-old1.meta.json']: JSON.stringify({ agentType: 'survey', description: 'from before' }),
        [ROOT + '/.fankeel/build/agents-' + ID + '.json']: JSON.stringify({ ended: ended || { stop1: STARTED + 60000 } }),
    });
    const rig = fake({ files });
    rig.mtimes[SUBS + '/agent-run1.meta.json'] = STARTED + 1000;
    rig.mtimes[SUBS + '/agent-stop1.meta.json'] = STARTED + 2000;
    rig.mtimes[SUBS + '/agent-old1.meta.json'] = STARTED - 5000;
    rig.mtimes[SUBS + '/agent-run1.jsonl'] = Date.now();
    return rig;
}
const drawn = async (hooks, $) => paneLines(await hooks['ui.render']($, { viewport: { columns: 60, rows: 60 } }));

test('the Pane lists this session\'s subagents: the running, the stopped, and not one older than the task', async () => {
    const hooks = await wired();
    const { $, log } = agentRig();
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const lines = await drawn(hooks, $);
    const run = lines.find((l) => l.includes('building it'));
    const stop = lines.find((l) => l.includes('checking it'));
    assert.ok(run && run.includes('○') && run.includes('sonnet 5.5') && run.includes('high'), String(run));
    assert.ok(stop && stop.includes('●'), String(stop));
    assert.ok(run.endsWith('· ctx 16k'), String(run));
    assert.ok(stop.endsWith('分'), String(stop));
    assert.ok(!lines.some((l) => l.includes('from before')));
    assert.ok(lines.some((l) => l.includes('1 在跑') && l.includes('1 完成')));
});

test('停住: agentFiles reads an agent\'s transcript mtime as wrote, so one quiet past STALL_MS is stalled, not running; one with no transcript is never stalled', async () => {
    const hooks = await wired();
    const { $, log, store, mtimes } = agentRig();
    mtimes[SUBS + '/agent-run1.jsonl'] = Date.now() - 11 * 60000;
    store[SUBS + '/agent-quiet1.meta.json'] = JSON.stringify({ agentType: 'reader', description: 'no transcript yet' });
    mtimes[SUBS + '/agent-quiet1.meta.json'] = STARTED + 3000;
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const lines = await drawn(hooks, $);
    const run = lines.find((l) => l.includes('buildi'));
    const quiet = lines.find((l) => l.includes('no transcript yet'));
    assert.ok(run && run.includes('停住'), String(run));
    assert.ok(quiet && quiet.includes('○') && !quiet.includes('停住'), String(quiet));
    assert.ok(lines.some((l) => l.includes('1 在跑') && l.includes('1 停住')), lines.join('\n'));
});

test('a Workflow run\'s agents under subagents/workflows/<run>/ are listed under one Workflow row and counted in the totals', async () => {
    const hooks = await wired();
    const { $, log, store, mtimes } = agentRig({ stop1: STARTED + 60000, w1: STARTED + 90000 });
    const RUN = SUBS + '/workflows/wf_run1';
    store[RUN + '/agent-w1.meta.json'] = JSON.stringify({ agentType: 'fankeel:fankeel-reader', description: 'census', model: 'sonnet' });
    store[RUN + '/agent-w1.jsonl'] = JSON.stringify({ type: 'assistant', requestId: 'q1', message: { model: 'claude-sonnet-5-5', usage: { input_tokens: 0, cache_creation_input_tokens: 1000, cache_read_input_tokens: 0, output_tokens: 0 } } });
    store[RUN + '/agent-w2.meta.json'] = JSON.stringify({ agentType: 'fankeel:fankeel-reader', description: 'harness', model: 'sonnet' });
    store[RUN + '/journal.jsonl'] = JSON.stringify({ type: 'launched' });
    mtimes[RUN + '/agent-w1.meta.json'] = STARTED + 3000;
    mtimes[RUN + '/agent-w1.jsonl'] = STARTED + 3000;
    mtimes[RUN + '/agent-w2.meta.json'] = STARTED + 4000;
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const lines = await drawn(hooks, $);
    // The row's steps' total (共 $…) takes the room the run id's tail had.
    const at = lines.findIndex((l) => l.includes('Workflow wf_'));
    assert.ok(at >= 0 && lines[at].includes('○') && lines[at].includes('sonnet') && lines[at].includes('共 $0.00'), lines.join('\n'));
    const kids = lines.slice(at + 1, at + 3);
    assert.ok(kids.some((l) => /[├└].*○.*harness/.test(l)) && kids.some((l) => /[├└].*●.*census/.test(l)), kids.join('\n'));
    // run1 and w2 run, stop1 and w1 stopped; the Workflow row itself is not an agent.
    assert.ok(lines.some((l) => l.includes('2 在跑') && l.includes('2 完成')), lines.join('\n'));
});

test('a stopped agent\'s minutes run from its transcript\'s first timestamp, since Claude Code rewrites its meta when it stops', async () => {
    const hooks = await wired();
    const end = STARTED + 10 * 60000;
    const { $, log, store, mtimes } = agentRig({ stop1: end });
    mtimes[SUBS + '/agent-stop1.meta.json'] = end;
    store[SUBS + '/agent-stop1.jsonl'] = JSON.stringify({ type: 'user', timestamp: new Date(STARTED + 2000).toISOString(), message: { content: 'go' } });
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const stop = (await drawn(hooks, $)).find((l) => l.includes('checking it'));
    assert.ok(stop && stop.includes('· 9 分'), String(stop));
});

// The regression of 2026-11-11: an agent with no prefix file (Claude Code
// 2.1.322 writes none) and a description with no title prefix read `? · ?`.
test('an agent with no prefix file and no title prefix shows the model and effort its transcript names', async () => {
    const hooks = await wired();
    const { $, log, store } = agentRig();
    store[SUBS + '/agent-stop1.jsonl'] = [
        JSON.stringify({ type: 'api-request', timestamp: new Date(STARTED + 2000).toISOString(), version: '2.1.322', params: { model: 'claude-sonnet-5-5', output_config: { effort: 'medium' } } }),
        JSON.stringify({ type: 'assistant', timestamp: new Date(STARTED + 3000).toISOString(), version: '2.1.322', effort: 'medium', message: { model: 'claude-sonnet-5-5' } }),
    ].join('\n');
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const stop = (await drawn(hooks, $)).find((l) => l.includes('checking it'));
    assert.ok(stop && stop.includes('sonnet 5.5 · medium'), String(stop));
});

test('the agents head folds the agent rows away and opens them again', async () => {
    const hooks = await wired();
    const { $, log } = agentRig();
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const press = async () => buttons(await hooks['ui.render']($, { viewport: { columns: 60, rows: 60 } })).find((b) => b.props.key === 'fold-agents').props.onPress({ surface: 'terminal' });
    assert.ok((await drawn(hooks, $)).some((l) => l.includes('building it')));
    const before = log.invalidated;
    await press();
    assert.equal(log.invalidated, before + 1);
    const folded = await drawn(hooks, $);
    assert.ok(folded.includes('▌▸ 代理  1 在跑 · 1 完成'), folded.join('\n'));
    assert.ok(!folded.some((l) => l.includes('building it') || l.includes('checking it')));
    await press();
    assert.ok((await drawn(hooks, $)).some((l) => l.includes('building it')));
});

test('an agent\'s transcript is read again only when it moved', async () => {
    const hooks = await wired();
    const { $, log } = agentRig();
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    await log.ticks[0].fn();
    assert.equal(log.reads.filter((p) => p === SUBS + '/agent-run1.jsonl').length, 1);
});

test('a transcript that cannot be read drops its tokens and nothing else', async () => {
    const hooks = await wired();
    const { $, log } = agentRig();
    const read = $.fs.read;
    $.fs.read = async (p) => {
        if (p === SUBS + '/agent-run1.jsonl') throw new Error('EBUSY');
        return read(p);
    };
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const run = (await drawn(hooks, $)).find((l) => l.includes('building it'));
    assert.ok(run && run.includes('○') && run.endsWith('分'), String(run));
});

test('a stops file with a value that is not a finite number stops nobody', async () => {
    const hooks = await wired();
    const { $, log } = agentRig({ stop1: 'soon', run1: null });
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const lines = await drawn(hooks, $);
    assert.ok(lines.some((l) => l.includes('2 在跑') && l.includes('0 完成')), lines.join('|'));
});

test('a session with no subagents directory is looked for again only after the retry wait', async () => {
    const hooks = await wired();
    const { $, log } = fake({ files: Object.assign(entryFile(Object.assign({}, live, { configDir: CFG })), { [CFG + '/projects/slug/other/x.json']: '{}' }) });
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    await log.ticks[0].fn();
    assert.equal(log.lists.filter((d) => d === CFG + '/projects').length, 1);
});

test('a cached subagents directory that no longer lists is looked for again on the next tick', async () => {
    const hooks = await wired();
    const { $, log } = agentRig();
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const projects = () => log.lists.filter((d) => d === CFG + '/projects').length;
    assert.equal(projects(), 1);
    const list = $.fs.list;
    $.fs.list = async (dir) => { if (dir === SUBS) throw new Error('ENOENT'); return list(dir); };
    await log.ticks[0].fn();
    $.fs.list = list;
    await log.ticks[0].fn();
    assert.equal(projects(), 2);
});

// spend-7: the main session's own transcript beside its subagents directory; an agent's sidechain line in it is the agent's.
const MAIN = CFG + '/projects/slug/' + ID + '.jsonl';
const said = (rid, write, extra) => JSON.stringify(Object.assign({ type: 'assistant', requestId: rid,
    message: { model: 'claude-opus-5-5', usage: { input_tokens: 0, cache_creation_input_tokens: write, cache_read_input_tokens: 0, output_tokens: 0 } } }, extra || {}));
// agentRig with the main transcript in it, and Date.now held where the test puts it: mainOf times its polls by it.
function mainRig(t) {
    const rig = agentRig();
    rig.store[MAIN] = [said('m1', 100000), said('s1', 400000, { isSidechain: true })].join('\n');
    rig.clock = { at: Date.parse('2026-11-14T00:00:00.000Z') };
    t.mock.method(Date, 'now', () => rig.clock.at);
    return rig;
}
const mainLine = async (hooks, $) => (await drawn(hooks, $)).find((l) => l.includes('主對話 ·'));
const mainReads = (log) => log.reads.filter((p) => p === MAIN).length;

test('the main row prices the main transcript with the sidechain left out', async (t) => {
    const hooks = await wired();
    const { $, log } = mainRig(t);
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const row = await mainLine(hooks, $);
    assert.ok(row && row.endsWith('主對話 · ? · ctx 100k · $0.50'), String(row));
});

test('the main transcript is found by agentsOf\'s one listing of projects/', async (t) => {
    const hooks = await wired();
    const { $, log } = mainRig(t);
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    assert.equal(log.lists.filter((d) => d === CFG + '/projects').length, 1);
    assert.equal(mainReads(log), 1);
    assert.ok(await mainLine(hooks, $));
});

test('a main transcript that grows is not read again within MAIN_POLL_MS', async (t) => {
    const hooks = await wired();
    const { $, log, store, clock } = mainRig(t);
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    store[MAIN] += '\n' + said('m2', 200000);
    clock.at += 2000;
    await log.ticks[0].fn();
    assert.equal(mainReads(log), 1);
    assert.ok((await mainLine(hooks, $)).includes('ctx 100k'));
});

test('a main transcript that grew is read again once MAIN_POLL_MS has passed', async (t) => {
    const hooks = await wired();
    const { $, log, store, clock } = mainRig(t);
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    clock.at += 4000;
    await log.ticks[0].fn();
    // Unmoved: not read again, however long it has been.
    assert.equal(mainReads(log), 1);
    // Grown by its size alone, the mtime as it was.
    store[MAIN] += '\n' + said('m2', 200000);
    clock.at += 4000;
    await log.ticks[0].fn();
    assert.equal(mainReads(log), 2);
    assert.ok((await mainLine(hooks, $)).includes('ctx 200k'));
});

test('a main transcript that cannot be read again keeps the label it had and says so once', async (t) => {
    const hooks = await wired();
    const { $, log, store, clock } = mainRig(t);
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const read = $.fs.read;
    $.fs.read = async (p) => {
        if (p === MAIN) throw new Error('EBUSY');
        return read(p);
    };
    for (let i = 0; i < 2; i++) {
        store[MAIN] += '\n' + said('m' + (i + 2), 200000);
        clock.at += 4000;
        await log.ticks[0].fn();
    }
    const row = await mainLine(hooks, $);
    assert.ok(row && row.endsWith('ctx 100k · $0.50'), String(row));
    assert.equal(log.logs.filter((m) => /main transcript unreadable, .*EBUSY/.test(m)).length, 1, JSON.stringify(log.logs));
});

test('a main transcript that fails, reads well, then fails with the same error says so again', async (t) => {
    const hooks = await wired();
    const { $, log, store, clock } = mainRig(t);
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const read = $.fs.read;
    let broken = true;
    $.fs.read = async (p) => {
        if (p === MAIN && broken) throw new Error('EBUSY');
        return read(p);
    };
    const tick = async (n, fail) => {
        broken = fail;
        store[MAIN] += '\n' + said('m' + n, 200000);
        clock.at += 4000;
        await log.ticks[0].fn();
    };
    await tick(2, true);
    await tick(3, false);
    await tick(4, true);
    assert.equal(log.logs.filter((m) => /main transcript unreadable, .*EBUSY/.test(m)).length, 2, JSON.stringify(log.logs));
});

test('a fold head\'s onPress folds its block to that one row and opens it again, in the terminal and on Claude Desktop', async () => {
    const hooks = await wired();
    const PLAN = 'docs/plans/2026-10-17-demo.md';
    const files = Object.assign(entryFile(Object.assign({}, live, { claims: ['a.js', PLAN] })), {
        [ROOT + '/' + PLAN]: ['# Demo', '', '## Task 1: one', '', '**Dispatch:** implementer, sonnet — code.', '', '## Task 2: two', '', '**Dispatch:** implementer, sonnet — code.', '', '## Coverage', ''].join('\n'),
        [ROOT + '/.fankeel/build/2026-10-17-demo/progress.md']: '# fankeel build ledger — plan: ' + PLAN + '\nTask 1: complete — one\n',
    });
    const { $, log } = fake({ files });
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const draw = async (surface) => hooks['ui.render']($, { surface, viewport: { columns: 44, rows: 40 } });
    const press = async (fold) => buttons(await draw()).find((b) => b.props.key === 'fold-' + fold).props.onPress({ surface: 'terminal' });
    const open = ['▌▾ 任務', ' demo task', ' ▾ 路線 第 2/3 站', ' survey › design › build', ' ', '▌▾ 計畫步驟 1/2', ' ● 1 one · sonnet', ' ○ 2 two · sonnet', ' ', '▌abcdef12 · /fankeel-panel 關閉', ' fankeel v?', ' 啟動監控站', ' 換語言：中→EN'];
    assert.deepEqual(sansBand(paneLines(await draw())), open);
    const before = log.invalidated;
    await press('tasks');
    assert.equal(log.invalidated, before + 1);
    assert.deepEqual(sansBand(paneLines(await draw())), ['▌▾ 任務', ' demo task', ' ▾ 路線 第 2/3 站', ' survey › design › build', ' ', '▌▸ 計畫步驟 1/2', ' ', '▌abcdef12 · /fankeel-panel 關閉', ' fankeel v?', ' 啟動監控站', ' 換語言：中→EN']);
    await press('route');
    assert.equal(log.invalidated, before + 2);
    assert.deepEqual(sansBand(paneLines(await draw())), ['▌▾ 任務', ' demo task', ' ▸ 路線 第 2/3 站 design', ' ', '▌▸ 計畫步驟 1/2', ' ', '▌abcdef12 · /fankeel-panel 關閉', ' fankeel v?', ' 啟動監控站', ' 換語言：中→EN']);
    // Claude Desktop: folded, a block draws no Svg, and its head is the same Button.
    $.ui.resolve = () => ({ Box: 'Box', Text: 'Text', Button: 'Button', Svg: 'Svg' });
    const svgs = async () => (await draw('desktop')).children.filter((n) => n.tag === 'Svg' && !String(n.props.alt).startsWith('ctx')).length;
    assert.equal(await svgs(), 0);
    assert.deepEqual(buttons(await draw('desktop')).map((b) => b.props.label), ['▾ 任務', '▸ 路線 第 2/3 站 design', '▸ 計畫步驟 1/2', '啟動監控站', '換語言：中→EN']);
    await press('route');
    await press('tasks');
    assert.equal(await svgs(), 1);
    assert.deepEqual(buttons(await draw('desktop')).map((b) => b.props.label), ['▾ 任務', '▾ 路線 第 2/3 站', '▾ 計畫步驟 1/2', '啟動監控站', '換語言：中→EN']);
    $.ui.resolve = () => ({ Box: 'Box', Text: 'Text', Button: 'Button' });
    assert.deepEqual(sansBand(paneLines(await draw())), open);
});

test('the fold flags live in the module\'s memory: a fresh register starts with every block open', async () => {
    const first = await wired();
    const { $, log } = fake({ files: entryFile(live) });
    await first['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const draw = async (hooks) => hooks['ui.render']($, { viewport: { columns: 44, rows: 40 } });
    await buttons(await draw(first)).find((b) => b.props.key === 'fold-route').props.onPress({ surface: 'terminal' });
    assert.deepEqual(buttons(await draw(first)).map((b) => b.props.label), ['▾ 任務', '▸ 路線 第 2/3 站 design', '啟動監控站', '換語言：中→EN']);
    const second = await wired();
    await second['session.start']($, {}, async () => ({}));
    await log.ticks[1].fn();
    assert.deepEqual(buttons(await draw(second)).map((b) => b.props.label), ['▾ 任務', '▾ 路線 第 2/3 站', '啟動監控站', '換語言：中→EN']);
});

// A project's docs.json with its todo bucket, and one entry file a TODO.
const STATION = 'http://127.0.0.1:28888/';
const todoFiles = (dir, entries) => Object.assign({
    [dir + '/.fankeel/docs.json']: JSON.stringify({ buckets: [{ path: 'docs/notes', role: 'reference' }, { path: 'docs/todo', role: 'todo' }] }),
}, ...entries.map(([id, state, title]) => ({ [dir + '/docs/todo/' + id + '.md']: '---\nlabel: x\n' + (title === undefined ? '' : 'title: ' + title + '\n') + 'state: ' + state + '\n---\n\nbody\n' })));
function todoRig(entries, over) {
    const cfg = 'C:/cfg';
    const mine = Object.assign({}, live, { configDir: cfg }, over);
    const dir = mine.project ? ROOT + '/' + mine.project : ROOT;
    const files = Object.assign(entryFile(mine), { [cfg + '/fankeel/serve.json']: JSON.stringify({ pid: 1, port: 28888, url: STATION, started: 1 }) }, todoFiles(dir, entries));
    return fake({ files, env: { OS: 'Windows_NT' } });
}

test('the TODO block is a Button a state with its count; pressing one opens the station on that state, and no title is listed', async () => {
    const hooks = await wired();
    const entries = [['w-1', 'watch', 'watch one'], ['b-1', 'blocked', 'blocked one'], ['r-2', 'ready', 'ready two'], ['r-1', 'ready', 'ready one'],
        ['d-1', 'decision', 'decide one'], ['x-1', 'done', 'finished'], ['r-3', 'ready', undefined], ['b-2', 'blocked', 'blocked two'], ['w-2', 'watch', 'watch two']];
    const { $, log } = todoRig(entries);
    const ran = [];
    $.process = { run: async (argv) => { ran.push(argv); return { exitCode: 0, stdout: '', stderr: '' }; } };
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const draw = async () => buttons(await hooks['ui.render']($, { viewport: { columns: 44, rows: 60 } }));
    const from = (bs) => { const labels = bs.map((b) => b.props.label); return labels.slice(labels.findIndex((l) => /^[▾▸] 全部 TODO /.test(l))); };
    const press = async (label) => (await draw()).find((b) => b.props.label === label).props.onPress({ surface: 'terminal' });
    const counts = ['▾ 全部 TODO 8 條', '可做 3 條', '待決定 1 條', '卡住 2 條', '觀察 2 條', '開啟 station', '換語言：中→EN'];
    // Eight open: the done one is not counted; only the counts are drawn.
    assert.deepEqual(from(await draw()), counts);
    const before = log.invalidated;
    const to = (state) => STATION + '#/p/' + encodeURIComponent(ROOT) + '/todo/' + encodeURIComponent('state:' + state);
    await press('可做 3 條');
    await press('卡住 2 條');
    // A count opens the station on its state; the station Button says 開啟中… meanwhile, so each press redraws twice, and nothing else changes.
    assert.deepEqual(ran, [['cmd', '/c', 'start', '', to('ready')], ['cmd', '/c', 'start', '', to('blocked')]]);
    assert.equal(log.invalidated, before + 4);
    assert.deepEqual(from(await draw()), counts);
    // The fold head folds the block to itself.
    await (await draw()).find((b) => b.props.key === 'fold-todo').props.onPress({ surface: 'terminal' });
    assert.deepEqual(from(await draw()), ['▸ 全部 TODO 8 條', '開啟 station', '換語言：中→EN']);
});

test('a press on a TODO count says 開啟中… on the station Button like the station Button itself', async () => {
    const hooks = await wired();
    const { $, log } = todoRig([['r-1', 'ready', 'one']]);
    const answers = [];
    $.process = { run: () => new Promise((resolve) => { answers.push(() => resolve({ exitCode: 0, stdout: '', stderr: '' })); }) };
    $.clock.after = () => ({ cancel() {} });
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const draw = async () => buttons(await hooks['ui.render']($, { viewport: { columns: 44, rows: 60 } }));
    const before = log.invalidated;
    const pressed = (await draw()).find((b) => b.props.label === '可做 1 條').props.onPress({ surface: 'terminal' });
    assert.equal(log.invalidated, before + 1);
    assert.equal((await draw()).find((b) => b.props.key === 'station').props.label, '開啟中…');
    await settle();
    answers.shift()();
    await pressed;
    assert.equal((await draw()).find((b) => b.props.key === 'station').props.label, '開啟 station');
});

test('the TODO entries are the entry\'s project\'s, keyed root/project, and with no station the TODO block is grey counts with no Button', async () => {
    const hooks = await wired();
    const { $, log, store } = todoRig([['r-1', 'ready', 'in the app']], { project: 'app' });
    const ran = [];
    $.process = { run: async (argv) => { ran.push(argv); return { exitCode: 0, stdout: '', stderr: '' }; } };
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const draw = async () => buttons(await hooks['ui.render']($, { viewport: { columns: 44, rows: 60 } }));
    await (await draw()).find((b) => b.props.label === '可做 1 條').props.onPress({ surface: 'terminal' });
    assert.deepEqual(ran, [['cmd', '/c', 'start', '', STATION + '#/p/' + encodeURIComponent(ROOT + '/app') + '/todo/state%3Aready']]);
    delete store['C:/cfg/fankeel/serve.json'];
    await log.ticks[0].fn();
    assert.deepEqual((await draw()).map((b) => b.props.key), ['fold-task', 'fold-route', 'fold-todo', 'start', 'lang']);
});

// lib/station.js pkeyOf: a project the registry's list names is keyed by where the list puts it, not by root/<name>.
async function todoKeyOf(listRow, project) {
    const hooks = await wired();
    const { $, log, store } = todoRig([], { project });
    const dir = listRow.key;
    Object.assign(store, todoFiles(dir, [['r-1', 'ready', 'listed']]), { [ROOT + '/.fankeel/projects.json']: JSON.stringify({ projects: [{ name: project, path: listRow.path }] }) });
    const ran = [];
    $.process = { run: async (argv) => { ran.push(argv); return { exitCode: 0, stdout: '', stderr: '' }; } };
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const labels = buttons(await hooks['ui.render']($, { viewport: { columns: 44, rows: 60 } }));
    const ready = labels.find((b) => b.props.label === '可做 1 條');
    assert.ok(ready, 'no TODO count drawn at the listed key ' + dir);
    await ready.props.onPress({ surface: 'terminal' });
    return ran;
}

test('a project the list puts outside the root is keyed by its own absolute path, as lib/station.js pkeyOf keys it', async () => {
    const ran = await todoKeyOf({ key: 'F:/elsewhere/app', path: '../elsewhere/app' }, 'app');
    assert.deepEqual(ran, [['cmd', '/c', 'start', '', STATION + '#/p/' + encodeURIComponent('F:/elsewhere/app') + '/todo/state%3Aready']]);
});

test('a project the list puts under the root at a path other than its name is keyed root/<that path>', async () => {
    const ran = await todoKeyOf({ key: ROOT + '/packages/application', path: 'packages/application' }, 'app');
    assert.deepEqual(ran, [['cmd', '/c', 'start', '', STATION + '#/p/' + encodeURIComponent(ROOT + '/packages/application') + '/todo/state%3Aready']]);
});

test('an entry file is read again only when it moved, and a docs.json that does not parse is no TODO block', async () => {
    const hooks = await wired();
    const { $, log, store, mtimes } = todoRig([['r-1', 'ready', 'one']]);
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    await log.ticks[0].fn();
    const file = ROOT + '/docs/todo/r-1.md';
    assert.equal(log.reads.filter((p) => p === file).length, 1);
    store[file] = store[file].replace('title: one', 'title: one, renamed');
    mtimes[file] = 2;
    await log.ticks[0].fn();
    assert.equal(log.reads.filter((p) => p === file).length, 2);
    const after = buttons(await hooks['ui.render']($, { viewport: { columns: 44, rows: 60 } })).map((b) => b.props.label);
    assert.ok(after.includes('可做 1 條') && !after.includes('one, renamed'), after.join(' | '));
    store[ROOT + '/.fankeel/docs.json'] = '{';
    await log.ticks[0].fn();
    assert.ok(!buttons(await hooks['ui.render']($, { viewport: { columns: 44, rows: 60 } })).some((b) => b.props.key === 'fold-todo'));
});

test('the TODO head counts what lib/todo.js counts open in this repository, and one count button a non-empty heading', async () => {
    const hooks = await wired();
    const fs = require('node:fs');
    const repo = path.join(__dirname, '..');
    const all = require('../lib/todo.js').load(repo).all;
    const open = all.filter((e) => e.state !== 'done').length;
    const dir = path.join(repo, 'docs', '90-agent', 'todo');
    const files = { [ROOT + '/.fankeel/docs.json']: fs.readFileSync(path.join(repo, '.fankeel', 'docs.json'), 'utf8') };
    for (const d of fs.readdirSync(dir, { withFileTypes: true })) if (d.isFile()) files[ROOT + '/docs/90-agent/todo/' + d.name] = fs.readFileSync(path.join(dir, d.name), 'utf8');
    const cfg = 'C:/cfg';
    const { $, log } = fake({ files: Object.assign(files, entryFile(Object.assign({}, live, { configDir: cfg })), { [cfg + '/fankeel/serve.json']: JSON.stringify({ url: STATION }) }) });
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const labels = buttons(await hooks['ui.render']($, { viewport: { columns: 44, rows: 80 } })).map((b) => b.props.label);
    assert.ok(open > 6, 'the repository has ' + open + ' open entries');
    const head = '▾ 全部 TODO ' + open.toLocaleString('en-US') + ' 條';
    assert.ok(labels.includes(head), labels.join(' | '));
    const want = [['ready', '可做'], ['decision', '待決定'], ['blocked', '卡住'], ['watch', '觀察']]
        .map(([s, l]) => [l, all.filter((e) => e.state === s).length]).filter(([, n]) => n > 0).map(([l, n]) => l + ' ' + n.toLocaleString('en-US') + ' 條');
    assert.deepEqual(labels.slice(labels.indexOf(head) + 1, labels.indexOf('開啟 station')), want);
});


test('with no plan, an inflight mark on this stage draws no agent row in the Pane', async () => {
    const hooks = await wired();
    const { $, log } = fake({ files: entryFile(Object.assign({}, live, { inflight: { stage: 'design', at: Date.parse('2026-10-11T23:50:00.000Z') } })) });
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const tree = await hooks['ui.render']($, { viewport: { columns: 60, rows: 40 } });
    assert.doesNotMatch(paneLines(tree).join(' '), /agent 出去/);
});

test('turn.step passes the step on with the effort it carried', async () => {
    const hooks = await wired();
    const { $, log } = fake({ files: entryFile(live) });
    log.model = 'claude-sonnet-5-5';
    await hooks['session.start']($, {}, async () => ({}));
    let passedOn = null;
    const out = await drive(hooks['turn.step']($, { turnId: 't', index: 0, model: 'm', effort: 'high', messageCount: 1 }, async function* (e) { passedOn = e; return 'kept'; }));
    assert.equal(out, 'kept');
    assert.equal(passedOn.effort, 'high');
    await log.ticks[0].fn();
    await drive(hooks['turn.step']($, { turnId: 't', index: 1, model: 'm', effort: 8000, messageCount: 2 }, async function* (e) { return e; }));
    await log.ticks[0].fn();
});

test('a session.model() that rejects is said once', async () => {
    const hooks = await wired();
    const { $, log } = fake({ files: entryFile(live) });
    $.session.model = async () => { throw new Error('no model'); };
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    await log.ticks[0].fn();
    assert.equal(log.logs.filter((m) => /session model unreadable/.test(m)).length, 1, JSON.stringify(log.logs));
});

test('a change of effort alone redraws the Pane', async () => {
    const hooks = await wired();
    const { $, log } = fake({ files: entryFile(live) });
    log.model = 'claude-sonnet-5-5';
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const before = log.invalidated;
    await drive(hooks['turn.step']($, { turnId: 't', index: 0, model: 'm', effort: 'high', messageCount: 1 }, async function* (e) { return e; }));
    await log.ticks[0].fn();
    assert.equal(log.invalidated, before + 1);
});

test('a change of model alone redraws the Pane', async () => {
    const hooks = await wired();
    const { $, log } = fake({ files: entryFile(live) });
    log.model = 'claude-sonnet-5-5';
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const before = log.invalidated;
    log.model = 'claude-opus-4-7';
    await log.ticks[0].fn();
    assert.equal(log.invalidated, before + 1);
});

const TEMP = 'C:/tmp';
const OUTPUT = TEMP + '/claude/F--proj/' + ID + '/tasks/b1.output';
const PANE = { props: { bodyColumns: 41, scroll: { bodyRows: 60 } } };
const background = (command) => ({ tool: 'Bash', tool_use_id: 't1', command, run_in_background: true });
const answered = (id) => async () => ({ result: { stdout: '', stderr: '', interrupted: false, backgroundTaskId: id } });

test('a background Bash call is listed under shells while its output has no exit line, then with its exit code', async () => {
    const hooks = await wired();
    const { $, log, store, mtimes } = fake({ files: Object.assign(entryFile(live), { [OUTPUT]: 'working\n' }), env: { TEMP } });
    // The shells are timed on $.clock and drawn against Date.now(): the two agree in the engine, so here too.
    log.now = Date.now();
    await hooks['session.start']($, {}, passed);
    const out = await hooks['tool.call']($, background('sleep 30'), answered('b1'));
    assert.equal(out.result.backgroundTaskId, 'b1');
    await log.ticks[0].fn();
    let lines = paneLines(await hooks['ui.render']($, PANE));
    assert.ok(lines.includes('▌▾ 背景終端  1 在跑 · 0 結束'), lines.join('\n'));
    assert.ok(lines.some((l) => l.startsWith(' ○ sleep 30 · ')), lines.join('\n'));
    store[OUTPUT] = 'working\n[exited with code 1]\nShell cwd was reset to F:\\proj\n';
    mtimes[OUTPUT] = 2;
    log.now += 3000;
    await log.ticks[0].fn();
    lines = paneLines(await hooks['ui.render']($, PANE));
    assert.ok(lines.includes(' ● sleep 30 · 0 分 · 結束碼 1'), lines.join('\n'));
    assert.ok(lines.includes('▌▾ 背景終端  0 在跑 · 1 結束'), lines.join('\n'));
});

test('a shell whose output file vanishes is listed as ended with no code', async () => {
    const hooks = await wired();
    const { $, log, store } = fake({ files: Object.assign(entryFile(live), { [OUTPUT]: 'working\n' }), env: { TEMP } });
    log.now = Date.now();
    await hooks['session.start']($, {}, passed);
    await hooks['tool.call']($, background('sleep 30'), answered('b1'));
    await log.ticks[0].fn();
    delete store[OUTPUT];
    store[TEMP + '/claude/F--proj/' + ID + '/tasks/a0000000000000001.output'] = '';
    log.now += 6000;
    await log.ticks[0].fn();
    const lines = paneLines(await hooks['ui.render']($, PANE));
    assert.ok(lines.includes(' ● sleep 30 · 0 分 · 結束'), lines.join('\n'));
});

test('a background Bash call carrying a description is listed by it; without one, by the command without its cd', async () => {
    const hooks = await wired();
    const { $, log } = fake({ files: Object.assign(entryFile(live), { [OUTPUT]: 'working\n', [TEMP + '/claude/F--proj/' + ID + '/tasks/b2.output']: 'working\n' }), env: { TEMP } });
    log.now = Date.now();
    await hooks['session.start']($, {}, passed);
    await hooks['tool.call']($, Object.assign(background('cd F:/proj && node F:/proj/scripts/await.js --session s'), { description: 'await: survey stage agent' }), answered('b1'));
    await hooks['tool.call']($, background('cd F:/proj && node F:/proj/scripts/suite.js --fast'), answered('b2'));
    await log.ticks[0].fn();
    const lines = paneLines(await hooks['ui.render']($, PANE));
    assert.ok(lines.some((l) => l.startsWith(' ○ await: survey stage agent · ')), lines.join('\n'));
    assert.ok(lines.some((l) => l.startsWith(' ○ suite.js --fast · ')), lines.join('\n'));
});

test('two ticks within the shell poll read the output file once; a new background call reads it again at once', async () => {
    const hooks = await wired();
    const { $, log } = fake({ files: Object.assign(entryFile(live), { [OUTPUT]: 'working\n' }), env: { TEMP } });
    log.now = Date.now();
    await hooks['session.start']($, {}, passed);
    await hooks['tool.call']($, background('sleep 30'), answered('b1'));
    await log.ticks[0].fn();
    log.now += 1000;
    await log.ticks[0].fn();
    assert.equal(log.reads.filter((p) => p === OUTPUT).length, 1);
    await hooks['tool.call']($, background('sleep 40'), answered('b2'));
    await log.ticks[0].fn();
    assert.equal(log.reads.filter((p) => p === OUTPUT).length, 2);
});

test('with no tasks directory the shells stay as recorded, said once', async () => {
    const hooks = await wired();
    const { $, log } = fake({ files: entryFile(live), env: { TEMP } });
    log.now = Date.now();
    await hooks['session.start']($, {}, passed);
    await hooks['tool.call']($, background('sleep 30'), answered('b1'));
    for (let i = 0; i < 3; i += 1) {
        await log.ticks[0].fn();
        log.now += 6000;
    }
    assert.equal(log.logs.filter((m) => /tasks directory not found/.test(m)).length, 1, JSON.stringify(log.logs));
    const lines = paneLines(await hooks['ui.render']($, PANE));
    assert.ok(lines.includes('▌▾ 背景終端  1 在跑 · 0 結束'), lines.join('\n'));
});

test('a foreground call records nothing, its result comes back as next gave it, and no shells block is drawn', async () => {
    const hooks = await wired();
    const { $, log } = fake({ files: entryFile(live), env: { TEMP } });
    await hooks['session.start']($, {}, passed);
    const given = { result: { stdout: 'a.js', stderr: '', interrupted: false } };
    assert.equal(await hooks['tool.call']($, { tool: 'Bash', tool_use_id: 't2', command: 'ls' }, async () => given), given);
    await log.ticks[0].fn();
    assert.ok(!paneLines(await hooks['ui.render']($, PANE)).some((l) => l.includes('shells')));
});

test('the loaded plugin package.json version shows in the Pane, and v? when it cannot be read', async () => {
    for (const [pkg, want] of [['{"version":"9.9.9"}', 'v9.9.9'], [undefined, 'v?']]) {
        const hooks = await wired();
        const files = entryFile(live);
        if (pkg !== undefined) files['F:/plugin/package.json'] = pkg;
        const { $, log } = fake({ files });
        await hooks['session.start']($, {}, async () => ({}));
        await log.ticks[0].fn();
        assert.ok(paneLines(await hooks['ui.render']($, { viewport: { columns: 44, rows: 40 } })).join('\n').includes('fankeel ' + want), 'Pane lacks ' + want);
    }
});

// Claude Desktop with a Client: the Pane's hit layers, each a Box holding its Svg and the Client over it.
const DESK = { surface: 'desktop', props: { bodyColumns: 41, scroll: { bodyRows: 80 } } };
const desktop = ($) => { $.ui.resolve = () => ({ Box: 'Box', Text: 'Text', Button: 'Button', Svg: 'Svg', Client: 'Client' }); };
const nodes = (n) => [n, ...(n.children || []).filter((c) => c && c.tag).flatMap(nodes)];
const layer = (tree, id) => nodes(tree).find((n) => n.tag === 'Client' && n.props.props.id === id);
test('§4: remoteOf with no config directory to read is null, and the Desktop ask row\'s chip reads 遠端 不明, not 未連', async () => {
    const hooks = await wired();
    const { $, log } = fake({ files: entryFile(live) });
    desktop($);
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const svg = nodes(await hooks['ui.render']($, DESK)).find((n) => n.tag === 'Svg' && n.props.source.includes('>遠端</text>'));
    assert.ok(svg && svg.props.source.includes('>不明</text>') && !svg.props.source.includes('>未連</text>'), svg && svg.props.source);
});

test('F5: a press on an agent\'s chevron in the Desktop agents tab folds its agents away, and a second press opens them', async () => {
    const hooks = await wired();
    const rig = agentRig();
    rig.store[SUBS + '/agent-kid1.meta.json'] = JSON.stringify({ agentType: 'reader', description: 'kid work', parentAgentId: 'run1' });
    rig.mtimes[SUBS + '/agent-kid1.meta.json'] = STARTED + 3000;
    const { $, log } = rig;
    desktop($);
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const send = (id, data) => hooks['ui.message']($, { element: 'hit-' + id, data: Object.assign({ id }, data) }, async () => 'next');
    await hooks['ui.render']($, DESK);
    await send('tabs', { at: 1 });
    const kid = async () => nodes(await hooks['ui.render']($, DESK)).some((n) => n.tag === 'Svg' && n.props.alt.includes('kid work'));
    assert.ok(await kid(), 'the kid is not drawn under its parent');
    assert.ok(layer(await hooks['ui.render']($, DESK), 'agents'), 'no agents hit layer');
    await send('agents', { at: 0 });
    assert.ok(!(await kid()), 'the folded parent still draws its kid');
    await send('agents', { at: 0 });
    assert.ok(await kid());
});

test('§1: the Desktop tab bar carries the counts (tabCounts), and a press on a pill lands on it by hitAt, its width moved by its count', async () => {
    const hooks = await wired();
    const { $, log } = fake({ files: entryFile(live) });
    desktop($);
    await hooks['session.start']($, {}, async () => ({}));
    await hooks['tool.call']($, { tool: 'Bash', command: 'npm test' }, async () => ({ result: { backgroundTaskId: 'b1' } }));
    await log.ticks[0].fn();
    const bar = async () => nodes(await hooks['ui.render']($, DESK)).find((n) => n.tag === 'Svg' && n.props.alt.includes('總覽'));
    assert.ok((await bar()).props.alt.includes('Shell 1'), (await bar()).props.alt);
    const t = layer(await hooks['ui.render']($, DESK), 'tabs').props.props.targets[2];
    await hooks['ui.message']($, { element: 'hit-tabs', data: { id: 'tabs', x: t.x + Math.floor(t.w / 2), y: t.y } }, async () => 'next');
    assert.ok((await bar()).props.alt.includes('▸Shell 1'), (await bar()).props.alt);
});

test('entry-9: an ask entry opens the Pane once with no route drawn; closed, it stays closed, and the task that takes the entry over does not reopen it', async () => {
    const hooks = await wired();
    const { $, log, store } = fake({ files: entryFile({ active: true, stage: 'ask', class: 'ask', task: '' }) });
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    assert.deepEqual(log.opened.map((p) => p.id), ['fankeel']);
    assert.ok(!/survey| › /.test(await paneText(hooks, $)));
    await $.ui.close({ id: 'fankeel' });
    await log.ticks[0].fn();
    store[ROOT + '/.fankeel/sessions/' + ID + '.json'] = JSON.stringify(live);
    await log.ticks[0].fn();
    assert.equal(log.opened.length, 1);
});
test('no two Clients in the Desktop tree share a key, with no task and with a task', async () => {
    for (const files of [{}, entryFile(live)]) {
        const hooks = await wired();
        const { $, log } = fake({ files });
        desktop($);
        await hooks['session.start']($, {}, async () => ({}));
        await log.ticks[0].fn();
        const keys = nodes(await hooks['ui.render']($, DESK)).filter((n) => n.tag === 'Client').map((n) => n.props.key);
        assert.ok(keys.length >= 2, JSON.stringify(keys));
        assert.equal(new Set(keys).size, keys.length, 'duplicate Client keys: ' + JSON.stringify(keys));
    }
});

const LANG_CFG = 'C:/cfg';
const LANG_FILE = LANG_CFG + '/fankeel/profile.json';

test('the language button writes the machine profile\'s pane.lang: en, then both, then zh, keeping its other keys; the Desktop foot\'s l does the same', async () => {
    const hooks = await wired();
    const { $, log, store } = fake({ files: Object.assign(entryFile(Object.assign({}, live, { configDir: LANG_CFG })), { [LANG_FILE]: JSON.stringify({ guard: 'deny' }) }) });
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const lang = async () => buttons(await hooks['ui.render']($, { viewport: { columns: 44, rows: 40 } })).find((b) => b.props.key === 'lang');
    for (const want of ['en', 'both', 'zh']) {
        await (await lang()).props.onPress({ surface: 'terminal' });
        assert.deepEqual(JSON.parse(store[LANG_FILE]), { guard: 'deny', 'pane.lang': want });
        await log.ticks[0].fn();
    }
    desktop($);
    const foot = layer(await hooks['ui.render']($, DESK), 'foot');
    const at = foot.props.props.targets.findIndex((t) => t.key === 'l');
    assert.ok(at >= 0, JSON.stringify(foot.props.props.targets));
    assert.equal(await hooks['ui.message']($, { element: 'hit-foot', data: { id: 'foot', at } }, async () => 'next'), 'next');
    assert.equal(JSON.parse(store[LANG_FILE])['pane.lang'], 'en');
});

test('a machine profile that does not parse is left as it is by the language button, and said once', async () => {
    const hooks = await wired();
    const { $, log, store } = fake({ files: Object.assign(entryFile(Object.assign({}, live, { configDir: LANG_CFG })), { [LANG_FILE]: '{ torn' }) });
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const lang = buttons(await hooks['ui.render']($, { viewport: { columns: 44, rows: 40 } })).find((b) => b.props.key === 'lang');
    await lang.props.onPress({ surface: 'terminal' });
    await lang.props.onPress({ surface: 'terminal' });
    assert.equal(store[LANG_FILE], '{ torn');
    assert.equal(log.logs.filter((m) => /pane\.lang not written/.test(m)).length, 1, JSON.stringify(log.logs));
});

test('the foot\'s hit layer posts its target for s and l, the keys its Client is handed (surface.onKey)', async () => {
    const { default: Hit } = await import(pathToFileURL(path.join(__dirname, '..', 'hooks', 'pane-tabs.ts')).href);
    const posted = [];
    let onKey = null;
    const surface = { elements: { Box: 'Box', Text: 'Text' }, state: undefined, setState(s) { this.state = s; }, onPointer() {}, onKey(fn) { onKey = fn; }, post: (d) => posted.push(d) };
    Hit({ id: 'foot', columns: 41, rows: 2, targets: [{ x: 1, y: 0, w: 12, h: 2, name: 'station', key: 's' }, { x: 14, y: 0, w: 12, h: 2, name: 'lang', key: 'l' }] }, surface);
    onKey({ key: 'l' });
    onKey({ key: 's' });
    onKey({ key: 'x' });
    assert.deepEqual(posted, [{ id: 'foot', at: 1 }, { id: 'foot', at: 0 }]);
});

test('a press on the Desktop foot\'s station button opens the station on this session\'s page', async () => {
    const hooks = await wired();
    const files = Object.assign(entryFile(Object.assign({}, live, { configDir: LANG_CFG })), { [LANG_CFG + '/fankeel/serve.json']: JSON.stringify({ pid: 1, port: 28888, url: STATION, started: 1 }) });
    const { $, log } = fake({ files, env: { OS: 'Windows_NT' } });
    const ran = [];
    $.process = { run: async (argv) => { ran.push(argv); return { exitCode: 0, stdout: '', stderr: '' }; } };
    desktop($);
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const t = layer(await hooks['ui.render']($, DESK), 'foot').props.props.targets.find((x) => x.key === 's');
    await hooks['ui.message']($, { element: 'hit-foot', data: { id: 'foot', x: t.x + Math.floor(t.w / 2), y: t.y } }, async () => 'next');
    assert.deepEqual(ran, [['cmd', '/c', 'start', '', STATION + '#/s/' + ID]]);
});

test('the spend block counts a workflow run\'s agent under subagents/workflows/<run>/, and its head is the total', async (t) => {
    const hooks = await wired();
    const { $, log, store, mtimes } = mainRig(t);
    const WF = SUBS + '/workflows/run1/agent-w1.jsonl';
    store[WF] = said('w1', 200000);
    mtimes[WF] = STARTED + 3000;
    desktop($);
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    await hooks['ui.render']($, DESK);
    await hooks['ui.message']($, { element: 'hit-tabs', data: { id: 'tabs', at: 5 } }, async () => 'next');
    const alts = nodes(await hooks['ui.render']($, DESK)).filter((n) => n.tag === 'Svg').map((n) => n.props.alt);
    const block = alts.find((a) => /^花費 .*：/.test(a));
    assert.ok(block, alts.join('\n'));
    assert.match(block, /Workflow 67% \$1\.00/);
    assert.equal(alts.find((a) => /^花費 [^：]*$/.test(a)), '花費 已知 $1.50');
});

test('the hit layer posts the target under the pointer when it changes, -1 off them all, a press for the left button alone, and the release', async () => {
    const { default: Hit } = await import(pathToFileURL(path.join(__dirname, '..', 'hooks', 'pane-tabs.ts')).href);
    const posted = [];
    let onPointer = null;
    const surface = { elements: { Box: 'Box', Text: 'Text' }, state: undefined, setState(s) { this.state = s; }, onPointer(fn) { onPointer = fn; }, post: (d) => posted.push(d) };
    Hit({ id: 'tabs', columns: 41, rows: 3, targets: [{ x: 0, y: 0, w: 6, h: 2, name: 'a' }, { x: 7, y: 0, w: 6, h: 2, name: 'b' }] }, surface);
    onPointer({ type: 'enter', x: 1, y: 0 });
    onPointer({ type: 'move', x: 2, y: 1 });
    onPointer({ type: 'move', x: 8, y: 0 });
    onPointer({ type: 'move', x: 6, y: 0 });
    onPointer({ type: 'leave', x: 6, y: 0 });
    onPointer({ type: 'move', x: 20, y: 2 });
    onPointer({ type: 'down', x: 8, y: 0, button: 'right' });
    onPointer({ type: 'down', x: 8, y: 0, button: 'middle' });
    onPointer({ type: 'down', x: 8, y: 0, button: 'left' });
    onPointer({ type: 'up', x: 8, y: 0, button: 'left' });
    assert.deepEqual(posted, [{ id: 'tabs', hover: 0 }, { id: 'tabs', hover: 1 }, { id: 'tabs', hover: -1 }, { id: 'tabs', x: 8, y: 0 }, { id: 'tabs', up: true }]);
    // A redraw that hands the layer new targets is what the next move is measured against.
    Hit({ id: 'tabs', columns: 41, rows: 3, targets: [{ x: 20, y: 2, w: 4, h: 1, name: 'c' }] }, surface);
    onPointer({ type: 'move', x: 21, y: 2 });
    assert.deepEqual(posted.at(-1), { id: 'tabs', hover: 0 });
});

test('a hover or a press on a hit layer is the Mark the drawing is handed, redrawn only when it moves; a post from another element does nothing', async () => {
    const hooks = await wired();
    const { $, log } = fake({ files: entryFile(live) });
    desktop($);
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const send = (element, data) => hooks['ui.message']($, { element, data }, async () => 'next');
    const bar = async () => nodes(await hooks['ui.render']($, DESK)).find((n) => n.tag === 'Box' && n.props.key === 'tabs').children[0].props.source;
    const plain = await bar();
    const at = log.invalidated;
    assert.equal(await send('hit-tabs', { id: 'tabs', hover: 2 }), 'next');
    assert.equal(log.invalidated, at + 1);
    await send('hit-tabs', { id: 'tabs', hover: 2 });
    assert.equal(log.invalidated, at + 1, 'the same target again is no redraw');
    const hovered = await bar();
    assert.notEqual(hovered, plain);
    // Another layer's pointer leaving it leaves the tab bar's hover alone; an index past the targets is none.
    await send('hit-foot', { id: 'foot', hover: -1 });
    assert.equal(log.invalidated, at + 1);
    await send('hit-tabs', { id: 'tabs', hover: 99 });
    assert.equal(log.invalidated, at + 2);
    assert.equal(await bar(), plain);
    // A left press marks the pill it landed on and switches the tab; the release takes the mark off.
    const t = layer(await hooks['ui.render']($, DESK), 'tabs').props.props.targets[1];
    await send('hit-tabs', { id: 'tabs', x: t.x + Math.floor(t.w / 2), y: t.y });
    const down = await bar();
    await send('hit-tabs', { id: 'tabs', up: true });
    const up = await bar();
    assert.notEqual(up, down);
    // A post whose element is not the layer's Client is not the layer's: no mark, no press.
    const before = log.invalidated;
    assert.equal(await send('other', { id: 'tabs', hover: 0 }), 'next');
    assert.equal(await send('hit-foot', { id: 'tabs', x: 0, y: 0 }), 'next');
    assert.equal(log.invalidated, before);
    assert.equal(await bar(), up);
});

test('the Desktop Pane says once that it has no Client and once that its Svg broke, each under its own key', async () => {
    const hooks = await wired();
    const { $, log } = fake({ files: entryFile(live) });
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    // Each draw resolves three times: the elements, the Client check, the Svg drawing; the third throws.
    let calls = 0;
    $.ui.resolve = () => {
        calls += 1;
        if (calls % 3 === 0) throw new Error('svg broke');
        return { Box: 'Box', Text: 'Text', Button: 'Button', Svg: 'Svg' };
    };
    await hooks['ui.render']($, DESK);
    await hooks['ui.render']($, DESK);
    assert.equal(log.logs.filter((m) => /the engine has no Client/.test(m)).length, 1, JSON.stringify(log.logs));
    assert.equal(log.logs.filter((m) => /Pane Svg not drawn/.test(m)).length, 1, JSON.stringify(log.logs));
});

// A station on Windows whose browser answers only when the test says so, and timers kept to be fired by hand.
function openingRig() {
    const cfg = 'C:/cfg';
    const files = Object.assign(entryFile(Object.assign({}, live, { configDir: cfg })), { [cfg + '/fankeel/serve.json']: JSON.stringify({ pid: 1, port: 28888, url: STATION, started: 1 }) });
    const rig = fake({ files, env: { OS: 'Windows_NT' } });
    const answers = [];
    rig.$.process = { run: () => new Promise((resolve) => { answers.push(() => resolve({ exitCode: 0, stdout: '', stderr: '' })); }) };
    const afters = [];
    rig.$.clock.after = (ms, fn) => { afters.push({ ms, fn }); return { cancel() {} }; };
    return Object.assign(rig, { answers, afters });
}
const settle = () => new Promise((resolve) => setImmediate(resolve));

test('the terminal Pane carries what Desktop gains where text can: 開啟中… on the station Button until the open ends or 5 s, the fold head and the main row read as before, no Spend words', async () => {
    const hooks = await wired();
    const { $, log, answers, afters } = openingRig();
    log.model = 'claude-opus-5-5';
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const draw = async () => hooks['ui.render']($, { viewport: { columns: 44, rows: 40 } });
    const station = async () => stationButtons(await draw())[0];
    assert.equal((await station()).props.label, '開啟 station');
    // A press says 開啟中… at once, with a 5 s cap, and the browser answering ends it.
    const before = log.invalidated;
    const first = (await station()).props.onPress({ surface: 'terminal' });
    assert.equal(log.invalidated, before + 1);
    assert.equal((await station()).props.label, '開啟中…');
    assert.equal((await station()).props.hotkey, 's');
    assert.deepEqual(afters.map((a) => a.ms), [5000]);
    await settle();
    answers.shift()();
    await first;
    assert.equal((await station()).props.label, '開啟 station');
    assert.equal(log.invalidated, before + 2);
    // A browser that never answers: the cap ends the words, and the first press's timer coming due later changes nothing.
    const second = (await station()).props.onPress({ surface: 'terminal' });
    assert.equal((await station()).props.label, '開啟中…');
    afters[0].fn();
    assert.equal((await station()).props.label, '開啟中…');
    afters[1].fn();
    assert.equal((await station()).props.label, '開啟 station');
    await settle();
    answers.shift()();
    await second;
    // The terminal draws no tab bar, no Client and no Svg: input.tab is undefined off Desktop.
    const tree = await draw();
    assert.ok(!nodes(tree).some((n) => n.tag === 'Client' || n.tag === 'Svg'));
    // Pressed state reads in text: the task head's arrow turns.
    await buttons(tree).find((b) => b.props.key === 'fold-task').props.onPress({ surface: 'terminal' });
    assert.ok(paneLines(await draw()).some((l) => l.startsWith('▌▸ 任務')), paneLines(await draw()).join('\n'));
    await buttons(await draw()).find((b) => b.props.key === 'fold-task').props.onPress({ surface: 'terminal' });
    // The renamed words: the main row is 主對話, and the Spend cards' words are Desktop's alone.
    const lines = paneLines(await draw());
    assert.ok(lines.some((l) => l.includes('主對話 ·')), lines.join('\n'));
    assert.ok(!lines.some((l) => /subagent/i.test(l)), lines.join('\n'));
});

test('a press on the Desktop foot\'s station button draws 開啟中… in the foot until the browser answers', async () => {
    const hooks = await wired();
    const { $, log, answers, afters } = openingRig();
    desktop($);
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const foot = async () => {
        const tree = await hooks['ui.render']($, DESK);
        return nodes(tree).find((n) => n.tag === 'Box' && n.props.key === 'foot').children[0].props;
    };
    assert.ok(!(await foot()).alt.includes('開啟中…'));
    const at = layer(await hooks['ui.render']($, DESK), 'foot').props.props.targets.findIndex((t) => t.key === 's');
    const going = hooks['ui.message']($, { element: 'hit-foot', data: { id: 'foot', at } }, async () => 'next');
    assert.ok((await foot()).alt.includes('開啟中…'), (await foot()).alt);
    assert.deepEqual(afters.map((a) => a.ms), [5000]);
    await settle();
    answers.shift()();
    assert.equal(await going, 'next');
    assert.ok(!(await foot()).alt.includes('開啟中…'));
});

const PLAN_FILES = (PLAN) => Object.assign(entryFile(Object.assign({}, live, { claims: ['a.js', PLAN] })), {
    [ROOT + '/' + PLAN]: ['# Demo', '', '## Task 1: one', '', '**Dispatch:** implementer, sonnet — code.', '', '## Coverage', ''].join('\n'),
});
const todoWrite = (...contents) => ({ toolUses: [{ tool: 'TodoWrite', input: { todos: contents.map((content, i) => ({ content, status: i ? 'pending' : 'in_progress' })) } }] });

test('stepsFor reads messages() and parses them only when the message count moved; a throw, a deny or a non-list is unread', async () => {
    const { stepsFor } = await load();
    let msgs = [todoWrite('a', 'b')];
    const cache = new Map();
    const logged = { steps: '' };
    const $ = { session: { messages: async () => msgs }, ui: { log() {} } };
    const first = await stepsFor($, ID, cache, logged);
    assert.deepEqual(first.map((s) => s.content), ['a', 'b']);
    // Same count: the cached list comes back as the same object, so stepsOf did not run again.
    msgs = [todoWrite('changed')];
    assert.equal(await stepsFor($, ID, cache, logged), first);
    msgs = [todoWrite('a'), todoWrite('c')];
    assert.deepEqual((await stepsFor($, ID, cache, logged)).map((s) => s.content), ['c']);
    assert.equal(await stepsFor({ session: { messages: async () => [] }, ui: { log() {} } }, 'other', new Map(), logged), null);
    for (const bad of [async () => { throw new Error('no'); }, async () => ({ deny: 'x' }), async () => 'text']) {
        assert.equal(await stepsFor({ session: { messages: bad }, ui: { log() {} } }, ID, new Map(), { steps: '' }), 'unread');
    }
});

test('a tick reads messages() only while the session has no plan', async () => {
    const hooks = await wired();
    const PLAN = 'docs/plans/2026-10-17-demo.md';
    for (const [files, reads] of [[PLAN_FILES(PLAN), 0], [entryFile(live), 1]]) {
        let n = 0;
        const { $, log } = fake({ files });
        $.session.messages = async () => { n += 1; return []; };
        await hooks['session.start']($, {}, async () => ({}));
        await log.ticks[0].fn();
        assert.equal(n > 0 ? 1 : 0, reads);
    }
});
