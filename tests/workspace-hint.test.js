'use strict';
// docs-17 and record-6 (docs/90-agent/plans/2026-11-14-todo-sweep-index.md
// §2): what `task.js start` says about a project that keeps a registry of
// its own, and about a `--project` the list and the disk both lack.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'task.js');
const A = 'aaaaaaaa-1111-2222-3333-444444444444';
const B = 'bbbbbbbb-1111-2222-3333-444444444444';
const HINT = /two registries: .*兩邊的 session 互相看不到/;

function start(root, session, extra) {
    const cfg = tmp('fankeel-hint-cfg-');
    const r = spawnSync(process.execPath, [SCRIPT, 'start', '--session', session, '--task', 'a task', ...extra, '--root', root, '--claude-dir', cfg],
        { encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) });
    return { code: r.status, out: String(r.stdout || '') + String(r.stderr || '') };
}

// A workspace registry with Trovara (no registry of its own) and Alpha
// (one of its own) under it.
function workspace() {
    const root = tmp('fankeel-hint-');
    registry.ensureLayout(root);
    fs.mkdirSync(path.join(root, 'Trovara'));
    registry.ensureLayout(path.join(root, 'Alpha'));
    return root;
}

function withList(root, rows) {
    fs.writeFileSync(path.join(root, '.fankeel', 'projects.json'), JSON.stringify({ projects: rows }, null, 2));
    return root;
}

test('a project under this registry that keeps its own prints the two-registries line', () => {
    const r = start(workspace(), A, ['--project', 'Alpha']);
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, HINT);
});

test('no line when the registry is the project folder itself, or the project keeps none', () => {
    const root = workspace();
    const own = start(path.join(root, 'Alpha'), A, []);
    assert.equal(own.code, 0, own.out);
    assert.doesNotMatch(own.out, HINT);
    const plain = start(root, B, ['--project', 'Trovara']);
    assert.equal(plain.code, 0, plain.out);
    assert.doesNotMatch(plain.out, HINT);
});

test('with a list, --project on it starts and is not dropped as outside', () => {
    const away = tmp('fankeel-hint-away-');
    const root = withList(workspace(), [{ name: 'launch-video', path: away, purpose: '影片', kind: 'media', remote: null }]);
    const r = start(root, A, ['--project', 'launch-video']);
    assert.equal(r.code, 0, r.out);
    assert.doesNotMatch(r.out, /outside /);
    assert.equal(registry.readSession(root, A).project, 'launch-video');
});

test('with a list, a name on neither it nor the disk exits non-zero and names the closest', () => {
    const root = withList(workspace(), [{ name: 'launch-video', path: tmp('fankeel-hint-away-'), purpose: '', kind: '', remote: null }]);
    const r = start(root, A, ['--project', 'Trovra']);
    assert.notEqual(r.code, 0, r.out);
    assert.match(r.out, /closest: Trovara/);
    const after = registry.readSession(root, A);
    assert.ok(!after || after.active !== true, 'no task was started');
});

test('with no list, an unknown --project still starts, warning and falling back as before', () => {
    const r = start(workspace(), A, ['--project', 'Shrink']);
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /project Shrink not found; using /);
});
