'use strict';

// land-12: the closing command is printed after `filed:`, carrying the record's
// own path, not at stage land before any record exists.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const registry = require('../lib/registry.js');
const todo = require('../lib/todo.js');
const { closeLines } = require('../scripts/record.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'record.js');
const A = 'aaaaaaaa-8888-4888-8888-888888888888';
const GOOD = [
    '要求: 收尾時才印結案指令。',
    '做了什麼:',
    '  - 結案指令跟在紀錄後面',
    '為什麼這樣做: 先關條目會留下沒有紀錄的已結案條目。',
    '驗過・沒驗過: 單元測試全過；沒有跑過真的收尾。',
    '還剩什麼: 沒有。',
].join('\n');

function seed(ids) {
    const root = tmp('fankeel-recclose-');
    registry.ensureLayout(root);
    fs.mkdirSync(path.join(root, 'docs', '90-agent'), { recursive: true }); // an audience tree: its records bucket needs no docs.json
    fs.mkdirSync(path.join(root, 'docs', 'todo'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [
        { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
    todo.add(root, { label: 'a', title: '第一件', description: 'first', state: 'ready' });
    registry.writeSession(root, A, { task: '結案', stage: 'land', route: ['build', 'land'], active: true, claims: [],
        todo: ids, started: new Date(Date.now() - 60000).toISOString(), updated: new Date().toISOString() });
    return root;
}

function write(root) {
    return execFileSync(process.execPath, [SCRIPT, 'write', '--session', A, '--root', root, '--config-dir', path.join(root, 'cfg')],
        { encoding: 'utf8', input: GOOD });
}

test('write prints the done line after filed:, linking the record relative to the todo folder', () => {
    const root = seed(['a-1']);
    const lines = write(root).split('\n');
    const filedAt = lines.findIndex((l) => l.startsWith('filed: '));
    const doneAt = lines.findIndex((l) => l.includes('todo.js done a-1'));
    assert.ok(filedAt >= 0 && doneAt > filedAt, lines.join('\n'));
    assert.equal(lines[doneAt - 1], '  a-1：第一件');
    assert.match(lines[doneAt], /--session aaaaaaaa-8888-4888-8888-888888888888 --root .+ --record "<一兩句>\. 詳見 \[任務紀錄\]\(\.\.\/90-agent\/records\/\d{4}-\d{2}\.md#r-[^)]+\)"/);
});

test('a task naming no todo prints no done line', () => {
    assert.doesNotMatch(write(seed([])), /todo\.js done/);
});

test('closeLines skips an entry that is closed and already has a record, and a project with no folder', () => {
    const root = seed(['a-1']);
    todo.close(root, 'a-1', { sha: 'abcdef1', record: '做完了。' });
    const filed = { file: 'docs/90-agent/records/2026-11.md', anchor: 'r-x' };
    assert.deepEqual(closeLines(root, ['a-1'], A, filed, '/x/todo.js'), []);
    assert.deepEqual(closeLines(tmp('fankeel-recclose-bare-'), ['a-1'], A, filed, '/x/todo.js'), []);
});

test('closeLines still lists an entry closed without a record', () => {
    const root = seed(['a-1']);
    todo.close(root, 'a-1', { sha: 'abcdef1' });
    const lines = closeLines(root, ['a-1'], A, { file: 'docs/90-agent/records/2026-11.md', anchor: 'r-x' }, '/x/todo.js');
    assert.match(lines.join('\n'), /node \/x\/todo\.js done a-1 .*\(\.\.\/90-agent\/records\/2026-11\.md#r-x\)/);
});

test('closeLines header says a run:/measure:/user: entry also needs --ran or --user', () => {
    const root = seed(['a-1']);
    const lines = closeLines(root, ['a-1'], A, { file: 'docs/90-agent/records/2026-11.md', anchor: 'r-x' }, '/x/todo.js');
    assert.match(lines[0], /run:, measure: or user:.*--ran <file>.*--user/);
});
