'use strict';

// docs/90-agent/judgements/2026-11-18-search-scope.md pick (1) and (2), in
// lib/guard.js recursiveSearchReason, which hooks/guard.js asks for every
// subagent through brainGitReason: a recursive grep, egrep or fgrep from the
// repository's top or above it (with --include too), a grep, rg or find walk
// of the repository's .claude, any .claude/worktrees or .fankeel/tmp, and a
// grep pattern whose interval bound is over 1000, after a pipe as well, are
// refused. The main thread is not touched.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { recursiveSearchReason } = require('../lib/guard.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'guard.js');
const SID = 'aaaaaaaa-0000-4000-8000-0000000000f5';

function repo() {
    const root = tmp('fankeel-guard-scope-');
    for (const d of ['.git', 'lib', '.claude/worktrees/agent-1/lib', '.fankeel/tmp/abcd1234']) {
        fs.mkdirSync(path.join(root, d), { recursive: true });
    }
    fs.writeFileSync(path.join(root, 'lib', 'a.js'), 'x\n');
    return root;
}

function guard(root, command, sub = true) {
    const out = execFileSync(process.execPath, [HOOK], {
        input: JSON.stringify(Object.assign({ session_id: SID, cwd: root, tool_name: 'Bash', tool_input: { command } },
            sub ? { agent_id: 'agt_05', agent_type: 'fankeel:fankeel-implementer' } : {})),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: tmp('fankeel-guard-scope-cfg-') }),
    });
    return out ? JSON.parse(out).hookSpecificOutput : null;
}

const denied = (h) => Boolean(h) && h.permissionDecision === 'deny';

test('pick 1: a recursive grep from the repository top or above is refused, --include or not', () => {
    const root = repo();
    for (const c of [
        'grep -rn foo .',
        'grep -rn --include=*.js foo .',
        'egrep -R foo',
        'grep -r foo ' + root,
        'grep -r foo ' + path.dirname(root),
        'cd lib && grep -r foo ..',
        'git log | grep -rl foo .',
    ]) {
        const h = guard(root, c);
        assert.ok(denied(h), c);
        assert.match(h.permissionDecisionReason, /^fankeel: .*Grep tool/, c);
    }
});

test('pick 1: a subdirectory, a file, git grep, a piped grep, and a timed rg or find from the top all run', () => {
    const root = repo();
    for (const c of [
        'grep -rn foo lib',
        'grep -rn foo lib/ .claude/worktrees/agent-1/lib',
        'cd lib && grep -rn foo .',
        'grep foo lib/a.js',
        'git grep -n foo',
        'git log | grep -i fix',
        'timeout 60 rg foo .',
        'timeout 60 find . -name "*.js"',
        'echo "grep -rn foo ."',
    ]) {
        assert.equal(guard(root, c), null, c);
    }
});

test('pick 1: a walk of .claude, .claude/worktrees or .fankeel/tmp is refused; one worktree inside runs', () => {
    const root = repo();
    for (const c of [
        'grep -r foo .claude/worktrees',
        'rg foo .claude',
        'find .claude/worktrees -name "*.md"',
        'find .fankeel/tmp -name x',
        'grep -rn foo .fankeel/tmp/abcd1234',
        'cd .claude && rg foo worktrees',
    ]) {
        const h = guard(root, c);
        assert.ok(denied(h), c);
        assert.match(h.permissionDecisionReason, /\.claude\/worktrees|\.fankeel\/tmp/, c);
    }
    assert.equal(guard(root, 'rg foo .claude/worktrees/agent-1'), null);
    assert.equal(guard(root, 'grep -rn foo .claude/worktrees/agent-1/lib'), null);
});

test('pick 2: a grep pattern whose interval bound is over 1000 is refused, after a pipe too', () => {
    const root = repo();
    for (const c of [
        "grep -o 'class=\"mk-focus-main\".\\{0,2600\\}'",
        'cat lib/a.js | grep -oE "x.{0,5000}"',
        'grep -e "a\\{2000\\}" lib/a.js',
        "rg -o 'x.{0,1001}' lib",
    ]) {
        const h = guard(root, c);
        assert.ok(denied(h), c);
        assert.match(h.permissionDecisionReason, /cut -c1-/, c);
    }
    for (const c of [
        "grep -o 'x.\\{0,1000\\}' lib/a.js",
        'cat lib/a.js | grep -o "x.*" | cut -c1-2600',
        'grep -E "a{2,5}" lib/a.js',
    ]) {
        assert.equal(guard(root, c), null, c);
    }
});

test('the main thread is not touched by either rule', () => {
    const root = repo();
    assert.equal(guard(root, 'grep -rn foo .', false), null);
    assert.equal(guard(root, "grep -o 'x.\\{0,2600\\}'", false), null);
    assert.equal(guard(root, 'grep -r foo .claude/worktrees', false), null);
});

// guard-20 (docs/90-agent/todo/guard-20.md 完成條件): -name and -path filter
// what find prints, not where it walks. `find / -path *agent-…* -name x` ran
// 2 h 40 min as an orphan on 2026-11-25. Only -maxdepth bounds the walk.
test('guard-20: find from /, a drive root, ~ or above the repository with no -maxdepth is refused', () => {
    const root = repo();
    process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-guard-scope-cfg-');
    for (const c of [
        'find / -name x',
        "find / -path '*a*' -name b",
        'find /c -name x',
        "find /c -path '*y*'",
        'find /f/ -name ledger.js -path "*fankeel*"',
        'find ~ -name x',
        'find C:/ -name x',
        'find / -name render.js -path "*scripts*" -not -path "*/node_modules/*"',
        'cd / && find . -name x',
        'find .. -name x',
        'find "/" -name x',
        'find -O3 / -name x',
        'find /c/ -name x',
        'find C:\\ -name x',
        'find "$HOME" -name x',
        '/usr/bin/find / -name x',
        'command find / -name x',
        'find -L / -name x',
        'find -H / -name x',
        'find -P -L / -name x',
    ]) {
        const why = recursiveSearchReason(c, root);
        assert.ok(why, c);
        assert.match(why, /^fankeel: this find starts at .*-maxdepth.*Glob tool.*git ls-files/, c);
    }
    const h = guard(root, 'find / -name x');
    assert.ok(denied(h));
    assert.match(h.permissionDecisionReason, /guard-20/);
});

test('guard-20: find one directory down, a subdirectory, and a root held to -maxdepth all run', () => {
    const root = repo();
    process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-guard-scope-cfg-');
    for (const c of [
        'find lib -name x',
        "find lib -name '*.js'",
        'find station-ui/src -name "*.tsx"',
        'find / -maxdepth 2 -name x',
        'find / -name x -maxdepth 2',
        'find -L / -maxdepth 2 -name x',
        'find /c -maxdepth 1 -name x',
        'cd lib && find . -name "*.js"',
    ]) {
        assert.equal(recursiveSearchReason(c, root), null, c);
    }
    assert.equal(guard(root, 'find / -name x', false), null, 'the main thread is not touched');
});
