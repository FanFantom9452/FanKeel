'use strict';
// docs/90-agent/plans/2026-11-16-neighbour-notify-design.md 證明做完 stop:
// a stop whose `next` waits on a live neighbour with no waitingFor is refused
// once with the wait line; with waitingFor, or on the second try, it is not.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'stop.js');
const PLUGIN = path.resolve(__dirname, '..').replace(/\\/g, '/');
const A = 'aaaaaaaa-0000-4000-8000-0000000000a1';
const B = 'bbbbbbbb-0000-4000-8000-0000000000b2';
const NEXT = '等 bbbbbbbb：B land';
const LINE = 'wait: run in background, then end the turn — node ' + PLUGIN + '/scripts/wait.js --for ' + B
    + ' --why "' + NEXT + '" --session ' + A;

const ago = (ms) => new Date(Date.now() - ms).toISOString();

function seed(root, id, over) {
    const dir = path.join(root, '.fankeel', 'sessions');
    fs.mkdirSync(dir, { recursive: true });
    const data = Object.assign({
        task: 'task of ' + id.slice(0, 8),
        claims: [],
        stage: 'build',
        active: true,
        started: ago(2 * 3600e3),
        updated: ago(60e3),
    }, over);
    fs.writeFileSync(path.join(dir, id + '.json'), JSON.stringify(data, null, 2) + '\n');
}

function project(aOver, bOver) {
    const root = tmp('fankeel-stop-neighbour-');
    seed(root, A, Object.assign({ next: NEXT }, aOver));
    seed(root, B, bOver || {});
    const transcript = path.join(root, 'transcript.jsonl');
    fs.writeFileSync(transcript, JSON.stringify({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'text', text: '暫停，等 B land' }] } }) + '\n');
    return { root, transcript };
}

function fire({ root, transcript }, extra) {
    return execFileSync(process.execPath, [HOOK], {
        input: JSON.stringify(Object.assign({ session_id: A, cwd: root, hook_event_name: 'Stop', stop_hook_active: false, transcript_path: transcript }, extra)),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: tmp('fankeel-cfg-'), FANKEEL_SERVE: 'off' }),
    });
}

test('a stop whose next waits on a live neighbour, with no waitingFor, is refused with the wait line', () => {
    const out = JSON.parse(fire(project({})));
    assert.equal(out.decision, 'block');
    assert.equal(out.reason, LINE);
});

test('a stop already marked waitingFor is not refused for the neighbour', () => {
    const out = fire(project({ waitingFor: { session: B, why: NEXT, since: ago(30e3), pid: process.pid } }));
    assert.doesNotMatch(out, /wait\.js --for/);
});

test('the second try, after a refusal, goes through', () => {
    assert.equal(fire(project({}), { stop_hook_active: true }), '');
});

test('a next naming a stood-down neighbour, or this session itself, is not refused for it', () => {
    assert.doesNotMatch(fire(project({}, { active: false })), /wait\.js --for/);
    assert.doesNotMatch(fire(project({ next: '等 aaaaaaaa：myself' })), /wait\.js --for/);
});

// A wait that has run out (or woke on the neighbour) is the pause served: the
// session's next turn end is not refused again for the same `next`.
test('refused once, then wait.js ran and exited: the next stop is not refused again', () => {
    const p = project({});
    assert.equal(JSON.parse(fire(p)).decision, 'block');
    const WAIT = path.join(__dirname, '..', 'scripts', 'wait.js');
    const r = require('node:child_process').spawnSync(process.execPath,
        [WAIT, '--for', B, '--why', NEXT, '--session', A, '--root', p.root, '--max', '1', '--poll', '100'],
        { encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: tmp('fankeel-cfg-') }) });
    assert.equal(r.status, 3, r.stdout + r.stderr);
    assert.doesNotMatch(fire(p), /wait\.js --for/);
});

test('a next set after the wait ended is refused again', () => {
    const p = project({});
    const WAIT = path.join(__dirname, '..', 'scripts', 'wait.js');
    require('node:child_process').spawnSync(process.execPath,
        [WAIT, '--for', B, '--why', NEXT, '--session', A, '--root', p.root, '--max', '1', '--poll', '100'], { encoding: 'utf8' });
    seed(p.root, A, { next: NEXT + ' 再等' });
    assert.equal(JSON.parse(fire(p)).decision, 'block');
});
