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

test('a TODO with neither a judgement nor words holds no stage', () => {
    const dir = project('survey,design,plan', false);
    fs.writeFileSync(path.join(dir, TODO_FILE), '---\nlabel: demo\ntitle: 示範｜無上游\nstate: ready\n---\n\n完成條件：示範。\n');
    report(dir, 'survey', '# Survey\n\nnothing to read.\n');
    task(dir, ['stage', 'design']);
    report(dir, 'design', '# Design\n\nno line here.\n');
    assert.match(task(dir, ['stage', 'plan']), /^fankeel — design to plan/m);
});

function designWith(reply, line) {
    const dir = atDesign();
    fs.mkdirSync(path.join(dir, 'scratch'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'scratch', 'reply-1.md'), reply);
    report(dir, 'design', '# Design\n\n' + line + '\n');
    return dir;
}
const LINE = (m, c) => 'upstream: cold read: ' + m + ' MISSING, ' + c + ' CHANGED — scratch/reply-1.md';

test('design is not left on a cold read: 0 MISSING, 0 CHANGED line over an empty reply file', () => {
    const dir = designWith('', LINE(0, 0));
    refused(dir, ['stage', 'plan'], /^fankeel — design not left: upstream: reply scratch\/reply-1\.md has no verdict/m);
    assert.equal(registry.readSession(dir, A).stage, 'design');
});

test('design leaves on a reply of OK lines only, 0 MISSING, 0 CHANGED', () => {
    const dir = designWith('- OK: ' + JUDGEMENT + ':3 — design.md:5\nOK: ' + JUDGEMENT + ':4 — design.md:9\n', LINE(0, 0));
    assert.match(task(dir, ['stage', 'plan']), /^fankeel — design to plan/m);
    assert.equal(registry.readSession(dir, A).stage, 'plan');
});

test('design is not left when the upstream: line counts differ from the reply MISSING/CHANGED lines', () => {
    const dir = designWith('MISSING: ' + JUDGEMENT + ':3 「不採用」\n', LINE(0, 0));
    refused(dir, ['stage', 'plan'], /^fankeel — design not left: upstream: line says 0 MISSING, 0 CHANGED; the reply has 1 MISSING, 0 CHANGED$/m);
});

test('design is not left when the reply cites a line that is not in the upstream', () => {
    const dir = designWith('MISSING: ' + JUDGEMENT + ':99 「不採用」\n', LINE(1, 0));
    refused(dir, ['stage', 'plan'], /^fankeel — design not left: upstream: reply cites 1 line\(s\) that are not in the upstream/m);
});

test('design leaves on a reply whose lines, cites and counts agree, MISSING left in', () => {
    const dir = designWith('MISSING: ' + JUDGEMENT + ':3 「不採用」 — kept out on purpose\n', LINE(1, 0));
    assert.match(task(dir, ['stage', 'plan']), /^fankeel — design to plan/m);
});

test('a TODO with words and no judgement still holds verify and design', () => {
    const v = project('verify,audit', false);
    report(v, 'verify', '# Verify\n\nall green.\n');
    refused(v, ['stage', 'audit'], /^fankeel — verify not left: no upstream table$/m);
    report(v, 'verify', '# Verify\n\n| 上游 path:行 | 證據 |\n|---|---|\n| ' + TODO_FILE + ':8 | tests/x.test.js:10 |\n');
    assert.match(task(v, ['stage', 'audit']), /^fankeel — verify to audit/m);

    const d = project('survey,design,plan', false);
    report(d, 'survey', '# Survey\n\nnothing to read.\n');
    task(d, ['stage', 'design']);
    report(d, 'design', '# Design\n\nno line here.\n');
    refused(d, ['stage', 'plan'], /^fankeel — design not left: no upstream: line$/m);
    fs.mkdirSync(path.join(d, 'scratch'), { recursive: true });
    fs.writeFileSync(path.join(d, 'scratch', 'reply-1.md'), 'clean\n');
    report(d, 'design', '# Design\n\n' + LINE(0, 0) + '\n');
    assert.match(task(d, ['stage', 'plan']), /^fankeel — design to plan/m);
});

test('going back from design is not held by a missing upstream: line', () => {
    const dir = atDesign();
    report(dir, 'design', '# Design\n\nno line here.\n');
    task(dir, ['stage', 'survey']);
    assert.equal(registry.readSession(dir, A).stage, 'survey');
});

const { BRIEF_MAX, sizeAtReference } = require('../lib/render.js');
const BRIEF_HOOK = path.join(__dirname, '..', 'hooks', 'brief.js');

function brainBrief(dir, agent) {
    fs.writeFileSync(path.join(dir, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': [agent] }) + '\n');
    const out = execFileSync(process.execPath, [BRIEF_HOOK], {
        input: JSON.stringify({ session_id: A, cwd: dir, hook_event_name: 'SubagentStart', agent_id: 'agt_01', agent_type: 'fankeel:fankeel-brain' }),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: dir, CLAUDE_CONFIG_DIR: tmp('fankeel-cfg-') }),
    });
    return JSON.parse(out).hookSpecificOutput.additionalContext;
}

test('the first stage of a task with a TODO reads its judgements first and the TODO last, as the index', () => {
    const dir = project('survey,design,plan');
    const text = brainBrief(dir, 'survey');
    assert.ok(!text.includes('read first: none'), 'the upstream replaces "none"');
    assert.ok(text.includes('判決與原話是上游原文，整份讀；TODO 是索引'));
    const judged = text.indexOf(JUDGEMENT + ' — 判決 108');
    const indexed = text.indexOf(TODO_FILE + ' — TODO demo-1，索引');
    assert.ok(judged !== -1 && indexed !== -1 && judged < indexed, 'judgement listed, and before the TODO');
    assert.ok(sizeAtReference(text) <= BRIEF_MAX, 'brain brief is ' + sizeAtReference(text) + ' chars at the reference root');
});

test('a later stage reads the last report, not the upstream again', () => {
    const dir = project('survey,design,plan');
    report(dir, 'survey', SURVEY_OK);
    task(dir, ['stage', 'design']);
    const text = brainBrief(dir, 'design');
    assert.match(text, /read first: \.fankeel\/build\/task-\d{8}T\d{6}\/survey\.md/);
    assert.ok(!text.includes('TODO 是索引'));
});
