'use strict';

// docs/99-archive/2026-11-11-plan-handover-design.md §3: after the
// handover a single in-stage question with exactly one (Recommended) option
// is answered by hooks/gate.js and logged; anything else is asked.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const lib = require('../lib/intercepts.js');

const SID = 'aaaaaaaa-0000-4000-8000-000000000001';
function seed(over) {
    const root = tmp('fankeel-gate-handover-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify(Object.assign({
        task: 't', stage: 'build', route: ['plan', 'build', 'verify', 'land'], active: true,
        started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(),
        handoverAt: '2026-11-11T03:00:00.000Z', preanswer: { answers: { build: 'Recommended' }, stops: ['push'], at: 1 },
    }, over)) + '\n');
    return root;
}
const q = (labels, multi) => [{ question: '用哪個 port？', header: 'port', multiSelect: Boolean(multi), options: labels.map((label) => ({ label, description: 'd' })) }];
function ask(root, questions) {
    const out = execFileSync(process.execPath, [path.join(__dirname, '..', 'hooks', 'gate.js')], {
        input: JSON.stringify({ session_id: SID, cwd: root, tool_name: 'AskUserQuestion', tool_input: { questions } }),
        encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
    }).trim();
    return out ? JSON.parse(out) : {};
}

test('one question, one (Recommended): answered and logged', () => {
    const root = seed({});
    const out = ask(root, q(['3000 (Recommended)', '8080'])).hookSpecificOutput;
    assert.equal(out.permissionDecision, 'allow');
    assert.deepEqual(out.updatedInput.answers, { '用哪個 port？': '3000 (Recommended)' });
    assert.ok(out.permissionDecisionReason.startsWith('fankeel: answered after the plan-gate handover: '));
    const rows = lib.read(root, new Date().toISOString().slice(0, 10));
    assert.deepEqual([rows[0].hook, rows[0].rule, rows[0].decision, rows[0].mode], ['gate', 'handover', 'answered', 'handover']);
});

test('no mark, two marks, two questions, multiSelect, or no handover: asked', () => {
    for (const [root, questions] of [
        [seed({}), q(['3000', '8080'])],
        [seed({}), q(['3000 (Recommended)', '8080 (Recommended)'])],
        [seed({}), q(['3000 (Recommended)', '8080']).concat(q(['a (Recommended)', 'b']))],
        [seed({}), q(['3000 (Recommended)', '8080'], true)],
        [seed({ handoverAt: undefined }), q(['3000 (Recommended)', '8080'])],
    ]) {
        const out = ask(root, questions).hookSpecificOutput;
        assert.ok(!out || !out.updatedInput || !out.updatedInput.answers, JSON.stringify(questions));
    }
});

const PLAIN = require('./plain-fixture.js');
const TICKS = '`'.repeat(3);
const opts = (labels) => labels.map((label) => ({ label, description: 'd' }));
const STAGE_GATE = [{ question: 'Build -> Verify | fankeel : t　建好了，進 verify？', header: 'Build→Verify', multiSelect: false,
    options: opts(['Go to Verify (Recommended)', 'Stay in Build', '暫停']) }];
const BACK_GATE = [{ question: 'Verify -> Build | fankeel : t　退回 build？', header: 'Verify→Build', multiSelect: false,
    options: opts(['Back to Build (Recommended)', 'Stay in Verify', '暫停']) }];

test('a stage gate or a Back-to gate is not answered by the handover', () => {
    const root = seed({ preanswer: undefined });
    fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': 'survey' }));
    const file = path.join(root, '.fankeel', 'build', 'task-20260919T093012', 'build.md');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, '# build\n\n' + TICKS + 'json gate\n' + JSON.stringify({ plain: PLAIN, questions: STAGE_GATE, next: 'n' }) + '\n' + TICKS + '\n');
    const out = ask(root, STAGE_GATE).hookSpecificOutput;
    assert.equal(out.permissionDecision, undefined, 'not answered by the handover');
    assert.equal(out.updatedInput.answers, undefined);
    assert.ok(out.updatedInput.questions[0].question.startsWith(STAGE_GATE[0].question));
    const back = seed({ preanswer: undefined, stage: 'verify', route: ['survey', 'plan', 'build', 'verify', 'land'] });
    assert.deepEqual(ask(back, BACK_GATE), {});
});

test('a judgement\'s question with one (Recommended) is asked, not answered by the handover', () => {
    const root = seed({});
    const dir = path.join(root, 'docs', 'judgements');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, '2026-11-11-port.md'), [
        '---', 'judged: 2026-11-11T09:00:00.000Z', 'agent: fankeel-judge', 'task: "t"', 'session: ' + SID, 'stage: build', 'human: yes', '---', '',
        '# Which port?', '', 'pick: 3000', '', 'ask human:',
        '  - q: 用哪個 port？',
        '    option: 3000 (Recommended) (assumed)', '      pro: p', '      con: c',
        '    option: 8080 → 改設定', '      pro: p', '      con: c',
        '    reason: 只有使用者知道', '',
    ].join('\n'));
    const questions = [{ header: '判官 1/1', question: '用哪個 port？（無路徑可答：只有使用者知道）', multiSelect: false,
        options: [{ label: '3000 (Recommended)', description: '判決假設這個 — 照 pick:' }, { label: '8080', description: '→ 改設定' }] }];
    // No hookSpecificOutput at all: the question goes to the person as asked —
    // neither an allow carrying answers nor a deny the controller could route around.
    assert.deepEqual(ask(root, questions), {});
    assert.deepEqual(lib.read(root, new Date().toISOString().slice(0, 10)), []);
});

// docs/99-archive/2026-11-16-away-stuck-design.md §2: the handover
// gate's option one lists the plan's Delete: paths; the list is what
// hooks/resume.js stores as preanswer.deletes, and option one may pass the
// description cap to carry it.
const { handoverDeletes, preanswerRule } = require('../lib/stages.js');
const { stageGate } = require('../lib/stagegate.js');
const { formatProblems, gateProblems } = require('../lib/handoff.js');
const RESUME = path.join(__dirname, '..', 'hooks', 'resume.js');
const TASK_DIR = ['.fankeel', 'build', 'task-20260919T093012'];
const ROUTE = ['plan', 'build', 'verify', 'land'];
const HAND_LABELS = ['Go to Build — 交棒，之後全部走 Recommended (Recommended)', 'Go to Build — 每站照問', 'Stay in Plan', '暫停 Plan'];
const handGate = (desc) => [{ question: 'Plan -> Build | fankeel : t，交棒嗎？', header: 'Plan→Build', multiSelect: false,
    options: HAND_LABELS.map((label, i) => ({ label, description: i === 0 ? desc : 'd' })) }];
const entry = (root) => JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), 'utf8'));
const today = () => new Date().toISOString().slice(0, 10);

// The stage's report at its handoff path: `first` on its first line, then a
// json gate block holding `gate`. The profile leaves every stage uncontrolled.
function writeReport(root, stage, first, gate) {
    const file = path.join(root, ...TASK_DIR, stage + '.md');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, first + '\n\n' + TICKS + 'json gate\n' + JSON.stringify({ plain: PLAIN, questions: gate, next: 'n' }) + '\n' + TICKS + '\n');
    fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': 'survey' }));
    return file;
}
// `files` maps repo-relative paths to their text; the plan report names `first`.
function planTree(root, first, gate, files) {
    for (const [rel, text] of Object.entries(files || {})) {
        fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
        fs.writeFileSync(path.join(root, rel), text);
    }
    return writeReport(root, 'plan', first, gate);
}
const taskOf = (n, lines) => ['## Task ' + n + ': t' + n, '', '**Files:**', ...lines, '', '**Dispatch:** implementer, sonnet — x.', ''].join('\n');
const deletePlan = (paths) => '# P\n\n' + taskOf(1, ['- Modify: `src/a.js` — a', ...paths.map((p) => '- Delete: `' + p + '` — gone')]);
const TWELVE = Array.from({ length: 12 }, (_, i) => 'src/old-' + String(i).padStart(2, '0') + '.js');
const INDEX_FILES = {
    'docs/plans/x-index.md': ['# I', '',
        '| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |',
        '|---|---|---|---|---|---|---|',
        '| A a | [x-a.md](x-a.md) | §1 | `src/a.js` | 10 | none | none |',
        '| B b | [x-b.md](x-b.md) | §2 | `src/b.js` | 10 | none | A |', ''].join('\n'),
    'docs/plans/x-a.md': '# A\n\n' + taskOf(1, ['- Modify: `src/a.js` — a', '- Delete: `src/old.js` — gone']),
    'docs/plans/x-b.md': '# B\n\n' + taskOf(1, ['- Modify: `src/b.js` — b', '- Delete: `src/old.js` — again', '- Delete: `lib\\gone.js` — gone']),
};
const planSeed = () => seed({ stage: 'plan', route: ROUTE, handoverAt: undefined, preanswer: undefined });
function resumeAnswer(root, questions, label) {
    execFileSync(process.execPath, [RESUME], {
        input: JSON.stringify({ session_id: SID, cwd: root, hook_event_name: 'PostToolUse', tool_name: 'AskUserQuestion',
            tool_input: { questions }, tool_response: { answers: { [questions[0].question]: label } } }),
        encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
    });
}

test('handoverDeletes reads the plan the report names, and every group plan an index links', () => {
    const root = planSeed();
    planTree(root, 'docs/plans/x-index.md — 2 tasks', handGate('a'), INDEX_FILES);
    assert.deepEqual(handoverDeletes(root, entry(root)), ['src/old.js', 'lib/gone.js']);
});

test('handoverDeletes: no report is [], a plain plan is read, and design.md stands in for a missing plan.md', () => {
    const root = planSeed();
    assert.deepEqual(handoverDeletes(root, entry(root)), []);
    planTree(root, '`docs/plans/x.md` — 1 tasks', handGate('a'), { 'docs/plans/x.md': deletePlan(['src/old.js']) });
    assert.deepEqual(handoverDeletes(root, entry(root)), ['src/old.js']);
    fs.renameSync(path.join(root, ...TASK_DIR, 'plan.md'), path.join(root, ...TASK_DIR, 'design.md'));
    assert.deepEqual(handoverDeletes(root, entry(root)), ['src/old.js']);
});

test('formatProblems: rules.roomy lifts the cap on option one whose label it names, and nothing else', () => {
    const long = '交棒；刪 ' + TWELVE.join('、');
    assert.ok(Array.from(long).length > 100);
    const at = (questions, rules) => formatProblems({ questions }, 'build', ROUTE, rules).map((p) => p.at);
    assert.deepEqual(at(handGate(long)), ['questions[0].options[0].description']);
    assert.deepEqual(at(handGate(long), { roomy: HAND_LABELS[0] }), []);
    assert.deepEqual(at(handGate(long), { roomy: HAND_LABELS[1] }), ['questions[0].options[0].description']);
    assert.deepEqual(at(handGate(long), { roomy: null }), ['questions[0].options[0].description']);
    const second = handGate('d');
    second[0].options[1].description = long;
    assert.deepEqual(at(second, { roomy: HAND_LABELS[0] }), ['questions[0].options[1].description']);
});

test('formatProblems under rules.roomy: only ASCII path tokens are lifted; the prose around them is still read', () => {
    const at = (desc) => gateProblems({ questions: handGate(desc), next: 'n' }, undefined, ROUTE, { roomy: HAND_LABELS[0] }).map((p) => p.at);
    const cjk = '交'.repeat(100);
    assert.deepEqual(at(cjk), ['questions[0].options[0].description'], 'a 200-column sentence with no path');
    assert.deepEqual(at(cjk.slice(0, 90) + 'src/a.js'), ['questions[0].options[0].description'], 'over-long prose ending in a path');
    assert.deepEqual(at('交'.repeat(45) + '：' + 'v2.0 approve' + '交'.repeat(40) + '。'), ['questions[0].options[0].description'], 'full-width punctuation and a version are words');
    assert.deepEqual(at('刪：' + TWELVE.join('，') + '。'), [], 'a long list of only paths');
    assert.deepEqual(at(TWELVE.join(' ')), []);
});

test('stageGate: a stage agent\'s handover gate carries a list past the cap when the plan has Delete: paths, not otherwise', () => {
    const long = handGate('交棒；刪 ' + TWELVE.join('、'));
    const capped = (root, file) => {
        const g = stageGate(root, entry(root), file).gate;
        return Boolean(g && g.invalid && g.problems.some((p) => p.at === 'questions[0].options[0].description'));
    };
    const root = planSeed();
    const file = planTree(root, 'docs/plans/x.md — 1 tasks', long, { 'docs/plans/x.md': deletePlan(TWELVE) });
    assert.equal(capped(root, file), false);
    const none = planSeed();
    const bare = planTree(none, 'docs/plans/y.md — 1 tasks', long, { 'docs/plans/y.md': deletePlan([]) });
    assert.equal(capped(none, bare), true);
});

test('the handover rule tells plan to list every Delete: path on option one', () => {
    const rule = preanswerRule({ stage: 'plan', route: ROUTE });
    assert.match(rule, /^This gate is the handover/);
    assert.match(rule, /Option one's description lists every `Delete:` path in the plan/);
    assert.ok(rule.includes('不刪任何檔'));
    assert.match(rule, /a question it cannot take is refused rather than left waiting/);
});

test('handover gate: a Delete: path missing from option one is refused by name; listed, it goes out and is stored', () => {
    const root = planSeed();
    planTree(root, 'docs/plans/x-index.md — 2 tasks', handGate('交棒'), INDEX_FILES);
    const out = ask(root, handGate('交棒，刪 src/old.js')).hookSpecificOutput;
    assert.equal(out.permissionDecision, 'deny');
    assert.match(out.permissionDecisionReason, /`lib\/gone\.js`/);
    assert.doesNotMatch(out.permissionDecisionReason, /`src\/old\.js`/);
    assert.ok(lib.read(root, today()).some((r) => r.rule === 'handover-deletes' && r.decision === 'deny'));
    const listed = handGate('交棒，刪 src/old.js、lib/gone.js');
    const ok = ask(root, listed).hookSpecificOutput;
    assert.ok(!ok || ok.permissionDecision !== 'deny', JSON.stringify(ok));
    resumeAnswer(root, listed, HAND_LABELS[0]);
    const e = entry(root);
    assert.equal(typeof e.handoverAt, 'string');
    assert.deepEqual(e.preanswer.deletes, ['src/old.js', 'lib/gone.js']);
});

test('handover gate, the session\'s own: option one may pass the description cap to carry the list; a bare prefix lists nothing', () => {
    const long = handGate('交棒；刪 ' + TWELVE.join('、'));
    assert.ok(Array.from(long[0].options[0].description).length > 100);
    const root = planSeed();
    planTree(root, 'docs/plans/x.md — 1 tasks', long, { 'docs/plans/x.md': deletePlan(TWELVE) });
    const out = ask(root, long).hookSpecificOutput;
    assert.ok(!out || out.permissionDecision !== 'deny', JSON.stringify(out));
    const prefix = ask(root, handGate('刪 src')).hookSpecificOutput;
    assert.equal(prefix.permissionDecision, 'deny');
    assert.match(prefix.permissionDecisionReason, /`src\/old-00\.js`/);
    const none = planSeed();
    planTree(none, 'docs/plans/y.md — 1 tasks', long, { 'docs/plans/y.md': deletePlan([]) });
    assert.match(ask(none, long).hookSpecificOutput.permissionDecisionReason, /description is \d+ characters/);
});

test('handover gate: the handover label on any option or question needs the list; a gate without it, or another stage, is not checked', () => {
    const files = { 'docs/plans/x.md': deletePlan(['src/old.js']) };
    const denied = (out) => Boolean(out && out.permissionDecision === 'deny' && /does not list/.test(out.permissionDecisionReason));
    const third = handGate('d');
    third[0].options = [HAND_LABELS[1], HAND_LABELS[2], HAND_LABELS[0], HAND_LABELS[3]].map((label) => ({ label, description: 'd' }));
    const root = planSeed();
    planTree(root, 'docs/plans/x.md — 1 tasks', third, files);
    assert.ok(denied(ask(root, third).hookSpecificOutput), 'handover label on option three');
    const second = [{ question: '先問一件事？', header: 'x', multiSelect: false, options: opts(['a (Recommended)', 'b']) }].concat(handGate('d'));
    assert.ok(denied(ask(root, second).hookSpecificOutput), 'handover label on the second question');

    const each = handGate('d');
    each[0].options = [HAND_LABELS[1], 'Back to Design', HAND_LABELS[2], HAND_LABELS[3]].map((label) => ({ label, description: 'd' }));
    const plain = planSeed();
    planTree(plain, 'docs/plans/x.md — 1 tasks', each, files);
    assert.ok(!denied(ask(plain, each).hookSpecificOutput), 'no option carries the handover label');

    const build = seed({ stage: 'build', route: ROUTE, handoverAt: undefined, preanswer: undefined });
    planTree(build, 'docs/plans/x.md — 1 tasks', handGate('d'), files);
    assert.ok(!denied(ask(build, handGate('d')).hookSpecificOutput), 'not the handover stage');
});

test('listedIn: a path followed by sentence punctuation or emphasis is listed; a longer name is not', () => {
    const files = { 'docs/plans/x.md': deletePlan(['src/old.js']) };
    const denied = (desc) => {
        const root = planSeed();
        planTree(root, 'docs/plans/x.md — 1 tasks', handGate(desc), files);
        const out = ask(root, handGate(desc)).hookSpecificOutput;
        return Boolean(out && out.permissionDecision === 'deny' && /does not list/.test(out.permissionDecisionReason));
    };
    for (const desc of ['交棒，Deletes src/old.js.', '刪 **src/old.js**', '刪 src/old.js!', '刪 src/old.js…', '刪 src/old.js—之後', '刪 src/old.js?']) {
        assert.equal(denied(desc), false, desc);
    }
    for (const desc of ['刪 src/old.js.bak', '刪 src/old.jsx', '刪 src/old.js-bak', '刪 src/old.js/x']) {
        assert.equal(denied(desc), true, desc);
    }
});

test('away, a pre-answer taking Go to (Recommended) writes no stuck', () => {
    const root = seed({ stage: 'build', route: ROUTE });
    writeReport(root, 'build', '# build', STAGE_GATE);
    const out = ask(root, STAGE_GATE).hookSpecificOutput;
    assert.equal(out.permissionDecision, 'allow');
    assert.deepEqual(Object.values(out.updatedInput.answers), ['Go to Verify (Recommended)']);
    const stuck = entry(root).stuck;
    assert.ok(!stuck || !stuck.length, JSON.stringify(stuck));
});

test('a plan with no Delete: path hands over with deletes []', () => {
    const root = planSeed();
    const gate = handGate('交棒，不刪任何檔');
    planTree(root, 'docs/plans/y.md — 1 tasks', gate, { 'docs/plans/y.md': deletePlan([]) });
    const out = ask(root, gate).hookSpecificOutput;
    assert.ok(!out || out.permissionDecision !== 'deny', JSON.stringify(out));
    resumeAnswer(root, gate, HAND_LABELS[0]);
    assert.deepEqual(entry(root).preanswer.deletes, []);
});

// design 2026-11-16 §5: away, a pause the gate takes for the user is a stop
// nobody sees, so the gate writes it down as stuck.
const PAUSE_GATE = [{ question: 'Verify -> Build | fankeel : t　退回 build？', header: 'Verify→Build', multiSelect: false,
    options: opts(['Back to Build', 'Stay in Verify', '暫停 (Recommended)']) }];
const SECOND = { verify: { label: 'Back to Build (Recommended)', at: 1, backs: 1 } };
const VERIFY_PRE = { answers: { verify: 'Recommended' }, stops: ['push'], at: 1 };

test('away, a second Back to answered with the pause writes a stuck by the gate; not away, nothing', () => {
    const root = seed({ stage: 'verify', route: ROUTE, preanswer: VERIFY_PRE, preanswered: SECOND });
    writeReport(root, 'verify', '# verify', PAUSE_GATE);
    const out = ask(root, PAUSE_GATE).hookSpecificOutput;
    assert.equal(out.permissionDecision, 'allow');
    assert.deepEqual(Object.values(out.updatedInput.answers), ['暫停 (Recommended)']);
    const stuck = entry(root).stuck;
    assert.equal(stuck.length, 1);
    assert.deepEqual([stuck[0].by, stuck[0].why, stuck[0].run], ['gate', 'verify 第二次退回，照規定暫停', null]);
    assert.equal(typeof stuck[0].at, 'string');

    const first = seed({ stage: 'verify', route: ROUTE, preanswer: { answers: { verify: '暫停' }, stops: ['push'], at: 1 } });
    writeReport(first, 'verify', '# verify', PAUSE_GATE);
    assert.equal(ask(first, PAUSE_GATE).hookSpecificOutput.permissionDecision, 'allow');
    assert.deepEqual(entry(first).stuck.map((s) => [s.by, s.why]), [['gate', 'verify 照預答暫停']]);

    const here = seed({ stage: 'verify', route: ROUTE, handoverAt: undefined, preanswer: VERIFY_PRE, preanswered: SECOND });
    writeReport(here, 'verify', '# verify', PAUSE_GATE);
    assert.equal(ask(here, PAUSE_GATE).hookSpecificOutput.permissionDecision, 'allow');
    const none = entry(here).stuck;
    assert.ok(!none || !none.length, JSON.stringify(none));
});

// hooks/gate-write.js runs readGate itself the moment a stage agent's Write
// lands its handoff file; option one's list may pass the cap there too.
test('gate-write: a stage agent writing the handover gate with a long Delete list is not told to shorten it', () => {
    const AGENT = 'c8f2e1';
    const long = handGate('交棒；刪 ' + TWELVE.join('、'));
    const wrote = (plan) => {
        const root = seed({ stage: 'plan', route: ROUTE, handoverAt: undefined, preanswer: undefined, inflight: { stage: 'plan', at: 1, agentId: AGENT } });
        const file = planTree(root, 'docs/plans/x.md — 1 tasks', long, { 'docs/plans/x.md': plan });
        return execFileSync(process.execPath, [path.join(__dirname, '..', 'hooks', 'gate-write.js')], {
            input: JSON.stringify({ session_id: SID, cwd: root, hook_event_name: 'PostToolUse', tool_name: 'Write', agent_id: AGENT, tool_input: { file_path: file } }),
            encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
        });
    };
    assert.doesNotMatch(wrote(deletePlan(TWELVE)), /options\[0\]\.description/);
    assert.match(wrote(deletePlan([])), /questions\[0\]\.options\[0\]\.description/);
});

// judgement 2026-11-23-cli-plan-gate-no-handover: 577255d7 lost the entry
// line to a compaction and asked the old three options three times; the hook
// let the third out. Now a plan gate leaving a label out is refused by name.
const OLD_GATE = [{ question: 'Plan -> Build | fankeel : t，進 build？', header: 'Plan→Build', multiSelect: false,
    options: opts(['Go to Build (Recommended)', 'Stay in Plan', '暫停']) }];
const { gateErrors, handoverMissing } = require('../lib/stagegate.js');

test('handover stage: a gate leaving out the four labels is refused, naming them; the four go out', () => {
    const root = planSeed();
    planTree(root, 'docs/plans/y.md — 1 tasks', OLD_GATE, { 'docs/plans/y.md': deletePlan([]) });
    const out = ask(root, OLD_GATE).hookSpecificOutput;
    assert.equal(out.permissionDecision, 'deny');
    for (const label of HAND_LABELS) assert.ok(out.permissionDecisionReason.includes(label), label);
    assert.ok(lib.read(root, today()).some((r) => r.rule === 'handover-labels' && r.decision === 'deny'));
    const four = handGate('交棒，不刪任何檔');
    planTree(root, 'docs/plans/y.md — 1 tasks', four, { 'docs/plans/y.md': deletePlan([]) });
    const ok = ask(root, four).hookSpecificOutput;
    assert.ok(!ok || ok.permissionDecision !== 'deny', JSON.stringify(ok));
});

test('handoverMissing: not past a pre-answer, not at another stage, not off the gate, not with no stage after', () => {
    const plan = { stage: 'plan', route: ROUTE };
    assert.deepEqual(handoverMissing(plan, OLD_GATE), [HAND_LABELS[0], HAND_LABELS[1], HAND_LABELS[3]]);
    assert.equal(handoverMissing(plan, handGate('d')), null);
    assert.equal(handoverMissing(Object.assign({ preanswer: { answers: { build: 'Recommended' } } }, plan), OLD_GATE), null);
    assert.equal(handoverMissing({ stage: 'build', route: ROUTE }, STAGE_GATE), null);
    assert.equal(handoverMissing(plan, q(['3000 (Recommended)', '8080'])), null, 'a question mid-stage');
    assert.equal(handoverMissing({ stage: 'plan', route: ['plan'] }, OLD_GATE), null);
    assert.deepEqual(gateErrors({ questions: OLD_GATE }, plan, null).map((p) => p.at), ['questions[0].options']);
    assert.deepEqual(gateErrors({ questions: handGate('d') }, plan, null), []);
});

test('the four labels ride every prompt at the handover stage, and lead the entry lines', () => {
    const { rulesLines } = require('../lib/render.js');
    const { openingLines } = require('../scripts/task.js');
    const rules = (data) => rulesLines(data, { values: { 'stage.agents': 'survey' } }, {}).join('\n');
    assert.ok(rules({ stage: 'plan', route: ROUTE }).includes(HAND_LABELS[0]));
    assert.ok(!rules({ stage: 'plan', route: ROUTE, preanswer: { answers: { build: 'Recommended' } } }).includes(HAND_LABELS[0]));
    assert.ok(!rules({ stage: 'build', route: ROUTE }).includes(HAND_LABELS[0]));
    const root = planSeed();
    const lines = openingLines(root, SID, entry(root), { 'stage.agents': 'survey' });
    assert.match(lines[0], /^preanswer: This gate is the handover/);
});
