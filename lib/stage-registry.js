'use strict';

// The pure logic behind scripts/stage-registry.js: every stage's rules
// reduced to what another tool can check without parsing prose — the
// sentence that gates entry to its skill, the sentence that gates leaving
// it, and how many bytes the injected block spends today, whole and in the
// three parts lib/render.js caps (HEADER_CAP, ALWAYS_CAP, STAGE_CAP).
//
// Sized at a reference plugin root rather than this checkout's, for the
// same reason tests/render.test.js does at its own REFERENCE_ROOT: the real
// output grows by wherever fankeel happens to be installed, and a number
// that moved with the install path would never deep-equal between two
// checkouts of the same commit. BLOCK_CAP in lib/render.js is set against the
// same reference, which is what makes `prompt_bytes <= prompt_byte_budget`
// mean anything.

const fs = require('node:fs');
const path = require('node:path');
const { NAMES, byName } = require('./stages.js');
const { render, bytesAtReference, blockParts, BLOCK_CAP } = require('./render.js');

const NOW = Date.parse('2026-08-21T12:00:00.000Z');
const ago = (ms) => new Date(NOW - ms).toISOString();
const MINE = 'aaaaaaaa-0000-4000-8000-000000000001';
const FULL_ROUTE = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];

// The worst case tests/inject-caps.test.js measures against: every
// `when` rule crossed both ways, because the profile that turns one on is
// also the one that binds against the cap.
const PROFILES = [true, false, 'cited'].flatMap((archive) => [false, 'opus'].map((mockup) => ({
    values: { 'land.integration': 'merge', 'land.push': false, 'land.archivePlan': archive, guard: 'ask', 'dispatch.floor': 'sonnet', 'judge.model': 'fable', 'design.mockup': mockup },
})));

function entryFor(stage) {
    return {
        mine: { sessionId: MINE, data: { task: 'rework the colour ramp', claims: ['statusline.ps1', 'statusline.sh'], stage, class: 'architectural', route: FULL_ROUTE, active: true, started: ago(2 * 3600e3), updated: ago(60e3) } },
        others: [], now: NOW,
    };
}

// The worst of the six profile crossings, per part and whole, in UTF-8 bytes
// at a 59-character root. Each part is its own worst, so the three can come
// from different crossings and need not add up to `total`.
function promptParts(stage) {
    const worst = { header: 0, always: 0, own: 0, total: 0 };
    for (const profile of PROFILES) {
        const out = render(Object.assign({ profile }, entryFor(stage)));
        const parts = blockParts(out);
        if (!parts) throw new Error(stage + ': the block has no `stage rules:` line followed by ALWAYS to cut at');
        for (const k of ['header', 'always', 'own']) if (parts[k] > worst[k]) worst[k] = parts[k];
        const size = bytesAtReference(out);
        if (size > worst.total) worst.total = size;
    }
    return worst;
}

// The tail of the rule that reads `Read the fankeel-<stage> skill on entry:
// ...` — every stage carries exactly one, checked by
// tests/stages.test.js's own coverage of that rule.
function entryCondition(stage) {
    const re = new RegExp('^Read the fankeel-' + stage + ' skill on entry:\\s*(.+)$');
    for (const rule of byName(stage).rules) {
        const m = re.exec(rule);
        if (m) return m[1].trim();
    }
    return null;
}

// The first sentence of the `**Done when**` paragraph, without the markdown
// bold markers. Stops at the first period followed by a capital letter,
// `*` or a backtick — every stage's inline code (`` `skipped:` ``,
// `` `TODO.md` ``) contains no period-then-space, so none of those false-
// trigger the boundary.
function stopCondition(root, stage) {
    const file = path.join(root, 'skills', 'fankeel-' + stage, 'SKILL.md');
    const text = fs.readFileSync(file, 'utf8');
    const m = /\*\*Done when\*\*\s+([\s\S]+?\.)\s+[A-Z*`]/.exec(text);
    return m ? ('Done when ' + m[1].replace(/\s+/g, ' ')) : null;
}

function buildRegistry(root) {
    const stages = NAMES.map((name) => {
        const entry_condition = entryCondition(name);
        const stop_condition = stopCondition(root, name);
        if (!entry_condition) throw new Error(name + ' names no "Read the fankeel-' + name + ' skill on entry:" rule');
        if (!stop_condition) throw new Error('skills/fankeel-' + name + '/SKILL.md carries no "**Done when**" sentence');
        const parts = promptParts(name);
        return {
            name,
            entry_condition,
            stop_condition,
            prompt_bytes: parts.total,
            prompt_byte_budget: BLOCK_CAP,
            prompt_parts: { header: parts.header, always: parts.always, own: parts.own },
        };
    });
    return { generated_by: 'scripts/stage-registry.js', stages };
}

module.exports = { buildRegistry, promptParts };
