'use strict';
// docs/90-agent/plans/2026-11-24-handoff-upstream-design.md §5-§7: a task whose
// TODO cites judgements leaves survey, design and verify only once the stage's
// report shows the upstream was read, compared, and checked row by row.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const { handoffPath } = require('../lib/handoff.js');
const tmp = require('./tmp.js');
const { answerGate } = require('./gate-answered.js');

const TASK = path.join(__dirname, '..', 'scripts', 'task.js');
const A = 'aaaaaaaa-5050-4050-8050-505050505050';
const JUDGEMENT = 'docs/90-agent/judgements/2026-11-23-demo-rule.md';
const TODO_FILE = 'docs/90-agent/todo/demo-1.md';

function task(dir, args) {
    answerGate(dir, args, A);
    const cfg = path.join(dir, 'cfg');
    return execFileSync(process.execPath, [TASK, ...args, '--session', A, '--root', dir, '--claude-dir', cfg],
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], cwd: dir, env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) });
}

// A project whose TODO demo-1 cites judgement 108 (cites: false leaves the link out).
function project(route, cites) {
    const dir = tmp('fankeel-task-upstream-');
    fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'docs', '90-agent', 'todo'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'docs', '90-agent', 'judgements'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [
        { path: 'docs', role: 'reference', depth: 1 },
        { path: 'docs/90-agent/todo', role: 'todo' },
        { path: 'docs/90-agent/judgements', role: 'report' }] }));
    fs.writeFileSync(path.join(dir, JUDGEMENT), '# 108 — 示範判決\n\n不採用「一題多選、每張圖一個選項」。\n');
    const link = cites === false ? '' : '- 現行：[2026-11-23-demo-rule](../judgements/2026-11-23-demo-rule.md)（判決 108）。\n\n';
    fs.writeFileSync(path.join(dir, TODO_FILE),
        '---\nlabel: demo\ntitle: 示範｜有上游\nstate: ready\n---\n\n' + link
        + '使用者原話（2026-11-23）：\n「不要一題多選」\n\n完成條件：示範。\n');
    task(dir, ['start', '--task', 'check upstream', '--route', route, '--todo', 'demo-1']);
    return dir;
}

function report(dir, stage, text) {
    const file = handoffPath(dir, registry.readSession(dir, A), stage);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
}

function refused(dir, args, re) {
    assert.throws(() => task(dir, args), (e) => re.test(String(e.stdout) + String(e.stderr)));
}

const SURVEY_OK = '# Survey\n\nreads:\n- ' + JUDGEMENT + ' — 判決 108\n- ' + TODO_FILE + ' — the TODO\n\n';

function atDesign() {
    const dir = project('survey,design,plan');
    report(dir, 'survey', SURVEY_OK);
    task(dir, ['stage', 'design']);
    return dir;
}

const UPSTREAM_LINE = 'upstream: cold read: 0 MISSING, 0 CHANGED, 0 bad cite — scratch/reply-1.md';

test('survey is not left while its reads: block misses a judgement the TODO cites', () => {
    const dir = project('survey,design,plan');
    report(dir, 'survey', '# Survey\n\nreads:\n- ' + TODO_FILE + ' — the TODO\n\n');
    refused(dir, ['stage', 'design'], new RegExp('^fankeel — survey not left: reads: misses ' + JUDGEMENT + '$', 'm'));
    assert.equal(registry.readSession(dir, A).stage, 'survey');
});

test('survey with no report at all misses every judgement', () => {
    const dir = project('survey,design,plan');
    refused(dir, ['stage', 'design'], /^fankeel — survey not left: reads: misses /m);
});

test('survey leaves once reads: names the judgement, backticked or not', () => {
    const dir = project('survey,design,plan');
    report(dir, 'survey', '# Survey\n\nreads:\n- `' + JUDGEMENT + '` — 判決 108\n\n');
    assert.match(task(dir, ['stage', 'design']), /^fankeel — survey to design/m);
    assert.equal(registry.readSession(dir, A).stage, 'design');
});

test('design is not left without an upstream: line', () => {
    const dir = atDesign();
    report(dir, 'design', '# Design\n\nno line here.\n');
    refused(dir, ['stage', 'plan'], /^fankeel — design not left: no upstream: line$/m);
    assert.equal(registry.readSession(dir, A).stage, 'design');
});

test('an upstream: line inside a fence is quoted evidence, not the line', () => {
    const dir = atDesign();
    fs.mkdirSync(path.join(dir, 'scratch'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'scratch', 'reply-1.md'), 'clean\n');
    report(dir, 'design', '# Design\n\n```\n' + UPSTREAM_LINE + '\n```\n');
    refused(dir, ['stage', 'plan'], /^fankeel — design not left: no upstream: line$/m);
});

test('design is not left when the upstream: line names a reply that is not there', () => {
    const dir = atDesign();
    report(dir, 'design', '# Design\n\n' + UPSTREAM_LINE + '\n');
    refused(dir, ['stage', 'plan'], /^fankeel — design not left: upstream: reply scratch\/reply-1\.md not found$/m);
});

test('design leaves once the upstream: line and its reply are there', () => {
    const dir = atDesign();
    fs.mkdirSync(path.join(dir, 'scratch'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'scratch', 'reply-1.md'), 'clean\n');
    report(dir, 'design', '# Design\n\n' + UPSTREAM_LINE + '\n');
    assert.match(task(dir, ['stage', 'plan']), /^fankeel — design to plan/m);
    assert.equal(registry.readSession(dir, A).stage, 'plan');
});

test('verify is not left without the upstream table, and leaves with it', () => {
    const dir = project('verify,audit');
    report(dir, 'verify', '# Verify\n\nall green.\n');
    refused(dir, ['stage', 'audit'], /^fankeel — verify not left: no upstream table$/m);
    assert.equal(registry.readSession(dir, A).stage, 'verify');
    report(dir, 'verify', '# Verify\n\n| 上游 path:行 | 證據 |\n|---|---|\n| ' + JUDGEMENT + ':3 | tests/x.test.js:10 |\n');
    assert.match(task(dir, ['stage', 'audit']), /^fankeel — verify to audit/m);
});

test('a TODO that cites no judgement holds no stage', () => {
    const dir = project('survey,design,plan', false);
    report(dir, 'survey', '# Survey\n\nnothing to read.\n');
    task(dir, ['stage', 'design']);
    report(dir, 'design', '# Design\n\nno line here.\n');
    assert.match(task(dir, ['stage', 'plan']), /^fankeel — design to plan/m);
});

test('going back from design is not held by a missing upstream: line', () => {
    const dir = atDesign();
    report(dir, 'design', '# Design\n\nno line here.\n');
    task(dir, ['stage', 'survey']);
    assert.equal(registry.readSession(dir, A).stage, 'survey');
});
