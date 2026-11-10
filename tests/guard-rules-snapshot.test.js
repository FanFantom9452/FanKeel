'use strict';

// docs/90-agent/todo/guard-15.md: while pre-answered, lib/guard.js reads the
// preanswer.rules frozen into the registry at `task.js preanswer`, never the
// profile as it reads now — so no way of rewriting a profile loosens a stop.
// Make hooks/guard.js read the live profile again and the bypass test goes red.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const registry = require('../lib/registry.js');
const { STOP_PREFIX } = require('../lib/guard.js');

const ROOT = path.join(__dirname, '..');
const GUARD = path.join(ROOT, 'hooks', 'guard.js');
const TASK = path.join(ROOT, 'scripts', 'task.js');
const MINE = 'aaaaaaaa-0000-4000-8000-000000000015';

function seed(pre) {
    const root = tmp('fankeel-guard-snapshot-');
    const cfg = tmp('fankeel-cfg-');
    const dir = path.join(root, '.fankeel', 'sessions');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, MINE + '.json'), JSON.stringify({
        task: 't', stage: 'build', active: true, started: '2026-09-19T09:30:12.345Z',
        updated: new Date().toISOString(), configDir: cfg, preanswer: pre,
    }) + '\n');
    return { root, cfg };
}

function bash(root, command) {
    const out = execFileSync(process.execPath, [GUARD], {
        input: JSON.stringify({ session_id: MINE, cwd: root, tool_name: 'Bash', tool_input: { command } }),
        encoding: 'utf8',
        windowsHide: true,
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
    }).trim();
    return out ? JSON.parse(out).hookSpecificOutput : null;
}

const writeProfile = (file, rules) => {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify({ 'preanswer.rules': rules }, null, 2) + '\n');
};

// What each bypass shape in guard-15 leaves behind once it has run: a profile
// that excuses a stop. The shape that wrote it no longer matters.
const BYPASSES = [
    { shape: 'key with quotes inside: preanswer.ru""les', where: 'project', rule: 'allow push .', command: 'git push origin main' },
    { shape: 'the parent key preanswer set whole', where: 'project', rule: 'allow merge .', command: 'git merge feature' },
    { shape: 'profile import', where: 'machine', rule: 'allow launch .', command: 'Start-Process notepad' },
    { shape: 'file name in quotes or a glob: .fankeel/prof*.json', where: 'project', rule: 'allow delete .', command: 'rm -rf build' },
    { shape: 'PowerShell or python joining the file name', where: 'machine', rule: 'allow push .', command: 'git push' },
];

test('every bypass shape: a profile rewritten mid-pre-answer excuses no stop', () => {
    for (const b of BYPASSES) {
        const { root, cfg } = seed({ answers: { build: 'Recommended' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1, rules: [] });
        const file = b.where === 'machine' ? path.join(cfg, 'fankeel', 'profile.json') : path.join(root, '.fankeel', 'profile.json');
        writeProfile(file, [b.rule]);
        const out = bash(root, b.command);
        assert.ok(out, b.shape + ': the hook let `' + b.command + '` through');
        assert.equal(out.permissionDecision, 'ask', b.shape);
        assert.ok(out.permissionDecisionReason.startsWith(STOP_PREFIX), b.shape);
    }
});

test('the rules frozen at pre-answer still excuse what they named', () => {
    const { root } = seed({ answers: { build: 'Recommended' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1, rules: ['allow push origin'] });
    assert.equal(bash(root, 'git push origin main'), null);
    assert.equal(bash(root, 'git merge feature').permissionDecision, 'ask');
});

test('an old pre-answer with no snapshot falls back to the profile', () => {
    const { root } = seed({ answers: { build: 'Recommended' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1 });
    writeProfile(path.join(root, '.fankeel', 'profile.json'), ['allow push origin']);
    assert.equal(bash(root, 'git push origin main'), null);
});

test('preanswerRules reads the snapshot, or null', () => {
    assert.deepEqual(registry.preanswerRules({ preanswer: { answers: {}, rules: ['allow push .'] } }), ['allow push .']);
    assert.equal(registry.preanswerRules({ preanswer: { answers: {} } }), null);
    assert.equal(registry.preanswerRules({}), null);
});

test('leave and setPreanswer without rules store none (hook falls back to the profile); [] stays []', () => {
    const { root } = seed(undefined);
    const sid = MINE;
    const read = () => JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'sessions', sid + '.json'), 'utf8'));
    registry.leave(root, sid, { build: 'Recommended' });
    assert.equal(registry.preanswerRules(read()), null);
    registry.leave(root, sid, { build: 'Recommended' }, []);
    assert.deepEqual(registry.preanswerRules(read()), []);
    registry.setPreanswer(root, sid, { build: 'Recommended' });
    assert.equal(registry.preanswerRules(read()), null);
    registry.setPreanswer(root, sid, { build: 'Recommended' }, []);
    assert.deepEqual(registry.preanswerRules(read()), []);
});

test('task.js preanswer and away freeze the profile rules into the entry', () => {
    for (const verb of ['preanswer', 'away']) {
        const { root, cfg } = seed(undefined);
        writeProfile(path.join(root, '.fankeel', 'profile.json'), ['allow push origin']);
        // As tests/task-preanswer.test.js does: an empty config dir, so no running session on this machine decides the id.
        execFileSync(process.execPath, [TASK, verb, ...(verb === 'preanswer' ? ['build'] : []), '--session', MINE, '--root', root, '--claude-dir', cfg],
            { encoding: 'utf8', windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'], env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) });
        const entry = JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'sessions', MINE + '.json'), 'utf8'));
        assert.equal(registry.preanswerRules(entry).length, 1, verb);
    }
});
