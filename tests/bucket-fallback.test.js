'use strict';
// A records or judgements bucket docs.json does not declare is written to the
// path the tree's shape implies and said aloud; a project path that does not
// resolve is said aloud too, never swallowed into the registry root.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const docs = require('../lib/docs.js');
const tmp = require('./tmp.js');
const { fileStageReport } = require('../scripts/record.js');

const RECORD = path.join(__dirname, '..', 'scripts', 'record.js');
const JUDGE = path.join(__dirname, '..', 'scripts', 'judge.js');
const A = 'aaaaaaaa-1111-2222-3333-444444444444';
const GOOD = [
    '要求: 每個任務收尾時留一份看得懂的紀錄。',
    '做了什麼:',
    '  - 收尾時會寫一份六欄紀錄',
    '為什麼這樣做: 紀錄原本只寫在待辦底下，直接開的任務什麼都沒留下。',
    '驗過・沒驗過: 單元測試全過；沒有在真的收尾裡跑過一次。',
    '還剩什麼: 舊任務沒有紀錄。',
].join('\n');

const PHASED = { preset: 'phased', index: 'docs/README.md', buckets: [
    { path: 'docs/01-vision', role: 'reference' }, { path: 'docs/02-business', role: 'reference' },
    { path: 'docs/03-prd', role: 'reference' }, { path: 'docs/plans', role: 'plan' } ] };

// `named` is what the registry entry calls the project, or a function of the root
// that makes it; the docs.json goes in `at`.
function seed(named, buckets) {
    const root = tmp('fankeel-bucket-');
    const project = typeof named === 'function' ? named(root) : named;
    registry.ensureLayout(root);
    registry.writeSession(root, A, { task: 'a task', stage: 'land', route: ['land'], active: true, claims: [], project,
        started: new Date(Date.now() - 60000).toISOString(), updated: new Date().toISOString() });
    const at = project ? (path.isAbsolute(project) ? project : path.join(root, project)) : root;
    fs.mkdirSync(path.join(at, '.fankeel'), { recursive: true });
    for (const b of buckets.buckets) fs.mkdirSync(path.join(at, ...b.path.split('/')), { recursive: true });
    fs.writeFileSync(path.join(at, '.fankeel', 'docs.json'), JSON.stringify(buckets));
    fs.writeFileSync(path.join(at, 'docs', 'README.md'), '# docs\n\n## Judgements\n\n| question | record |\n|---|---|\n');
    const cfg = path.join(root, 'cfg');
    const dir = path.join(cfg, 'projects', 'p');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, A + '.jsonl'), JSON.stringify({ type: 'assistant', requestId: 'r1', timestamp: new Date().toISOString(),
        message: { role: 'assistant', model: 'claude-sonnet-5-5', usage: { input_tokens: 1000, output_tokens: 0 }, content: [] } }) + '\n');
    fs.writeFileSync(path.join(root, 'brief.md'), '# Which ramp?\n');
    fs.writeFileSync(path.join(root, 'answer.md'), 'pick: b\nwhy: fewer stops\n');
    return { root, at, cfg };
}

function node(script, args, input) {
    try {
        return { out: execFileSync(process.execPath, [script, ...args], { encoding: 'utf8', input, stdio: ['pipe', 'pipe', 'pipe'] }), code: 0 };
    } catch (e) {
        return { out: String(e.stdout || '') + String(e.stderr || ''), code: e.status };
    }
}
const write = (s, extra) => node(RECORD, ['write', '--session', A, '--root', s.root, '--config-dir', s.cfg, ...(extra || [])], GOOD);
const judge = (s, extra) => node(JUDGE, ['record', '--session', A, '--root', s.root, '--brief', path.join(s.root, 'brief.md'),
    '--answer', path.join(s.root, 'answer.md'), '--slug', 'ramp', ...(extra || [])]);
const files = (dir) => { try { return fs.readdirSync(dir); } catch (e) { return []; } };

test('a phased project with no records bucket gets docs/records, no docs/90-agent, and the row to add', () => {
    const s = seed('', PHASED);
    const out = write(s);
    assert.equal(out.code, 0, out.out);
    assert.equal(fs.existsSync(path.join(s.at, 'docs', '90-agent')), false);
    assert.equal(files(path.join(s.at, 'docs', 'records')).length, 1);
    assert.match(out.out, /records: wrote docs\/records — not declared; add \{"path":"docs\/records","role":"report"\} to \.fankeel\/docs\.json/);
});

test('a declared docs/agent/records takes the monthly file, the station report and the session bundle, and nothing is said', () => {
    const s = seed('', { ...PHASED, buckets: PHASED.buckets.concat({ path: 'docs/agent/records', role: 'report' }) });
    const out = write(s);
    assert.equal(out.code, 0, out.out);
    assert.doesNotMatch(out.out, /not declared/);
    const dir = path.join(s.at, 'docs', 'agent', 'records');
    assert.equal(files(dir).filter((n) => n.endsWith('.md')).length, 1);
    const report = path.join(s.root, 'handoff', 'report.md');
    fs.mkdirSync(path.dirname(report), { recursive: true });
    fs.writeFileSync(report, 'conclusion\n');
    fileStageReport({ projectRoot: s.at, report, slug: 'task-x', stage: 'build' });
    assert.ok(fs.existsSync(path.join(dir, 'task-x', 'report.md')));
    const bundle = node(RECORD, ['session', '--session', A, '--root', s.root, '--config-dir', s.cfg, '--commit']);
    assert.equal(bundle.code, 0, bundle.out);
    assert.equal(files(path.join(dir, 'sessions')).length, 1);
    assert.equal(fs.existsSync(path.join(s.at, 'docs', '90-agent')), false);
    assert.equal(fs.existsSync(path.join(s.at, 'docs', 'records')), false);
});

test('an undeclared station report and session bundle each say where they went', () => {
    const s = seed('', PHASED);
    write(s);
    const report = path.join(s.root, 'handoff', 'report.md');
    fs.mkdirSync(path.dirname(report), { recursive: true });
    fs.writeFileSync(report, 'conclusion\n');
    assert.match(fileStageReport({ projectRoot: s.at, report, slug: 'task-x', stage: 'build' }), /records: wrote docs\/records — not declared/);
    const bundle = node(RECORD, ['session', '--session', A, '--root', s.root, '--config-dir', s.cfg, '--commit']);
    assert.match(bundle.out, /records: wrote docs\/records — not declared/);
});

test('a phased project with no judgements bucket gets docs/judgements, no docs/90-agent, and the row to add', () => {
    const s = seed('', PHASED);
    const out = judge(s);
    assert.equal(out.code, 0, out.out);
    assert.equal(fs.existsSync(path.join(s.at, 'docs', '90-agent')), false);
    assert.equal(files(path.join(s.at, 'docs', 'judgements')).filter((n) => n.endsWith('.md')).length, 1);
    assert.match(out.out, /judgements: wrote docs\/judgements — not declared; add \{"path":"docs\/judgements","role":"report"\} to \.fankeel\/docs\.json/);
});

test('a declared docs/agent/judgements takes the judgement and nothing is said', () => {
    const s = seed('', { ...PHASED, buckets: PHASED.buckets.concat({ path: 'docs/agent/judgements', role: 'report' }) });
    const out = judge(s);
    assert.equal(out.code, 0, out.out);
    assert.doesNotMatch(out.out, /not declared/);
    assert.equal(files(path.join(s.at, 'docs', 'agent', 'judgements')).filter((n) => n.endsWith('.md')).length, 1);
    assert.equal(fs.existsSync(path.join(s.at, 'docs', 'judgements')), false);
});

test('bucketFor puts an undeclared bucket under docs/90-agent only in an audience tree', () => {
    const root = tmp('fankeel-bucket-for-');
    assert.deepEqual(docs.bucketFor(root, 'records').rel, 'docs/records');
    fs.mkdirSync(path.join(root, 'docs', '90-agent'), { recursive: true });
    assert.deepEqual(docs.bucketFor(root, 'records'), { rel: 'docs/90-agent/records', declared: false, row: { path: 'docs/90-agent/records', role: 'report' } });
});

test('an absolute project under the registry root writes the project\'s judgements bucket, with or without --project', () => {
    const s = seed((r) => path.join(r, 'P'), { ...PHASED, buckets: PHASED.buckets.concat({ path: 'docs/agent/judgements', role: 'report' }) });
    const P2 = s.at;
    const dir = path.join(P2, 'docs', 'agent', 'judgements');
    const bare = judge(s);
    assert.equal(bare.code, 0, bare.out);
    const given = judge(s, ['--project', P2, '--slug', 'ramp2']);
    assert.equal(given.code, 0, given.out);
    assert.equal(files(dir).filter((n) => n.endsWith('.md')).length, 2);
    assert.equal(fs.existsSync(path.join(s.root, 'docs', 'judgements')), false);
    assert.doesNotMatch(bare.out + given.out, /not found|outside/);
});

test('a --project that is not a directory says what was given and where it fell back', () => {
    const s = seed('', PHASED);
    const out = judge(s, ['--project', 'nowhere']);
    assert.equal(out.code, 0, out.out);
    assert.ok(out.out.includes('project nowhere not found; using ' + s.root), out.out);
    const outside = judge(s, ['--project', path.resolve(s.root, '..'), '--slug', 'two']);
    assert.ok(outside.out.includes('outside ' + s.root + '; using ' + s.root), outside.out);
});

// The retro filers and the ZIP export write into the records bucket too, so
// they say the same thing the other writers do when docs.json does not declare it.
test('the bundle retro, the cross report and the ZIP export each say the records bucket is not declared', () => {
    const root = tmp('fankeel-bucket-retro-');
    const bundles = path.join(root, '.fankeel', 'bundles');
    fs.mkdirSync(bundles, { recursive: true });
    fs.writeFileSync(path.join(bundles, '2026-11-01-aaaaaaaa.jsonl.gz'),
        require('node:zlib').gzipSync(JSON.stringify({ bundle: 1, sessions: ['aaaaaaaa'], files: ['aaaaaaaa.jsonl'], redacted: {} }) + '\n'));
    const rec = (args, input) => node(RECORD, [...args, '--root', root], input);
    const retro = rec(['retro', '--bundle', 'aaaaaaaa'], 'retro: aaaaaaaa — 5 turns read, 0 hunks\nclean');
    assert.equal(retro.code, 0, retro.out);
    assert.match(retro.out, /not declared; add/);
    const cross = rec(['retro', '--cross'], 'recurring: x — 1/1 bundles — evidence: aaaaaaaa turn 1');
    assert.equal(cross.code, 0, cross.out);
    assert.match(cross.out, /not declared; add/);
    const exp = rec(['export', '--bundles', 'aaaaaaaa']);
    assert.equal(exp.code, 0, exp.out);
    assert.match(exp.out, /not declared; add/);
});
