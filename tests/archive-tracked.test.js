'use strict';
// archive-1: an untracked plan is told "git add or commit it first" on one line, not a git mv stack.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { main } = require('../scripts/archive.js');

const DOCS_JSON = JSON.stringify({ buckets: [
    { path: 'docs/plans', role: 'plan' },
    { path: 'docs/archive', role: 'archive' },
] });
const PAGE = '---\nstatus: design-intent\n---\n\n# X\n';

function repo() {
    const root = tmp('fankeel-archive-tracked-');
    const git = (...a) => execFileSync('git', a, { cwd: root, stdio: 'ignore' });
    git('init', '-q');
    git('config', 'user.email', 'test@example.invalid');
    git('config', 'user.name', 'Test');
    for (const [rel, body] of [['.fankeel/docs.json', DOCS_JSON], ['docs/plans/2026-11-06-tracked.md', PAGE], ['docs/archive/.keep', '']]) {
        fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
        fs.writeFileSync(path.join(root, rel), body);
    }
    git('add', '-A');
    git('commit', '-qm', 'base');
    fs.writeFileSync(path.join(root, 'docs/plans/2026-11-06-new.md'), PAGE);
    return root;
}

test('an untracked plan is refused on one line, exit 1, and nothing moves @slow', () => {
    const root = repo();
    const r = main(['--root', root, 'docs/plans/2026-11-06-tracked.md', 'docs/plans/2026-11-06-new.md']);
    assert.equal(r.code, 1);
    assert.equal(r.text, 'fankeel archive: docs/plans/2026-11-06-new.md is not tracked by git — git add or commit this plan first');
    assert.ok(fs.existsSync(path.join(root, 'docs/plans/2026-11-06-tracked.md')), 'the tracked page moved before the batch was refused');
    assert.ok(fs.existsSync(path.join(root, 'docs/plans/2026-11-06-new.md')));
});

test('a plan that was only git added counts as tracked @slow', () => {
    const root = repo();
    execFileSync('git', ['add', 'docs/plans/2026-11-06-new.md'], { cwd: root });
    const r = main(['--root', root, 'docs/plans/2026-11-06-new.md']);
    assert.equal(r.code, 0, r.text);
    assert.ok(fs.existsSync(path.join(root, 'docs/archive/2026-11-06-new.md')));
});

test('a root that is not a git repo is not told "git add" @slow', () => {
    const root = tmp('fankeel-archive-norepo-');
    for (const [rel, body] of [['.fankeel/docs.json', DOCS_JSON], ['docs/plans/2026-11-06-new.md', PAGE], ['docs/archive/.keep', '']]) {
        fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
        fs.writeFileSync(path.join(root, rel), body);
    }
    const r = main(['--root', root, 'docs/plans/2026-11-06-new.md']);
    assert.equal(r.code, 1);
    assert.doesNotMatch(r.text, /git add/);
    assert.match(r.text, /could not tell whether it is tracked/);
});
