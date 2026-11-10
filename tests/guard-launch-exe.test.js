'use strict';

// guard-7: calling a GUI program's .exe directly is a launch, same as
// Start-Process; console tools named .exe are not.

const test = require('node:test');
const assert = require('node:assert/strict');
const { preanswerHit } = require('../lib/guard.js');

const PRE = { preanswer: { answers: { build: 'Recommended' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1 } };
const MAIN = 'F:\\ymlab\\fankeel';
const kind = (command) => preanswerHit(PRE, command, MAIN);

test('a direct .exe call of a GUI program is a launch', () => {
    for (const c of [
        'WINWORD.EXE a.docx',
        '"C:\\Program Files\\Microsoft Office\\root\\Office16\\WINWORD.EXE" x.docx',
        '& "C:\\a b\\EXCEL.EXE"',
        'cd x && notepad.exe',
        "echo hi; & 'C:\\x\\POWERPNT.EXE'",
    ]) assert.equal(kind(c), 'launch', c);
});

test('console tools and a name that merely contains .exe stay allowed', () => {
    for (const c of [
        'node.exe scripts/task.js note x',
        '"C:\\Program Files\\nodejs\\node.exe" a.js',
        'git.exe status',
        'ls WINWORD.EXE',
        'cat a.exe.txt',
    ]) assert.equal(kind(c), null, c);
});

test('common Windows console tools named .exe stay allowed', () => {
    for (const c of [
        'where.exe node',
        'taskkill.exe /F /PID 123',
        'tasklist.exe /FI "IMAGENAME eq node.exe"',
        'findstr.exe /s foo *.js',
        'robocopy.exe src dst /E',
        'xcopy.exe a b /s',
        'ipconfig.exe /all',
        'ping.exe -n 1 localhost',
        'whoami.exe',
        'hostname.exe',
        'tar.exe -xf a.tar',
        '"C:\\Windows\\System32\\where.exe" node',
        'cd x && robocopy.exe a b',
        'echo hi | findstr.exe hi',
    ]) assert.equal(kind(c), null, c);
});

test('allowing console tools does not let a GUI exe through', () => {
    for (const c of ['notepad.exe', 'cd x && WINWORD.EXE a.docx', 'whereis.exe', 'mytar.exe'])
        assert.equal(kind(c), 'launch', c);
});

// guard-13: a tool whose own flag or subcommand runs a program, script or build
// rule the caller names is a launcher, so its .exe is a launch. One test per name.
const LAUNCHERS = {
    uv: 'uv.exe run notepad',
    uvx: 'uvx.exe some-tool',
    pip: 'pip.exe install ./pkg',
    pytest: 'pytest.exe tests',
    pylint: 'pylint.exe --load-plugins x lib',
    docker: 'docker.exe run -it img',
    kubectl: 'kubectl.exe exec pod -- sh',
    helm: 'helm.exe install x ./chart',
    terraform: 'terraform.exe apply',
    dotnet: 'dotnet.exe run',
    cargo: 'cargo.exe run',
    rustc: 'rustc.exe -C linker=x a.rs',
    go: 'go.exe run .',
    java: 'java.exe -jar a.jar',
    javac: 'javac.exe -processorpath p A.java',
    mvn: 'mvn.exe exec:exec',
    gradle: 'gradle.exe run',
    make: 'make.exe all',
    cmake: 'cmake.exe -E env x',
    ninja: 'ninja.exe',
    gcc: 'gcc.exe -wrapper x a.c',
    clang: 'clang.exe -fuse-ld=x a.c',
    deno: 'deno.exe run a.ts',
    bun: 'bun.exe run a.ts',
    yarn: 'yarn.exe run x',
    pnpm: 'pnpm.exe exec x',
    rg: 'rg.exe --pre x foo',
    fd: 'fd.exe -x notepad',
    sqlite3: 'sqlite3.exe a.db',
    psql: 'psql.exe -c select',
    magick: 'magick.exe a.png b.pdf',
    winget: 'winget.exe install x',
};

for (const [name, command] of Object.entries(LAUNCHERS)) {
    test(name + '.exe can start a program it is told to, so it is a launch', () => {
        assert.equal(kind(command), 'launch', command);
    });
}

test('the tools that only format, check, convert or fetch stay allowed', () => {
    for (const c of [
        'ruff.exe check .',
        'black.exe --check .',
        'isort.exe --check .',
        'mypy.exe lib',
        'flake8.exe .',
        'pyright.exe',
        'rustfmt.exe src/main.rs',
        'gofmt.exe -l .',
        'tsc.exe -p .',
        'jq.exe .a f.json',
        'wget.exe -q https://example.com/a',
        '7z.exe x a.7z',
        'ffmpeg.exe -i a.mp4 b.mp4',
        'ffprobe.exe a.mp4',
    ]) assert.equal(kind(c), null, c);
});
