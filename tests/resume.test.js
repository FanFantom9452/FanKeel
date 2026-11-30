'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');

const tmp = require('./tmp.js');
const { render, renderResume, blockParts, ALWAYS_CAP, STAGE_CAP, bytesAtReference } = require('../lib/render.js');
const { routeForClass } = require('../lib/stages.js');
const { REFERENCE_ROOT, sizeAtReference } = require('./reference-size.js');

const ROOT = path.join(__dirname, '..');
const HOOK = path.join(ROOT, 'hooks', 'resume.js');
const INJECT = path.join(ROOT, 'hooks', 'inject.js');

const MINE = 'aaaaaaaa-0000-4000-8000-000000000001';
const THEIRS = 'bbbbbbbb-0000-4000-8000-000000000002';

const ago = (ms) => new Date(Date.now() - ms).toISOString();

function seed(root, sessionId, over) {
  const dir = path.join(root, '.fankeel', 'sessions');
  fs.mkdirSync(dir, { recursive: true });
  const data = Object.assign({
    task: 'rework the colour ramp',
    scope: ['statusline.ps1'],
    stage: 'build',
    notes: ['ANSI 256 has no true mid green'],
    active: true,
    started: ago(2 * 3600e3),
    updated: ago(3600e3),
  }, over);
  fs.writeFileSync(path.join(dir, sessionId + '.json'), JSON.stringify(data, null, 2) + '\n');
  return data;
}

// Runs the real hook the way Claude Code does: the PostToolUse payload on stdin,
// everything else from the environment.
function run(payload, hook, claudeDir) {
  return execFileSync(process.execPath, [hook || HOOK], {
    input: typeof payload === 'string' ? payload : JSON.stringify(Object.assign({
      tool_name: 'AskUserQuestion',
    }, payload)),
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: claudeDir || tmp('fankeel-cfg-') }),
  });
}

const context = (out) => JSON.parse(out).hookSpecificOutput.additionalContext;
const readEntry = (root, sid) =>
  JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'sessions', sid + '.json'), 'utf8'));

test('a project with no .fankeel says nothing', () => {
  const root = tmp('fankeel-resume-');
  assert.equal(run({ session_id: MINE, cwd: root }), '');
});

test('a session with no entry of its own says nothing', () => {
  const root = tmp('fankeel-resume-');
  seed(root, THEIRS);
  assert.equal(run({ session_id: MINE, cwd: root }), '');
});

test('a stood-down entry says nothing', () => {
  const root = tmp('fankeel-resume-');
  seed(root, MINE, { active: false });
  assert.equal(run({ session_id: MINE, cwd: root }), '');
});

test('the payload shape is what Claude Code expects for PostToolUse', () => {
  const root = tmp('fankeel-resume-');
  seed(root, MINE);
  const parsed = JSON.parse(run({ session_id: MINE, cwd: root }));
  assert.equal(parsed.hookSpecificOutput.hookEventName, 'PostToolUse');
  assert.equal(typeof parsed.hookSpecificOutput.additionalContext, 'string');
});

// The whole reason the hook exists. An answer to an AskUserQuestion arrives as a
// tool result, so UserPromptSubmit does not fire, and without this the rules the
// next turn is generated against are however many thousand tokens back the last
// typed prompt happens to be.
test('an answered question brings the stage rules back', () => {
  const root = tmp('fankeel-resume-');
  seed(root, MINE);
  const ctx = context(run({ session_id: MINE, cwd: root }));
  assert.match(ctx, /FANKEEL ACTIVE — rework the colour ramp @ build/);
  assert.match(ctx, /route: survey → design → plan → \[build\] → verify → audit → land/);
  assert.match(ctx, /stage rules:/);
  assert.match(ctx, /AskUserQuestion/);
  assert.match(ctx, /output shape:/);
});

// The one thing only this block is placed to see: the gate itself is an
// AskUserQuestion, so a session driven entirely by its own answers would
// otherwise never see a busy or compacted context reported at all.
test('a busy transcript rides the resume block the same way it rides the prompt block', () => {
  const root = tmp('fankeel-resume-');
  seed(root, MINE);
  const dir = tmp('fankeel-transcript-');
  const file = path.join(dir, 'session.jsonl');
  fs.writeFileSync(file, '{"type":"assistant","message":{"usage":{"input_tokens":2,'
    + '"cache_creation_input_tokens":2362,"cache_read_input_tokens":397636,"output_tokens":275}}}\n');
  const ctx = context(run({ session_id: MINE, cwd: root, transcript_path: file }));
  assert.match(ctx, /context: 400k in play, nothing dropped yet\. This stage's gate gets a fourth option, hand off: set next/);
});

test('with no transcript_path the resume block still says nothing about context', () => {
  const root = tmp('fankeel-resume-');
  seed(root, MINE);
  const ctx = context(run({ session_id: MINE, cwd: root }));
  assert.doesNotMatch(ctx, /context:/);
});

// It is the short form on purpose. Everything the full block carries that cannot
// have moved between a question and its answer stays out, because this runs
// several times a stage and each copy is permanent in the context.
test('the short form leaves out what has not moved since the last prompt', () => {
  const root = tmp('fankeel-resume-');
  seed(root, MINE);
  seed(root, THEIRS, { task: 'retune the 5h ramp' });
  const ctx = context(run({ session_id: MINE, cwd: root }));
  assert.equal(ctx.includes('scope:'), false);
  assert.equal(ctx.includes('so far:'), false);
  assert.equal(ctx.includes('also in progress:'), false);
  assert.equal(ctx.includes('retune the 5h ramp'), false);
});

// Stamped, the way a process with `gate.js` registered leaves the record. The
// unstamped one carries a `gate:` line saying so, measured in tests/gate.test.js.
test('the short form really is shorter than the block a prompt gets', () => {
  const root = tmp('fankeel-resume-');
  seed(root, MINE, { gateAt: Date.now() });
  seed(root, THEIRS, { task: 'retune the 5h ramp' });
  const short = context(run({ session_id: MINE, cwd: root }));
  const full = context(run({ session_id: MINE, cwd: root }, INJECT));
  assert.ok(short.length < full.length, short.length + ' is not under ' + full.length);
});

test('the rules it sends are the ones for the stage the task is actually in', () => {
  const root = tmp('fankeel-resume-');
  seed(root, MINE, { stage: 'survey' });
  const ctx = context(run({ session_id: MINE, cwd: root }));
  assert.match(ctx, /@ survey/);
  assert.match(ctx, /route: \[survey\] →/);
});

// The one side effect. A session that drives itself entirely through its own
// questions would otherwise go quiet in the registry for as long as it behaves.
test('an answer advances this entry updated and nothing else', () => {
  const root = tmp('fankeel-resume-');
  const before = seed(root, MINE);
  run({ session_id: MINE, cwd: root });
  const after = readEntry(root, MINE);
  assert.ok(Date.parse(after.updated) > Date.parse(before.updated));
  for (const k of Object.keys(before)) {
    if (k === 'updated') continue;
    assert.deepEqual(after[k], before[k], 'field ' + k + ' changed');
  }
});

test('another session entry is byte-identical after a run', () => {
  const root = tmp('fankeel-resume-');
  seed(root, MINE);
  seed(root, THEIRS, { task: 'untouched' });
  const file = path.join(root, '.fankeel', 'sessions', THEIRS + '.json');
  const before = fs.readFileSync(file);
  run({ session_id: MINE, cwd: root });
  assert.deepEqual(fs.readFileSync(file), before);
});

// inject.js owns the badge, and nothing here can have changed what it reads: the
// stage moves through task.js, which writes the badge itself.
test('it does not touch the statusline', () => {
  const root = tmp('fankeel-resume-');
  const cfg = tmp('fankeel-cfg-');
  seed(root, MINE);
  run({ session_id: MINE, cwd: root }, HOOK, cfg);
  assert.equal(fs.existsSync(path.join(cfg, 'modes')), false);
});

test('with the mode off nothing at all is written', () => {
  const root = tmp('fankeel-resume-');
  const cfg = tmp('fankeel-cfg-');
  run({ session_id: MINE, cwd: root }, HOOK, cfg);
  assert.equal(fs.existsSync(path.join(root, '.fankeel')), false);
  assert.equal(fs.existsSync(path.join(cfg, 'modes')), false);
});

test('CLAUDE_PROJECT_DIR wins over cwd', () => {
  const root = tmp('fankeel-resume-');
  const elsewhere = tmp('fankeel-else-');
  seed(root, MINE);
  const out = execFileSync(process.execPath, [HOOK], {
    input: JSON.stringify({ session_id: MINE, cwd: elsewhere, tool_name: 'AskUserQuestion' }),
    encoding: 'utf8',
    env: Object.assign({}, process.env, {
      CLAUDE_CONFIG_DIR: tmp('fankeel-cfg-'),
      CLAUDE_PROJECT_DIR: root,
    }),
  });
  assert.match(context(out), /rework the colour ramp/);
});

test('a payload that is not JSON says nothing and exits 0', () => {
  assert.equal(run('{ not json'), '');
});

test('an empty payload says nothing and exits 0', () => {
  assert.equal(run(''), '');
});

test('a payload with no session_id says nothing', () => {
  const root = tmp('fankeel-resume-');
  seed(root, MINE);
  assert.equal(run({ cwd: root }), '');
});

test('a malformed session_id says nothing', () => {
  const root = tmp('fankeel-resume-');
  seed(root, MINE);
  assert.equal(run({ session_id: '../../etc/passwd', cwd: root }), '');
});

// The matcher is the whole cost control. Widened to every tool, this would append
// the stage rules after each Read and each Bash, which is a bill rather than a
// fix — so the manifest is asserted rather than trusted.
test('the manifest runs it on AskUserQuestion and on nothing else', () => {
  const plugin = JSON.parse(fs.readFileSync(path.join(ROOT, '.claude-plugin', 'plugin.json'), 'utf8'));
  const post = plugin.hooks.PostToolUse;
  const mine = post.filter((e) => e.hooks.some((h) => /hooks\/resume\.js/.test(h.command)));
  assert.equal(mine.length, 1, 'resume.js is registered more than once');
  assert.equal(mine[0].matcher, 'AskUserQuestion');
  assert.equal(mine[0].hooks.length, 1);
  assert.equal(mine[0].hooks[0].timeout, 5);
});

test('the drift hook runs on writes and on nothing else', () => {
  const plugin = JSON.parse(fs.readFileSync(path.join(ROOT, '.claude-plugin', 'plugin.json'), 'utf8'));
  const post = plugin.hooks.PostToolUse;
  assert.equal(post.length, 4, 'an unreviewed fifth PostToolUse entry has appeared');
  const touch = post.filter((e) => e.hooks.some((h) => /hooks\/touch\.js/.test(h.command)));
  assert.equal(touch.length, 1);
  assert.equal(touch[0].matcher, 'Edit|Write|NotebookEdit');
  assert.equal(touch[0].hooks.length, 1);
  assert.equal(touch[0].hooks[0].timeout, 5);

  const budget = post.filter((e) => e.hooks.some((h) => /hooks\/budget\.js/.test(h.command)));
  assert.equal(budget.length, 1);
  assert.equal(budget[0].hooks.length, 1);
  assert.equal(budget[0].hooks[0].timeout, 5);

  const gateWrite = post.filter((e) => e.hooks.some((h) => /hooks\/gate-write\.js/.test(h.command)));
  assert.equal(gateWrite.length, 1);
  assert.equal(gateWrite[0].matcher, 'Write|Edit');
  assert.equal(gateWrite[0].hooks.length, 1);
  assert.equal(gateWrite[0].hooks[0].timeout, 5);
});

test('every hook the manifest names is a file that exists', () => {
  const plugin = JSON.parse(fs.readFileSync(path.join(ROOT, '.claude-plugin', 'plugin.json'), 'utf8'));
  for (const entries of Object.values(plugin.hooks)) {
    for (const entry of entries) {
      for (const hook of entry.hooks) {
        const name = /hooks\/([a-z-]+\.js)/.exec(hook.command);
        assert.ok(name, 'no hook file in: ' + hook.command);
        assert.ok(fs.existsSync(path.join(ROOT, 'hooks', name[1])), 'missing hooks/' + name[1]);
      }
    }
  }
});

test('the profile line appears on the short form with a profile, and not without', () => {
  const mine = { sessionId: MINE, data: { task: 'rework the colour ramp', stage: 'build', active: true } };
  const profile = { values: { guard: 'deny' }, sources: { guard: 'project' }, unreadable: [] };
  assert.match(renderResume({ mine, profile }), /^profile: guard deny$/m);
  assert.doesNotMatch(renderResume({ mine }), /^profile:/m);
  // The one place an unreadable profile file is reported: the per-prompt block
  // carries no profile line at all.
  const bad = { values: {}, sources: {}, unreadable: ['/x/.fankeel/profile.json'] };
  assert.match(renderResume({ mine, profile: bad }), /^profile: unreadable \/x\/\.fankeel\/profile\.json$/m);
});

const NOW = Date.now();

// Mirrors tests/render.test.js's `entry`, minus `claims` and `route`:
// renderResume never reads claims, and normaliseRoute already falls back to
// the same FULL_ROUTE that render.test.js's default spells out when route is
// absent, so leaving it out here does not change what gets measured.
// The task line is the one docs/pipeline.md:199 shows in its own worked
// example, 35 characters. The band slides with it, so measuring a shorter
// one here would leave that page quoting numbers its own entry cannot
// produce — which is the exact defect this assertion exists to stop.
const entry = (sessionId, over) => ({
  sessionId,
  data: Object.assign({
    task: 'rework the 7d deviation colour ramp',
    stage: 'build',
    class: 'architectural',
    active: true,
    started: new Date(NOW - 2 * 3600e3).toISOString(),
    updated: new Date(NOW - 60e3).toISOString(),
  }, over),
});

// Rebuilt inline rather than imported: tests/render.test.js:536's PROFILES is
// a local const inside one test, not a module export.
const PROFILES = [true, false].flatMap((archive) => [false, 'opus'].map((mockup) => ({
  values: { 'land.integration': 'merge', 'land.push': false, 'land.archivePlan': archive, guard: 'ask', 'dispatch.floor': 'sonnet', 'judge.model': 'fable', 'design.mockup': mockup },
  sources: { 'land.integration': 'project', 'land.push': 'project', 'land.archivePlan': 'project', guard: 'project', 'dispatch.floor': 'machine', 'judge.model': 'machine', 'design.mockup': mockup === false ? 'builtin' : 'project' },
  unreadable: [],
})));

test('renderResume stays a readable size across every route and profile', (t) => {
  let worst = -Infinity;
  let name = '';
  for (const cls of ['spike', 'bounded', 'architectural']) {
    for (const stage of routeForClass(cls)) {
      for (const profile of [null].concat(PROFILES)) {
        const mine = entry(MINE, { stage, class: cls, gateAt: NOW - 60000 });
        const out = renderResume(profile ? { mine, profile } : { mine }) || '';
        assert.match(out, /^stage rules:$/m, cls + '@' + stage + ' rendered nothing to measure');
        // Held to what the block cap measures (lib/render.js, three parts in
        // bytes). A resume block's header also carries the `profile:` line the
        // per-turn block leaves out; past that line it is the per-turn header's
        // size, which tests/inject-caps.test.js holds to HEADER_CAP (a bounded
        // class line is longer than the architectural one that test samples).
        const p = blockParts(out);
        const extra = bytesAtReference((out.split('\n').find((l) => l.startsWith('profile: ')) || '') + '\n');
        const turn = blockParts(render({ mine, others: [], now: NOW, profile: profile || undefined }));
        const over = Math.max(p.header - extra - turn.header, p.always - ALWAYS_CAP, p.own - STAGE_CAP);
        if (over > worst) { worst = over; name = cls + '@' + stage + (profile ? '+profile' : '') + ' ' + JSON.stringify(p); }
        t.diagnostic(cls + '@' + stage + (profile ? '+profile' : '') + ': ' + JSON.stringify(p) + ' profile line ' + extra);
      }
    }
  }
  assert.ok(worst <= 0, 'worst resume is ' + name + ', ' + worst + ' bytes over a part cap under a ' + REFERENCE_ROOT + '-character root');
});

const SURVEY_DIR = (root) => path.join(root, '.fankeel', 'build', 'task-20260919T093012');
const GATE_QUESTIONS = [{ question: 'Survey -> Design | fankeel : t，survey 的結論可以進 design 嗎？', header: '→Design', multiSelect: false, options: [{ label: 'Go to Design', description: 'a' }, { label: 'Stay in Survey', description: 'b' }] }];

function surveyWithGate(root, filed = GATE_QUESTIONS) {
  seed(root, MINE, { stage: 'survey', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
  fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': 'true' }));
  const ticks = '`'.repeat(3);
  fs.mkdirSync(SURVEY_DIR(root), { recursive: true });
  fs.writeFileSync(path.join(SURVEY_DIR(root), 'survey.md'), '# report\n\n' + ticks + 'json gate\n' + JSON.stringify({ plain: require('./plain-fixture.js'), questions: filed, next: 'n' }) + '\n' + ticks + '\n');
}
const answered = (root, asked) => run({ cwd: root, session_id: MINE, tool_input: { questions: asked }, tool_response: { answers: { 'q?': '暫停' } } });

test('a gate on disk that the asked questions do not match leaves a miss file with the reason and both question lists', () => {
  const root = tmp('fankeel-resume-');
  surveyWithGate(root);
  const asked = [{ question: 'something else?', header: 'other', multiSelect: false, options: [{ label: 'a', description: 'a' }, { label: 'b', description: 'b' }, { label: 'c', description: 'c' }] }];
  answered(root, asked);
  const miss = JSON.parse(fs.readFileSync(path.join(SURVEY_DIR(root), 'survey-answer.miss.json'), 'utf8'));
  assert.match(miss.reason, /do not match/);
  assert.deepEqual(miss.asked, asked);
  assert.deepEqual(miss.filed, GATE_QUESTIONS);
  assert.ok(Number.isFinite(miss.at));
  assert.equal(fs.existsSync(path.join(SURVEY_DIR(root), 'survey-answer.md')), false);
});

test('a matching gate writes the answer and no miss file', () => {
  const root = tmp('fankeel-resume-');
  surveyWithGate(root);
  answered(root, JSON.parse(JSON.stringify(GATE_QUESTIONS)));
  assert.ok(fs.existsSync(path.join(SURVEY_DIR(root), 'survey-answer.md')));
  assert.equal(fs.existsSync(path.join(SURVEY_DIR(root), 'survey-answer.miss.json')), false);
});

test('an answer write that throws leaves the miss file with the error message as the reason', () => {
  const root = tmp('fankeel-resume-');
  surveyWithGate(root);
  fs.mkdirSync(path.join(SURVEY_DIR(root), 'survey-answer.md'));
  answered(root, JSON.parse(JSON.stringify(GATE_QUESTIONS)));
  const miss = JSON.parse(fs.readFileSync(path.join(SURVEY_DIR(root), 'survey-answer.miss.json'), 'utf8'));
  assert.match(miss.reason, /EISDIR|illegal operation on a directory/);
});

test('a miss file that cannot be written says so on stderr', () => {
  const root = tmp('fankeel-resume-');
  surveyWithGate(root);
  fs.mkdirSync(path.join(SURVEY_DIR(root), 'survey-answer.miss.json'));
  const asked = [{ question: 'something else?', header: 'other', multiSelect: false, options: [{ label: 'a', description: 'a' }, { label: 'b', description: 'b' }, { label: 'c', description: 'c' }] }];
  const r = spawnSync(process.execPath, [HOOK], {
    input: JSON.stringify({ tool_name: 'AskUserQuestion', cwd: root, session_id: MINE, tool_input: { questions: asked }, tool_response: { answers: { 'q?': 'x' } } }),
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: tmp('fankeel-cfg-') }),
  });
  assert.match(r.stderr, /fankeel resume: cannot write .*survey-answer\.miss\.json: /);
});

test('reworded questions and labels with the same counts still write the answer file', () => {
  const root = tmp('fankeel-resume-');
  surveyWithGate(root);
  const asked = [{ question: 'reworded?', header: 'other', multiSelect: false, options: [{ label: 'go', description: 'z' }, { label: 'stop', description: 'y' }] }];
  answered(root, asked);
  assert.ok(fs.existsSync(path.join(SURVEY_DIR(root), 'survey-answer.md')));
  assert.equal(fs.existsSync(path.join(SURVEY_DIR(root), 'survey-answer.miss.json')), false);
});

// 2026-10-20, task-20261020T134844: the user typed an answer through "Other".
// The host files it under the question like any picked label, so the answer
// file holds the user's own words.
test('an Other answer typed in free text writes the answer file with the text', () => {
  const root = tmp('fankeel-resume-');
  surveyWithGate(root);
  const said = '這個你幫我搜尋網路上 這個真的有用嗎?';
  run({ cwd: root, session_id: MINE, tool_input: { questions: JSON.parse(JSON.stringify(GATE_QUESTIONS)) }, tool_response: { answers: { [GATE_QUESTIONS[0].question]: said } } });
  const filed = require('../lib/handoff.js').readAnswer(path.join(SURVEY_DIR(root), 'survey-answer.md'));
  assert.equal(filed.answers[GATE_QUESTIONS[0].question], said);
});

// The same run: the stage agent wrote its gate through a shell, a `\\U` lost
// one backslash, and the block no longer parsed. The answer was dropped with
// no miss file, and the agent sent to read it found nothing.
test('a handoff whose gate block does not parse still gets the answer, and a miss file says why', () => {
  const root = tmp('fankeel-resume-');
  surveyWithGate(root);
  const handoff = path.join(SURVEY_DIR(root), 'survey.md');
  fs.writeFileSync(handoff, fs.readFileSync(handoff, 'utf8').replace('"next":"n"', '"next":"C:\\Users"'));
  answered(root, JSON.parse(JSON.stringify(GATE_QUESTIONS)));
  assert.ok(fs.existsSync(path.join(SURVEY_DIR(root), 'survey-answer.md')));
  const miss = JSON.parse(fs.readFileSync(path.join(SURVEY_DIR(root), 'survey-answer.miss.json'), 'utf8'));
  assert.match(miss.reason, /no readable/);
});

test('a stage with no handoff file yet writes no answer', () => {
  const root = tmp('fankeel-resume-');
  surveyWithGate(root);
  fs.unlinkSync(path.join(SURVEY_DIR(root), 'survey.md'));
  answered(root, JSON.parse(JSON.stringify(GATE_QUESTIONS)));
  assert.equal(fs.existsSync(path.join(SURVEY_DIR(root), 'survey-answer.md')), false);
});

test('a different number of questions writes no answer and leaves a miss file', () => {
  const root = tmp('fankeel-resume-');
  surveyWithGate(root, [GATE_QUESTIONS[0], Object.assign({}, GATE_QUESTIONS[0], { question: 'second?' })]);
  const asked = [GATE_QUESTIONS[0]];
  answered(root, asked);
  assert.equal(fs.existsSync(path.join(SURVEY_DIR(root), 'survey-answer.md')), false);
  assert.ok(fs.existsSync(path.join(SURVEY_DIR(root), 'survey-answer.miss.json')));
});

test('the same question count with a different option count writes no answer', () => {
  const root = tmp('fankeel-resume-');
  surveyWithGate(root);
  const asked = [{ ...GATE_QUESTIONS[0], options: [{ label: 'only', description: 'a' }] }];
  answered(root, asked);
  assert.equal(fs.existsSync(path.join(SURVEY_DIR(root), 'survey-answer.md')), false);
  assert.ok(fs.existsSync(path.join(SURVEY_DIR(root), 'survey-answer.miss.json')));
});

// gate.away = ask: the 離開 question rides the gate and is not the gate's.
const AWAY_Q = { question: '要離開超過 1 小時嗎？', header: '離開', multiSelect: false, options: [{ label: '不離開', description: 'a' }, { label: '要離開，繼續做', description: 'b' }] };
const withAway = (root, said) => run({
  cwd: root, session_id: MINE,
  tool_input: { questions: [...JSON.parse(JSON.stringify(GATE_QUESTIONS)), AWAY_Q] },
  tool_response: { answers: { 'q?': '暫停', [AWAY_Q.question]: said } },
});

test('the 離開 question is stripped before the gate is compared and from the written answer', () => {
  const root = tmp('fankeel-resume-');
  surveyWithGate(root);
  withAway(root, '不離開');
  assert.equal(fs.existsSync(path.join(SURVEY_DIR(root), 'survey-answer.miss.json')), false);
  const written = fs.readFileSync(path.join(SURVEY_DIR(root), 'survey-answer.md'), 'utf8');
  assert.doesNotMatch(written, /離開/);
  assert.equal(readEntry(root, MINE).awayAt, undefined);
});

test('answering 要離開 sets leavingAt and tells the model to keep working', () => {
  const root = tmp('fankeel-resume-');
  surveyWithGate(root);
  const out = withAway(root, '要離開，繼續做');
  const entry = readEntry(root, MINE);
  assert.ok(Number.isFinite(entry.leavingAt));
  assert.equal(entry.awayAt, undefined);
  assert.match(context(out), /Do not stop or wait here/);
  assert.doesNotMatch(context(out), /End your turn now/);
});

test('answering 要離開 while the record is locked writes no leavingAt and does not announce leaving', () => {
  const root = tmp('fankeel-resume-');
  surveyWithGate(root);
  fs.mkdirSync(path.join(root, '.fankeel', 'sessions', MINE + '.lock'));
  const out = withAway(root, '要離開，繼續做');
  assert.equal(readEntry(root, MINE).leavingAt, undefined);
  assert.doesNotMatch(context(out) || '', /Do not stop or wait here/);
});

test('a prompt clears awayAt', () => {
  const root = tmp('fankeel-resume-');
  seed(root, MINE, { awayAt: Date.now() });
  run({ cwd: root, session_id: MINE, prompt: 'hello' }, INJECT);
  assert.equal(readEntry(root, MINE).awayAt, undefined);
});
