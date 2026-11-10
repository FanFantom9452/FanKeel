#!/usr/bin/env node
'use strict';
// test-22: a deterministic sample of test files, one mutation each.
//   node scripts/mutation-sample.js pick [--n 30] [--seed 20261110]   -> JSON picks
//   node scripts/mutation-sample.js report <results.json>             -> markdown
// The mutations are applied by the fankeel-mutator agent, one pick at a time;
// this file only chooses them and writes the numbers down. It changes no file.
const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');

// mulberry32: a seed in, the same stream out.
function rng(seed) {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const rel = (base, file) => path.relative(base, file).split(path.sep).join('/');

// The first module of ours a test requires, or a markdown file it reads.
function targetOf(testsDir, file) {
    const text = fs.readFileSync(file, 'utf8');
    const req = /require\(\s*['"]\.\.\/((?:lib|scripts)\/[\w./-]+\.js)['"]\s*\)/.exec(text);
    const root = path.dirname(testsDir);
    if (req && fs.existsSync(path.join(root, req[1]))) return { file: path.join(root, req[1]), kind: 'code' };
    const mdPath = /join\(\s*__dirname,\s*'\.\.',\s*((?:'[^']+',?\s*)+)\)/.exec(text);
    if (mdPath) {
        const parts = [...mdPath[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
        const full = path.join(root, ...parts);
        if (full.endsWith('.md') && fs.existsSync(full)) return { file: full, kind: 'text-pin' };
    }
    return null;
}

// The one change for a target: `===` to `!==` on the first line holding one,
// or the first body line of a markdown file deleted.
function mutationFor(target) {
    const lines = fs.readFileSync(target.file, 'utf8').split(/\r?\n/);
    if (target.kind === 'code') {
        const i = lines.findIndex((l) => /===/.test(l) && !/^\s*\/\//.test(l));
        if (i < 0) return null;
        return { line: i + 1, from: lines[i], to: lines[i].replace('===', '!==') };
    }
    // A frontmatter key is metadata, not wording a test pins: start after the closing `---`.
    let start = 1;
    if (lines[0] === '---') {
        const close = lines.indexOf('---', 1);
        if (close > 0) start = close + 1;
    }
    const i = lines.findIndex((l, k) => k >= start && l.trim() && !/^(#|---|\||>|-\s*$)/.test(l));
    if (i < 0) return null;
    return { line: i + 1, from: lines[i], to: '' };
}

// Results (or picks, or a published report) from an earlier batch: a .json
// array as is, anything else by the `| test | target:line | kind | result |` rows.
function loadResults(file) {
    const text = fs.readFileSync(file, 'utf8');
    if (file.endsWith('.json')) return JSON.parse(text);
    return [...text.matchAll(/^\| (tests\/\S+\.test\.js) \| (\S+):(\d+) \| (code|text-pin) \| (killed|survived) \|$/gm)]
        .map((m) => ({ test: m[1], target: m[2], line: Number(m[3]), kind: m[4], killed: m[5] === 'killed' }));
}

// opts.exclude: earlier results; their test files are never picked again.
// opts.distinct: no mutated target:line is chosen twice, earlier ones included.
function pick(testsDir, n, seed, opts = {}) {
    const dir = path.resolve(testsDir);
    const root = path.dirname(dir);
    const files = fs.readdirSync(dir).filter((f) => f.endsWith('.test.js')).sort();
    const next = rng(seed);
    const order = files.map((f) => ({ f, k: next() })).sort((a, b) => a.k - b.k).map((x) => x.f);
    const prior = opts.exclude || [];
    const skipTests = new Set(prior.map((r) => r.test));
    const usedLines = new Set(prior.map((r) => r.target + ':' + r.line));
    const out = [];
    for (const f of order) {
        if (out.length >= n) break;
        const test = path.join(dir, f);
        if (skipTests.has(rel(root, test))) continue;
        const target = targetOf(dir, test);
        const m = target && mutationFor(target);
        if (!m) continue;
        const key = rel(root, target.file) + ':' + m.line;
        if (opts.distinct && usedLines.has(key)) continue;
        usedLines.add(key);
        out.push({ test: rel(root, test), target: rel(root, target.file), line: m.line, from: m.from, to: m.to, kind: target.kind, command: 'node --test ' + rel(root, test) });
    }
    return out;
}

function summarise(results) {
    const killed = results.filter((r) => r.killed).length;
    return { total: results.length, killed, survived: results.length - killed, rate: results.length ? killed / results.length : 0 };
}

function format(picks, results) {
    const s = summarise(results);
    const lines = [
        '# Mutation sample of the test suite',
        '',
        'kill rate: ' + s.killed + ' of ' + s.total + ' (' + Math.round(s.rate * 100) + '%)',
        '',
        '| test | mutated | kind | result |',
        '|---|---|---|---|',
    ];
    for (const r of results) lines.push('| ' + r.test + ' | ' + r.target + ':' + r.line + ' | ' + r.kind + ' | ' + (r.killed ? 'killed' : 'survived') + ' |');
    lines.push('');
    for (const r of results) if (!r.killed) lines.push('survived: ' + r.test + ' — ' + r.target + ':' + r.line + ' (' + r.kind + ')');
    lines.push('', 'text-pin means the test reads a skill or doc and pins its wording; whether such a test stays, becomes a behaviour test or goes is the user\'s call. No test was deleted by this sample.' + (picks ? ' Picks listed: ' + picks.length + '.' : ''));
    return lines.join('\n');
}

function main(argv) {
    const { values, positionals } = parseArgs({ args: argv, allowPositionals: true, options: { n: { type: 'string' }, seed: { type: 'string' }, exclude: { type: 'string' }, distinct: { type: 'boolean' } } });
    const root = path.join(__dirname, '..');
    if (positionals[0] === 'pick') {
        const n = values.n === undefined ? 30 : Number(values.n);
        if (!Number.isInteger(n) || n < 1) {
            process.stderr.write('--n must be a positive integer, got: ' + values.n + '\n');
            return 2;
        }
        const seed = Number(values.seed || 20261110);
        const exclude = values.exclude ? loadResults(path.resolve(values.exclude)) : [];
        process.stdout.write(JSON.stringify(pick(path.join(root, 'tests'), n, seed, { exclude, distinct: values.distinct === true }), null, 2) + '\n');
        return 0;
    }
    if (positionals[0] === 'combine' && positionals[2]) {
        const a = loadResults(path.resolve(positionals[1]));
        const b = loadResults(path.resolve(positionals[2]));
        const shared = a.filter((x) => b.some((y) => y.test === x.test)).map((x) => x.test);
        if (shared.length) {
            process.stderr.write('the two batches share test files: ' + shared.join(', ') + '\n');
            return 2;
        }
        process.stdout.write(JSON.stringify([...a, ...b], null, 2) + '\n');
        return 0;
    }
    if (positionals[0] === 'report' && positionals[1]) {
        const results = JSON.parse(fs.readFileSync(path.resolve(positionals[1]), 'utf8'));
        process.stdout.write(format(positionals[2] ? JSON.parse(fs.readFileSync(path.resolve(positionals[2]), 'utf8')) : null, results) + '\n');
        return 0;
    }
    process.stderr.write('usage: mutation-sample.js pick [--n 30] [--seed 20261110] [--exclude <results|picks|report>] [--distinct] | combine <a> <b> | report <results.json> [picks.json]\n');
    return 2;
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));

module.exports = { pick, summarise, format, loadResults };
