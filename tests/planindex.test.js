'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const { isIndex, parseIndex, lintIndex, codeLines, TASK_CAP, LINE_CAP } = require('../lib/planindex.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'ledger.js');
const FIX = path.join(__dirname, 'fixtures', 'planindex');
const fixture = (name) => fs.readFileSync(path.join(FIX, name), 'utf8');
const readIn = (dir) => (rel) => {
    try { return fs.readFileSync(path.join(dir, rel), 'utf8'); } catch (e) { return null; }
};

const plan = (n) => Array.from({ length: n }, (_, i) => '## Task ' + (i + 1) + ': t\n\n**Files:**\n- Modify: `lib/t' + i + '.js`\n').join('\n');

const index = (rows, sharedRows) => [
    '## 共用介面', '', '| 名字 | 產出組 | 使用組 | 精確形狀 |', '|---|---|---|---|', ...(sharedRows || []), '',
    '## 分組', '',
    '| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |',
    '|---|---|---|---|---|---|---|',
    ...rows.map((r) => '| ' + r.g + ' x | [' + r.g + '.md](' + r.g + '.md) | §1 | '
        + r.owns.map((p) => '`' + p + '`').join('、') + ' | ' + r.est + ' | none | none |'),
    '',
].join('\n');

test('a group over TASK_CAP tasks is one line', () => {
    const text = index([{ g: 'A', owns: ['lib/a.js'], est: 100 }]);
    assert.deepEqual(lintIndex(text, (rel) => (rel === 'A.md' ? plan(TASK_CAP + 1) : null)), ['group A: 4 tasks > 3']);
});

test('est. lines is the row number or the plan code lines, whichever is larger', () => {
    const row = index([{ g: 'A', owns: ['lib/a.js'], est: LINE_CAP + 1 }]);
    assert.deepEqual(lintIndex(row, () => null), ['group A: est. 801 lines > 800']);
    const code = '## Task 1: t\n\n```js\n' + 'x;\n'.repeat(LINE_CAP + 5) + '```\n\n```sh\nnode x\n```\n';
    assert.equal(codeLines(code), LINE_CAP + 5);
    const small = index([{ g: 'A', owns: ['lib/a.js'], est: 100 }]);
    assert.deepEqual(lintIndex(small, () => code), ['group A: est. 805 lines > 800']);
});

test('two groups owning one path, or nested directories, are one line each', () => {
    const text = index([
        { g: 'A', owns: ['lib/a.js', 'lib/chartroom/'], est: 1 },
        { g: 'B', owns: ['lib/a.js', 'lib/chartroom/core/'], est: 1 },
        { g: 'C', owns: ['lib/chartroom/core/x.js'], est: 1 },
    ]);
    assert.deepEqual(lintIndex(text, () => null), ['lib/a.js: owned by A and B', 'lib/chartroom/: owned by A and B']);
});

test('a name one group takes from another must be in 共用介面', () => {
    const producer = '## Task 1: p\n\n**Files:**\n- Modify: `lib/a.js`\n\n**Interfaces:**\n- Consumes: nothing.\n- Produces: `gateErrors(root)`, `listed(x)`\n';
    const consumer = '## Task 1: c\n\n**Files:**\n- Modify: `lib/b.js`\n- Read: `lib/a.js` — calls it\n\n**Interfaces:**\n- Consumes: `gateErrors(root)`, `listed(x)`\n- Produces: nothing.\n';
    const plans = { 'A.md': producer, 'B.md': consumer };
    const read = (rel) => plans[rel] || null;
    const rows = [{ g: 'A', owns: ['lib/a.js'], est: 1 }, { g: 'B', owns: ['lib/b.js'], est: 1 }];
    assert.deepEqual(lintIndex(index(rows), read), [
        'group B: lib/a.js from group A is not in 共用介面',
        'group B: gateErrors from group A is not in 共用介面',
        'group B: listed from group A is not in 共用介面',
    ]);
    const listed = index(rows, ['| `lib/a.js` | A | B | `gateErrors(root: string) → string[]`；`listed(x) → boolean` |']);
    assert.deepEqual(lintIndex(listed, read), []);
});

test('the 2026-11-11 index reads as written, and its A group is over both caps', () => {
    const text = fixture('2026-11-11-plan-handover-index.md');
    assert.equal(isIndex(text), true);
    const out = lintIndex(text, readIn(FIX));
    assert.ok(out.includes('group A: 12 tasks > 3'), out.join('\n'));
    const est = out.map((l) => /^group A: est\. (\d+) lines > 800$/.exec(l)).find(Boolean);
    assert.ok(est && Number(est[1]) > LINE_CAP, out.join('\n'));
    assert.deepEqual(out.filter((l) => / owned by /.test(l)), []);
});

test('re-split by its spec sections, the old A group is at least three groups and none is over', () => {
    const old = parseIndex(fixture('2026-11-11-plan-handover-index.md')).groups.find((g) => g.group === 'A');
    const text = fixture('handover-resplit-index.md');
    const parts = parseIndex(text).groups.filter((g) => /^A\d+$/.test(g.group));
    assert.ok(parts.length >= 3, parts.map((g) => g.group).join(' '));
    for (const p of old.owns) assert.ok(parts.some((g) => g.owns.includes(p)), p + ' is owned by no part of A');
    assert.deepEqual(lintIndex(text, readIn(FIX)), []);
});

test('the 2026-11-12 index, copied as written, has no owner overlap', () => {
    const text = fixture('2026-11-12-todo-batch-index.md');
    assert.equal(isIndex(text), true);
    assert.deepEqual(lintIndex(text, () => null), []);
});

test('an index table inside a fence is not an index table', () => {
    const text = '# p\n\n```md\n| group | plan file | owns |\n|---|---|---|\n| A | [a.md](a.md) | `x/y.js` |\n```\n';
    assert.equal(isIndex(text), false);
});

test('a plan with a task of its own is not an index, even with an index table', () => {
    const text = plan(1) + '\n| group | plan file | owns |\n|---|---|---|\n| A | [a.md](a.md) | `x/y.js` |\n';
    assert.equal(isIndex(text), false);
});

test('an est. lines cell with a thousands separator reads as the whole number', () => {
    const text = index([{ g: 'A', owns: ['lib/a.js'], est: '1,438' }]);
    assert.deepEqual(lintIndex(text, () => null), ['group A: est. 1438 lines > 800']);
});

test('ledger.js lint reads an index as an index', () => {
    const dir = tmp('fankeel-planindex-');
    const run = (rows) => {
        fs.writeFileSync(path.join(dir, 'i.md'), index(rows));
        try {
            return { code: 0, out: execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', path.join(dir, 'i.md'), 'lint'], { encoding: 'utf8', stdio: 'pipe' }) };
        } catch (e) {
            return { code: e.status, out: String(e.stdout) };
        }
    };
    const over = run([{ g: 'A', owns: ['lib/a.js'], est: 900 }]);
    assert.equal(over.code, 1);
    assert.match(over.out, /lint: 1 findings\n  group A: est\. 900 lines > 800/);
    const clean = run([{ g: 'A', owns: ['lib/a.js'], est: 300 }]);
    assert.equal(clean.code, 0, clean.out);
    assert.match(clean.out, /lint: clean/);
});

test('ledger.js lint fails on a plan link it cannot read, and skips one not written yet', () => {
    const dir = tmp('fankeel-planindex-');
    const file = path.join(dir, 'i.md');
    fs.writeFileSync(file, index([{ g: 'A', owns: ['lib/a.js'], est: 1 }]));
    const run = () => {
        try {
            return { code: 0, out: execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', file, 'lint'], { encoding: 'utf8', stdio: 'pipe' }) };
        } catch (e) {
            return { code: e.status, out: String(e.stdout) + String(e.stderr) };
        }
    };
    const missing = run();
    assert.equal(missing.code, 0, missing.out);
    assert.match(missing.out, /lint: clean/);
    fs.mkdirSync(path.join(dir, 'A.md'));
    const unreadable = run();
    assert.notEqual(unreadable.code, 0, unreadable.out);
    assert.doesNotMatch(unreadable.out, /lint: clean/);
});

test('a name the consumer group makes itself is not looked up, and a constant written with its value keys as its name', () => {
    const task = (n, mod, consumes, produces) => '## Task ' + n + ': t\n\n**Files:**\n- Modify: `' + mod + '`\n\n**Interfaces:**\n- Consumes: ' + consumes + '\n- Produces: ' + produces + '\n';
    const a = task(1, 'lib/a.js', 'nothing.', "`FLOW_NAMES = ['route', 'hooks']`, `listed(x)`");
    const b = task(1, 'lib/b.js', 'nothing.', '`listed(x) → boolean`') + '\n' + task(2, 'lib/b2.js', '`listed(x)`, `FLOW_NAMES`', 'nothing.');
    const plans = { 'A.md': a, 'B.md': b };
    const read = (rel) => plans[rel] || null;
    const rows = [{ g: 'A', owns: ['lib/a.js'], est: 1 }, { g: 'B', owns: ['lib/b.js', 'lib/b2.js'], est: 1 }];
    // B makes `listed` itself; `FLOW_NAMES` it takes from A.
    assert.deepEqual(lintIndex(index(rows), read), ['group B: FLOW_NAMES from group A is not in 共用介面']);
    const listed = index(rows, ["| `lib/flows.js` | A | B | `FLOW_NAMES = ['route', 'hooks']` |"]);
    assert.deepEqual(lintIndex(listed, read), []);
});

test('the plan and build skills and the planner state what the index lint enforces', () => {
    const repo = path.join(__dirname, '..');
    const skill = fs.readFileSync(path.join(repo, 'skills', 'fankeel-plan', 'SKILL.md'), 'utf8') + '\n' + fs.readFileSync(path.join(repo, 'skills', 'fankeel-plan', 'split.md'), 'utf8');
    const build = fs.readFileSync(path.join(repo, 'skills', 'fankeel-build', 'SKILL.md'), 'utf8').replace(/\s+/g, ' ');
    const planner = fs.readFileSync(path.join(repo, 'agents', 'fankeel-planner.md'), 'utf8');
    for (const line of [
        'group <g>: <n> tasks > ' + TASK_CAP,
        'group <g>: est. <n> lines > ' + LINE_CAP,
        '<path>: owned by <g1> and <g2>',
        'group <g>: <name> from group <g2> is not in 共用介面',
    ]) {
        assert.ok(skill.includes(line), line);
    }
    assert.match(skill, /\| group \| plan file \| spec sections \| owns \| est\. lines \| interface it exposes \| depends on \|/);
    assert.match(skill, /\| 名字 \| 產出組 \| 使用組 \| 精確形狀 \|/);
    assert.match(build, /only through the index's `interface it exposes` cell and its `## 共用介面` table/);
    assert.match(planner, /`owns`/);
    assert.match(planner, /## 共用介面/);
});
