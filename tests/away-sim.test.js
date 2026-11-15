'use strict';

// away-12, done conditions 2 and 3: a build→land run after the plan-gate
// handover, driven through the real hooks, where no stop waits on a person,
// and land's 收工清單 carries every command deferred on the way — including
// the ones a mid-run prompt already moved from `stopped` into queued.sh.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const registry = require('../lib/registry.js');
const intercepts = require('../lib/intercepts.js');
const { writeLandList, landLines } = require('../lib/queued.js');
const { HANDOVER_PREFIX } = require('../lib/guard.js');
const { preanswerRule, awayRule } = require('../lib/stages.js');
const PLAIN = require('./plain-fixture.js');
const { withPlain } = require('../lib/plain.js');
const { deletesOf } = require('../lib/plantasks.js');

const HOOKS = path.join(__dirname, '..', 'hooks');
const SID = 'aaaaaaaa-0000-4000-8000-0000000000e2';
const ROUTE = ['plan', 'build', 'verify', 'land'];
const TICKS = '`'.repeat(3);
const DIR = (root) => path.join(root, '.fankeel', 'build', 'task-20260919T093012');

function hook(root, name, payload, extraEnv) {
    const out = execFileSync(process.execPath, [path.join(HOOKS, name)], {
        input: JSON.stringify(Object.assign({ session_id: SID, cwd: root }, payload)),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, FANKEEL_SERVE: 'off' }, extraEnv),
    }).trim();
    return out ? JSON.parse(out) : {};
}
const shell = (root, command, description) => hook(root, 'guard.js', { tool_name: 'Bash', tool_input: { command, description } }).hookSpecificOutput;
const ask = (root, questions) => hook(root, 'gate.js', { tool_name: 'AskUserQuestion', tool_input: { questions } }).hookSpecificOutput;
function setStage(root, stage) {
    const file = path.join(root, '.fankeel', 'sessions', SID + '.json');
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    data.stage = stage;
    fs.writeFileSync(file, JSON.stringify(data) + '\n');
}

test('build → land after the handover: every stop is answered or queued, and the 收工清單 lists them all', () => {
    const root = tmp('fankeel-away-sim-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify({
        task: 't', stage: 'build', route: ROUTE, active: true,
        started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(), configDir: tmp('fankeel-cfg-'),
    }) + '\n');
    fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': 'survey' }));
    // What hooks/resume.js writes when the plan gate's option one is taken.
    assert.ok(registry.handover(root, SID, registry.awayAnswers(ROUTE, 'plan'), null));

    // build: two hard stops, the user types mid-run, then two more.
    for (const [command, why] of [['git push origin main', 'publish'], ['git branch -D fk/old', 'drop the old branch']]) {
        const out = shell(root, command, why);
        assert.equal(out.permissionDecision, 'deny', command);
        assert.ok(out.permissionDecisionReason.startsWith(HANDOVER_PREFIX), command);
    }
    const said = hook(root, 'inject.js', { prompt: 'continue' }, { CLAUDE_CONFIG_DIR: tmp('fankeel-cfg-') }).hookSpecificOutput.additionalContext;
    assert.doesNotMatch(said, /while the user was away, \d+ hard-stop/);
    for (const [command, why] of [['node scripts/land.js merge', 'merge the branch'], ['Start-Process notepad.exe', 'open the log']]) {
        const out = shell(root, command, why);
        assert.equal(out.permissionDecision, 'deny', command);
        assert.ok(out.permissionDecisionReason.startsWith(HANDOVER_PREFIX), command);
    }

    // build: in-stage questions — one is answered, one is refused; neither waits.
    const port = (labels) => [{ question: '用哪個 port？', header: 'port', multiSelect: false, options: labels.map((label) => ({ label, description: 'd' })) }];
    assert.equal(ask(root, port(['3000 (Recommended)', '8080'])).permissionDecision, 'allow');
    assert.equal(ask(root, port(['3000', '8080'])).permissionDecision, 'deny');

    // verify's gate, pre-answered from its report.
    setStage(root, 'verify');
    const gate = [{ question: 'Verify -> Land | fankeel : t　驗過了，進 land？', header: 'Verify→Land', multiSelect: false, options: [
        { label: 'Go to Land (Recommended)', description: 'a' }, { label: 'Stay in Verify', description: 'b' }, { label: '暫停', description: 'c' }] }];
    fs.mkdirSync(DIR(root), { recursive: true });
    fs.writeFileSync(path.join(DIR(root), 'verify.md'), '# verify\n\n' + TICKS + 'json gate\n' + JSON.stringify({ plain: PLAIN, questions: gate, next: 'n' }) + '\n' + TICKS + '\n');
    const passed = ask(root, gate);
    assert.equal(passed.permissionDecision, 'allow');
    assert.deepEqual(passed.updatedInput.answers, { [withPlain(gate[0].question, PLAIN)]: 'Go to Land (Recommended)' });

    // land: what `task.js stage land` writes (scripts/task.js, name === 'land').
    setStage(root, 'land');
    const file = path.join(DIR(root), 'queued.sh');
    const lines = landLines(file, writeLandList(file, registry.readSession(root, SID), () => null));
    assert.match(lines, /（4 條排隊、0 條親手做）/);
    for (const kind of ['push', 'delete', 'merge', 'launch']) assert.match(lines, new RegExp('\\d\\. ' + kind + ' · '), kind);
    const text = fs.readFileSync(file, 'utf8');
    assert.ok(text.split('\n').every((l) => l === '' || l.startsWith('#')), 'nothing in queued.sh runs as written');

    // No stop waited on a person: no ask row, and every row is in handover mode.
    const rows = intercepts.read(root, new Date().toISOString().slice(0, 10));
    assert.ok(rows.length >= 7, rows.length + ' rows');
    assert.deepEqual(rows.filter((r) => r.decision === 'ask'), []);
    assert.deepEqual([...new Set(rows.map((r) => r.mode))], ['handover']);
});

// The first line inject.js says for each unseen stuck (共用介面: inject 的 stuck 第一行).
const stuckLine = (why, run) => 'fankeel: 你不在時卡在：' + why + '；要你跑：' + (run || '—');

test('after the handover a listed delete runs, an unlisted one is queued, then task.js stuck, the stop hook lets go, the next prompt hears it first', () => {
    const root = tmp('fankeel-away-stuck-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify({
        task: 't', stage: 'build', route: ROUTE, active: true,
        started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(), configDir: tmp('fankeel-cfg-'),
    }) + '\n');
    fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': 'survey' }));
    // The plan lists one deletion; the build ends up needing another.
    fs.mkdirSync(DIR(root), { recursive: true });
    const plan = '# p\n\n## Task 1: drop old\n\n**Files:**\n- Modify: `src/a.js` — x\n- Delete: `src/old.js`\n';
    fs.writeFileSync(path.join(DIR(root), 'plan.md'), plan);
    assert.deepEqual(deletesOf(plan), ['src/old.js']);
    // What hooks/resume.js writes when option one is taken: the listed deletions ride along as the fifth argument.
    assert.ok(registry.handover(root, SID, registry.awayAnswers(ROUTE, 'plan'), null, deletesOf(plan)));
    assert.deepEqual(registry.readSession(root, SID).preanswer.deletes, ['src/old.js']);
    const queuedKinds = () => registry.stoppedOf(registry.readSession(root, SID)).map((s) => s.kind);

    // The listed path runs: not denied, nothing queued.
    const listed = shell(root, 'rm src/old.js', 'drop the file the plan lists') || {};
    assert.notEqual(listed.permissionDecision, 'deny', 'a deletion approved at the handover runs');
    assert.deepEqual(queuedKinds(), [], 'nothing queued for the listed path');

    // The unlisted one is denied and queued, and the deny names the way out.
    const WHY = '刪 src/other.js 不在交棒核准的清單上';
    const RUN = 'rm src/other.js';
    const denied = shell(root, RUN, 'remove the file the refactor emptied');
    assert.equal(denied.permissionDecision, 'deny');
    assert.ok(denied.permissionDecisionReason.startsWith(HANDOVER_PREFIX), denied.permissionDecisionReason);
    assert.match(denied.permissionDecisionReason, /task\.js stuck/, 'the deny names the way to stop out loud');
    assert.deepEqual(queuedKinds(), ['delete'], 'only the unlisted delete is queued');

    // A turn with nothing in the background: the stop hook reads this transcript.
    const transcript = path.join(root, 'transcript.jsonl');
    fs.writeFileSync(transcript, JSON.stringify({
        type: 'assistant', timestamp: new Date().toISOString(),
        message: { role: 'assistant', content: [{ type: 'text', text: '剩下的都要先刪這個檔。' }] },
    }) + '\n');
    const stop = () => hook(root, 'stop.js', {
        hook_event_name: 'Stop', stop_hook_active: true, transcript_path: transcript, last_assistant_message: '剩下的都要先刪這個檔。',
    });
    assert.equal(stop().decision, 'block', 'before any stuck, the handover stop hook pushes on even with stop_hook_active');

    // Nothing else to do: say so. An empty config dir, so task.js's live-session
    // check sees no running sessions rather than the ones on this machine.
    const said = execFileSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'task.js'), 'stuck', WHY, '--run', RUN, '--session', SID], {
        cwd: root, encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, FANKEEL_SERVE: 'off', CLAUDE_CONFIG_DIR: tmp('fankeel-cfg-') }),
    });
    assert.match(said, /已記下，結束這個回合/);
    const stuck = registry.readSession(root, SID).stuck;
    assert.equal(stuck.length, 1);
    assert.deepEqual([stuck[0].why, stuck[0].run, stuck[0].by], [WHY, RUN, 'model']);

    assert.equal(stop().decision, undefined, 'an unseen stuck lets the turn end');

    // The user comes back: the first line is the stuck, exactly as the 共用介面 row writes it, and only once.
    const cfg = tmp('fankeel-cfg-');
    const back = hook(root, 'inject.js', { prompt: '我回來了' }, { CLAUDE_CONFIG_DIR: cfg }).hookSpecificOutput.additionalContext;
    assert.equal(back.split('\n')[0], stuckLine(WHY, RUN));
    assert.equal(back.split('\n').filter((l) => l.startsWith('fankeel: 你不在時卡在：')).length, 1, 'one line per unseen stuck');
    const again = hook(root, 'inject.js', { prompt: '繼續' }, { CLAUDE_CONFIG_DIR: cfg }).hookSpecificOutput.additionalContext;
    assert.ok(!again.includes('你不在時卡在'), 'a seen stuck is not said again');

    // land: the 收工清單 lists the queued delete and the stuck, seen or not.
    setStage(root, 'land');
    const file = path.join(DIR(root), 'queued.sh');
    const lines = landLines(file, writeLandList(file, registry.readSession(root, SID), () => null));
    assert.match(lines, /\d\. delete · /);
    assert.ok(lines.split('\n').includes('  s1. ' + WHY + ' · ' + RUN), lines);

    const rows = intercepts.read(root, new Date().toISOString().slice(0, 10));
    assert.deepEqual(rows.filter((r) => r.decision === 'ask'), [], 'nothing waited on a person');
});

test('the injected rules say a question the hook cannot take is refused, never left waiting', () => {
    const hold = preanswerRule({ stage: 'build', route: ROUTE, preanswer: { answers: { build: 'Recommended' } } });
    assert.match(hold, /anything else is refused by hooks\/gate\.js/);
    assert.match(hold, /task\.js note "later: /);
    assert.match(hold, /a file a neighbour claims/);
    assert.doesNotMatch(hold, /anything else waits/);
    assert.match(awayRule('task.js', 's1'), /any other question is refused rather than left waiting/);
    const handover = preanswerRule({ stage: 'plan', route: ROUTE });
    assert.match(handover, /a question it cannot take is refused rather than left waiting/);
});

test('docs/90-agent/reference/away-stops.md: every stop has a source, counts and a disposition', () => {
    const text = fs.readFileSync(path.join(__dirname, '..', 'docs', '90-agent', 'reference', 'away-stops.md'), 'utf8').replace(/\r\n/g, '\n');
    assert.match(text, /^---\nstatus: current\nlast_verified: \d{4}-\d{2}-\d{2}\n/);
    const rows = text.split('\n').filter((l) => /^\| (hook|gate|ask) \|/.test(l)).map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));
    assert.ok(rows.length >= 15, rows.length + ' rows');
    for (const [source, stop, all, away, fate] of rows) {
        assert.ok(['hook', 'gate', 'ask'].includes(source), stop);
        assert.match(all, /^(\d+|—)$/, stop + ' 全部');
        assert.match(away, /^(\d+|—)$/, stop + ' 交棒/away');
        assert.ok(fate.length > 4, stop + ' has no disposition');
    }
    const named = rows.map((r) => r[1]).join(' ');
    for (const rule of ['push', 'delete', 'merge', 'launch', 'rules', 'claim', 'away-unanswered', 'away-hold', 'judgement', 'queued-line']) {
        assert.ok(named.includes('`' + rule + '`'), rule);
    }
    assert.ok(text.includes('.fankeel/build/intercepts/'), 'the method names the log it counted');
    assert.ok(text.includes('scripts/sessions.js --intercepts'), 'and the command');
    assert.ok(text.includes('tests/away-sim.test.js'), 'and the simulation');
});
