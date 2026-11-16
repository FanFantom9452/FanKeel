'use strict';

// docs/03-decisions/2026-11-03-preanswered-gate.md: while this task's gates
// are pre-answered, push, deletion, land's merge and launching a program
// stop at a permission prompt, or after the handover or `task.js away` are
// denied and queued. Without a pre-answer nothing changes.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { preanswerStop } = require('../lib/guard.js');
const registry = require('../lib/registry.js');

const ROOT = path.join(__dirname, '..');
const GUARD = path.join(ROOT, 'hooks', 'guard.js');
const MINE = 'aaaaaaaa-0000-4000-8000-000000000001';
const PRE = { preanswer: { answers: { verify: 'Land' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1 } };

function seed(over) {
    const root = tmp('fankeel-guard-preanswer-');
    const dir = path.join(root, '.fankeel', 'sessions');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, MINE + '.json'), JSON.stringify(Object.assign({
        task: 't', stage: 'build', active: true, started: '2026-09-19T09:30:12.345Z',
        updated: new Date().toISOString(), configDir: tmp('fankeel-cfg-'),
    }, over)) + '\n');
    return root;
}

function shell(root, command) {
    const out = execFileSync(process.execPath, [GUARD], {
        input: JSON.stringify({ session_id: MINE, cwd: root, tool_name: 'Bash', tool_input: { command } }),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
    }).trim();
    return out ? JSON.parse(out) : {};
}

test('with a pre-answer, git push asks', () => {
    const out = shell(seed(PRE), 'git push origin main').hookSpecificOutput;
    assert.equal(out.permissionDecision, 'ask');
    assert.match(out.permissionDecisionReason, /pre-answered/);
    assert.match(out.permissionDecisionReason, /push/);
});

test('without a pre-answer, git push is left to the user\'s own rules', () => {
    assert.equal(shell(seed({}), 'git push origin main').hookSpecificOutput, undefined);
});

test('each of the four kinds is caught, and ordinary work is not', () => {
    const kind = (command) => {
        const why = preanswerStop(PRE, command);
        return why ? /`(\w+)`/.exec(why)[1] : null;
    };
    assert.equal(kind('git push origin main'), 'push');
    assert.equal(kind('git branch -D fk/abc12345'), 'delete');
    assert.equal(kind('git reset --hard HEAD~1'), 'delete');
    assert.equal(kind('rm docs/old.md'), 'delete');
    assert.equal(kind('Remove-Item lib/x.js'), 'delete');
    assert.equal(kind('node scripts/land.js merge --session x'), 'merge');
    assert.equal(kind('git merge fk/abc12345'), 'merge');
    assert.equal(kind('powershell -Command "New-Object -ComObject Word.Application"'), 'launch');
    assert.equal(kind('Start-Process notepad'), 'launch');
    assert.equal(kind('cmd /c start report.html'), 'launch');
    assert.equal(kind('bash -c "rm -rf x"'), 'delete');
    assert.equal(kind('powershell -Command "Remove-Item -Recurse x"'), 'delete');
    assert.equal(kind('cmd /c "del f"'), 'delete');
    assert.equal(kind('powershell -ExecutionPolicy Bypass -Command "Remove-Item x"'), 'delete');
    assert.equal(kind('bash --login -c "rm x"'), 'delete');
    assert.equal(kind('bash --noprofile -c "rm x"'), 'delete');
    assert.equal(kind('cmd.exe /d /s /c "del f"'), 'delete');
    assert.equal(kind('bash script.sh'), null);
    assert.equal(kind('ssh host'), null);
    assert.equal(kind('bash -c "echo hi"'), null);
    assert.equal(kind('npm test'), null);
    assert.equal(kind('node --test tests/guard-preanswer.test.js'), null);
    assert.equal(kind('git commit -m "rm the old flag"'), null);
    assert.equal(kind('git status'), null);
});

test('no pre-answer, or an empty command, says nothing', () => {
    assert.equal(preanswerStop({}, 'git push'), null);
    assert.equal(preanswerStop(PRE, ''), null);
});

test('at a controlled stage a shell write is denied, not asked, even when it is also a delete', () => {
    const root = seed(PRE);
    fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': 'survey,build,verify' }));
    const out = shell(root, 'rm docs/x.md').hookSpecificOutput;
    assert.equal(out.permissionDecision, 'deny');
    assert.match(out.permissionDecisionReason, /controlled stage/);
});

test('a sensitive-scan verdict on a commit beats the pre-answer ask, chained with git push too', () => {
    const root = seed(PRE);
    const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8' });
    git('init', '-q');
    fs.writeFileSync(path.join(root, '.fankeel', '.gitignore'), 'sessions/\nsensitive.txt\nprofile.json\n');
    fs.writeFileSync(path.join(root, '.fankeel', 'sensitive.txt'), 'ACME\n');
    fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'sensitive.mode': 'block' }));
    fs.writeFileSync(path.join(root, 'plan.md'), 'ship it to acme\n');
    git('add', 'plan.md');
    const out = shell(root, 'git commit -m plan && git push origin main').hookSpecificOutput;
    assert.equal(out.permissionDecision, 'deny');
    assert.doesNotMatch(out.permissionDecisionReason, /pre-answered/);
    assert.match(out.permissionDecisionReason, /plan\.md:1/);
    assert.equal(JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'sessions', MINE + '.json'), 'utf8')).stopped, undefined);
    assert.equal(shell(root, 'git push origin main').hookSpecificOutput.permissionDecision, 'ask');
});

test('a warn-mode sensitive verdict keeps its warning and does not swallow the pre-answer ask', () => {
    const root = seed(PRE);
    const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8' });
    git('init', '-q');
    fs.writeFileSync(path.join(root, '.fankeel', '.gitignore'), 'sessions/\nsensitive.txt\nprofile.json\n');
    fs.writeFileSync(path.join(root, '.fankeel', 'sensitive.txt'), 'ACME\n');
    fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'sensitive.mode': 'warn' }));
    fs.writeFileSync(path.join(root, 'plan.md'), 'ship it to acme\n');
    git('add', 'plan.md');
    const out = shell(root, 'git commit -m plan && git push origin main').hookSpecificOutput;
    assert.equal(out.permissionDecision, 'ask');
    assert.match(out.permissionDecisionReason, /pre-answered/);
    assert.match(out.additionalContext, /plan\.md:1/);
    assert.equal(registry.stoppedOf(JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'sessions', MINE + '.json'), 'utf8'))).slice(-1)[0].kind, 'push');
});

test('a hard stop records what the task waits for on the entry', () => {
    const root = seed(PRE);
    const out = shell(root, 'git push origin main').hookSpecificOutput;
    assert.equal(out.permissionDecision, 'ask');
    const data = JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'sessions', MINE + '.json'), 'utf8'));
    const last = registry.stoppedOf(data).slice(-1)[0];
    assert.equal(last.kind, 'push');
    assert.equal(last.command, 'git push origin main');
    assert.ok(Number.isFinite(last.at));
});

test('the ask opens with STOP_PREFIX, and nothing is recorded without a pre-answer', () => {
    const { STOP_PREFIX, preanswerHit } = require('../lib/guard.js');
    assert.equal(STOP_PREFIX, "fankeel: this task's gates are pre-answered");
    assert.ok(preanswerStop(PRE, 'git push').startsWith(STOP_PREFIX));
    assert.equal(preanswerHit(PRE, 'git push'), 'push');
    assert.equal(preanswerHit(PRE, 'git status'), null);
    const root = seed({});
    shell(root, 'git push origin main');
    const data = JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'sessions', MINE + '.json'), 'utf8'));
    assert.equal(data.stopped, undefined);
});

// docs/99-archive/2026-11-16-away-stuck-design.md §3: after the handover the
// deletions the user approved (preanswer.deletes) run; any other one stays queued.
const HANDED = '2026-11-16T00:00:00.000Z';
function handed(deletes) {
    return { handoverAt: HANDED, preanswer: Object.assign({}, PRE.preanswer, { deletes }) };
}

test('after the handover a listed deletion runs and an unlisted one stays queued', () => {
    const { preanswerHit } = require('../lib/guard.js');
    const data = handed(['src/old.js']);
    assert.equal(preanswerHit(data, 'rm src/old.js'), null);
    assert.equal(preanswerHit(data, 'rm -f ./src/old.js'), null);
    assert.equal(preanswerHit(data, 'git rm src/old.js'), null);
    assert.equal(preanswerHit(data, 'Remove-Item -Force src/old.js'), null);
    assert.equal(preanswerHit(data, 'rm src/other.js'), 'delete');
    assert.equal(preanswerHit(data, 'rm -rf src'), 'delete');
    assert.equal(preanswerHit(data, 'rm src/*.js'), 'delete');
    assert.equal(preanswerHit(data, 'rm src/old.js.bak'), 'delete');
    assert.equal(preanswerHit(data, 'rm src/old.js src/other.js'), 'delete');
    assert.equal(preanswerHit(data, 'rm src/old.js && rm src/other.js'), 'delete');
    assert.equal(preanswerHit(data, 'RM src/old.js'), null);
    assert.equal(preanswerHit(data, 'rm src/OLD.js'), 'delete');
    assert.equal(preanswerHit(data, 'cd x && rm src/old.js'), 'delete');
    assert.equal(preanswerHit(data, 'pushd x; rm src/old.js'), 'delete');
    assert.equal(preanswerHit(data, 'rm src/old.js && git push origin main'), 'push');
});

test('a listed directory covers itself and nothing under it', () => {
    const { preanswerHit } = require('../lib/guard.js');
    const data = handed(['src']);
    assert.equal(preanswerHit(data, 'rm -rf src'), null);
    assert.equal(preanswerHit(data, 'rm src/old.js'), 'delete');
});

test('the list is read only while handed over, and a bad entry excuses nothing', () => {
    const { preanswerHit } = require('../lib/guard.js');
    const bare = { preanswer: Object.assign({}, PRE.preanswer, { deletes: ['src/old.js'] }) };
    assert.equal(preanswerHit(bare, 'rm src/old.js'), 'delete');
    assert.equal(preanswerHit({ handoverAt: HANDED, preanswer: PRE.preanswer }, 'rm src/old.js'), 'delete');
    assert.equal(preanswerHit(handed('src/old.js'), 'rm src/old.js'), 'delete');
    const bad = handed(['src/*.js', '../x.js', '/etc/x', '.', './', '/', '', 7, '.fankeel/sessions/' + MINE + '.json', '.git/index.lock']);
    assert.equal(preanswerHit(bad, 'rm src/*.js'), 'delete');
    assert.equal(preanswerHit(bad, 'rm ../x.js'), 'delete');
    assert.equal(preanswerHit(bad, 'rm /etc/x'), 'delete');
    assert.equal(preanswerHit(bad, 'rm etc/x'), 'delete');
    assert.equal(preanswerHit(bad, 'rm -rf .'), 'delete');
    assert.equal(preanswerHit(bad, 'rm -rf ./'), 'delete');
    assert.equal(preanswerHit(bad, 'rm -rf /'), 'delete');
    assert.equal(preanswerHit(bad, 'rm .fankeel/sessions/' + MINE + '.json'), 'delete');
    assert.equal(preanswerHit(bad, 'rm .git/index.lock'), 'delete');
});

test('a stop rule for delete still beats the list', () => {
    const { preanswerHit } = require('../lib/guard.js');
    assert.equal(preanswerHit(handed(['src/old.js']), 'rm src/old.js', undefined, ['stop delete old\\.js']), 'delete');
});

test('preanswer.deletes sits in the session record the rules stop protects', () => {
    const { preanswerFileStop, HANDOVER_PREFIX } = require('../lib/guard.js');
    const why = preanswerFileStop(handed(['src/old.js']), path.join('.fankeel', 'sessions', MINE + '.json'));
    assert.ok(why && why.startsWith(HANDOVER_PREFIX), why);
    assert.match(why, /`rules`/);
});

test('through the hook, a listed deletion is not queued and an unlisted one is', () => {
    const root = seed(handed(['src/old.js']));
    const listed = shell(root, 'rm src/old.js').hookSpecificOutput || {};
    assert.notEqual(listed.permissionDecision, 'deny');
    const record = () => JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'sessions', MINE + '.json'), 'utf8'));
    assert.equal(registry.stoppedOf(record()).length, 0);
    const other = shell(root, 'rm src/other.js').hookSpecificOutput;
    assert.equal(other.permissionDecision, 'deny');
    assert.equal(registry.stoppedOf(record()).slice(-1)[0].kind, 'delete');
});

test('a backslash-escaped cd or a PowerShell location change keeps a listed deletion queued', () => {
    const { preanswerHit } = require('../lib/guard.js');
    const data = handed(['src/old.js']);
    assert.equal(preanswerHit(data, '\\cd x && rm src/old.js'), 'delete');
    assert.equal(preanswerHit(data, 'Push-Location x; Remove-Item src/old.js'), 'delete');
    assert.equal(preanswerHit(data, 'Pop-Location; rm src/old.js'), 'delete');
});

// docs/99-archive/2026-11-16-away-stuck-index.md 共用介面, `stopReason` 的 stuck 出口:
// the queued reasons end with the one way out; the ask a present user sees does not.
const STUCK_SENTENCE = 'If every remaining step needs this one, run `node <plugin>/scripts/task.js stuck "<this step>" '
    + '--run "<the command>" --session <id>` and end the turn.';

test('the away and handover reasons end with the stuck exit, and the ask does not', () => {
    const { QUEUE_PREFIX, HANDOVER_PREFIX, STOP_PREFIX, preanswerFileStop } = require('../lib/guard.js');
    const away = preanswerStop({ preanswer: PRE.preanswer, leavingAt: 1 }, 'git push origin main');
    assert.ok(away.startsWith(QUEUE_PREFIX), away);
    assert.ok(away.endsWith('in your handoff. ' + STUCK_SENTENCE), away);
    const after = preanswerStop({ preanswer: PRE.preanswer, handoverAt: '2026-11-16T00:00:00.000Z' }, 'git push origin main');
    assert.ok(after.startsWith(HANDOVER_PREFIX), after);
    assert.ok(after.endsWith('in your handoff. ' + STUCK_SENTENCE), after);
    const file = preanswerFileStop({ preanswer: PRE.preanswer, handoverAt: '2026-11-16T00:00:00.000Z' }, '.fankeel/profile.json');
    assert.ok(file.endsWith(STUCK_SENTENCE), file);
    const ask = preanswerStop(PRE, 'git push origin main');
    assert.ok(ask.startsWith(STOP_PREFIX), ask);
    assert.ok(!ask.includes('task.js stuck'), ask);
});

test('the hook\'s queued deny carries the stuck exit', () => {
    const root = seed({ handoverAt: '2026-11-16T00:00:00.000Z', preanswer: PRE.preanswer });
    const out = shell(root, 'git push origin main').hookSpecificOutput;
    assert.equal(out.permissionDecision, 'deny');
    assert.ok(out.permissionDecisionReason.includes(STUCK_SENTENCE), out.permissionDecisionReason);
});

// docs/90-agent/judgements/2026-11-16-handover-profile-priority.md §2, §5 1, §6 and
// 2026-11-16-handover-cleanup-lookback.md §3 改動 1, §4: after the handover, the profile's
// land.integration `merge` lets land's own merge and this session's own land.js clean
// through at land; every other merge and deletion stays queued.
const { landAllows, preanswerHit } = require('../lib/guard.js');
const OTHER = 'bbbbbbbb-0000-4000-8000-000000000002';
const LAND = {
    stage: 'land', handoverAt: HANDED, preanswer: PRE.preanswer,
    worktree: { path: '.fankeel/worktrees/aaaaaaaa', branch: 'fk/aaaaaaaa' },
    land: { integration: 'merge', at: 1 },
};
const MERGE = { values: { 'land.integration': 'merge', 'land.push': false }, sessionId: MINE };
const at = (over) => Object.assign({}, LAND, over);
const OWN_CLEAN = 'node /p/scripts/land.js clean --session ' + MINE;
const LAND_MERGE_CMD = 'node /p/scripts/land.js merge --session ' + MINE;

test('landAllows answers merge and delete only at land under land.integration merge', () => {
    assert.equal(landAllows('merge', LAND, MERGE).length, 2);
    assert.equal(landAllows('delete', LAND, MERGE).length, 1);
    assert.ok(landAllows('delete', LAND, MERGE)[0].test(OWN_CLEAN));
    assert.deepEqual(landAllows('push', LAND, MERGE), []);
    assert.deepEqual(landAllows('launch', LAND, MERGE), []);
    assert.deepEqual(landAllows('merge', LAND, undefined), []);
    assert.deepEqual(landAllows('merge', LAND, { values: null, sessionId: MINE }), []);
    for (const v of ['pr', 'keep', undefined]) {
        assert.deepEqual(landAllows('merge', LAND, { values: { 'land.integration': v }, sessionId: MINE }), [], String(v));
        assert.deepEqual(landAllows('delete', LAND, { values: { 'land.integration': v }, sessionId: MINE }), [], String(v));
    }
    assert.deepEqual(landAllows('merge', at({ stage: 'build' }), MERGE), []);
    assert.deepEqual(landAllows('delete', LAND, { values: MERGE.values, sessionId: null }), []);
    assert.deepEqual(landAllows('delete', at({ handoverAt: undefined }), MERGE), []);
    assert.deepEqual(landAllows('delete', at({ land: undefined }), MERGE), []);
    assert.deepEqual(landAllows('delete', at({ worktree: undefined }), MERGE), []);
});

test('after the handover at land, land.integration merge lets land.js merge and git merge main through', () => {
    for (const c of [LAND_MERGE_CMD, 'node F:/ymlab/fankeel-dist/scripts/land.js merge --session x',
        'git merge main --no-edit', 'git merge --no-edit main', 'git merge master',
        'git -C .fankeel/worktrees/aaaaaaaa merge main --no-edit']) {
        assert.equal(preanswerHit(LAND, c, undefined, null, MERGE), null, c);
    }
});

test('the merge stays queued off land, without merge in the profile, and for any other merge', () => {
    for (const v of ['pr', 'keep', undefined]) {
        const extra = { values: { 'land.integration': v }, sessionId: MINE };
        assert.equal(preanswerHit(LAND, LAND_MERGE_CMD, undefined, null, extra), 'merge', String(v));
        assert.equal(preanswerHit(LAND, 'git merge main --no-edit', undefined, null, extra), 'merge', String(v));
    }
    assert.equal(preanswerHit(at({ stage: 'build' }), LAND_MERGE_CMD, undefined, null, MERGE), 'merge');
    assert.equal(preanswerHit(LAND, LAND_MERGE_CMD), 'merge');
    for (const c of ['git merge fk/abc12345', 'gh pr merge 12', 'git merge main fk/abc12345', 'git merge -m "x" main',
        'node /p/scripts/land.js merge --session x && git merge other']) {
        assert.equal(preanswerHit(LAND, c, undefined, null, MERGE), 'merge', c);
    }
    assert.equal(preanswerHit(LAND, LAND_MERGE_CMD + ' && git push origin main', undefined, null, MERGE), 'push');
    for (const p of [false, true]) {
        const extra = { values: { 'land.integration': 'merge', 'land.push': p }, sessionId: MINE };
        assert.equal(preanswerHit(LAND, 'git push origin main', undefined, null, extra), 'push', String(p));
    }
    assert.equal(preanswerHit(LAND, LAND_MERGE_CMD, undefined, ['stop merge land\\.js'], MERGE), 'merge');
});

test('after the handover at land, this session\'s own land.js clean runs and no other deletion does', () => {
    assert.equal(preanswerHit(LAND, OWN_CLEAN, undefined, null, MERGE), null);
    assert.equal(preanswerHit(LAND, 'node F:/ymlab/fankeel-dist/scripts/land.js clean --session ' + MINE + '  ', undefined, null, MERGE), null);
    assert.equal(preanswerHit(at({ handoverAt: undefined, leavingAt: 1 }), OWN_CLEAN, undefined, null, MERGE), null);
    const still = [
        [LAND, 'node /p/scripts/land.js clean --session ' + OTHER, MERGE],
        [LAND, 'node /p/scripts/land.js clean --session ' + MINE.slice(0, 8), MERGE],
        [LAND, OWN_CLEAN, { values: { 'land.integration': 'pr' }, sessionId: MINE }],
        [LAND, OWN_CLEAN, { values: { 'land.integration': 'keep' }, sessionId: MINE }],
        [LAND, OWN_CLEAN, { values: {}, sessionId: MINE }],
        [LAND, OWN_CLEAN, undefined],
        [at({ land: undefined }), OWN_CLEAN, MERGE],
        [at({ land: { integration: 'pr', at: 1 } }), OWN_CLEAN, MERGE],
        [at({ worktree: undefined }), OWN_CLEAN, MERGE],
        [at({ handoverAt: undefined }), OWN_CLEAN, MERGE],
        [at({ stage: 'verify' }), OWN_CLEAN, MERGE],
        [LAND, OWN_CLEAN + ' --root F:/x', MERGE],
        [LAND, OWN_CLEAN + ' && rm -rf x', MERGE],
        [LAND, 'git branch -d fk/aaaaaaaa', MERGE],
        [LAND, 'git worktree remove --force .fankeel/worktrees/aaaaaaaa', MERGE],
    ];
    for (const [data, c, extra] of still) {
        assert.equal(preanswerHit(data, c, undefined, null, extra), 'delete', c + ' ' + JSON.stringify(extra && extra.values) + ' ' + data.stage);
    }
    assert.equal(preanswerHit(LAND, OWN_CLEAN, undefined, ['stop delete land\\.js'], MERGE), 'delete');
    const listed = Object.assign({}, LAND, { preanswer: Object.assign({}, PRE.preanswer, { deletes: ['src/old.js'] }) });
    assert.equal(preanswerHit(listed, 'rm src/old.js', undefined, null, MERGE), null);
    assert.equal(preanswerHit(listed, 'rm src/other.js', undefined, null, MERGE), 'delete');
});

function landRoot(profile) {
    const root = seed(LAND);
    if (profile) fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify(profile));
    return root;
}
const landRecord = (root) => JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'sessions', MINE + '.json'), 'utf8'));

test('through the hook, the profile lets land\'s merge and the own clean through after the handover', () => {
    const root = landRoot({ 'land.integration': 'merge', 'land.push': false });
    for (const c of [LAND_MERGE_CMD, 'git merge main --no-edit', OWN_CLEAN]) {
        const out = shell(root, c).hookSpecificOutput || {};
        assert.notEqual(out.permissionDecision, 'deny', c);
        assert.notEqual(out.permissionDecision, 'ask', c);
    }
    assert.equal(registry.stoppedOf(landRecord(root)).length, 0);
    assert.equal(shell(root, 'git push origin main').hookSpecificOutput.permissionDecision, 'deny');
    assert.equal(shell(root, 'git merge fk/abc12345').hookSpecificOutput.permissionDecision, 'deny');
    assert.equal(shell(root, 'node /p/scripts/land.js clean --session ' + OTHER).hookSpecificOutput.permissionDecision, 'deny');
    assert.equal(registry.stoppedOf(landRecord(root)).length, 3);
});

test('through the hook, with land.integration pr, keep or unset the merge and the clean stay queued', () => {
    for (const profile of [{ 'land.integration': 'pr' }, { 'land.integration': 'keep' }, null]) {
        const root = landRoot(profile);
        for (const c of [LAND_MERGE_CMD, 'git merge main --no-edit', OWN_CLEAN]) {
            assert.equal(shell(root, c).hookSpecificOutput.permissionDecision, 'deny', c + ' ' + JSON.stringify(profile));
        }
        assert.equal(registry.stoppedOf(landRecord(root)).slice(-1)[0].queued, true);
    }
});

test('a task with no pre-answer is left to the user\'s own rules whatever the profile says', () => {
    const root = seed({ stage: 'land', worktree: LAND.worktree, land: LAND.land });
    fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'land.integration': 'merge' }));
    for (const c of [LAND_MERGE_CMD, 'git merge fk/abc12345', OWN_CLEAN, 'git push origin main']) {
        assert.equal(shell(root, c).hookSpecificOutput, undefined, c);
    }
});
