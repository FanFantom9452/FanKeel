'use strict';
// docs/90-agent/todo/mockup-tune-1.md: while an AskUserQuestion is open the
// user sends a change from the mockup toolbar; the queue sat at `queued` and
// nobody noticed. The prompt hook and the post-AskUserQuestion hook now name
// the requests waiting for the page being served.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { pendingNote } = require('../lib/tunenote.js');
const tmp = require('./tmp.js');

const INJECT = path.join(__dirname, '..', 'hooks', 'inject.js');
const RESUME = path.join(__dirname, '..', 'hooks', 'resume.js');
const MINE = 'aaaaaaaa-0000-4000-8000-000000000001';
const NOW = Date.parse('2026-11-04T12:00:00.000Z');

function project(rows, serve) {
    const root = tmp('fankeel-tune-pending-');
    const tune = path.join(root, '.fankeel', 'build', 'tune');
    fs.mkdirSync(tune, { recursive: true });
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.mkdirSync(path.join(root, 'site'));
    fs.writeFileSync(path.join(tune, 'queue.jsonl'), rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
    if (serve !== null) fs.writeFileSync(path.join(tune, 'serve.json'), JSON.stringify(serve || { port: 1, dir: path.join(root, 'site'), proxy: null, pid: 1 }) + '\n');
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', MINE + '.json'), JSON.stringify({
        task: 'station token chart', stage: 'design', route: ['survey', 'design', 'plan', 'build', 'verify', 'land'], active: true,
        started: '2026-11-04T09:30:12.345Z', updated: new Date().toISOString(),
    }) + '\n');
    return root;
}
const queued = (id, file, note, at) => ({ id, status: 'queued', page: file, file, block: 'a', note, at: at || '2026-11-04T11:00:00.000Z' });

test('pendingNote names the waiting requests of the served page, the note cut at 60 characters', () => {
    const long = 'session-head 超出版面 ' + 'z'.repeat(80);
    const root = project([
        queued('r-0075', 'old/diagrams.html', 'other page'),
        queued('r-0076', 'site/session-head.html', long),
        { id: 'r-0077', status: 'queued', page: 'site/b.html', file: 'site/b.html', note: 'taken one', at: '2026-11-04T11:01:00.000Z' },
        { id: 'r-0077', status: 'taken', at: '2026-11-04T11:02:00.000Z' },
    ]);
    const note = pendingNote(root, '/p', NOW);
    assert.match(note, /^fankeel: 1 tune request\(s\) from the mockup toolbar are waiting: r-0076 site\/session-head\.html session-head 超出版面 z+;? ?/);
    assert.ok(!note.includes('r-0075') && !note.includes('r-0077'));
    assert.ok(!note.includes('z'.repeat(60)), 'the note is cut at 60 characters');
    assert.ok(note.includes('node /p/scripts/tune.js wait'));
});

test('pendingNote lists three and counts the rest', () => {
    const rows = [1, 2, 3, 4, 5].map((n) => queued('r-000' + n, 'site/p.html', 'n' + n));
    const note = pendingNote(project(rows), '/p', NOW);
    assert.match(note, /^fankeel: 5 tune request\(s\)/);
    assert.match(note, /… 2 more/);
});

test('pendingNote is empty with no serve record, with nothing queued, or when the request is over a day old', () => {
    assert.equal(pendingNote(project([queued('r-1', 'site/p.html', 'x')], null), '/p', NOW), '');
    assert.equal(pendingNote(project([{ id: 'r-1', status: 'done', file: 'site/p.html', at: '2026-11-04T11:00:00.000Z' }]), '/p', NOW), '');
    assert.equal(pendingNote(project([queued('r-1', 'site/p.html', 'x', '2026-11-02T11:00:00.000Z')]), '/p', NOW), '');
    assert.equal(pendingNote(tmp('fankeel-tune-none-'), '/p', NOW), '');
});

const env = () => Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: tmp('fankeel-cfg-'), FANKEEL_SERVE: 'off' });

test('the prompt hook carries the waiting request id', () => {
    const root = project([queued('r-0076', 'site/session-head.html', 'tab-overview hover', new Date().toISOString())]);
    const jsonl = path.join(tmp('fankeel-tx-'), 's.jsonl');
    fs.writeFileSync(jsonl, '');
    const out = execFileSync(process.execPath, [INJECT], { input: JSON.stringify({ session_id: MINE, cwd: root, transcript_path: jsonl, prompt: 'go on' }), encoding: 'utf8', env: env() });
    assert.match(JSON.parse(out).hookSpecificOutput.additionalContext, /1 tune request\(s\) from the mockup toolbar are waiting: r-0076 site\/session-head\.html tab-overview hover/);
});

test('the hook that follows an answered AskUserQuestion carries it too', () => {
    const root = project([queued('r-0076', 'site/session-head.html', 'tab-overview hover', new Date().toISOString())]);
    const out = execFileSync(process.execPath, [RESUME], {
        input: JSON.stringify({ session_id: MINE, cwd: root, hook_event_name: 'PostToolUse', tool_name: 'AskUserQuestion', tool_input: { questions: [] }, tool_response: { answers: {} } }),
        encoding: 'utf8', env: env(),
    });
    const parsed = JSON.parse(out).hookSpecificOutput;
    assert.equal(parsed.hookEventName, 'PostToolUse');
    assert.match(parsed.additionalContext, /r-0076 site\/session-head\.html tab-overview hover/);
});
