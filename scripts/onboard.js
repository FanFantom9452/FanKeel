#!/usr/bin/env node
'use strict';

// Whether a project is organised enough for the stages to read it as true:
//
//   node scripts/onboard.js [--full] [--root <dir>]
//
// One line per check, `pass|fail <name> · <evidence>`; exit 1 when any fails.
// Three cheap checks from lib/onboard.js — docs.json, unfiled pages, the
// directory tree — and with --full five more: docs-check reports nothing,
// docs-audit finds no drift, every declared bucket exists, no records or
// judgements directory is undeclared, and the README tree lists every
// top-level tracked entry (tracked non-markdown files in a docs bucket print
// as an `info` row, never a fail). docs/90-agent/plans/2026-09-30-init-design.md §1.
// `full` lives here rather than in lib/onboard.js because it runs two scripts,
// and nothing under lib/ reaches into scripts/. `init.skip` is ignored: a run
// by hand is a question about the project, not a nag.
//
// After the checks, one `suite task <dir> — npm run <name> — <path:line>` per
// lint, typecheck or check:* script in <root>/package.json or a first-level
// <root>/*/package.json, none when .fankeel/suite.json already holds a task
// tier (init-5). `--write-task`, run once the user approves that draft,
// merges it into .fankeel/suite.json as the `task` key and touches no other.

const { parseArgs } = require('node:util');

const onboard = require('../lib/onboard.js');
const profile = require('../lib/profile.js');
const { resolveRoot } = require('../lib/registry.js');
const check = require('./docs-check.js');
const audit = require('./docs-audit.js');

const LABELS = Object.assign({}, onboard.NAMES, {
    docsCheck: 'docs-check', drift: 'drift',
    bucketsExist: 'buckets-exist', undeclaredDirs: 'undeclared-dirs', treeListing: 'tree-listing', nonMarkdown: 'non-markdown',
});

function base(root, configDir) {
    const c = onboard.cheap(root, configDir, { force: true });
    return { docsJson: c.docsJson, unfiled: c.unfiled, tree: c.tree };
}

function full(root, configDir) {
    const out = base(root, configDir);
    const scanned = check.scan(root);
    out.docsCheck = scanned
        ? { pass: scanned.findings.length === 0, evidence: scanned.findings.length + ' findings over ' + scanned.markdown + ' markdown files' }
        : { pass: false, evidence: 'nothing under ' + root + ' could be read' };
    const swept = audit.sweep(root, audit.DEFAULT_SINCE, Date.now());
    out.drift = swept
        ? { pass: swept.drift.length === 0, evidence: swept.drift.length + ' pages drifted from the code they describe' }
        : { pass: false, evidence: 'nothing under ' + root + ' could be read' };
    return Object.assign(out, onboard.treeChecks(root));
}

function main(argv) {
    let values;
    try {
        ({ values } = parseArgs({ args: argv, strict: true, options: { full: { type: 'boolean' }, root: { type: 'string' }, 'write-task': { type: 'boolean' } } }));
    } catch (e) {
        return { text: 'onboard.js: ' + e.message + '\nusage: onboard.js [--full] [--root <dir>]', code: 2 };
    }
    const root = resolveRoot(values.root);
    if (values['write-task']) {
        const w = onboard.writeTask(root);
        return { text: w.text, code: w.ok ? 0 : 1 };
    }
    const checks = values.full ? full(root, profile.configDirOf()) : base(root, profile.configDirOf());
    const lines = Object.keys(checks).map((k) => (checks[k].info ? 'info ' : checks[k].pass ? 'pass ' : 'fail ') + LABELS[k] + ' · ' + checks[k].evidence);
    // init-5: the task-tier draft, after the checks and never a fail of its own.
    const skipped = [];
    const drafts = onboard.taskCandidates(root, skipped).map(onboard.candidateLine)
        .concat(skipped.map((f) => 'suite task: skipped ' + f + ' — it does not parse as JSON'));
    return { text: lines.concat(drafts).join('\n'), code: Object.values(checks).every((c) => c.pass) ? 0 : 1 };
}

if (require.main === module) {
    const { text, code } = main(process.argv.slice(2));
    process.stdout.write(text + '\n');
    process.exitCode = code;
}

module.exports = { full, main };
