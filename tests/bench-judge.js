'use strict';
// Shared by tests/bench-role-<role>.test.js (test-19: one bench per file).
// judge runs a role's shared judge once and returns its exit status and the
// last line it printed; repo makes a one-commit git repo, tagged bench-start
// when asked.
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const ROLES = path.join(ROOT, 'bench', 'roles');

function judge(cmd, args, opts) {
    const r = spawnSync(cmd, args, { encoding: 'utf8', ...opts });
    return { status: r.status, last: String(r.stdout || '').trim().split(/\r?\n/).pop() };
}

function repo(dir, tag) {
    const steps = [['init', '-q'], ['config', 'core.autocrlf', 'false'], ['config', 'user.name', 'b'], ['config', 'user.email', 'b@l'], ['add', '-A'], ['commit', '-q', '-m', 'start']];
    for (const a of tag ? [...steps, ['tag', 'bench-start']] : steps) spawnSync('git', a, { cwd: dir });
}

// test-19: one shard of a role's item selftests. Registers the item whose
// index i has i % parts === part - 1, so a role's shards 1..parts together
// run every item once — the loop each tests/bench-role-<role>.test.js held.
function roleShard(role, part, parts) {
    const test = require('node:test');
    const assert = require('node:assert/strict');
    const bench = require('../lib/bench.js');
    const tmp = require('./tmp.js');
    const dir = path.join(ROLES, role);
    bench.roleItems(dir).forEach((item, i) => {
        if (i % parts !== part - 1) return;
        test('roles/' + role + '/' + item.id + ': every control judged right, each fail control on its own class', () => {
            assert.deepEqual(bench.selftestRole(dir, { ...tmp.selfOpts(bench.posix(ROOT)), only: [item.id] }), []);
        });
    });
}

module.exports = { ROOT, ROLES, judge, repo, roleShard };
