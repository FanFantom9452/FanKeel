'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'title.js');
function fire(payload, cwd) {
    const r = spawnSync(process.execPath, [HOOK], { input: JSON.stringify(payload), cwd, encoding: 'utf8',
        env: { ...process.env, CLAUDE_CONFIG_DIR: path.join(cwd, 'config'), CLAUDE_CODE_SUBAGENT_MODEL: '' } });
    assert.equal(r.status, 0);
    return r.stdout ? JSON.parse(r.stdout) : null;
}
function fixture() {
    const dir = tmp('title-auto-');
    const transcript = path.join(dir, 'projects', 'p', 'main.jsonl');
    fs.mkdirSync(path.dirname(transcript), { recursive: true });
    fs.writeFileSync(transcript, JSON.stringify({ type: 'assistant', message: { model: 'claude-opus-5-5', content: [] } }) + '\n');
    return { dir, transcript };
}
function call(f, mode) {
    return fire({ tool_name: 'Agent', cwd: f.dir, transcript_path: f.transcript, permission_mode: mode,
        tool_input: { subagent_type: 'general-purpose', description: 'look', prompt: 'p' } }, f.dir);
}

test('in auto mode an Agent call is left alone: no updatedInput', () => {
    assert.equal(call(fixture(), 'auto'), null);
});

test('outside auto mode the description is still rewritten', () => {
    const out = call(fixture(), 'default');
    assert.equal(out.hookSpecificOutput.updatedInput.description, 'opus 5.5 · inherit: look');
});
