'use strict';
// The stall watchdog's command line
// (docs/90-agent/plans/2026-11-15-stall-watch-design.md §1, §2, §5):
//   snap [--repo <dir>]                         one snapshot under localDir('stall')
//   report [--since 2h]                         the path of the report report() wrote;
//                                               with no snapshot, watch status, and the
//                                               install command when it is not installed
//   watch install|uninstall|status [--dry-run]  the user-level scheduler
// What `watch install` schedules runs `snap --repo <dir>` every 10 minutes.
const path = require('node:path');
const { parseArgsOrExit } = require('../lib/cli.js');
const { localDir } = require('../lib/localdir.js');

const OPTIONS = {
    since: { type: 'string' },
    repo: { type: 'string' },
    'dry-run': { type: 'boolean' },
};
const UNIT = { m: 60e3, h: 3600e3, d: 86400e3 };
const DEFAULT_SINCE = '2h';
const ACTIONS = ['install', 'uninstall', 'status'];
const NOT_INSTALLED = 'watch: not installed';
const USAGE = 'usage: stall.js snap [--repo <dir>] | report [--since 2h] | watch install|uninstall|status [--dry-run]\n';

// `<n>m`, `<n>h` or `<n>d` in milliseconds; null for anything else. A zero
// span is null too: lib/stall-report.js reads sinceMs <= 0 as 2h, which the
// empty line would misreport as "the last 0h".
function sinceMs(s) {
    const m = /^(\d+)([mhd])$/.exec(String(s).trim());
    const ms = m ? Number(m[1]) * UNIT[m[2]] : 0;
    return ms > 0 ? ms : null;
}

// Each module is required on its first call, so `watch` never loads the
// sampler and `snap` never loads the scheduler.
const REAL = {
    snap: (opts) => require('../lib/stall.js').snap(opts),
    watch: (action, opts) => require('../lib/stall-watch.js').watch(action, opts),
    installHint: (platform) => require('../lib/stall-watch.js').installHint(platform),
    report: (opts) => require('../lib/stall-report.js').report(opts),
};

// lib/stall-watch.js's own order after an explicit option: the env override,
// then this machine.
function platform() {
    return process.env.FANKEEL_STALL_PLATFORM || process.platform;
}

// `snap <ISO> cpu <n>% <alert|ok> — <file>`; a cpu the sampler could not read
// (`cpu: null`) prints as `?`.
function snapLine(rec, file) {
    const cpu = typeof rec.cpu === 'number' ? String(rec.cpu) : '?';
    return 'snap ' + new Date(rec.at).toISOString() + ' cpu ' + cpu + '% ' + (rec.alert ? 'alert' : 'ok') + ' — ' + file + '\n';
}

const withNewline = (text) => (text.endsWith('\n') ? text : text + '\n');
const failure = (e) => 'error: ' + (e && e.message || e) + '\n';

// No snapshot in range: say so, print watch status as it is, and add the
// install command only when status says the watchdog is not installed — an
// installed but stale one is not told to reinstall.
function emptyReport(d, dir, since) {
    const status = withNewline(d.watch('status', { dir }).text);
    let text = 'no snapshots in the last ' + since + '\n' + status;
    if (status.split('\n')[0] === NOT_INSTALLED) text += 'install: ' + d.installHint(platform()) + '\n';
    return text;
}

// deps: the outputs, the snapshot dir and the four module calls above, any of
// them replaced by a test.
async function main(argv, deps) {
    const d = Object.assign({
        out: (s) => process.stdout.write(s),
        err: (s) => process.stderr.write(s),
        dir: null,
    }, REAL, deps);
    const dir = d.dir || localDir('stall');
    const { values, positionals } = parseArgsOrExit('stall', argv, OPTIONS);
    const repo = path.resolve(values.repo || process.cwd());
    const [cmd, action] = positionals;
    if (cmd === 'snap') {
        let got;
        try { got = await d.snap({ dir, repo }); } catch (e) { d.err(failure(e)); return 1; }
        d.out(snapLine(got.rec, got.file));
        return 0;
    }
    if (cmd === 'report') {
        const since = values.since === undefined ? DEFAULT_SINCE : String(values.since).trim();
        const span = sinceMs(since);
        if (span === null) {
            d.err('stall: --since is <n>m, <n>h or <n>d, such as 2h\n');
            return 2;
        }
        let r;
        try { r = d.report({ dir, sinceMs: span }); } catch (e) { d.err(failure(e)); return 1; }
        d.out(r.empty ? emptyReport(d, dir, since) : r.file + '\n');
        return 0;
    }
    if (cmd === 'watch' && ACTIONS.includes(action)) {
        const w = d.watch(action, { dryRun: values['dry-run'] === true, repo, dir });
        d.out(withNewline(w.text));
        return w.code;
    }
    d.err(USAGE);
    return 2;
}

if (require.main === module) main(process.argv.slice(2)).then((code) => { process.exitCode = code; });

module.exports = { main };
