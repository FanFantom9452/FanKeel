'use strict';

// design §5 and Success criteria 1 (task-20261119T094337): past a confirmed
// `## Situation`, hooks/guard.js reads the entry gate's `mockup:` and
// `direction:` lines from the LAST Situation (lib/situation.js entryProblem)
// before it lets a fankeel:fankeel-mockup dispatch go.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'guard.js');
const SID = 'aaaaaaaa-0000-4000-8000-0000000000f7';
const STARTED = '2026-11-19T09:43:37.000Z';
const MOCKUP = 'fankeel:fankeel-mockup';

function project(design) {
    const root = tmp('fankeel-guard-entry-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify({
        task: 'x', claims: [], stage: 'design', active: true, started: STARTED, updated: STARTED,
    }));
    const dir = path.join(root, '.fankeel', 'build', 'task-20261119T094337');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'design.md'), design);
    return root;
}

function dispatch(design, prompt) {
    const root = project(design);
    const out = execFileSync(process.execPath, [HOOK], {
        input: JSON.stringify({
            session_id: SID, cwd: root, tool_name: 'Agent',
            tool_input: { subagent_type: MOCKUP, description: 'mockup', prompt },
        }),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: tmp('fankeel-guard-entry-cfg-') }),
    });
    return out ? JSON.parse(out).hookSpecificOutput : null;
}

const situation = (lines) => ['## Situation', '', '誰：PM，任務之間抽空看 30 秒。', 'Q1. 有沒有事卡在我身上？', 'confirmed: 對，照這樣'].concat(lines).join('\n');
const design = (...sections) => ['# design', ''].concat(sections.map((s) => s + '\n'), ['## Approach', '', '照情境做。']).join('\n');
const denied = (h, re) => {
    assert.ok(h && h.permissionDecision === 'deny', 'expected a deny');
    assert.match(h.permissionDecisionReason, /^fankeel: no fankeel-mockup/);
    if (re) assert.match(h.permissionDecisionReason, re);
};

test('a confirmed Situation with no mockup: line is refused, naming gate A and the line to write', () => {
    const h = dispatch(design(situation([])), 'draw the now page');
    denied(h, /`畫面草圖`/);
    assert.match(h.permissionDecisionReason, /`手機版`/);
    assert.match(h.permissionDecisionReason, /`草圖粗細`/);
    assert.match(h.permissionDecisionReason, /`mockup: <none\|one\|sketches 4/);
});

test('mockup: one · phone no lets a plain prompt go', () => {
    assert.equal(dispatch(design(situation(['mockup: one · phone no — 使用者：「直接畫一張」'])), 'draw the now page'), null);
});

test('mockup: none refuses every mockup', () => {
    denied(dispatch(design(situation(['mockup: none · phone no — 使用者：「這次不畫」'])), 'draw the now page'), /`mockup: none`/);
    denied(dispatch(design(situation(['mockup: none · phone no'])), 'direction sketch: A 時間軸 — 繞著時刻組織'));
});

test('mockup: sketches refuses a plain prompt until direction:, and lets a direction sketch: prompt go', () => {
    const sketches = situation(['mockup: sketches 4 layout · phone no — 使用者：「先看四個方向」']);
    denied(dispatch(design(sketches), 'draw the now page'), /`direction sketch:/);
    assert.equal(dispatch(design(sketches), 'direction sketch: A 時間軸 — 繞著時刻組織\nQ1. 有沒有事卡在我身上？'), null);
    const picked = situation(['mockup: sketches 4 layout · phone no — 使用者：「先看四個方向」', 'direction: A 時間軸 — 使用者：「A」（sketch-a.html）']);
    assert.equal(dispatch(design(picked), 'draw the now page from sketch-a.html'), null);
});

test('phone no refuses a prompt that asks to also draw a phone frame; a phone width lets it go', () => {
    denied(dispatch(design(situation(['mockup: one · phone no'])), 'Draw the now page. Also draw a phone frame at 390.'), /`phone no`/);
    assert.equal(dispatch(design(situation(['mockup: one · phone 390'])), 'Draw the now page. Also draw a phone frame at 390.'), null);
});

test('with two ## Situation sections the last one is read', () => {
    const old = situation(['mockup: one · phone no — 使用者：「直接畫一張」']);
    const now = situation(['mockup: none · phone no — 使用者：「這次不畫」']);
    denied(dispatch(design(old, now), 'draw the now page'), /`mockup: none`/);
    assert.equal(dispatch(design(now, old), 'draw the now page'), null);
    denied(dispatch(design(old, '## Situation\n\n誰：重新確認中。'), 'draw the now page'), /situation/i);
});

test('the Task tool name is checked the same way', () => {
    const root = project(design(situation(['mockup: none · phone no'])));
    const out = execFileSync(process.execPath, [HOOK], {
        input: JSON.stringify({ session_id: SID, cwd: root, tool_name: 'Task', tool_input: { subagent_type: MOCKUP, prompt: 'draw' } }),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: tmp('fankeel-guard-entry-cfg-') }),
    });
    assert.equal(JSON.parse(out).hookSpecificOutput.permissionDecision, 'deny');
});
