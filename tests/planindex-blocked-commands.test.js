'use strict';
// build-21: in task-20261119T031644 the controller's `git stash`, a reviewer's
// scratch write and a render reviewer's station start each cost a round. The
// index lint now names a task whose command fence runs one with no answer.
const test = require('node:test');
const assert = require('node:assert/strict');

const { lintIndex, blockedSteps } = require('../lib/planindex.js');
const { parsePlan } = require('../lib/plantasks.js');

const FENCE = '```';
const index = [
    '## 共用介面', '', '| 名字 | 產出組 | 使用組 | 精確形狀 |', '|---|---|---|---|', '',
    '| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |',
    '|---|---|---|---|---|---|---|',
    '| A x | [A.md](A.md) | §1 | `lib/a.js` | 10 | none | none |', '',
].join('\n');
const task = (n, dispatch, fence, extra) => [
    '## Task ' + n + ': t', '', '**Files:**', '- Modify: `lib/a.js`', '', '**Dispatch:** ' + dispatch, '', ...(extra || []), '',
    FENCE + 'sh', ...fence, FENCE, '',
].join('\n');
const lint = (plan) => lintIndex(index, (rel) => (rel === 'A.md' ? plan : null));

test('a stash, a delete and a station start with no Blocked line are one finding each', () => {
    const plan = task(1, 'implementer, sonnet', ['cd F:/x && git stash', 'git checkout -- a.ts', 'node scripts/station.js serve --port 28900']);
    assert.deepEqual(lint(plan), [
        'group A: Task 1 runs `cd F:/x && git stash` — the controller of a controlled stage is refused a write, and dropping a stash is a delete (lib/guard.js); add `**Blocked:** stash — script <path> | role <agent> | land`',
        'group A: Task 1 runs `git checkout -- a.ts` — deleting files or dropping uncommitted work asks while pre-answered and is refused after the handover (lib/guard.js); add `**Blocked:** delete — script <path> | role <agent> | land`',
        'group A: Task 1 runs `node scripts/station.js serve --port 28900` — a read-only reviewer cannot start a station, so it shoots an old one (task-20261119T031644 render-b4-1.txt); add `**Blocked:** station — script <path> | role <agent> | land`',
    ]);
});

test('a Blocked line per kind answers it, and a user task or quoted text is no finding', () => {
    const answered = task(1, 'implementer, sonnet', ['git stash', 'rm -r scratch/x'], ['**Blocked:** stash — role fankeel-implementer', '- **Blocked:** delete — land']);
    assert.deepEqual(lint(answered), []);
    assert.deepEqual(lint(task(1, 'user — the user clicks it', ['git push origin main'])), []);
    assert.deepEqual(lint(task(1, 'implementer, sonnet', ['git commit -m "rm the old station.js page"'])), []);
});

test('a language fence is code, not a command, and a Blocked line naming no answer does not count', () => {
    const js = ['## Task 1: t', '', '**Files:**', '- Modify: `lib/a.js`', '', '**Dispatch:** implementer, sonnet', '', 'In `lib/a.js`, add:', '', FENCE + 'js', "fs.rmSync('x'); // rm", FENCE, ''].join('\n');
    assert.deepEqual(blockedSteps(parsePlan(js).tasks), []);
    const vague = task(1, 'implementer, sonnet', ['git push'], ['**Blocked:** push — ask someone']);
    assert.equal(blockedSteps(parsePlan(vague).tasks).length, 1);
});

const kinds = (plan) => blockedSteps(parsePlan(plan).tasks).map((b) => b.kind);
const run = (...fence) => kinds(task(1, 'implementer, sonnet', fence));

test('each command a hook stops is a finding when no Blocked line answers it', () => {
    const rejected = {
        push: ['git push', '(git push)', '$(git push)', 'command git push', 'git -c a=b push', 'git -C x push origin main'],
        merge: ['git merge feature', 'gh pr merge 12'],
        launch: ['Start-Process notepad'],
        delete: ['rm -rf x', './rm x', '/bin/rm x', 'git clean -fd', 'git branch -D old', 'git stash drop', 'git worktree remove -f ../w'],
        stash: ['git -C x stash'],
        station: ['node scripts/station.js start'],
    };
    for (const [kind, cmds] of Object.entries(rejected)) {
        for (const cmd of cmds) assert.ok(run(cmd).includes(kind), cmd + ' should be ' + kind);
    }
});

test('a command that only names a blocked file or flag is no finding', () => {
    for (const cmd of ['node scripts/station.js --help', 'node scripts/station.js serve --help', 'git add scripts/station.js', 'git diff lib/station.js', 'git restore --staged x', 'git checkout main', 'git branch --list']) {
        assert.deepEqual(run(cmd), [], cmd);
    }
});

test('a ```sh title fence is a command fence and a ```js title fence is not', () => {
    const fenced = (info) => ['## Task 1: t', '', '**Dispatch:** implementer, sonnet', '', FENCE + info, 'git push', FENCE, ''].join('\n');
    assert.deepEqual(kinds(fenced('sh title="go"')), ['push']);
    assert.deepEqual(kinds(fenced('js title="go"')), []);
    assert.deepEqual(kinds(fenced('js')), []);
});

test('a Blocked line before the fence answers, and only the first hit per kind is reported', () => {
    const before = task(1, 'implementer, sonnet', ['git push'], ['**Blocked:** push — land']);
    assert.deepEqual(kinds(before), []);
    const twice = blockedSteps(parsePlan(task(1, 'implementer, sonnet', ['git push origin a', 'git push origin b'])).tasks);
    assert.deepEqual(twice.map((b) => b.command), ['git push origin a']);
});

test('quoted text and heredoc bodies spanning lines are masked, an apostrophe in a word is not a quote', () => {
    assert.deepEqual(run('git commit -m "first line', 'rm the old page', 'last"'), []);
    assert.deepEqual(run("cat > x <<'EOF'", 'rm the old page', 'Start-Process is blocked', 'EOF'), []);
    assert.deepEqual(run("echo don't; git push 'x'"), ['push']);
    assert.deepEqual(run("git commit -m 'a' && git push"), ['push']);
});
