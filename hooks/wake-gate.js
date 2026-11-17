#!/usr/bin/env node
'use strict';

// PreToolUse on SendMessage, beside hooks/relay-cap.js (handback-1). A
// SendMessage to an agent that has already handed back resumes it, and the
// report it hands back the second time does not reach the controller: the
// 2026-11-17 judgement (docs/90-agent/judgements/2026-11-17-two-live-sessions-cause.md)
// lost two mockup reports and a brain's reply that way. Such a send is refused
// and a fresh dispatch asked for, except to a fankeel-brain or a
// fankeel-judge: `Workflow returned:`, gate answers, commit relays and a
// second-round judge all go to an agent that has handed back, and their
// second report does arrive (docs/90-agent/judgements/2026-11-17-six-fixes-design.md,
// item 4 b).
//
// Passed without a word: no active task, a `to` that is a name rather than an
// agent id, no spawn record to read the type from (hooks/mod.ts writes one per
// Agent call), no transcript, no hand-back in it. Exit 0 on every path.

const fs = require('node:fs');
const path = require('node:path');
const registry = require('../lib/registry.js');
const { run, parse, refuse } = require('../lib/hook.js');
const { handedBack } = require('../lib/handoff.js');
const { readObject } = require('../lib/json.js');
const { sessionDirOf } = require('../lib/usage.js');
const { baseAgent } = require('../lib/agentfile.js');

// An agent id as the harness prints it (`agentId: <id>`); a name such as
// `reviewer-1` is not one, and is left alone.
const AGENT_ID = /^[0-9a-z]+$/;
const WAKEABLE = new Set(['fankeel-brain', 'fankeel-judge']);

function main(raw) {
    const payload = parse(raw);
    if (!payload) return;
    const input = payload.tool_input;
    const to = input && typeof input.to === 'string' ? input.to.trim() : '';
    if (!AGENT_ID.test(to)) return;
    const root = registry.rootFor(payload);
    const mine = registry.readSession(root, payload.session_id);
    if (!mine || mine.active !== true) return;
    const rec = readObject(path.join(root, '.fankeel', 'build', 'spawn', to + '.json'));
    if (!rec || typeof rec.subagentType !== 'string' || !rec.subagentType) return;
    const type = baseAgent(rec.subagentType);
    if (WAKEABLE.has(type)) return;
    const dir = sessionDirOf(payload.transcript_path);
    if (!dir) return;
    const file = path.join(dir, 'subagents', 'agent-' + to + '.jsonl');
    if (!fs.existsSync(file) || !handedBack(file, 0)) return;
    refuse('fankeel: agent ' + to + ' (' + type + ') has already handed back. A SendMessage resumes it, and the report it hands back '
        + 'the second time does not reach you (handback-1). Dispatch a fresh ' + type + ' instead, and give it the old transcript, '
        + file + ', and the paths of what the old one wrote, so it picks up where that one stopped.');
}

run(main);
