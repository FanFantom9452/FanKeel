'use strict';
// docs/90-agent/plans/2026-11-24-todo-patrol-5-design.md §5: the land skill's
// claude/* step removes through residue.js --remove (land-19), the worktree
// paragraph says what an `unregistered <path>` line from land.js clean means
// (land-20), and the skill stays inside its cap with nothing raised.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const SKILL = 'skills/fankeel-land/SKILL.md';
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const para = (start) => {
    const p = read(SKILL).split(/\r?\n\r?\n/).find((x) => x.startsWith(start));
    assert.ok(p, 'the ' + start + ' paragraph');
    return p.replace(/\s+/g, ' ');
};

test('the worktree paragraph says an unregistered line goes in the report and is not retried', () => {
    const t = para('**A task with its own worktree.**');
    assert.match(t, /never retried with `-D`\. `unregistered <path>` goes in the report, not retried: `residue\.js --sweep` deletes it\./);
    assert.doesNotMatch(t, /A red suite leaves both in place/);
});

test('the line the skill names is the one land.js clean prints', () => {
    assert.match(read('scripts/land.js'), /'unregistered ' \+ at\.wt\.path \+ ' \(its directory is still on disk; residue\.js --sweep deletes it once quiet\)'/);
});

test('the claude/* step runs residue.js --remove, not git worktree remove', () => {
    const t = para('**Agent branches.**');
    assert.match(t, /全部刪: `residue\.js --remove <path>` per path not `-` \(`removed`, `left` or `refused` each\), then `git branch -D <branch>`\./);
    assert.doesNotMatch(t, /git worktree remove/);
    assert.match(read('scripts/residue.js'), /'removed ' \+ name/);
});

// raised with tests/skill-size.test.js's land entry by the process-tree close
// and the cite-check --retro step (land-21, retro-3, 11-25 todo-patrol G)
test('the land skill stays within 34900 bytes', () => {
    const bytes = Buffer.byteLength(read(SKILL));
    assert.ok(bytes <= 34900, SKILL + ' is ' + bytes + ' bytes');
});
