'use strict';
// guard-21 (docs/90-agent/todo/guard-21.md 完成條件), in lib/guard.js
// recursiveSearchReason, which hooks/guard.js asks for every subagent through
// brainGitReason: a find, grep -r, rg, du, dir /s or Get-ChildItem -Recurse over
// the repository top, a drive root, a home directory or .claude/worktrees is
// refused unless it runs under timeout <n> or a Wait-Job -Timeout <n> job, and
// the refusal names timeout. guard-20's drive-root refusal still holds.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { recursiveSearchReason } = require('../lib/guard.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'guard.js');
const SID = 'aaaaaaaa-0000-4000-8000-0000000000f6';
process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-guard-time-cfg-');

function repo() {
    const root = tmp('fankeel-guard-time-');
    for (const d of ['.git', 'lib', '.claude/worktrees/agent-1/lib', '.fankeel/tmp/abcd1234']) {
        fs.mkdirSync(path.join(root, d), { recursive: true });
    }
    fs.writeFileSync(path.join(root, 'lib', 'a.js'), 'x\n');
    return root;
}

function guard(root, command, sub = true) {
    const out = execFileSync(process.execPath, [HOOK], {
        input: JSON.stringify(Object.assign({ session_id: SID, cwd: root, tool_name: 'Bash', tool_input: { command } },
            sub ? { agent_id: 'agt_06', agent_type: 'fankeel:fankeel-implementer' } : {})),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: tmp('fankeel-guard-time-cfg-') }),
    });
    return out ? JSON.parse(out).hookSpecificOutput : null;
}

const denied = (h) => Boolean(h) && h.permissionDecision === 'deny';

test('guard-21: find . -maxdepth 8 at the top and grep -r x .claude/worktrees are refused, naming timeout', () => {
    const root = repo();
    for (const c of ['find . -maxdepth 8', 'grep -r x .claude/worktrees']) {
        const h = guard(root, c);
        assert.ok(denied(h), c);
        assert.match(h.permissionDecisionReason, /^fankeel: .*\btimeout\b/, c);
    }
});

test('guard-21: the same commands wrapped in timeout run', () => {
    const root = repo();
    for (const c of ['timeout 60 find . -maxdepth 8', 'timeout 60 grep -r x .claude/worktrees']) {
        assert.equal(guard(root, c), null, c);
    }
    for (const c of [
        'timeout -k 5 2m find / -name x',
        'timeout --signal=KILL 90 rg foo .',
        'cd lib && timeout 30 du -sh ..',
        'timeout 60 sudo find ~ -name x',
        'timeout 60 find . -name x | head -5',
    ]) {
        assert.equal(recursiveSearchReason(c, root), null, c);
    }
});

test('guard-21: the other whole-tree walks are refused untimed', () => {
    const root = repo();
    for (const c of [
        'rg foo .',
        'rg foo',
        'find . -name "*.js"',
        'find / -maxdepth 6 -name x',
        'find .claude -maxdepth 5 -name x',
        'find .. -maxdepth 4',
        'du -sh .',
        'du -sh ~',
        'dir /s C:\\',
        'Get-ChildItem -Recurse C:\\',
        'gci -Path . -Recurse -Filter *.md',
        'timeout 0 find . -maxdepth 8',
        'find . -maxdepth 8 | timeout 5 head',
    ]) {
        assert.match(recursiveSearchReason(c, root) || '', /^fankeel: .*\btimeout\b/, c);
    }
});

test('guard-21: narrow or shallow walks run untimed', () => {
    const root = repo();
    for (const c of [
        'find lib -name "*.js"',
        'find / -maxdepth 2 -name x',
        'find . -maxdepth 3 -name x',
        'rg foo lib',
        'rg foo .claude/worktrees/agent-1',
        'du -sh lib',
        'Get-ChildItem -Recurse lib',
        'Get-ChildItem -Recurse -Depth 2 C:\\',
        'ls -r .',
        'grep foo lib/a.js',
    ]) {
        assert.equal(recursiveSearchReason(c, root), null, c);
    }
});

test('guard-21: a PowerShell job held to Wait-Job -Timeout runs; one without it is refused', () => {
    const root = repo();
    assert.equal(recursiveSearchReason('Start-Job { Get-ChildItem -Recurse C:\\ } | Wait-Job -Timeout 60', root), null);
    assert.match(recursiveSearchReason('Start-Job { Get-ChildItem -Recurse C:\\ } | Wait-Job', root) || '', /\btimeout\b/i);
});

test('guard-21: a timeout lifts the walk rules, not the pattern-span rule', () => {
    const root = repo();
    assert.match(recursiveSearchReason("timeout 60 grep -o 'x.\\{0,2600\\}' lib/a.js", root) || '', /cut -c1-/);
});

test('guard-20: find / with no -maxdepth is still refused with its own reason, now naming timeout too', () => {
    const root = repo();
    for (const c of ['find / -name x', "find / -path '*a*' -name b", 'find /c -name x']) {
        const why = recursiveSearchReason(c, root);
        assert.match(why || '', /guard-20.*Glob tool.*\btimeout\b/, c);
    }
    assert.equal(recursiveSearchReason('find / -maxdepth 2 -name x', root), null);
});

test('the main thread is not touched', () => {
    const root = repo();
    assert.equal(guard(root, 'find . -maxdepth 8', false), null);
    assert.equal(guard(root, 'grep -r x .claude/worktrees', false), null);
});
