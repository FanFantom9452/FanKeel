'use strict';
// test-19: the A/B harness's non-dry run under a stub claude — about 25 s alone, 143 s
// under the whole suite's start-up load, which once hit tests/subprocess-timeout.js's
// 120 s — runs in .fankeel/suite.json's nightly tier, out of npm test
// (tests/nightly-tier.test.js). Alone: node --test tests/nightly/ab-build-verify-run.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('../tmp.js');

const AB = path.join(__dirname, '..', '..', 'docs', '90-agent', 'reports', 'evidence', '2026-10-09-build-verify-ab', 'ab.sh');

test('a non-DRY run under a stub claude pins both arms and reaches every stage @slow', () => {
    const root = tmp('fankeel-ab-run-');
    const bin = path.join(root, 'bin');
    const calls = path.join(root, 'calls.txt');
    fs.mkdirSync(bin);
    fs.writeFileSync(path.join(bin, 'claude'), `#!/usr/bin/env bash\necho "$*" >> "${calls.split(path.sep).join('/')}"\necho '{"total_cost_usd":0.01}'\n`, { mode: 0o755 });
    const out = path.join(root, 'out');
    execFileSync('bash', [AB], {
        env: Object.assign({}, process.env, {
            PATH: bin + path.delimiter + process.env.PATH,
            RUNS: '1', WORK: path.join(root, 'work'), OUT: out, CLAUDE_CONFIG_DIR: path.join(root, 'cfg'),
            BASE: 'HEAD', TASK: 't', SURVEY: __filename,
        }),
        stdio: 'pipe',
        // Bounded under the test's own 300 s --test-timeout rather than the shim's 120 s.
        timeout: 280000,
    });
    const log = fs.readFileSync(path.join(out, 'provenance.txt'), 'utf8');
    assert.match(log, /^r1-main pin commit: /m);
    assert.match(log, /^r1-agents pin commit: /m);
    assert.doesNotMatch(log, /abort/);
    assert.equal(fs.readFileSync(calls, 'utf8').trim().split('\n').length, 10, 'start plus four stages, per arm');
});
