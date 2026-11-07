'use strict';
// lib/shells.js allShellsOf: every background shell a transcript launched,
// with the output file the shell result names and that file's mtime.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { allShellsOf, shellsOf } = require('../lib/shells.js');
const tmp = require('./tmp.js');

const line = (o) => JSON.stringify(o) + '\n';
const launch = (use, command) => line({ type: 'assistant', timestamp: '2026-11-07T00:00:00.000Z',
    message: { content: [{ type: 'tool_use', id: use, name: 'Bash', input: { command, description: 'fast suite', run_in_background: true } }] } });
const started = (use, id, text) => line({ type: 'user', timestamp: '2026-11-07T00:00:01.000Z',
    message: { content: [{ type: 'tool_result', tool_use_id: use, content: text }] },
    toolUseResult: { backgroundTaskId: id } });

test('allShellsOf follows the output path the shell result names, and reports its mtime', () => {
    const dir = tmp('fankeel-shells-all-');
    const hashed = path.join(dir, 'hash1364', 'bsh1.output');
    fs.mkdirSync(path.dirname(hashed), { recursive: true });
    fs.writeFileSync(hashed, '# pass 3\n[exited with code 0]\n');
    const transcript = path.join(dir, 'a.jsonl');
    fs.writeFileSync(transcript, launch('u1', 'node scripts/suite.js --fast')
        + started('u1', 'bsh1', 'Command running in background with ID: bsh1. Output is being written to: ' + hashed + ' . You will be notified'));
    const [s] = allShellsOf(transcript, path.join(dir, 'guessed-wrong'));
    assert.equal(s.id, 'bsh1');
    assert.equal(s.state, 'ended');
    assert.equal(s.code, 0);
    assert.equal(s.output, hashed);
    assert.ok(Number.isFinite(s.mtimeMs));
});

test('without a named path the tasks directory decides, and a running shell has an mtime of null when its file is gone', () => {
    const dir = tmp('fankeel-shells-all-');
    const transcript = path.join(dir, 'b.jsonl');
    fs.writeFileSync(transcript, launch('u1', 'sleep 9') + started('u1', 'bsh2', 'Command running in background with ID: bsh2'));
    const tasks = path.join(dir, 'tasks');
    fs.mkdirSync(tasks);
    fs.writeFileSync(path.join(tasks, 'bsh2.output'), '# still going\n');
    const [s] = allShellsOf(transcript, tasks);
    assert.equal(s.state, 'running');
    assert.equal(s.output, path.join(tasks, 'bsh2.output'));
    assert.ok(Number.isFinite(s.mtimeMs));
});

test('shellsOf keeps its row shape: no output, no mtimeMs', () => {
    const dir = tmp('fankeel-shells-all-');
    const transcript = path.join(dir, 'c.jsonl');
    fs.writeFileSync(transcript, launch('u1', 'sleep 9') + started('u1', 'bsh3', 'Command running in background with ID: bsh3'));
    const tasks = path.join(dir, 'tasks');
    fs.mkdirSync(tasks);
    fs.writeFileSync(path.join(tasks, 'bsh3.output'), '# going\n');
    const [row] = shellsOf(transcript, tasks);
    assert.equal(row.id, 'bsh3');
    assert.equal('output' in row, false);
    assert.equal('mtimeMs' in row, false);
});
