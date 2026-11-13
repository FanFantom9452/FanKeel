'use strict';
// handoff-3: a task with its own `.fankeel/worktrees/<id8>` checkout has its stage
// agent write the report under the worktree, while hooks/gate.js reads the main
// tree. The gate was refused as "does not exist".
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const tmp = require('./tmp.js');
const PLAIN = require('./plain-fixture.js');

const GATE = path.join(__dirname, '..', 'hooks', 'gate.js');
const MINE = 'aaaaaaaa-0000-4000-8000-000000000001';
const STARTED = '2026-09-19T09:30:12.345Z';
const TASK = 'task-20260919T093012';
const WT = '.fankeel/worktrees/aaaaaaaa';
const QUESTIONS = [{ question: 'Survey -> Design | fankeel : t，survey 的結論可以進 design 嗎？', header: '→Design', multiSelect: false, options: [{ label: 'Go to Design', description: 'a' }, { label: 'Stay in Survey', description: 'b' }, { label: '暫停', description: 'c' }] }];

function seed() {
  const root = tmp('fankeel-gate-wt-');
  fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
  fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': 'true' }));
  fs.writeFileSync(path.join(root, '.fankeel', 'sessions', MINE + '.json'), JSON.stringify({
    task: 'worktree report', stage: 'survey', route: ['survey', 'design'], active: true, started: STARTED,
    updated: STARTED, configDir: tmp('fankeel-cfg-'), worktree: { path: WT, branch: 'fk/aaaaaaaa' },
  }));
  return root;
}

function report(dir) {
  const file = path.join(dir, TASK, 'survey.md');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const ticks = '`'.repeat(3);
  fs.writeFileSync(file, '# report\n\n' + ticks + 'json gate\n' + JSON.stringify({ plain: PLAIN, questions: QUESTIONS, next: 'n' }) + '\n' + ticks + '\n');
  return file;
}

function ask(root) {
  return execFileSync(process.execPath, [GATE], {
    input: JSON.stringify({ session_id: MINE, cwd: root, tool_name: 'AskUserQuestion', tool_input: { questions: JSON.parse(JSON.stringify(QUESTIONS)) } }),
    encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
  }).trim();
}

test('a report written only in the worktree is copied to the main tree and the gate goes out', () => {
  const root = seed();
  report(path.join(root, WT, '.fankeel', 'build'));
  const main = path.join(root, '.fankeel', 'build', TASK, 'survey.md');
  const out = JSON.parse(ask(root)).hookSpecificOutput;
  assert.equal(out.permissionDecision, undefined);
  assert.ok(out.updatedInput.questions[0].question.startsWith(QUESTIONS[0].question));
  assert.ok(fs.existsSync(main), 'survey.md now beside where await and the gate hook read');
});

test('a main-tree report newer than the worktree copy is left alone', () => {
  const root = seed();
  const twin = report(path.join(root, WT, '.fankeel', 'build'));
  const main = report(path.join(root, '.fankeel', 'build'));
  fs.writeFileSync(main, fs.readFileSync(main, 'utf8') + '\nnewer\n');
  const old = new Date(Date.now() - 3600e3);
  fs.utimesSync(twin, old, old);
  ask(root);
  assert.match(fs.readFileSync(main, 'utf8'), /newer/);
});

test('no report in either tree is still refused', () => {
  const out = JSON.parse(ask(seed()));
  assert.equal(out.hookSpecificOutput.permissionDecision, 'deny');
  assert.match(out.hookSpecificOutput.permissionDecisionReason, /survey\.md does not exist/);
});
