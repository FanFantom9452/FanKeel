'use strict';
// pane-31: an index plus group plans read as one entry a group — tasks done of
// all, and what the agents naming the group spent — found from the build
// ledgers even when no claim names a plan file (plans git does not track).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

// The engine gives a hooks module the global `h`; under node it is this.
globalThis.h = (tag, props, ...children) => ({ tag, props: props || {}, children: children.flat() });
const load = () => import(pathToFileURL(path.join(__dirname, '..', 'hooks', 'pane.ts')).href);

const ROOT = 'F:/proj';
const DIR = 'docs/plans';
const STEM = '2026-11-21-demo';
const STARTED = Date.parse('2026-11-21T00:00:00.000Z');
const INDEX = `${DIR}/${STEM}-index.md`;
const A = `${DIR}/${STEM}-a-data.md`;
const B = `${DIR}/${STEM}-b-ui.md`;
const HEAD = '# fankeel build ledger — plan: ';
const MIN = 60000;

const plan = (...names) => ['# Demo', '', ...names.flatMap((n, i) => [`## Task ${i + 1}: ${n}`, '', '**Dispatch:** implementer, sonnet — code.', '']), '## Coverage', ''].join('\n');
const INDEX_TEXT = [
    '# Demo — Index', '', '## 共用介面', '',
    '| 名字 | 產出組 | 使用組 | 精確形狀 |', '|---|---|---|---|', '| `x` | A | B | `x()` |', '',
    '## Groups', '',
    '| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |', '|---|---|---|---|---|---|---|',
    `| A data | [${STEM}-a-data.md](${STEM}-a-data.md) | §1 | \`a.js\` | 100 | none | none |`,
    `| B ui | [${STEM}-b-ui.md](${STEM}-b-ui.md) | §2 | \`b.js\` | 100 | none | A |`, '',
].join('\n');

// A minimal engine: files by path, and each directory's mtime by its name.
function fake(files, mtimes) {
    const has = (p) => Object.keys(files).some((k) => k === p || k.startsWith(p + '/'));
    return {
        fs: {
            exists: async (p) => has(p),
            read: async (p) => { if (!(p in files)) throw new Error('ENOENT ' + p); return files[p]; },
            stat: async (p) => { if (!(p in files)) throw new Error('ENOENT ' + p); return { kind: 'file', size: files[p].length, mtimeMs: 1, isLink: false }; },
            list: async (dir) => [...new Set(Object.keys(files).filter((p) => p.startsWith(dir + '/')).map((p) => p.slice(dir.length + 1).split('/')[0]))]
                .map((name) => ({ name, kind: (dir + '/' + name) in files ? 'file' : 'dir', size: 0, mtimeMs: (mtimes || {})[name] ?? 1, isLink: false })),
        },
        ui: { log: () => {} },
    };
}
const node = (id, title, at, end, tokens, usd) => ({ id, title, type: 'fankeel-implementer', model: 'sonnet 5', effort: 'medium',
    at, end, tokens, spend: usd === null ? null : { peak: 0, usd, written: 0 }, kids: [], stalled: false });
const AGENTS = [
    node('x1', 'a-data Task 1: one', STARTED + MIN, STARTED + 42 * MIN, 1200000, 3.1),
    node('x2', 'group B Task 1: three', STARTED + 2 * MIN, null, 500, null),
    node('x3', 'Task 9: unrelated', STARTED, STARTED + 1, 7, 9),
];
const logged = () => ({ plan: '' });

test('indexCandidates walks a group plan\'s basename back to the index beside it; an index is its own', async () => {
    const { indexCandidates } = await load();
    const got = indexCandidates(A);
    assert.equal(got[0], `${DIR}/${STEM}-a-index.md`);
    assert.ok(got.includes(INDEX), JSON.stringify(got));
    assert.deepEqual(indexCandidates(INDEX), [INDEX]);
});

test('indexGroups reads the groups table\'s plan links in order, beside the index; labelOf is what follows the stem', async () => {
    const { indexGroups, labelOf } = await load();
    assert.deepEqual(indexGroups(INDEX, INDEX_TEXT), [A, B]);
    assert.deepEqual([labelOf(INDEX, A), labelOf(INDEX, B)], ['a-data', 'b-ui']);
});

test('groupsOf finds the index from a ledger written since the task started, with no plan claimed', async () => {
    const { groupsOf } = await load();
    const files = {
        [`${ROOT}/${INDEX}`]: INDEX_TEXT,
        [`${ROOT}/${A}`]: plan('one', 'two'),
        [`${ROOT}/${B}`]: plan('three'),
        [`${ROOT}/.fankeel/build/${STEM}-a-data/progress.md`]: HEAD + A + '\nTask 1: complete — one\n',
        [`${ROOT}/.fankeel/build/2026-10-01-old/progress.md`]: HEAD + 'docs/plans/2026-10-01-old.md\n',
    };
    const $ = fake(files, { [`${STEM}-a-data`]: STARTED + 1000, '2026-10-01-old': 5 });
    const entry = { claims: ['a.js'], started: new Date(STARTED).toISOString() };
    const groups = await groupsOf($, ROOT, entry, AGENTS, new Map(), logged());
    assert.deepEqual(groups, [
        { name: `${STEM}-a-data`, label: 'a-data', done: 1, total: 2, at: STARTED + MIN, end: STARTED + 42 * MIN, tokens: 1200000, usd: 3.1 },
        { name: `${STEM}-b-ui`, label: 'b-ui', done: 0, total: 1, at: STARTED + 2 * MIN, end: null, tokens: 500, usd: null },
    ]);
});

test('a claimed index is read without listing the build directory; a group no agent names has nulls, not zeros', async () => {
    const { groupsOf } = await load();
    const files = { [`${ROOT}/${INDEX}`]: INDEX_TEXT, [`${ROOT}/${A}`]: plan('one', 'two'), [`${ROOT}/${B}`]: plan('three') };
    const $ = fake(files);
    let listed = 0;
    const list = $.fs.list;
    $.fs.list = async (dir) => { listed += 1; return list(dir); };
    const entry = { claims: ['a.js', INDEX], started: new Date(STARTED).toISOString() };
    const groups = await groupsOf($, ROOT, entry, [], new Map(), logged());
    assert.equal(listed, 0);
    assert.deepEqual(groups.map((g) => [g.label, g.done, g.total, g.at, g.end, g.tokens, g.usd]), [['a-data', 0, 2, null, null, null, null], ['b-ui', 0, 1, null, null, null, null]]);
});

test('one group, no index, or no start is no groups', async () => {
    const { groupsOf } = await load();
    const one = INDEX_TEXT.split('\n').filter((l) => !l.includes('b-ui')).join('\n');
    const single = fake({ [`${ROOT}/${INDEX}`]: one, [`${ROOT}/${A}`]: plan('one') });
    assert.equal(await groupsOf(single, ROOT, { claims: [INDEX], started: new Date(STARTED).toISOString() }, [], new Map(), logged()), null);
    assert.equal(await groupsOf(fake({}), ROOT, { claims: ['a.js'], started: new Date(STARTED).toISOString() }, [], new Map(), logged()), null);
    assert.equal(await groupsOf(fake({}), ROOT, { claims: ['a.js'] }, [], new Map(), logged()), null);
});

test('groupTotals sums tasks, tokens and dollars, and times the build from the first group\'s start to now while one runs', async () => {
    const { groupTotals, groupSpend } = await load();
    const a = Object.assign({ name: 'a', label: 'a-data', done: 1, total: 2 }, groupSpend('a-data', AGENTS));
    const b = Object.assign({ name: 'b', label: 'b-ui', done: 0, total: 1 }, groupSpend('b-ui', AGENTS));
    const now = STARTED + 100 * MIN;
    assert.deepEqual(groupTotals([a, b], now), { done: 1, total: 3, ms: 99 * MIN, tokens: 1200500, usd: 3.1 });
    assert.deepEqual(groupTotals([], now), { done: 0, total: 0, ms: null, tokens: null, usd: null });
});

test('groupsOf and planOf each log their own failure once across ticks, not overwriting one another', async () => {
    const { groupsOf, planOf } = await load();
    const $ = fake({
        [`${ROOT}/${INDEX}`]: INDEX_TEXT,
        [`${ROOT}/.fankeel/build/p/progress.md`]: HEAD + 'docs/plans/p.md\n',
    });
    const lines = [];
    $.ui.log = (text) => lines.push(text);
    $.fs.stat = async () => { throw new Error('boom'); };
    const entry = { claims: [INDEX, 'docs/plans/p.md'], started: new Date(STARTED).toISOString() };
    const seen = logged();
    for (let i = 0; i < 4; i++) {
        await groupsOf($, ROOT, entry, [], new Map(), seen);
        await planOf($, ROOT, entry, new Map(), seen);
    }
    assert.equal(lines.length, 2);
    assert.ok(lines.some((l) => l.includes('plan groups unreadable')));
    assert.ok(lines.some((l) => l.includes('plan file unreadable')));
});

test('planOf (design §5) lists a claimed plan file before it has a ledger, every task open; a spec or an index alone lists none', async () => {
    const { planOf } = await load();
    const PLAN = `${DIR}/${STEM}-solo.md`;
    const SPEC = `${DIR}/${STEM}-design.md`;
    const files = { [`${ROOT}/${PLAN}`]: plan('one', 'two', 'three'), [`${ROOT}/${SPEC}`]: '# Spec\n\n## 1. what\n', [`${ROOT}/${INDEX}`]: INDEX_TEXT };
    const got = await planOf(fake(files), ROOT, { claims: ['a.js', PLAN] }, new Map(), logged());
    assert.deepEqual(got && [got.name, got.done, got.tasks.map((t) => t.n)], [`${STEM}-solo`, [], [1, 2, 3]]);
    // The design station: only the spec and the index claimed, no plan file — no steps.
    assert.equal(await planOf(fake(files), ROOT, { claims: [SPEC, INDEX] }, new Map(), logged()), null);
    // A spec claimed after the plan is passed over for the plan.
    const later = await planOf(fake(files), ROOT, { claims: [PLAN, SPEC] }, new Map(), logged());
    assert.equal(later && later.name, `${STEM}-solo`);
    // A claimed plan not on disk yet is no plan, and logs nothing.
    const lines = [];
    const $ = fake({});
    $.ui.log = (text) => lines.push(text);
    assert.equal(await planOf($, ROOT, { claims: [PLAN] }, new Map(), logged()), null);
    assert.deepEqual(lines, []);
});

test('planOf takes done from the plan\'s own ledger once it has one; another plan\'s ledger leaves every task open', async () => {
    const { planOf } = await load();
    const PLAN = `${DIR}/${STEM}-solo.md`;
    const LEDGER = `${ROOT}/.fankeel/build/${STEM}-solo/progress.md`;
    const files = { [`${ROOT}/${PLAN}`]: plan('one', 'two', 'three'), [LEDGER]: HEAD + PLAN + '\nTask 2: complete — two\n' };
    const own = await planOf(fake(files), ROOT, { claims: [PLAN] }, new Map(), logged());
    assert.deepEqual(own.done, [2]);
    files[LEDGER] = HEAD + 'docs/plans/other.md\nTask 2: complete — two\n';
    const other = await planOf(fake(files), ROOT, { claims: [PLAN] }, new Map(), logged());
    assert.deepEqual([other.done, other.tasks.length], [[], 3]);
});

test('a throwing list of the build directory is tried once inside the retry window', async () => {
    const { groupsOf } = await load();
    const $ = fake({ [`${ROOT}/.fankeel/build/x/progress.md`]: 'x' });
    let lists = 0;
    $.fs.list = async () => { lists++; throw new Error('EIO'); };
    const entry = { claims: ['a.js'], started: new Date(STARTED).toISOString() };
    const cache = new Map();
    await groupsOf($, ROOT, entry, [], cache, logged());
    await groupsOf($, ROOT, entry, [], cache, logged());
    assert.equal(lists, 1);
});
