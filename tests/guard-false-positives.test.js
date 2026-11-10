'use strict';

// docs/90-agent/todo/away-7.md: of 31 pre-answer hard stops in six sessions,
// about half were commands that only look like a hard stop. Each class below
// is a command that must run, next to the real stop it is easy to confuse
// with, which must still ask.

const test = require('node:test');
const assert = require('node:assert/strict');
const { preanswerHit } = require('../lib/guard.js');

const PRE = { preanswer: { answers: { build: 'Recommended' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1 } };
const MAIN = 'F:\\ymlab\\fankeel';
const kind = (command) => preanswerHit(PRE, command, MAIN);

test('a --rm flag is not an rm; docker rm and an rm after the flag still delete', () => {
    for (const c of [
        'docker run --rm -it node:22 node -v',
        'docker run --rm -v data:/data alpine ls /data',
    ]) assert.equal(kind(c), null, c);
    assert.equal(kind('docker rm old-container'), 'delete');
    assert.equal(kind('docker run --rm alpine rm -rf /data'), 'delete');
    assert.equal(kind('rm -rf docs'), 'delete');
});

test('a console tool named .exe is not a launch; a GUI exe beside it still is', () => {
    for (const c of [
        '.venv-uv/Scripts/ruff.exe check .',
        'ruff.exe format --check lib',
        'cd x && black.exe --check .',
        'tsc.exe -p .',
        'ffprobe.exe a.mp4',
    ]) assert.equal(kind(c), null, c);
    for (const c of ['notepad.exe', 'mytar.exe', 'ruff.exe check; notepad.exe', 'WINWORD.EXE a.docx'])
        assert.equal(kind(c), 'launch', c);
});

test('git merge-base is not a merge; every other merge still is', () => {
    for (const c of [
        'git merge-base --is-ancestor HEAD main',
        'cd F:/ymlab/fankeel && git merge-base a b',
    ]) assert.equal(kind(c), null, c);
    for (const c of ['git merge x', 'git merge --no-ff fk/abc12345', 'git -C F:/x merge y'])
        assert.equal(kind(c), 'merge', c);
});

test('the word push inside a quoted note is not a git push; a real push still asks', () => {
    for (const c of [
        'node scripts/ledger.js note "next: git push after the review"',
        'node scripts/context.js add "rm the stale draft, then git push"',
    ]) assert.equal(kind(c), null, c);
    for (const c of [
        'git push origin main',
        'git -C F:/x push',
        'git --no-pager push',
        'git commit -m x && git push',
        'bash -c "git push"',
        '"C:/Program Files/Git/bin/git.exe" push',
        'git.exe push',
        '& git.exe push origin',
        'git "push"',
    ]) assert.equal(kind(c), 'push', c);
});

test('a heredoc that writes a scratch file is not a delete', () => {
    assert.equal(kind("cat > .fankeel/tmp/note.md <<'EOF'\nremove the old rm step\nEOF"), null);
});

test('the real stops of the survey still ask', () => {
    const real = [
        ['git reset --hard HEAD~1', 'delete'],
        ['git branch -D fk/abc12345', 'delete'],
        ['rm -rf some/directory', 'delete'],
        ['Start-Process node -ArgumentList run.js', 'launch'],
    ];
    for (const [c, k] of real) assert.equal(kind(c), k, c);
});
