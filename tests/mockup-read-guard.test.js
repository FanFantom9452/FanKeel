'use strict';

// R1 (task-20261129T142248, docs/90-agent/plans/2026-11-29-handoff-sweep-design.md §1):
// past the entry gate, a fankeel:fankeel-mockup dispatch is refused until this
// session's transcript shows a Read of skills/fankeel-design/mockup.md.
// `mockup: none` is refused earlier by lib/situation.js entryProblem, so this
// check never runs there.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'guard.js');
const SID = 'aaaaaaaa-0000-4000-8000-0000000000a1';
const AGENT = 'a1b2c3d4e5f6';
const STARTED = '2026-11-29T14:22:48.000Z';
const MOCKUP = 'fankeel:fankeel-mockup';
const GUIDE = /skills\/fankeel-design\/mockup\.md/;

const situation = (line) => ['## Situation', '', '誰：PM，任務之間抽空看 30 秒。', 'Q1. 有沒有事卡在我身上？',
    'volume: now 12 · year 40 · payload 30 KB — fixture', 'confirmed: 對，照這樣', line].join('\n');
const design = (line) => ['# design', '', situation(line), '', '## Approach', '', '照情境做。'].join('\n');
const ONE = 'mockup: one · phone no — 使用者：「直接畫一張」';
const NONE = 'mockup: none · phone no — 使用者：「這次不畫」';

function project(text) {
    const root = tmp('fankeel-mockup-read-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify({
        task: 'x', claims: [], stage: 'design', active: true, started: STARTED, updated: STARTED,
    }));
    const dir = path.join(root, '.fankeel', 'build', 'task-20261129T142248');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'design.md'), text);
    return root;
}

const read = (file) => JSON.stringify({ type: 'assistant', message: { role: 'assistant', content: [
    { type: 'tool_use', id: 'toolu_' + file.length, name: 'Read', input: { file_path: file } },
] } });
const said = (text) => JSON.stringify({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'text', text }] } });

// Writes the main transcript (and, given `agentLines`, the subagent's) and returns its path.
function transcripts(mainLines, agentLines) {
    const dir = tmp('fankeel-mockup-read-tx-');
    const main = path.join(dir, SID + '.jsonl');
    fs.writeFileSync(main, mainLines.join('\n') + '\n');
    if (agentLines) {
        const sub = path.join(dir, SID, 'subagents');
        fs.mkdirSync(sub, { recursive: true });
        fs.writeFileSync(path.join(sub, 'agent-' + AGENT + '.jsonl'), agentLines.join('\n') + '\n');
    }
    return main;
}

function dispatch(text, extra) {
    const root = project(text);
    const out = execFileSync(process.execPath, [HOOK], {
        input: JSON.stringify(Object.assign({
            session_id: SID, cwd: root, tool_name: 'Agent',
            tool_input: { subagent_type: MOCKUP, description: 'mockup', prompt: 'draw the now page' },
        }, extra)),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: tmp('fankeel-mockup-read-cfg-') }),
    });
    return out ? JSON.parse(out).hookSpecificOutput : null;
}

test('mockup: one with a transcript that never read mockup.md is refused, naming the file', () => {
    const tx = transcripts([said('先畫一張'), read('F:/p/skills/fankeel-design/design-guide.md')]);
    const h = dispatch(design(ONE), { transcript_path: tx });
    assert.ok(h && h.permissionDecision === 'deny', 'expected a deny');
    assert.match(h.permissionDecisionReason, /^fankeel: no fankeel-mockup/);
    assert.match(h.permissionDecisionReason, GUIDE);
});

test('mockup: one with a Read of mockup.md in the transcript lets the dispatch go (Windows path too)', () => {
    assert.equal(dispatch(design(ONE), { transcript_path: transcripts([read('/home/u/fankeel-dist/skills/fankeel-design/mockup.md')]) }), null);
    assert.equal(dispatch(design(ONE), { transcript_path: transcripts([read('F:\\ymlab\\fankeel-dist\\skills\\fankeel-design\\mockup.md')]) }), null);
});

test('a subagent dispatch passes on a Read in its own transcript', () => {
    const tx = transcripts([said('design brain 在跑')], [read('F:/ymlab/fankeel-dist/skills/fankeel-design/mockup.md')]);
    assert.equal(dispatch(design(ONE), { transcript_path: tx, agent_id: AGENT, agent_type: 'fankeel:fankeel-brain' }), null);
    const none = transcripts([said('design brain 在跑')], [said('沒讀')]);
    const h = dispatch(design(ONE), { transcript_path: none, agent_id: AGENT, agent_type: 'fankeel:fankeel-brain' });
    assert.ok(h && h.permissionDecision === 'deny');
    assert.match(h.permissionDecisionReason, GUIDE);
});

test('mockup: none is refused by the entry gate, never by the read check', () => {
    const h = dispatch(design(NONE), { transcript_path: transcripts([said('沒讀')]) });
    assert.ok(h && h.permissionDecision === 'deny');
    assert.match(h.permissionDecisionReason, /`mockup: none`/);
    assert.doesNotMatch(h.permissionDecisionReason, GUIDE);
});

test('no transcript to read lets the dispatch go, as before', () => {
    assert.equal(dispatch(design(ONE), {}), null);
    assert.equal(dispatch(design(ONE), { transcript_path: path.join(tmp('fankeel-mockup-read-gone-'), 'gone.jsonl') }), null);
});
