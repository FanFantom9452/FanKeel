'use strict';

// 2026-11-27-gate-diagram-fix-design.md §1, §2: parseIndex reads each group's
// whole name, its `depends on` codes and the index's build order, lint names
// a dependency on a group the table does not have, and the plan skill and the
// planner state the index naming rule and both new lint lines.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { parseIndex, lintIndex } = require('../lib/planindex.js');

const REPO = path.join(__dirname, '..');
const FIX = path.join(__dirname, 'fixtures', 'planindex');
const fixture = (name) => fs.readFileSync(path.join(FIX, name), 'utf8');

const HEAD = '| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |';
const index = (rows, order) => [
    '## Groups', '', HEAD, '|---|---|---|---|---|---|---|',
    ...rows.map((r) => '| ' + r.name + ' | [' + r.code + '.md](' + r.code + '.md) | §1 | `lib/' + r.code.toLowerCase() + '.js` | 100 | none | ' + r.deps + ' |'),
    '',
    ...(order === undefined ? [] : ['build order: ' + order, '']),
].join('\n');

test('name is the whole group cell, and group is still its first word', () => {
    const { groups } = parseIndex(index([{ code: 'E1', name: 'E1 Web Push 程式庫', deps: 'none' }]));
    assert.equal(groups[0].group, 'E1');
    assert.equal(groups[0].name, 'E1 Web Push 程式庫');
});

test('depends on: none, a dash and an empty cell are [], codes split on commas, 、 and spaces', () => {
    const { groups } = parseIndex(index([
        { code: 'A', name: 'A a', deps: 'none' },
        { code: 'B', name: 'B b', deps: '—' },
        { code: 'C', name: 'C c', deps: 'A, B' },
        { code: 'D', name: 'D d', deps: 'A、B C' },
        { code: 'E', name: 'E e', deps: '' },
    ]));
    assert.deepEqual(groups.map((g) => g.dependsOn), [[], [], ['A', 'B'], ['A', 'B', 'C'], []]);
});

test('an older index explaining a wait in parentheses keeps only the codes', () => {
    const { groups } = parseIndex(index([
        { code: 'A', name: 'A a', deps: 'none（兩個 user 任務放組內最後）' },
        { code: 'G', name: 'G g', deps: 'F（只讀共用介面表的 `tables` 形狀；可與 F 並行）' },
        { code: 'K', name: 'K k', deps: 'I (the real station waits on E)' },
        { code: 'H', name: 'H h', deps: 'F、G 與 E' },
    ]));
    assert.deepEqual(groups.map((g) => g.dependsOn), [[], ['F'], ['I'], ['F', 'G', 'E']]);
});

test('a parenthesised note naming a code-shaped word drops the note, with no backtick in the cell', () => {
    const { groups } = parseIndex(index([
        { code: 'G', name: 'G g', deps: 'F（等 B 完成）' },
        { code: 'K', name: 'K k', deps: 'F (after B lands)' },
    ]));
    assert.deepEqual(groups.map((g) => g.dependsOn), [['F'], ['F']]);
});

test('a backticked note outside parentheses naming a code-shaped word drops the note', () => {
    const { groups } = parseIndex(index([{ code: 'G', name: 'G g', deps: 'F `reads B shape`' }]));
    assert.deepEqual(groups.map((g) => g.dependsOn), [['F']]);
});

test('an index with no depends on column reads every dependsOn as []', () => {
    const text = '| group | plan file | owns |\n|---|---|---|\n| A a | [a.md](a.md) | `lib/a.js` |\n';
    assert.deepEqual(parseIndex(text).groups.map((g) => g.dependsOn), [[]]);
});

test('buildOrder reads the build order line as batches, in order; no line is []', () => {
    const rows = ['A', 'B', 'C', 'D', 'I'].map((c) => ({ code: c, name: c + ' x', deps: 'none' }));
    assert.deepEqual(parseIndex(index(rows, 'A, C, D at once; then B; I last.')).buildOrder, [['A', 'C', 'D'], ['B'], ['I']]);
    assert.deepEqual(parseIndex(index(rows)).buildOrder, []);
});

test('this design\'s own index reads as its 共用介面 row states', () => {
    const text = [
        '## Groups', '', HEAD, '|---|---|---|---|---|---|---|',
        '| A plan index 讀得到 | [a.md](a.md) | §1, §2 | `lib/planindex.js` | 420 | `parseIndex` | none |',
        '| B 折行與接線 | [b.md](b.md) | §3 | `lib/chartroom/geometry/layout.js` | 360 | none | none |',
        '| C 自動生成關卡圖 | [c.md](c.md) | §4 | `lib/gateboard.js` | 650 | none | A, D |',
        '| D 流程圖與短句 | [d.md](d.md) | §4, §5 | `lib/gateflow.js` | 520 | `flowBoard` | none |',
        '', 'build order: A, B, D at once; then C.', '',
    ].join('\n');
    const { groups, buildOrder } = parseIndex(text);
    assert.deepEqual(groups.map((g) => [g.group, g.name, g.dependsOn]), [
        ['A', 'A plan index 讀得到', []],
        ['B', 'B 折行與接線', []],
        ['C', 'C 自動生成關卡圖', ['A', 'D']],
        ['D', 'D 流程圖與短句', []],
    ]);
    assert.deepEqual(buildOrder, [['A', 'B', 'D'], ['C']]);
});

test('a Chinese build order line: a group written after 等 starts its own batch', () => {
    assert.deepEqual(parseIndex(fixture('handover-resplit-index.md')).buildOrder, [['A1', 'A3', 'B'], ['A4'], ['A2', 'A5'], ['C']]);
});

test('a build order segment\'s parenthesised waits are not its batch: every group outside them is', () => {
    const { groups, buildOrder } = parseIndex(fixture('2026-11-26-todo-patrol-index.md'));
    assert.equal(groups.length, 10);
    assert.deepEqual(buildOrder, [['A', 'C', 'D', 'F', 'G', 'J'], ['B', 'E', 'H'], ['I']]);
    const rows = ['A', 'B', 'D', 'E'].map((c) => ({ code: c, name: c + ' x', deps: 'none' }));
    assert.deepEqual(parseIndex(index(rows, 'A、D 同時開工；B（等 A）與 E（等 D）同時')).buildOrder, [['A', 'D'], ['B', 'E']]);
});

test('a build order line inside a fence is not the index\'s', () => {
    const rows = [{ code: 'A', name: 'A a', deps: 'none' }];
    const text = index(rows) + '\n```md\nbuild order: A at once.\n```\n';
    assert.deepEqual(parseIndex(text).buildOrder, []);
});

test('a depends on naming a group the table does not have is one lint line', () => {
    const text = index([
        { code: 'A', name: 'A a', deps: 'none' },
        { code: 'B', name: 'B b', deps: 'A, Z' },
    ]);
    assert.deepEqual(lintIndex(text, () => null), ['group B depends on unknown Z']);
});

test('the older fixtures depend only on groups they have', () => {
    for (const name of ['2026-11-11-plan-handover-index.md', 'handover-resplit-index.md', '2026-11-12-todo-batch-index.md']) {
        const out = lintIndex(fixture(name), () => null);
        assert.deepEqual(out.filter((l) => / depends on unknown /.test(l)), [], name);
    }
});

test('the plan skill and the planner state the index rule and both lint lines', () => {
    const flat = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8').replace(/\s+/g, ' ');
    const skill = flat('skills/fankeel-plan/SKILL.md') + ' ' + flat('skills/fankeel-plan/split.md');
    const planner = flat('agents/fankeel-planner.md');
    for (const s of ['`<stem>-2-index.md`', '`lint: index <path> belongs to <task>, use <next>`', '`group <X> depends on unknown <Y>`', '`--session <id>`']) {
        assert.ok(skill.includes(s), s);
    }
    for (const s of ['`<stem>-2-index.md`', '`lint: index <path> belongs to <task>, use <next>`']) {
        assert.ok(planner.includes(s), s);
    }
});
