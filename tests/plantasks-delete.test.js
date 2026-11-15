'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { parsePlan, parseTasks, conflict, deletesOf } = require('../lib/plantasks.js');

const task = (n, files) => [
    '## Task ' + n + ': t' + n, '',
    '**Files:**', ...files, '',
    '**Interfaces:**', '- Consumes: none', '- Produces: none', '',
].join('\n');

test('deletesOf reads every Delete: under a Files block, normalised and deduplicated', () => {
    const plan = [
        '# P', '',
        task(1, ['- Modify: `lib/x.js`', '- Delete: `a/b.js` — the old one']),
        task(2, ['- Modify: `lib/y.js`', '- Delete: `.\\a\\c.js`', '- Delete: `./a/b.js`']),
    ].join('\n');
    assert.deepEqual(deletesOf(plan), ['a/b.js', 'a/c.js']);
});

test('a Delete: outside a Files block or inside a fence is not read', () => {
    const plan = [
        task(1, ['- Modify: `lib/x.js`']),
        'Prose quoting the format:', '',
        '- Delete: `prose/no.js`', '',
        '```markdown', '**Files:**', '- Delete: `fenced/no.js`', '```', '',
    ].join('\n');
    assert.deepEqual(deletesOf(plan), []);
    assert.deepEqual(deletesOf(''), []);
});

test('parsePlan gives every task a delete list', () => {
    const { tasks } = parsePlan(task(1, ['- Modify: `lib/x.js`', '- Delete: `a/b.js`']) + '\n' + task(2, ['- Modify: `lib/y.js`']));
    assert.deepEqual(tasks[0].delete, ['a/b.js']);
    assert.deepEqual(tasks[1].delete, []);
    assert.deepEqual(tasks[0].modify, ['lib/x.js']);
});

test('two tasks that both touch a/b.js conflict, whichever verb each uses', () => {
    const [mod, del] = parseTasks(task(1, ['- Modify: `a/b.js`']) + '\n' + task(2, ['- Modify: `lib/y.js`', '- Delete: `a/b.js`']));
    assert.equal(conflict(mod, del), 'files');
    assert.equal(conflict(del, mod), 'files');
    const [d1, d2] = parseTasks(task(1, ['- Modify: `lib/x.js`', '- Delete: `a/b.js`']) + '\n' + task(2, ['- Modify: `lib/y.js`', '- Delete: `a/b.js`']));
    assert.equal(conflict(d1, d2), 'files');
    const [t1, d3] = parseTasks(task(1, ['- Modify: `lib/x.js`', '- Test: `a/b.js`']) + '\n' + task(2, ['- Modify: `lib/y.js`', '- Delete: `a/b.js`']));
    assert.equal(conflict(t1, d3), 'files');
});

test('a Read: of a file a neighbour deletes serialises the pair', () => {
    const [r, d] = parseTasks(task(1, ['- Modify: `lib/x.js`', '- Read: `a/b.js`']) + '\n' + task(2, ['- Modify: `lib/y.js`', '- Delete: `a/b.js`']));
    assert.equal(conflict(r, d), 'read');
});

test('a task that only deletes is declared, and disjoint ones still run at once', () => {
    const [d, m] = parseTasks(task(1, ['- Delete: `a/b.js`']) + '\n' + task(2, ['- Modify: `lib/y.js`']));
    assert.equal(conflict(d, m), null);
    const [e] = parseTasks(task(1, ['- Read: `a/b.js`']));
    assert.equal(conflict(e, m), 'undeclared');
});

test('a hand-built task with no delete field still compares', () => {
    const a = { modify: ['lib/x.js'], test: [], read: [], consumes: [], produces: [] };
    const b = { modify: ['lib/y.js'], test: [], read: [], consumes: [], produces: [] };
    assert.equal(conflict(a, b), null);
});

// Task 2: every reader of "the files a task writes" besides conflict().
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { lint, surfaces } = require('../lib/plantasks.js');
const detail = require('../lib/detail.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'ledger.js');
const designWith = (files) => [
    '# A design', '', '## File table', '',
    '| file | change | dispatch |', '|---|---|---|',
    ...files.map((f) => '| `' + f + '` | something | implementer, sonnet |'), '',
].join('\n');

test('waitsOf names the deleted file a refused pair shares, for files and for read', () => {
    const plan = [
        task(1, ['- Modify: `lib/a.js`']),
        task(2, ['- Modify: `lib/b.js`', '- Delete: `lib/a.js`']),
        task(3, ['- Modify: `lib/c.js`', '- Read: `lib/d.js`']),
        task(4, ['- Delete: `lib/d.js`']),
    ].join('\n');
    assert.deepEqual(detail.waitsOf(parseTasks(plan)), [
        [],
        [{ n: 1, kind: 'files', file: 'lib/a.js' }],
        [],
        [{ n: 3, kind: 'read', file: 'lib/d.js' }],
    ]);
});

test('lint counts a design file a task only deletes, and a fence naming a deleted file', () => {
    const plan = task(1, [
        '- Modify: `lib/a.js`', '- Delete: `old/x.js`',
    ]) + '\nIn `old/x.js`, the block that goes:\n\n```js\nx\n```\n';
    const out = lint(plan, designWith(['lib/a.js', 'old/x.js']));
    assert.equal(out.filter((l) => /old\/x\.js/.test(l)).length, 0, out.join('\n'));
});

test('a delete-only task is no reason to keep a group off workflow, and a deleted file counts as written', () => {
    const three = [
        task(1, ['- Delete: `old/x.js`']),
        task(2, ['- Modify: `lib/b.js`']),
        task(3, ['- Modify: `lib/c.js`']),
    ].join('\n');
    assert.deepEqual(surfaces(three).map((g) => g.surface), ['workflow']);
    const shared = [
        task(1, ['- Modify: `lib/a.js`']),
        task(2, ['- Modify: `lib/b.js`', '- Delete: `lib/a.js`']),
        task(3, ['- Modify: `lib/c.js`', '- Delete: `lib/a.js`']),
    ].join('\n');
    assert.ok(lint(shared, designWith([])).some((l) => /^`lib\/a\.js` is written by Tasks 1, 2, 3 /.test(l)));
});

test('groups does not list a delete-only task as having no Files block, and names the deleted file it shares', () => {
    process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-delete-cfg-');
    delete process.env.CLAUDE_PROJECT_DIR;
    const dir = tmp('fankeel-delete-');
    const plan = path.join(dir, 'plan.md');
    fs.writeFileSync(plan, [
        task(1, ['- Modify: `lib/a.js`']),
        task(2, ['- Delete: `lib/a.js`']),
    ].join('\n'));
    const out = execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', plan, 'groups'], { encoding: 'utf8' });
    assert.match(out, /2 groups over 2 tasks/);
    assert.match(out, /Shared by consecutive tasks: lib\/a\.js/);
    assert.doesNotMatch(out, /No Files block/);
});

// Fix round: the readers outside conflict() that still left Delete: out.
const { workflowScript, ready } = require('../lib/plantasks.js');
const registry = require('../lib/registry.js');

const dispatched = (n, files) => task(n, files).trimEnd() + '\n\n**Dispatch:** implementer, sonnet\n';

test('the workflow script hands the reviewer a delete-only task\'s deleted path', () => {
    const tasks = parseTasks([
        dispatched(1, ['- Delete: `old/x.js`']),
        dispatched(2, ['- Modify: `lib/b.js`']),
        dispatched(3, ['- Modify: `lib/c.js`']),
    ].join('\n'));
    const script = workflowScript(tasks, [1, 2, 3], { root: '/repo', plan: 'p.md', stem: 'p', group: 1 });
    const items = JSON.parse(/const TASKS = (\[[\s\S]*?\n\]);/.exec(script)[1]);
    assert.deepEqual(items[0].paths, ['old/x.js']);
});

test('groups names the deleted file a later task reads', () => {
    process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-delete-cfg-');
    const dir = tmp('fankeel-delete-');
    const plan = path.join(dir, 'plan.md');
    fs.writeFileSync(plan, [
        task(1, ['- Delete: `lib/d.js`']),
        task(2, ['- Modify: `lib/e.js`', '- Read: `lib/d.js`']),
    ].join('\n'));
    const out = execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', plan, 'groups'], { encoding: 'utf8' });
    assert.match(out, /2 groups over 2 tasks/);
    assert.match(out, /Shared by consecutive tasks: lib\/d\.js/);
});

test('brief names a deleted file that changed since the plan was written', () => {
    const git = (dir, ...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    const dir = tmp('fankeel-delete-git-');
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 'test@example.invalid');
    git(dir, 'config', 'user.name', 'test');
    git(dir, 'config', 'commit.gpgsign', 'false');
    fs.mkdirSync(path.join(dir, 'lib'));
    for (const f of ['a', 'b']) fs.writeFileSync(path.join(dir, 'lib', f + '.js'), f + '\n');
    git(dir, 'add', '-A');
    git(dir, 'commit', '-qm', 'base');
    const sha = git(dir, 'rev-parse', '--short', 'HEAD');
    fs.writeFileSync(path.join(dir, 'lib', 'b.js'), 'moved\n');
    git(dir, 'commit', '-qam', 'move b');
    const plan = path.join(dir, 'plan.md');
    fs.writeFileSync(plan, '# P\n\n**Planned at:** ' + sha + '\n\n' + task(1, ['- Modify: `lib/a.js`', '- Delete: `lib/b.js`']));
    const out = execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', plan, 'brief', '1'], { encoding: 'utf8' });
    const brief = fs.readFileSync(out.trim().replace(/^fankeel ledger — /, ''), 'utf8');
    assert.match(brief, /Changed since the plan was written\*\* \(`[0-9a-f]+\.\.HEAD`\): `lib\/b\.js`/);
});

// One active task with one context line, at the directory `contextPath`
// derives from `started` (as tests/ledger-prefix-plan.test.js seeds it).
function activeTask(root, id, fields, line) {
    registry.writeSession(root, id, Object.assign({ active: true }, fields));
    const dir = path.join(root, '.fankeel', 'build', 'task-' + fields.started.replace(/[-:]/g, '').slice(0, 15));
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'context.md'), line + '\n');
}

function prefixRoot() {
    const root = tmp('fankeel-delete-prefix-');
    fs.mkdirSync(path.join(root, 'docs'));
    fs.writeFileSync(path.join(root, 'docs', 'p.md'), '# P\n\n' + task(1, ['- Modify: `lib/a.js`', '- Delete: `lib/gone.js`']));
    return root;
}
const prefixOut = (root) => execFileSync(process.execPath,
    [SCRIPT, '--root', root, '--plan', 'docs/p.md', 'brief', '--group', '1', '--prefix'], { encoding: 'utf8' });

test('brief --prefix finds the task that intends only a path the plan deletes', () => {
    const root = prefixRoot();
    activeTask(root, 'aaaaaaaa-0000-4000-8000-00000000000a', { started: '2026-11-13T09:00:00', updated: '2026-11-13T09:05:00',
        intends: ['lib/gone.js'] }, '- deleter fact — lib/x.js:1 @ abcdef1 [build]');
    activeTask(root, 'bbbbbbbb-0000-4000-8000-00000000000b', { started: '2026-11-13T11:00:00', updated: '2026-11-13T11:05:00',
        claims: ['docs/other.md'] }, '- other fact — lib/x.js:1 @ abcdef1 [build]');
    const out = prefixOut(root);
    assert.match(out, /deleter fact/);
    assert.doesNotMatch(out, /other fact/);
});

test('brief --prefix keeps an upstream fact on a file the group deletes', () => {
    const root = prefixRoot();
    activeTask(root, 'aaaaaaaa-0000-4000-8000-00000000000a', { started: '2026-11-13T09:00:00', updated: '2026-11-13T09:05:00',
        claims: ['docs/p.md'] }, '- gone fact — lib/gone.js:3 @ abcdef1 [survey]');
    assert.match(prefixOut(root), /gone fact/);
});

test('task.js intends records the paths a plan deletes', () => {
    const dir = tmp('fankeel-delete-intends-');
    const cfg = path.join(dir, 'cfg');
    const id = 'aaaaaaaa-1111-2222-3333-444444444444';
    registry.writeSession(dir, id, { task: 'mine', stage: 'plan', active: true,
        started: new Date(Date.now() - 3600e3).toISOString(), updated: new Date().toISOString() });
    const plan = path.join(dir, 'plan.md');
    fs.writeFileSync(plan, task(1, ['- Modify: `lib/a.js`', '- Delete: `lib/gone.js`']));
    execFileSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'task.js'), 'intends', plan, '--session', id, '--root', dir, '--claude-dir', cfg],
        { encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) });
    assert.deepEqual(registry.readSession(dir, id).intends, ['lib/a.js', 'lib/gone.js']);
});
