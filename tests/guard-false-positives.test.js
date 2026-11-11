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

const { writesFiles, writesOnlyUnder, shellSegments } = require('../lib/guard.js');
test('shellSegments cuts outside quotes only', () => assert.deepEqual(shellSegments('grep "a\\|b" x; ls'), ['grep "a\\|b" x', ' ls']));

test('launch: Start-Sleep and a JS word start run; Start-Process and a GUI exe still stop', () => {
    for (const c of [
        'Start-Sleep -Seconds 10; Get-CimInstance Win32_Process | Select-Object Name',
        'node -e "const start = 1"',
        'node -e "const t = 1; start()"',
        'ls "C:/tools/tool.exe"',
    ]) assert.equal(kind(c), null, c);
    for (const c of ['Start-Process notepad', 'cmd /c start notepad', 'notepad.exe', 'x; start notepad'])
        assert.equal(kind(c), 'launch', c);
});

test('delete: a same-line scratch variable runs; rm -rf src and an earlier-call $S still stop', () => {
    const S = 'F:/ymlab/fankeel/.fankeel/build/task-20261111T131810/scratch';
    assert.equal(kind('S=' + S + ' && cd build && rm -f "$S/a.tmp"'), null);
    assert.equal(kind('S="' + S + '" && rm -rf "$S/probe"'), null);
    assert.equal(kind('cd build && rm -f "$S/a.tmp"'), 'delete');
    assert.equal(kind('S=' + S + ' && rm -f "$S/../../lib/a.js"'), 'delete');
    assert.equal(kind('S=F:/ymlab/fankeel/lib && rm -f "$S/a.js"'), 'delete');
    assert.equal(kind('rm -rf src'), 'delete');
});

test('merge: a todo.js note quoting git merge and backticks runs; git merge --no-ff still stops', () => {
    for (const c of [
        "node F:/ymlab/fankeel/scripts/todo.js new 'land: `git merge --no-ff fk/x` 之後再收'",
        'node "F:/ymlab/fankeel/scripts/todo.js" new "merge 之後要收工"',
    ]) assert.equal(kind(c), null, c);
    assert.equal(kind('git merge --no-ff x'), 'merge');
    assert.equal(kind('node F:/ymlab/fankeel/scripts/todo.js new x && git merge --no-ff y'), 'merge');
});

test('rules: reading profile.json runs; writing it still stops', () => {
    for (const c of [
        'grep -n "preanswer\\|profile.json" lib/profile.js',
        'P=.fankeel/profile.json; cat "$P"',
        'P=.fankeel/profile.json && jq . "$P"',
    ]) assert.equal(kind(c), null, c);
    for (const c of [
        'P=.fankeel/profile.json; echo {} > "$P"',
        'echo {} > .fankeel/profile.json',
        "sed -i 's/a/b/' .fankeel/profile.json",
    ]) assert.equal(kind(c), 'rules', c);
});

test('writesFiles: reads that look like writes are reads; real writes stay writes', () => {
    for (const c of [
        "sed -n '1,5p' a.js; grep -i x b.js",
        "cat <<'EOF'\na > b\nEOF",
        "node - <<'EOF'\nif (a > b) console.log(1)\nEOF",
        "node -e 'const s = `${a}`; console.log(a > b)'",
        'grep -n "a > b" lib/x.js',
        'echo hi | tee /dev/stderr',
        'node "F:/ymlab/fankeel-dist/scripts/context.js" add "the gate > the page" --at lib/a.js:1 --session s',
    ]) assert.equal(writesFiles(c), false, c);
    for (const c of [
        "sed -i 's/a/b/' x.js",
        'echo x > a.txt',
        "cat <<'EOF' > out.md\nhi\nEOF",
        "node - <<'EOF'\nrequire('fs').writeFileSync('a', 'b')\nEOF",
        "bash <<'EOF'\necho x > a.txt\nEOF",
        'node -e "require(\'child_process\').execSync(\'rm -rf x\')"',
        'echo hi | tee out.txt',
    ]) assert.equal(writesFiles(c), true, c);
});

test('writesOnlyUnder: every write target inside the dir, or false', () => {
    const S = 'F:/ymlab/fankeel/.fankeel/build/task-20261111T131810/scratch';
    assert.equal(writesOnlyUnder('echo x > ' + S + '/a.txt', S, 'F:/ymlab/fankeel'), true);
    assert.equal(writesOnlyUnder('node F:/ymlab/fankeel/scripts/commit.js -m m > "' + S + '/commit.log" 2>&1', S, 'F:/ymlab/fankeel'), true);
    assert.equal(writesOnlyUnder('mkdir -p ' + S + '/repo && cp lib/a.js ' + S + '/repo/a.js', S, 'F:/ymlab/fankeel'), true);
    assert.equal(writesOnlyUnder('echo x > a.txt', S, 'F:/ymlab/fankeel'), false);
    assert.equal(writesOnlyUnder('echo x > ' + S + '/../a.txt', S, 'F:/ymlab/fankeel'), false);
    assert.equal(writesOnlyUnder("sed -i 's/a/b/' " + S + '/a.txt', S, 'F:/ymlab/fankeel'), false);
});

test('heredoc and eval: an unquoted tag or a double-quoted eval still runs $( and backticks', () => {
    for (const c of [
        'cat <<EOF\n$(rm -rf x)\nEOF',
        'cat <<EOF\n`rm -rf x`\nEOF',
        'node -e "$(rm -rf x)"',
        'node -e "`rm -rf x`"',
    ]) assert.equal(writesFiles(c), true, c);
    for (const c of ["cat <<'EOF'\n$(rm -rf x)\nEOF", "node -e '$(rm -rf x)'"]) assert.equal(writesFiles(c), false, c);
    assert.equal(kind('cat <<EOF\n$(rm -rf x)\nEOF'), 'delete');
    assert.equal(kind("cat <<'EOF'\n$(rm -rf x)\nEOF"), null);
});

test('writesOnlyUnder: mv takes its source away, so every mv path must be inside', () => {
    const S = 'F:/ymlab/fankeel/.fankeel/build/task-20261111T131810/scratch';
    assert.equal(writesOnlyUnder('mv lib/a.js ' + S + '/a.js', S, 'F:/ymlab/fankeel'), false);
    assert.equal(writesOnlyUnder('mv ' + S + '/b.js ' + S + '/a.js', S, 'F:/ymlab/fankeel'), true);
    assert.equal(writesOnlyUnder('cp lib/a.js ' + S + '/a.js', S, 'F:/ymlab/fankeel'), true);
});

test('writesOnlyUnder: cp -t names its target first', () => {
    const S = 'F:/ymlab/fankeel/.fankeel/build/task-20261111T131810/scratch';
    assert.equal(writesOnlyUnder('cp -t lib ' + S + '/a.js', S, 'F:/ymlab/fankeel'), false);
});

test('writesOnlyUnder: a shell heredoc body is read as commands, a cat body as text', () => {
    const S = 'F:/ymlab/fankeel/.fankeel/build/task-20261111T131810/scratch';
    assert.equal(writesOnlyUnder("bash <<'EOF'\necho x > a.txt\nEOF", S, 'F:/ymlab/fankeel'), false);
    assert.equal(writesOnlyUnder('cat > ' + S + "/a.md <<'EOF'\nrm -rf lib; x > y\nEOF", S, 'F:/ymlab/fankeel'), true);
});

test('rules: an assignment holding a substitution or a redirect is a command, not a binding', () => {
    for (const c of ['X=$(touch${IFS}.fankeel/profile.json)', 'X=a>.fankeel/profile.json'])
        assert.equal(kind(c), 'rules', c);
});

test('rules: a profile-path variable used bare or exported still stops', () => {
    for (const c of [
        'P=.fankeel/profile.json; export P; node w.js',
        'P=.fankeel/profile.json; node -e "require(\'fs\').writeFileSync(process.env.P, \'{}\')"',
    ]) assert.equal(kind(c), 'rules', c);
});

test('rules: export P=<profile path> is not a plain assignment', () => {
    assert.equal(kind('export P=.fankeel/profile.json'), 'rules');
});

test('writesFiles: a quoted ; does not end sed, and tee to stderr and a file writes', () => {
    assert.equal(writesFiles("sed 's/;/x/' -i f"), true);
    assert.equal(writesFiles("sed -n 's/;/x/p' f"), false);
    assert.equal(writesFiles('tee /dev/stderr out.txt'), true);
});

test('notes: a quoted script path holding $( is no note', () => {
    assert.equal(kind('node "$(rm -rf x)/scripts/todo.js" new y'), 'delete');
});

test('writesFiles: an interpreter heredoc body that writes still writes when it also holds $( or a backtick', () => {
    for (const c of [
        "node - <<EOF\nrequire('fs').writeFileSync('a', `b`)\nEOF",
        'python3 <<EOF\nopen("a", "w").write("$(x)")\nEOF',
        "node - <<\"EOF\"\nrequire('fs').writeFileSync('a', `b`)\nEOF",
    ]) assert.equal(writesFiles(c), true, c);
});
