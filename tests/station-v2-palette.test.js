'use strict';
// station-v2 design §5: ⌘K lists 等你, then 執行中, then 頁面, then 動作; a waiting item carries its
// session id so picking it opens that gate's drawer (station-ui/src/lib/palette.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const load = () => import(pathToFileURL(path.join(__dirname, '..', 'station-ui', 'src', 'lib', 'palette.js')).href);
const WAIT = [{ id: 'aaaaaaaa-1', root: 'r', project: 'fankeel', task: '等最久', route: null, question: '要進 design 嗎？', recommended: null, answerable: true, waitedMs: 1, waited: '等了 1 分' }];
const RUN = [{ id: 'dddddddd-4', project: null, task: null, stage: 'build', step: 1, steps: 2, agents: 0, last: '剛剛', at: 1 }];

test('the palette lists 等你, then 執行中, then 頁面, then 動作', async () => {
    const P = await load();
    assert.deepEqual(P.paletteGroups(WAIT, RUN).map((g) => g.heading), ['等你', '執行中', '頁面', '動作']);
});

test('a waiting item opens its gate by id; a running one goes to its old session page', async () => {
    const P = await load();
    const [wait, run] = P.paletteGroups(WAIT, RUN);
    assert.deepEqual([wait.items[0].kind, wait.items[0].id, wait.items[0].label], ['gate', 'aaaaaaaa-1', '要進 design 嗎？']);
    assert.deepEqual([run.items[0].kind, run.items[0].href, run.items[0].label], ['href', '/#/s/dddddddd-4', '未命名的任務']);
});

test('waiting items with the same question are told apart by their session name on a second line', async () => {
    const P = await load();
    const twin = { ...WAIT[0], id: 'bbbbbbbb-2', task: '另一個' };
    const [wait] = P.paletteGroups([WAIT[0], twin], []);
    assert.deepEqual(wait.items.map((i) => [i.label, i.sub]), [['要進 design 嗎？', '等最久'], ['要進 design 嗎？', '另一個']]);
    const [bare] = P.paletteGroups([{ ...WAIT[0], question: null }], []);
    assert.deepEqual([bare.items[0].label, bare.items[0].sub], ['等最久', null]);
});

test('an empty group is left out, every value is unique, and a session value carries its id', async () => {
    const P = await load();
    assert.deepEqual(P.paletteGroups([], []).map((g) => g.heading), ['頁面', '動作']);
    const items = P.paletteGroups(WAIT, RUN).flatMap((g) => g.items);
    assert.equal(new Set(items.map((i) => i.value)).size, items.length);
    assert.match(items[0].value, /aaaaaaaa-1/);
    assert.deepEqual(items.filter((i) => i.kind === 'theme' || i.kind === 'reload').map((i) => i.kind), ['theme', 'reload']);
});

test('a running session id with a reserved character is encoded in its href', async () => {
    const P = await load();
    const [, run] = P.paletteGroups(WAIT, [{ ...RUN[0], id: 'eeee/f#1?x' }]);
    assert.equal(run.items[0].href, '/#/s/eeee%2Ff%231%3Fx');
});
