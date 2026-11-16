'use strict';

// docs/03-decisions/2026-11-06-away-queue.md: deletions are split by what git
// can give back, an agent's own worktree and fankeel's scratch delete freely,
// a heredoc's body is not a command, and a user who has left gets a queue.

const test = require('node:test');
const assert = require('node:assert/strict');
const { preanswerHit, preanswerStop, QUEUE_PREFIX, STOP_PREFIX } = require('../lib/guard.js');

const PRE = { preanswer: { answers: { build: 'Recommended' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1 } };
const TREE = 'F:\\ymlab\\fankeel\\.claude\\worktrees\\agent-a3f9f741033cbc1c0';
const MAIN = 'F:\\ymlab\\fankeel';
const kind = (command, cwd) => preanswerHit(PRE, command, cwd);

test('a backslash-newline after a scratch path joins the next line as another argument', () => {
    const bs = String.fromCharCode(92);
    for (const nl of ['\n', '\r\n']) {
        for (const next of ['lib', '/etc', '..']) {
            const cmd = 'rm -rf /tmp/x ' + bs + nl + next;
            assert.equal(kind(cmd, MAIN), 'delete', JSON.stringify(cmd));
            if (next !== 'lib') assert.equal(kind(cmd, TREE), 'delete', JSON.stringify(cmd));
        }
    }
    assert.equal(kind('rm -rf /tmp/x ' + bs + '\n/tmp/y', MAIN), null);
});

test('newly caught: clean, checkout --, restore, stash drop, worktree remove --force, reset with flags before --hard', () => {
    assert.equal(kind('git clean -fd', MAIN), 'delete');
    assert.equal(kind('git checkout -- lib/a.js', MAIN), 'delete');
    assert.equal(kind('git checkout .', MAIN), 'delete');
    assert.equal(kind('git restore lib/a.js', MAIN), 'delete');
    assert.equal(kind('git stash drop', MAIN), 'delete');
    assert.equal(kind('git stash clear', MAIN), 'delete');
    assert.equal(kind('git worktree remove --force .claude/worktrees/agent-1', MAIN), 'delete');
    assert.equal(kind('git reset -q --hard HEAD~1', MAIN), 'delete');
    assert.equal(kind('git rm lib/a.js', MAIN), 'delete');
    assert.equal(kind('git branch -d fk/abc12345', MAIN), 'delete');
});

test('still not caught: unstaging, switching branches, a soft reset, stash push', () => {
    assert.equal(kind('git restore --staged lib/a.js', MAIN), null);
    assert.equal(kind('git checkout -b fk/new', MAIN), null);
    assert.equal(kind('git reset --soft HEAD~1', MAIN), null);
    assert.equal(kind('git stash', MAIN), null);
    assert.equal(kind('git worktree remove .claude/worktrees/agent-1', MAIN), null);
});

test('inside an agent worktree, a deletion that stays inside it runs', () => {
    assert.equal(kind('git reset --hard 5eb09857de54d669d3b6aa2a2e0cb69e66056b24', TREE), null);
    assert.equal(kind('git checkout -- lib/a.js && rm tests/old.test.js', TREE), null);
    assert.equal(kind('git reset --hard 5eb0985 && cat F:/ymlab/fankeel/.fankeel/build/2026-11-03-x/task-7-brief.md', TREE), null);
    assert.equal(kind('cd F:/ymlab/fankeel/.claude/worktrees/agent-a3f9f741033cbc1c0 && git reset --hard 5eb0985', TREE), null);
    assert.equal(kind('cd /f/ymlab/fankeel/.claude/worktrees/agent-a3f9f741033cbc1c0 && git reset --hard 0fcbdb2', TREE), null);
    // a main-tree cwd that changes directory at all is not free, even into a worktree
    assert.equal(kind('cd F:/ymlab/fankeel/.claude/worktrees/agent-a3f9f741033cbc1c0 && git reset --hard 5eb0985', MAIN), 'delete');
});

test('inside an agent worktree, a deletion that reaches outside it still stops', () => {
    assert.equal(kind('cd F:/ymlab/fankeel && rm lib/a.js', TREE), 'delete');
    assert.equal(kind('rm -rf "F:/ymlab/fankeel/lib"', TREE), 'delete');
    assert.equal(kind('rm -rf ../../lib', TREE), 'delete');
    assert.equal(kind('rm -rf $HOME/x', TREE), 'delete');
    assert.equal(kind('git -C F:/ymlab/fankeel reset --hard HEAD~1', TREE), 'delete');
    assert.equal(kind('git push origin HEAD', TREE), 'push');
    assert.equal(kind('git merge main', TREE), 'merge');
});

test('a leading cd that climbs out of the worktree does not make what follows free', () => {
    const W = 'F:/ymlab/fankeel/.claude/worktrees/agent-a3f9f741033cbc1c0';
    for (const c of [
        'cd ' + W + '/../../.. && rm -rf lib',
        'cd ' + W + '/../../../ && rm -rf src ; git reset --hard',
        'cd ' + W + '/.. && git clean -fd',
        'pushd ' + W + '/../../.. && rm -rf lib',
    ]) assert.equal(kind(c, MAIN), 'delete', c);
    assert.equal(kind('cd ' + W + ' && rm -rf lib', TREE), null);
    assert.equal(kind('cd ' + W + ' && rm -rf lib', MAIN), 'delete');
});

test('after -- every token is a path, so -rf is a file name that must be scratch', () => {
    for (const cwd of [MAIN, TREE]) {
        assert.equal(kind('rm -f -- -rf /tmp/x', cwd), 'delete', cwd);
        assert.equal(kind('rm -rf -- /tmp/x -rf', cwd), 'delete', cwd);
    }
    assert.equal(kind('rm -rf -- /tmp/x', MAIN), null);
});

test('anywhere, removing only fankeel scratch or temp runs', () => {
    assert.equal(kind('rm -rf .fankeel/tmp/plancheck', MAIN), null);
    assert.equal(kind('rm -rf F:/ymlab/fankeel/.fankeel/build/2026-10-30-spend-quota/task-2', MAIN), null);
    assert.equal(kind('rm -rf /tmp/rz /tmp/rz2', MAIN), null);
    assert.equal(kind('Remove-Item -Recurse -Force $env:TEMP\\fk-x', MAIN), 'delete');
    assert.equal(kind('rm -rf $TMP/x', MAIN), null);
    assert.equal(kind('rm -rf .fankeel/tmp/x docs/a.md', MAIN), 'delete');
    assert.equal(kind('rm -rf .fankeel/tmp/x && rm docs/a.md', MAIN), 'delete');
});

test('a heredoc body is not a command, unless a shell reads it', () => {
    assert.equal(kind("cat > x.js <<'EOF'\nconst rm = 1; // rm -rf everything\nEOF\nnode x.js", MAIN), null);
    assert.equal(kind("cat > x.js <<'EOF' && rm docs/a.md\nhello\nEOF", MAIN), 'delete');
    assert.equal(kind("bash <<'EOF'\nrm -rf x\nEOF", MAIN), 'delete');
});

test('the reason: a queue while leavingAt is set, the ask otherwise; the kind is the first backticked word', () => {
    const away = Object.assign({ leavingAt: Date.now() }, PRE);
    const queued = preanswerStop(away, 'git push origin main', MAIN);
    assert.ok(queued.startsWith(QUEUE_PREFIX));
    assert.equal(/`(\w+)`/.exec(queued)[1], 'push');
    assert.match(queued, /還剩什麼/);
    const asked = preanswerStop(PRE, 'git push origin main', MAIN);
    assert.ok(asked.startsWith(STOP_PREFIX));
    assert.equal(preanswerStop(away, 'git status', MAIN), null);
});

test('free deletes refuse .. segments, shared-repo deletes in a worktree, and any variable but a `&&`-chained mktemp one (tests/guard-mktemp.test.js)', () => {
    assert.equal(kind('rm -rf .fankeel/build/../../src', MAIN), 'delete');
    assert.equal(kind('rm -rf /tmp/../etc/x', MAIN), 'delete');
    assert.equal(kind('rm -rf .fankeel\\tmp\\..\\..\\src', MAIN), 'delete');
    for (const c of ['rm -rf /tmp/$X', 'rm -rf $TMP/$X', 'rm -rf /tmp/`pwd`', 'rm -rf /tmp/..)', 'rm -rf /tmp/x/..)', 'rm -rf /tmp/x/..&', 'rm -rf /tmp/x -Path:/etc', 'Remove-Item -Path:C:/Windows']) assert.equal(kind(c, MAIN), 'delete', c);
    for (const c of ['rm -rf ..;', 'rm -rf ..|cat', 'rm -rf ..)', 'rm -rf ..&', 'rm -rf ./..)', 'rm -rf ./..&', 'Remove-Item -Path:C:/Windows', 'rm -rf \\Users\\x', 'rm -rf \\\\host\\share\\x']) assert.equal(kind(c, TREE), 'delete', c);
    for (const c of ['rm -rf /tmp/.""./etc', "rm -rf /tmp/.''./etc", "rm -rf .fankeel/tmp/x/.''.", 'rm -rf /tmp/{x,..}/etc', 'rm -rf /tmp/x/.{.,}/etc', 'rm -rf /tmp/x/.[.]/etc', 'rm -rf /tmp/x/.?/etc', 'rm -rf /tmp/\\.\\./etc', 'rm -rf /tmp/.*/etc']) {
        assert.equal(kind(c, MAIN), 'delete', c);
        assert.equal(kind(c, TREE), 'delete', c);
    }
    for (const c of ["rm -rf ./.''./x", "rm -rf x/.''./y"]) assert.equal(kind(c, TREE), 'delete', c);
    assert.equal(kind('git branch -D main', TREE), 'delete');
    assert.equal(kind('git stash clear', TREE), 'delete');
    assert.equal(kind('git worktree remove -f sibling', TREE), 'delete');
    assert.equal(kind('git reset --hard HEAD && git branch -D x', TREE), 'delete');
    assert.equal(kind('git reset --hard HEAD && rm -rf /tmp/x', TREE), null);
    assert.equal(kind('S=$(mktemp -d) && cp a "$S" && rm -rf "$S"', MAIN), null);
    assert.equal(kind('S=$(mktemp -d /tmp/x.XXXX); rm -rf ${S}/sub', MAIN), 'delete');
    assert.equal(kind("echo 'S=$(mktemp -d)'; rm -rf $S/sub", MAIN), 'delete');
    assert.equal(kind('rm -rf $S/sub; S=$(mktemp -d)', MAIN), 'delete');
    assert.equal(kind('false && S=$(mktemp -d); rm -rf $S/sub', MAIN), 'delete');
    assert.equal(kind('false || S=$(mktemp -d); rm -rf $S/sub', MAIN), 'delete');
    for (const re of ['read S', 'read -r S', 'printf -v S /', 'mapfile S', 'getopts x S'])
        assert.equal(kind(`S=$(mktemp -d); ${re}; rm -rf $S`, MAIN), 'delete', re);
    for (const c of ['S=$(mktemp -d); rm -rf $s/', 'S=$(mktemp -d); rm -rf $s/sub', '(S=$(mktemp -d)); rm -rf $S/',
        'S=$(mktemp -d) | cat; rm -rf $S/', 'echo x | S=$(mktemp -d); rm -rf $S/',
        'if false; then S=$(mktemp -d); fi; rm -rf $S/']) assert.equal(kind(c, MAIN), 'delete', c);
    assert.equal(kind('A=$(mktemp -d); B=$(mktemp -d) && rm -rf $A $B/x', MAIN), 'delete');
    for (const c of ['S=$(mktemp -d; echo /); rm -rf $S', 'S=$(mktemp -d && echo /); rm -rf $S',
        'S=$(mktemp -d | cat); rm -rf $S']) assert.equal(kind(c, MAIN), 'delete', c);
    assert.equal(kind('S=$(mktemp -d) && rm -rf $S/../x', MAIN), 'delete');
    assert.equal(kind('S=$(mktemp -d) && rm -rf $OTHER', MAIN), 'delete');
    assert.equal(kind('S=$(mktemp -d) && S=/ && rm -rf "$S"', MAIN), 'delete');
    assert.equal(kind('S=$(mktemp -d) && rm -rf "$S" && S=/', MAIN), 'delete');
    assert.equal(kind('S=$(mktemp -d) && rm -rf "$S/$X"', MAIN), 'delete');
    assert.equal(kind('S=$(mktemp -d) && rm -rf "$S/`pwd`"', MAIN), 'delete');
    assert.equal(kind('S=$(mktemp -d); cd $S/.. ; rm -rf "$S"', MAIN), 'delete');
    assert.equal(kind('rm -rf $S', MAIN), 'delete');
});

test('free deletes are an allowlist: a path free only as written, anchored, with known flags', () => {
    const bs = String.fromCharCode(92);
    const both = ['Remove-Item /tmp/x,/etc/y', 'Remove-Item -Path:/tmp/x,/etc/y', 'rm ' + bs + 'tmp' + bs + 'x', 'rm /tmp/%X%', 'rm /tmp/x%CD%',
        'rm /TMP/x', 'rm -rf /etc/.fankeel/tmp/x', 'rm -rf /tmp/x -Include', 'rm -rf /tmp/x -x', 'Remove-Item -Path:C:/Windows -Recurse',
        'rm -rf /tmp/~', 'rm -rf /tmp/x*', 'rm -rf "/tmp/a b"', 'rm -rf /tmp/x?', 'rm -rf "/tmp/x"', 'rm -rf /tmp/x 2>/dev/null',
        'rm -rf /tmpx/y', 'rm -rf /tmp', 'rm -rf ~/.fankeel/tmp/x', 'rm -rf /etc/appdata/local/temp/x', 'rm -rf $TMP/x,/etc/y'];
    for (const c of both) {
        assert.equal(kind(c, MAIN), 'delete', 'MAIN ' + c);
        assert.equal(kind(c, TREE), 'delete', 'TREE ' + c);
    }
    assert.equal(kind('rm -rf x/.fankeel/tmp/y', MAIN), 'delete');
    for (const c of ['rm -rf %USERPROFILE%/x', 'rm -rf C:Windows', 'rm -rf C:Windows/x', 'rm -rf ' + bs + 'tmp' + bs + 'x', 'rm -rf /tmp/x,/etc/y'])
        assert.equal(kind(c, TREE), 'delete', 'TREE ' + c);
});

test('free deletes keep the plain scratch forms', () => {
    for (const c of ['rm -rf /tmp/x', 'rm -rf $TMP/x', 'rm -rf ${TMP}/x', 'rm -rf $TMPDIR/x', 'rm -rf .fankeel/tmp/x', 'rm -rf .fankeel/build/t-1/x.js',
        'Remove-Item -Path:/tmp/x -Recurse', 'Remove-Item -Path /tmp/x -Recurse -Force', 'rm -r -f -- /tmp/x', 'rm --recursive --force /tmp/x'])
        for (const cwd of [MAIN, TREE]) assert.equal(kind(c, cwd), null, c);
    assert.equal(kind('rm -rf lib/x tests/y.js', TREE), null);
    assert.equal(kind('rm -rf F:/ymlab/fankeel/.claude/worktrees/agent-a3f9f741033cbc1c0/lib', TREE), null);
});

test('a directory change makes a delete not free: bare cd, cd -, popd, pushd, Set-Location, sl, chdir, anywhere', () => {
    const W = 'F:/ymlab/fankeel/.claude/worktrees/agent-a3f9f741033cbc1c0';
    for (const c of ['cd && rm -rf .ssh', 'cd - && rm -rf x', 'cd; rm -rf foo', 'cd -; rm -rf lib/x', 'popd && rm -rf x', 'pushd lib && rm -rf x',
        'Set-Location lib; Remove-Item x', 'sl lib; Remove-Item x', 'chdir lib && rm -rf x', 'CD lib && rm -rf x', 'cd lib && cd - && rm -rf x',
        'rm -rf lib/x; cd', 'rm -rf lib/x && (cd /etc && rm -rf .fankeel/tmp/y)', 'true | cd lib && rm -rf x',
        'cd ' + W + ' && cd && rm -rf lib/x', 'cd ' + W + ' ; rm -rf lib/x', 'cd ' + W + '/lib && cd .. && rm -rf x'])
        for (const cwd of [MAIN, TREE]) assert.equal(kind(c, cwd), 'delete', cwd + ' ' + c);
    assert.equal(kind('cd /etc && rm -rf .fankeel/tmp/x', MAIN), 'delete');
    assert.equal(kind('cd /home/u/proj && rm -rf .fankeel/tmp/x', TREE), 'delete');
    assert.equal(kind('cd ' + W + ' && rm -rf lib/x', TREE), null);
    assert.equal(kind('cd ' + W + '/lib && rm -rf x', TREE), null);
    assert.equal(kind('rm -rf /tmp/cd /tmp/sl', MAIN), null);
});

test('a scratch root alone is not a scratch path: it needs a named segment under it', () => {
    for (const c of ['rm -rf /tmp/', 'rm -rf /tmp/.', 'rm -rf /tmp/./', 'rm -rf /tmp//', 'rm -rf /tmp/./.', 'rm -rf $TMP/', 'rm -rf $TMP/.', 'rm -rf F:/ymlab/fankeel/.fankeel/tmp/'])
        for (const cwd of [MAIN, TREE]) assert.equal(kind(c, cwd), 'delete', cwd + ' ' + c);
    // in a worktree the relative form is the worktree's own directory
    for (const c of ['rm -rf .fankeel/tmp/', 'rm -rf .fankeel/build/', 'rm -rf .fankeel/tmp/.']) assert.equal(kind(c, MAIN), 'delete', c);
    for (const c of ['rm -rf /tmp/x', 'rm -rf /tmp//x', 'rm -rf .fankeel/tmp/x', 'rm -rf /tmp/./x', 'rm -rf $TMP/x'])
        for (const cwd of [MAIN, TREE]) assert.equal(kind(c, cwd), null, cwd + ' ' + c);
});

test('git options between git and the subcommand do not hide a hard stop', () => {
    // a clean inside the agent's own worktree is free, as `git clean -fd` is
    for (const c of ['git --no-pager clean -fdx', 'git --git-dir=.git --work-tree=src clean -fdx', 'git --git-dir .git clean -fd', 'git -C x --no-pager clean -fd', 'git -c core.x=1 reset --hard HEAD'])
        assert.equal(kind(c, MAIN), 'delete', c);
    assert.equal(kind('git clean -fd', TREE), null);
    assert.equal(kind('git --no-pager clean -fdx', TREE), null);
    for (const c of ['git --no-pager branch -D x','git --namespace n stash drop', 'git --no-pager worktree remove -f x'])
        for (const cwd of [MAIN, TREE]) assert.equal(kind(c, cwd), 'delete', cwd + ' ' + c);
    for (const cwd of [MAIN, TREE]) {
        assert.equal(kind('git --no-pager merge x', cwd), 'merge');
        assert.equal(kind('git -C x --no-pager merge x', cwd), 'merge');
        assert.equal(kind('git --no-pager push', cwd), 'push');
        assert.equal(kind('git --no-pager status', cwd), null);
        assert.equal(kind('git --no-pager log --oneline', cwd), null);
    }
});

test('an escaped quote does not open a quoted span that hides a command', () => {
    for (const c of ['echo \\"; rm -rf /home/u; echo \\"', "echo \\'; rm -rf /home/u; echo \\'",
        'echo `"; rm -rf /home/u; echo `"', "echo `'; rm -rf /home/u; echo `'"])
        for (const cwd of [MAIN, TREE]) assert.equal(kind(c, cwd), 'delete', cwd + ' ' + c);
    for (const cwd of [MAIN, TREE]) {
        assert.equal(kind('echo "a \\" b"', cwd), null);
        assert.equal(kind('git commit -m "rm -rf x"', cwd), null);
        assert.equal(kind("git commit -m 'rm -rf x'", cwd), null);
    }
});

const both = (c, want) => { for (const cwd of [MAIN, TREE]) assert.equal(kind(c, cwd), want, cwd + ' ' + JSON.stringify(c)); };

test('ANSI-C $\'…\' with an escaped quote does not mask the rm after it', () => {
    both("echo $'a\\'b' ; rm -rf /etc/y ; echo $'c'", 'delete');
});

test('locale $"…" and $(…) / backticks / ${…} inside double quotes run their rm', () => {
    for (const c of ['echo "$(rm -rf /etc/y)"', 'echo "a `rm -rf /etc/y` b"', 'echo "${x:-$(rm -rf /etc/y)}"',
        'echo "$(echo "x" ; rm -rf /etc/y)"', 'echo $"$(rm -rf /etc/y)"']) both(c, 'delete');
});

test('a heredoc body fed to sh, bash, pwsh, node -, python3, ssh, xargs, eval or source is read whole', () => {
    for (const c of ['cat <<EOF | sh', 'cat <<EOF | bash', 'cat <<EOF | pwsh', 'cat <<EOF | node -', 'cat <<EOF | python3 -',
        'node - <<EOF', 'python3 <<EOF', 'sh <<EOF', 'ssh host <<EOF', 'xargs <<EOF', 'eval <<EOF', 'source <<EOF',
        'cat <<EOF | xargs', 'node -e <<EOF'])
        both(c + '\nrm -rf /etc/y\nEOF', 'delete');
});

test('a here-string into a shell, and a quoted string piped to one, run their rm', () => {
    both("bash <<< 'rm -rf /etc/y'", 'delete');
    both("echo 'rm -rf /etc/y' | sh", 'delete');
    both('cat <<<x | sh\nrm -rf /etc/y', 'delete');
});

test('near misses stay allowed: quoted text, a body fed to git commit, cat or a script path', () => {
    for (const c of ['git commit -m "fix rm handling"', "git commit -m 'rm -rf x'", 'echo "a \\" b"', 'git commit -m "rm -rf x"',
        "git commit -m \"$(cat <<'EOF'\nfix rm handling\nEOF\n)\"", 'node scripts/task.js note "removed rm"',
        "cat <<'EOF'\nrm -rf x\nEOF", "cat > x.js <<'EOF'\nrm -rf x\nEOF", "git commit -F - <<'EOF'\nrm -rf x\nEOF",
        "node scripts/task.js note x <<'EOF'\nrm -rf x\nEOF"]) both(c, null);
});

test('a shell or interpreter named by path, prefix or a rarer name still reads a piped, here-string or heredoc rm', () => {
    const rm = 'rm -rf /etc/y';
    for (const sh of ['/bin/sh', 'sudo sh', 'env sh', '/usr/bin/env bash', 'command sh', 'exec sh', 'nohup sh', 'dash', 'ksh', 'fish',
        'lua', 'tclsh', 'csh', 'tcsh', 'busybox sh', 'Rscript']) both(`echo "${rm}" | ${sh}`, 'delete');
    for (const sh of ['dash', 'fish', 'lua']) both(`${sh} <<< "${rm}"`, 'delete');
    for (const sh of ['dash', 'ksh', 'fish', 'lua', 'tclsh', 'csh', 'tcsh', 'deno run -', 'bun run -']) both(`${sh} <<EOF\n${rm}\nEOF`, 'delete');
    for (const c of ['git commit -F - <<EOF\nrm\nEOF', 'node x.js <<EOF\nrm\nEOF', 'echo "a" | grep -c x', 'echo "rm -rf x" | grep sha'])
        both(c, null);
});

const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const { HANDOVER_PREFIX } = require('../lib/guard.js');

test('handoverAt alone queues git push: deny, fankeel: queued, stopped carries queued:true', () => {
    const sid = 'aaaaaaaa-0000-4000-8000-000000000001';
    const root = tmp('fankeel-guard-handover-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    const file = path.join(root, '.fankeel', 'sessions', sid + '.json');
    fs.writeFileSync(file, JSON.stringify(Object.assign({ task: 't', stage: 'build', route: ['plan', 'build', 'verify', 'land'], active: true,
        started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(), handoverAt: '2026-11-11T03:00:00.000Z' }, PRE)) + '\n');
    const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'hooks', 'guard.js')], {
        cwd: root, encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
        input: JSON.stringify({ session_id: sid, cwd: root, tool_name: 'Bash', tool_input: { command: 'git push origin main', description: 'push' } }),
    });
    const out = JSON.parse(r.stdout).hookSpecificOutput;
    assert.equal(out.permissionDecision, 'deny');
    assert.ok(out.permissionDecisionReason.startsWith('fankeel: queued'));
    assert.ok(out.permissionDecisionReason.startsWith(HANDOVER_PREFIX));
    const stopped = JSON.parse(fs.readFileSync(file, 'utf8')).stopped;
    assert.equal(stopped[stopped.length - 1].queued, true);
});

// docs/90-agent/judgements/2026-11-16-handover-profile-priority.md §4, §5 2-4:
// the stuck line STUCK_EXIT teaches is a note; land.integration and land.push are
// the rules stop's to guard; the handover deny names the layer and what lifts it.
const { stopReason, PROFILE_KEY } = require('../lib/guard.js');
const HANDED_AT = '2026-11-16T00:00:00.000Z';
const HANDED_PRE = { handoverAt: HANDED_AT, preanswer: PRE.preanswer };
const SID = 'aaaaaaaa-0000-4000-8000-000000000001';
const LANDED = Object.assign({}, HANDED_PRE, {
    stage: 'land', worktree: { path: '.fankeel/worktrees/aaaaaaaa', branch: 'fk/aaaaaaaa' }, land: { integration: 'merge', at: 1 },
});
const STUCK_TAIL = 'in your handoff. If every remaining step needs this one, run `node <plugin>/scripts/task.js stuck "<this step>" '
    + '--run "<the command>" --session <id>` and end the turn.';

test('task.js stuck carries a merge, a launch or a push in its quoted --run without hitting it', () => {
    for (const c of ['node scripts/task.js stuck "land: merge main" --run "cd wt && git merge main" --session x',
        'node F:/ymlab/fankeel-dist/scripts/task.js stuck "open the report" --run "Start-Process report.html" --session x',
        'node scripts/task.js stuck "push" --run "git push origin main" --session x']) {
        assert.equal(preanswerHit(HANDED_PRE, c, MAIN), null, c);
    }
    assert.equal(preanswerHit(HANDED_PRE, 'node scripts/task.js stuck x && git merge fk/abc12345', MAIN), 'merge');
    assert.equal(preanswerHit(HANDED_PRE, 'node scripts/task.js stuck "$(git merge fk/abc12345)" --session x', MAIN), 'merge');
    assert.equal(preanswerHit(HANDED_PRE, 'node scripts/task.js land "git merge main" --session x', MAIN), 'merge');
});

test('a pre-answered task changing land.integration or land.push is the rules stop', () => {
    assert.ok(PROFILE_KEY.test('preanswer.rules') && PROFILE_KEY.test('land.integration') && PROFILE_KEY.test('land.push'));
    assert.ok(!PROFILE_KEY.test('land.archivePlan'));
    for (const c of ['node scripts/task.js profile set land.integration merge', 'node scripts/task.js profile set land.push true',
        'node scripts/task.js profile unset land.integration', 'node scripts/task.js profile set preanswer.rules "allow merge x"']) {
        assert.equal(preanswerHit(HANDED_PRE, c, MAIN), 'rules', c);
        assert.equal(preanswerHit(PRE, c, MAIN), 'rules', c);
    }
    for (const c of ['node scripts/task.js profile show', 'node scripts/task.js profile set land.archivePlan true',
        'git commit -m "profile set land.push"']) {
        assert.equal(preanswerHit(HANDED_PRE, c, MAIN), null, c);
    }
    const why = preanswerStop(HANDED_PRE, 'node scripts/task.js profile set land.integration merge', MAIN);
    assert.ok(why.startsWith(HANDOVER_PREFIX), why);
    assert.match(why, /land\.integration/);
});

test('after the handover the deny names the layer that stopped it and what lifts it', () => {
    const why = (data, c, values) => preanswerStop(data, c, MAIN, null, { values, sessionId: SID });
    const pr = why(LANDED, 'node /p/scripts/land.js merge --session ' + SID, { 'land.integration': 'pr' });
    assert.ok(pr.startsWith(HANDOVER_PREFIX), pr);
    assert.match(pr, /Stopped by the profile: land\.integration is `pr`/);
    assert.match(pr, /does not lift it/);
    assert.match(why(LANDED, 'git merge main', {}), /land\.integration is not set/);
    assert.match(why(LANDED, 'git merge main', null), /land\.integration is not set/);
    const early = why(Object.assign({}, LANDED, { stage: 'build' }), 'node /p/scripts/land.js merge --session ' + SID, { 'land.integration': 'merge' });
    assert.match(early, /only at land/);
    assert.match(early, /at build/);
    const direct = why(LANDED, 'git merge fk/abc12345', { 'land.integration': 'merge' });
    assert.match(direct, /Stopped by the hook/);
    assert.match(direct, /land\.js merge --session <id>/);
    const push = why(LANDED, 'git push origin main', { 'land.integration': 'merge', 'land.push': false });
    assert.match(push, /Stopped by the profile: land\.push is false/);
    assert.match(push, /do not retry/);
    assert.match(why(LANDED, 'git push origin main', { 'land.push': true }), /Stopped by the handover/);
    const del = stopReason(LANDED, 'delete', { values: {}, sessionId: SID });
    assert.match(del, /preanswer\.deletes/);
    assert.match(del, /land\.js clean --session <id>/);
    assert.match(del, /does not lift it/);
    assert.match(stopReason(LANDED, 'rules'), /Stopped by the hook/);
    assert.match(stopReason(LANDED, 'launch', { values: {}, sessionId: SID }), /Stopped by the handover/);
    for (const s of [pr, early, direct, push, del]) assert.ok(s.endsWith(STUCK_TAIL), s);
});

test('the away queue and the present-user ask keep their words', () => {
    const values = { 'land.integration': 'pr', 'land.push': false };
    const ask = preanswerStop(PRE, 'git push origin main', MAIN, null, { values, sessionId: SID });
    assert.ok(ask.startsWith(STOP_PREFIX), ask);
    assert.doesNotMatch(ask, /Stopped by/);
    const away = preanswerStop({ preanswer: PRE.preanswer, leavingAt: 1 }, 'git push origin main', MAIN, null, { values, sessionId: SID });
    assert.ok(away.startsWith(QUEUE_PREFIX), away);
    assert.doesNotMatch(away, /Stopped by/);
});

test('through the hook, the handover deny reads the profile it was stopped under', () => {
    const root = tmp('fankeel-guard-layer-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    const file = path.join(root, '.fankeel', 'sessions', SID + '.json');
    fs.writeFileSync(file, JSON.stringify(Object.assign({ task: 't', route: ['plan', 'build', 'verify', 'land'], active: true,
        started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(), configDir: tmp('fankeel-cfg-') }, LANDED)) + '\n');
    fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'land.integration': 'pr', 'land.push': false }));
    const run = (command) => JSON.parse(spawnSync(process.execPath, [path.join(__dirname, '..', 'hooks', 'guard.js')], {
        cwd: root, encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
        input: JSON.stringify({ session_id: SID, cwd: root, tool_name: 'Bash', tool_input: { command, description: 'x' } }),
    }).stdout).hookSpecificOutput;
    const merge = run('node /p/scripts/land.js merge --session ' + SID);
    assert.equal(merge.permissionDecision, 'deny');
    assert.match(merge.permissionDecisionReason, /land\.integration is `pr`/);
    const push = run('git push origin main');
    assert.equal(push.permissionDecision, 'deny');
    assert.match(push.permissionDecisionReason, /land\.push is false/);
    const stopped = JSON.parse(fs.readFileSync(file, 'utf8')).stopped;
    assert.deepEqual(stopped.map((s) => [s.kind, s.queued]), [['merge', true], ['push', true]]);
});
