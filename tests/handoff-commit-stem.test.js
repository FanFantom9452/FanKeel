'use strict';
// lib/handoff.js: a group's commit file carries the plan's stem, so two plans' group 1 do not share one.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { commitPath, handoffPath, markFiles, planOfPrompt, newestCommit } = require('../lib/handoff.js');
const tmp = require('./tmp.js');

const DATA = { stage: 'build', started: '2026-11-10T05:04:24.000Z' };
const DIR = '/r/.fankeel/build/task-20261110T050424/';
const A = '/p/docs/plans/2026-11-10-patrol-a-guard.md';
const B = '/p/docs/plans/2026-11-10-patrol-b-render.md';

test('two plans\' group 1 get two commit files', () => {
  const a = commitPath('/r', DATA, 'build', undefined, 1, A);
  const b = commitPath('/r', DATA, 'build', undefined, 1, B);
  assert.equal(a, DIR + 'build-g1-2026-11-10-patrol-a-guard-commit.md');
  assert.equal(b, DIR + 'build-g1-2026-11-10-patrol-b-render-commit.md');
  assert.notEqual(a, b);
});

test('without a plan, or without a group, the name is what it was', () => {
  assert.equal(commitPath('/r', DATA, 'build', undefined, 1, null), DIR + 'build-g1-commit.md');
  assert.equal(commitPath('/r', DATA, 'build', undefined, undefined, A), DIR + 'build-commit.md');
  assert.equal(commitPath('/r', DATA, 'build', 2, 3, A), DIR + 'build-2-g3-2026-11-10-patrol-a-guard-commit.md');
});

test('the report file does not take the stem', () => {
  assert.equal(handoffPath('/r', DATA, 'build', undefined, 1), DIR + 'build-g1.md');
});

test('await watches the stem-bearing file for a group mark', () => {
  const root = tmp('fankeel-commit-stem-');
  const got = markFiles(root, DATA, { kind: 'group', group: 1 }, null, A);
  assert.ok(got.commit.some((f) => f.endsWith('/build-g1-2026-11-10-patrol-a-guard-commit.md')), got.commit.join(','));
});

// build-19: the commit file follows the plan the brain was sent with, not
// newestPlan — nine plans ran at once on 11-16 and their group 1s overwrote
// one another's commit file.
test('planOfPrompt takes --plan first, else the first dated plan that is no design or index', () => {
  assert.equal(planOfPrompt('build group 1 --plan docs/plans/2026-11-10-patrol-a-guard.md'), 'docs/plans/2026-11-10-patrol-a-guard.md');
  assert.equal(planOfPrompt('build group 2: read docs/plans/2026-11-10-x-design.md, then build docs/plans/2026-11-10-patrol-b-render.md'), 'docs/plans/2026-11-10-patrol-b-render.md');
  assert.equal(planOfPrompt('build close'), null);
  assert.equal(planOfPrompt('see docs/plans/2026-11-10-x-index.md'), null);
  assert.equal(planOfPrompt(null), null);
});

function transcript(dir, id, prompt) {
  const f = path.join(dir, 'agent-' + id + '.jsonl');
  fs.writeFileSync(f, JSON.stringify({ type: 'user', message: { role: 'user', content: prompt } }) + '\n');
  return f;
}

test('two brains sent for two plans\' group 1 watch two commit files, whatever plan is newest', () => {
  const root = tmp('fankeel-commit-stem-');
  const dir = tmp('fankeel-commit-stem-agents-');
  const a = markFiles(root, DATA, { kind: 'group', group: 1 }, transcript(dir, 'a1', 'build group 1 --plan ' + A), B);
  const b = markFiles(root, DATA, { kind: 'group', group: 1 }, transcript(dir, 'b1', 'build group 1 --plan ' + B), B);
  const mine = (got) => got.commit.find((f) => /\/build-g1-[^/]+-commit\.md$/.test(f));
  assert.ok(mine(a).endsWith('/build-g1-2026-11-10-patrol-a-guard-commit.md'), a.commit.join(','));
  assert.ok(mine(b).endsWith('/build-g1-2026-11-10-patrol-b-render-commit.md'), b.commit.join(','));
  assert.notEqual(mine(a), mine(b));
  assert.ok(a.commit.some((f) => f.endsWith('/2026-11-10-patrol-a-guard/build-commit.md')), 'the ledger candidate follows the named plan too');
});

test('a prompt naming no plan falls back to the plan passed in', () => {
  const root = tmp('fankeel-commit-stem-');
  const dir = tmp('fankeel-commit-stem-agents-');
  const got = markFiles(root, DATA, { kind: 'group', group: 1 }, transcript(dir, 'c1', 'build group 1'), A);
  assert.ok(got.commit.some((f) => f.endsWith('/build-g1-2026-11-10-patrol-a-guard-commit.md')), got.commit.join(','));
});

test('newestCommit takes a function of candidates', () => {
  const dir = tmp('fankeel-commit-stem-fn-');
  const file = path.join(dir, 'build-g1-x-commit.md');
  fs.writeFileSync(file, 'x\n');
  assert.equal(newestCommit(() => [file], 0), file);
});

const HOOK = path.join(__dirname, '..', 'hooks', 'brief.js');
const SESSION = 'aaaaaaaa-0000-4000-8000-000000000043';

test('a group brain\'s brief names its commit file by the plan its prompt names, not the newest plan', () => {
  const root = tmp('fankeel-commit-stem-brief-');
  fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
  fs.mkdirSync(path.join(root, '.fankeel', 'build', 'spawn'), { recursive: true });
  fs.mkdirSync(path.join(root, 'docs', 'plans'), { recursive: true });
  fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': ['build'] }));
  fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SESSION + '.json'), JSON.stringify({
    task: 'two plans at once', claims: [], stage: 'build', active: true,
    started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(),
  }));
  fs.writeFileSync(path.join(root, 'docs', 'plans', '2026-11-10-newest-other.md'), '# other\n');
  fs.writeFileSync(path.join(root, '.fankeel', 'build', 'spawn', 'a1.json'), JSON.stringify({ prompt: 'build group 1 --plan docs/plans/2026-11-10-patrol-a-guard.md' }));
  const out = execFileSync(process.execPath, [HOOK], {
    input: JSON.stringify({ session_id: SESSION, cwd: root, hook_event_name: 'SubagentStart', agent_id: 'a1', agent_type: 'fankeel:fankeel-brain' }),
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: tmp('fankeel-commit-stem-cfg-') }),
  });
  const brief = JSON.parse(out).hookSpecificOutput.additionalContext;
  assert.match(brief, /^ {2}- commit file: \S*\/build-g1-<plan>-commit\.md — you cannot commit\. `<plan>`: your plan's stem\./m);
  assert.doesNotMatch(brief, /build-g1-2026-11-10-newest-other-commit/);
});
