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
    assert.equal(kind('cd F:/ymlab/fankeel/.claude/worktrees/agent-a3f9f741033cbc1c0 && git reset --hard 5eb0985', MAIN), null);
    assert.equal(kind('cd /f/ymlab/fankeel/.claude/worktrees/agent-a45fb390c92df4c72 && git reset --hard 0fcbdb2', MAIN), null);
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
    assert.equal(kind('cd ' + W + ' && rm -rf lib', MAIN), null);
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

test('free deletes refuse .. segments, shared-repo deletes in a worktree, and any variable (a mktemp-made one too, see the TODO)', () => {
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
    assert.equal(kind('S=$(mktemp -d) && cp a "$S" && rm -rf "$S"', MAIN), 'delete');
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
