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
