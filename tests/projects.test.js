'use strict';
// record-6 (docs/90-agent/plans/2026-11-14-todo-sweep-index.md §2): the
// project list beside a registry, `.fankeel/projects.json`, and what reads it.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const docs = require('../lib/docs.js');
const projects = require('../lib/projects.js');
const tmp = require('./tmp.js');

const A = 'aaaaaaaa-1111-2222-3333-444444444444';

// A registry root holding one plain project directory, Trovara, and the
// list when rows are given.
function workspace(rows) {
    const root = tmp('fankeel-projects-');
    registry.ensureLayout(root);
    fs.mkdirSync(path.join(root, 'Trovara'));
    if (rows) fs.writeFileSync(projects.listPath(root), JSON.stringify({ projects: rows }, null, 2));
    return root;
}

function resolveWith(root, entries) {
    const warned = [];
    const got = docs.projectRootsFor(root, entries, (w) => warned.push(w));
    return { got, warned };
}

test('no list file: readProjects is null and projectRootsFor answers as before', () => {
    const root = workspace(null);
    assert.equal(projects.readProjects(root), null);
    assert.deepEqual(resolveWith(root, ['Trovara']).got, [path.join(root, 'Trovara')]);
    const out = resolveWith(root, [tmp('fankeel-projects-away-')]);
    assert.deepEqual(out.got, []);
    assert.match(out.warned[0], /outside /);
});

test('readProjects resolves each path against the registry root and keeps the five fields', () => {
    const away = tmp('fankeel-projects-away-');
    const root = workspace([
        { name: 'launch-video', path: away, purpose: '影片', kind: 'media', remote: null },
        { name: 'Trovara', path: 'Trovara', purpose: '主產品', kind: 'repo', remote: 'git@example:t.git' },
        { name: '', path: 'x' },
    ]);
    const list = projects.readProjects(root);
    assert.deepEqual(list.map((r) => [r.name, r.path, r.remote]), [
        ['launch-video', path.resolve(away), null],
        ['Trovara', path.join(root, 'Trovara'), 'git@example:t.git'],
    ]);
    assert.equal(list[0].purpose, '影片');
    assert.equal(list[1].kind, 'repo');
});

test('a list that does not parse reads as no list', () => {
    const root = workspace(null);
    fs.writeFileSync(projects.listPath(root), '{ not json');
    assert.equal(projects.readProjects(root), null);
});

test('with a list, a name on it resolves to its path outside the root, with no outside warning', () => {
    const away = tmp('fankeel-projects-away-');
    const root = workspace([{ name: 'launch-video', path: away, purpose: '', kind: '', remote: null }]);
    for (const entry of ['launch-video', 'launch-video/src/a.js', away, away.replace(/\\/g, '/') + '/src/a.js']) {
        const out = resolveWith(root, [entry]);
        assert.deepEqual(out.got, [path.resolve(away)], entry);
        assert.deepEqual(out.warned, [], entry);
    }
});

test('with a list, an old record naming a project on neither the list nor the disk still warns and falls back', () => {
    const root = workspace([{ name: 'launch-video', path: tmp('fankeel-projects-away-'), purpose: '', kind: '', remote: null }]);
    const out = resolveWith(root, ['Shrink']);
    assert.deepEqual(out.got, [root]);
    assert.match(out.warned[0], /^project Shrink not found; using /);
    const off = resolveWith(root, [tmp('fankeel-projects-stray-')]);
    assert.deepEqual(off.got, []);
    assert.match(off.warned[0], /outside /);
});

test('an old record whose project is gone still reads: context.js show warns on stderr and exits 0', () => {
    const root = workspace([{ name: 'launch-video', path: tmp('fankeel-projects-away-'), purpose: '', kind: '', remote: null }]);
    registry.writeSession(root, A, { task: 'a task', stage: 'build', route: ['build'], active: true, claims: [], project: 'Shrink',
        started: new Date(Date.now() - 60000).toISOString(), updated: new Date().toISOString() });
    const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'context.js'), 'show', '--session', A, '--root', root], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stderr, /project Shrink not found; using /);
});

test('closest picks the nearest name by edit distance, case aside', () => {
    assert.equal(projects.closest('trovra', ['launch-video', 'Trovara', 'ils-bench']), 'Trovara');
    assert.equal(projects.closest('x', []), null);
});

test('diskNames lists the directories under the root, dot directories aside', () => {
    assert.deepEqual(projects.diskNames(workspace(null)), ['Trovara']);
});

test('twoRegistries names both registries only when the project, under this one, holds its own', () => {
    const root = workspace(null);
    const alpha = path.join(root, 'Alpha');
    registry.ensureLayout(alpha);
    const line = projects.twoRegistries(root, alpha);
    assert.match(line, /^two registries: /);
    assert.ok(line.includes('兩邊的 session 互相看不到'), line);
    assert.equal(projects.twoRegistries(root, root), null);
    assert.equal(projects.twoRegistries(root, path.join(root, 'Trovara')), null);
    assert.equal(projects.twoRegistries(alpha, root), null);
});

// Task 3: weekly and the station read the list when there is one, and walk
// the directories as before when there is none.
const { main: weekly } = require('../scripts/weekly.js');
const station = require('../lib/station.js');
const { makeRepo, lines } = require('./weekly-fixture.js');

const RANGE = ['--since', '2025-12-30', '--until', '2026-01-02'];

async function scan(root, extra) {
    const out = [];
    const err = [];
    const code = await weekly(['scan', ...RANGE, ...extra], { configDir: tmp('fankeel-projects-cfg-'), cwd: root, log: (s) => out.push(String(s)), err: (s) => err.push(String(s)) });
    assert.equal(code, 0, err.join('\n'));
    return JSON.parse(out.join('\n')).repos.map((r) => r.name);
}

// A repo under the root and one outside it; the list, when asked for,
// names only the outside one.
function twoRepos(listed) {
    const root = workspace(null);
    makeRepo(path.join(root, 'inside'), [{ date: '2025-12-31', subj: 'feat: in', files: { 'a.js': lines(1) } }]);
    const away = path.join(tmp('fankeel-projects-away-'), 'away');
    makeRepo(away, [{ date: '2026-01-01', subj: 'feat: away', files: { 'b.js': lines(1) } }]);
    if (listed) fs.writeFileSync(projects.listPath(root), JSON.stringify({ projects: [{ name: 'away', path: away, purpose: '', kind: 'repo', remote: null }] }));
    return root;
}

test('weekly scan reads the list when there is one, outside the root included', async () => {
    assert.deepEqual(await scan(twoRepos(true), []), ['away']);
});

test('weekly scan reports a listed path with no .git in failed and on err, and still scans the rest', async () => {
    const root = twoRepos(true);
    const away = projects.readProjects(root)[0].path;
    const bare = path.join(root, 'Trovara');
    fs.writeFileSync(projects.listPath(root), JSON.stringify({ projects: [
        { name: 'away', path: away }, { name: 'Trovara', path: bare },
    ] }));
    const out = [];
    const err = [];
    const code = await weekly(['scan', ...RANGE], { configDir: tmp('fankeel-projects-cfg-'), cwd: root, log: (s) => out.push(String(s)), err: (s) => err.push(String(s)) });
    assert.equal(code, 0);
    const got = JSON.parse(out.join('\n'));
    const slashed = bare.replace(/\\/g, '/');
    const msg = slashed + ' is on .fankeel/projects.json but has no .git';
    assert.deepEqual(got.repos.map((r) => r.name), ['away']);
    assert.deepEqual(got.failed, [{ path: slashed, name: 'Trovara', error: msg }]);
    assert.ok(err.includes(msg));
});

test('weekly scan with --roots, or with no list, walks the directories as before', async () => {
    const listed = twoRepos(true);
    assert.deepEqual(await scan(listed, ['--roots', listed]), ['inside']);
    const plain = twoRepos(false);
    assert.deepEqual(await scan(plain, ['--roots', plain]), ['inside']);
});

function mapCard(dir) {
    fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.fankeel', 'map.md'), '# map\n\ndocuments: 3 markdown files — 3 current\n');
}

test('the station takes its project directories from the list when there is one', () => {
    const away = tmp('fankeel-projects-away-');
    mapCard(away);
    const root = workspace([{ name: 'away', path: away, purpose: '', kind: 'repo', remote: null }]);
    const model = station.gather({ configDir: tmp('fankeel-projects-cfg-'), roots: [root], details: false });
    const reg = model.registries.find((r) => !r.gone);
    assert.ok(Object.keys(reg.profiles).some((k) => path.resolve(k) === path.resolve(away)), Object.keys(reg.profiles).join(', '));
    assert.ok(reg.docs.some((d) => d.pkey === away.replace(/\\/g, '/')), JSON.stringify(reg.docs.map((d) => d.pkey)));
});

test('the station with no list walks only the root and the projects its sessions name', () => {
    const root = workspace(null);
    mapCard(path.join(root, 'Trovara'));
    const model = station.gather({ configDir: tmp('fankeel-projects-cfg-'), roots: [root], details: false });
    const reg = model.registries.find((r) => !r.gone);
    assert.equal(Object.keys(reg.profiles).length, 1);
    assert.equal(reg.docs.length, 0);
});
