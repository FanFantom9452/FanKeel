'use strict';

// Design §6 (task-20261118T051205): hooks/guard.js refuses a
// fankeel:fankeel-mockup dispatch while this task's design.md has no
// `## Situation` with a `confirmed:` line, as lib/situation.js
// situationProblem judges it. Every other agent type is untouched.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'guard.js');
const SID = 'aaaaaaaa-0000-4000-8000-0000000000f6';
const STARTED = '2026-11-18T05:12:05.000Z';

function project(design) {
    const root = tmp('fankeel-guard-situation-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify({
        task: 'x', claims: [], stage: 'design', active: true, started: STARTED, updated: STARTED,
    }));
    const dir = path.join(root, '.fankeel', 'build', 'task-20261118T051205');
    fs.mkdirSync(dir, { recursive: true });
    if (design !== null) fs.writeFileSync(path.join(dir, 'design.md'), design);
    return root;
}

function dispatch(root, type, extra) {
    const out = execFileSync(process.execPath, [HOOK], {
        input: JSON.stringify(Object.assign({
            session_id: SID, cwd: root, tool_name: 'Agent',
            tool_input: { subagent_type: type, description: 'mockup', prompt: 'draw the now page' },
        }, extra)),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: tmp('fankeel-guard-situation-cfg-') }),
    });
    return out ? JSON.parse(out).hookSpecificOutput : null;
}

const MOCKUP = 'fankeel:fankeel-mockup';
const NO_SECTION = '# design\n\n## Use\n\n- When a gate waits, guest wants to answer it.\n';
const UNCONFIRMED = '# design\n\n## Situation\n\n誰：PM，任務之間抽空看 30 秒。\n首頁要回答：有沒有事卡在我身上。\n\n## Use\n';
const CONFIRMED = '# design\n\n## Situation\n\n誰：PM，任務之間抽空看 30 秒。\n首頁要回答：有沒有事卡在我身上。\nvolume: now 12 · year 40 · payload 30 KB — fixture\nconfirmed: 有沒有事卡在我身上\nmockup: one · phone no — 使用者：「直接畫一張」\n\n## Use\n';
const NO_ENTRY = CONFIRMED.replace('mockup: one · phone no — 使用者：「直接畫一張」\n', '');

test('a mockup dispatch with no design.md, no ## Situation or no confirmed: line is refused', () => {
    for (const design of [null, NO_SECTION, UNCONFIRMED]) {
        const h = dispatch(project(design), MOCKUP);
        assert.ok(h && h.permissionDecision === 'deny', String(design));
        assert.match(h.permissionDecisionReason, /^fankeel: .*fankeel-mockup/);
        assert.match(h.permissionDecisionReason, /before the situation is confirmed/);
    }
});

test('a confirmed ## Situation with its mockup: line lets the mockup go', () => {
    assert.equal(dispatch(project(CONFIRMED), MOCKUP), null);
});

test('a confirmed ## Situation with no mockup: line is refused, and the refusal names gate A', () => {
    const h = dispatch(project(NO_ENTRY), MOCKUP);
    assert.equal(h.permissionDecision, 'deny');
    assert.match(h.permissionDecisionReason, /^fankeel: no fankeel-mockup/);
    assert.match(h.permissionDecisionReason, /`mockup:/);
});

test('a last ## Situation with a mockup: line but no confirmed: line is refused before the entry gate is read', () => {
    const h = dispatch(project(UNCONFIRMED.replace('\n\n## Use', '\nmockup: one · phone no — 使用者：「直接畫一張」\n\n## Use')), MOCKUP);
    assert.ok(h && h.permissionDecision === 'deny');
    assert.match(h.permissionDecisionReason, /before the situation is confirmed/);
    assert.match(h.permissionDecisionReason, /no `confirmed:` line/);
});

test('the Task tool name and a dispatch from inside a subagent are checked the same way', () => {
    assert.equal(dispatch(project(UNCONFIRMED), MOCKUP, { tool_name: 'Task' }).permissionDecision, 'deny');
    const fromBrain = dispatch(project(UNCONFIRMED), MOCKUP, { agent_id: 'agt_07', agent_type: 'fankeel:fankeel-brain' });
    assert.equal(fromBrain.permissionDecision, 'deny');
});

test('other agent types are not asked about the situation', () => {
    assert.equal(dispatch(project(null), 'fankeel:fankeel-reviewer'), null);
    assert.equal(dispatch(project(null), 'fankeel:fankeel-render-reviewer'), null);
});
