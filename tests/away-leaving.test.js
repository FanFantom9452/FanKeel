'use strict';

// gate-14: answering 要離開 no longer stops the work. The answer records
// leavingAt, and the question says what each answer does.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const registry = require('../lib/registry.js');
const { AWAY_QUESTION, AWAY_AUTO } = require('../lib/context.js');

const SID = 'aaaaaaaa-0000-4000-8000-0000000000a1';

function project(over) {
  const root = tmp('fankeel-away-');
  const dir = path.join(root, '.fankeel', 'sessions');
  fs.mkdirSync(dir, { recursive: true });
  const now = new Date().toISOString();
  fs.writeFileSync(path.join(dir, SID + '.json'), JSON.stringify(Object.assign({
    task: 't', stage: 'design', active: true, started: now, updated: now,
  }, over), null, 2) + '\n');
  return root;
}

test('the 離開 question says the work goes on and where it stops', () => {
  assert.equal(AWAY_QUESTION.header, '離開');
  assert.equal(AWAY_QUESTION.question, '接下來要離開超過 1 小時嗎？');
  const [stay, leave] = AWAY_QUESTION.options;
  assert.equal(stay.label, '不離開');
  assert.equal(leave.label, '要離開，繼續做');
  assert.match(leave.description, /不停手/);
  assert.match(leave.description, /壓縮/);
  assert.match(leave.description, /回來/);
});

test('setLeaving records leavingAt and leaves awayAt alone', () => {
  const root = project();
  assert.equal(registry.setLeaving(root, SID), true);
  const data = registry.readSession(root, SID);
  assert.ok(Number.isFinite(data.leavingAt));
  assert.equal(data.awayAt, undefined);
});

test('clearAway takes leavingAt and awayAt away together', () => {
  const root = project({ leavingAt: 1, awayAt: 2 });
  assert.equal(registry.clearAway(root, SID), true);
  const data = registry.readSession(root, SID);
  assert.equal(data.leavingAt, undefined);
  assert.equal(data.awayAt, undefined);
  assert.equal(registry.clearAway(root, SID), true);
  assert.equal(registry.readSession(root, SID).task, 't');
  const only = project({ leavingAt: 1 });
  assert.equal(registry.clearAway(only, SID), true);
  assert.equal(registry.readSession(only, SID).leavingAt, undefined);
});

const RESUME = path.join(__dirname, '..', 'hooks', 'resume.js');
const GATEQ = { question: 'Build -> Verify | p : t', header: 'Build→Verify', multiSelect: false,
  options: [{ label: 'Go to Verify (Recommended)', description: 'a' }, { label: 'Stay in Build', description: 'b' }, { label: '暫停', description: 'c' }] };

function answered(root, label) {
  const answers = { [GATEQ.question]: 'Go to Verify (Recommended)', [AWAY_QUESTION.question]: label };
  return execFileSync(process.execPath, [RESUME], {
    input: JSON.stringify({ session_id: SID, cwd: root, tool_name: 'AskUserQuestion',
      tool_input: { questions: [GATEQ, AWAY_QUESTION] }, tool_response: { answers } }),
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: tmp('fankeel-cfg-') }),
  });
}

test('the third answer pre-answers every stage on the route, and marks leaving', () => {
  const auto = AWAY_QUESTION.options[2];
  assert.equal(auto.label, AWAY_AUTO);
  assert.equal(AWAY_AUTO, '要離開，後面的站自己過');
  assert.match(auto.description, /Recommended/);
  assert.match(auto.description, /push/);
  const root = project({ stage: 'build', route: ['survey', 'design', 'plan', 'build', 'verify', 'land'] });
  answered(root, AWAY_AUTO);
  const data = registry.readSession(root, SID);
  assert.ok(Number.isFinite(data.leavingAt));
  assert.deepEqual(data.preanswer.answers, { survey: 'Recommended', design: 'Recommended', plan: 'Recommended', build: 'Recommended', verify: 'Recommended', land: 'Recommended' });
});

// Passes today (setLeaving): a regression guard that the new branch leaves the old answer alone.
test('the second answer still marks leaving and pre-answers nothing', () => {
  const root = project({ stage: 'build', route: ['survey', 'build', 'verify'] });
  answered(root, '要離開，繼續做');
  const data = registry.readSession(root, SID);
  assert.ok(Number.isFinite(data.leavingAt));
  assert.equal(data.preanswer, undefined);
});
