'use strict';
// The background-browser recorder's command line
// (docs/90-agent/plans/2026-11-14-browser-recorder-design.md §4-§5):
//   record              one sample, appended under localDir('browsers')
//   show [--since 2h]   a row per ten minutes, then the peak record's roots
// scripts/station.js serve runs `record` every 60 seconds.
const { parseArgsOrExit } = require('../lib/cli.js');
const { localDir, localWhere } = require('../lib/localdir.js');
const browsers = require('../lib/browsers.js');

const OPTIONS = { since: { type: 'string' } };
const UNIT = { m: 60e3, h: 3600e3, d: 86400e3 };

// `<n>m`, `<n>h` or `<n>d` in milliseconds; null for anything else.
function sinceMs(s) {
    const m = /^(\d+)([mhd])$/.exec(String(s).trim());
    return m ? Number(m[1]) * UNIT[m[2]] : null;
}

function main(argv) {
    const { values, positionals } = parseArgsOrExit('browsers', argv, OPTIONS);
    const dir = localDir('browsers');
    if (positionals[0] === 'record') {
        let rec;
        try { rec = browsers.record(dir, Date.now()); } catch (e) {
            process.stderr.write('error: ' + (e && e.message || e) + '\n');
            return 1;
        }
        process.stdout.write(rec.error ? 'error: ' + rec.error + '\n' : 'total ' + rec.total + ' — ' + dir + '\n');
        return 0;
    }
    if (positionals[0] === 'show') {
        const span = values.since === undefined ? UNIT.d : sinceMs(values.since);
        if (span === null) {
            process.stderr.write('browsers: --since is <n>m, <n>h or <n>d, such as 2h\n');
            return 2;
        }
        const from = localWhere().from === 'local.dir' ? 'local.dir' : 'Claude 設定目錄';
        process.stdout.write('紀錄位置：' + dir + '（來自 ' + from + '）\n');
        const lines = browsers.table(browsers.read(dir, Date.now() - span));
        if (!lines.length) {
            process.stdout.write('沒有紀錄。station serve 沒在跑就不會取樣；要手動記一筆，跑 node scripts/browsers.js record\n');
            return 0;
        }
        process.stdout.write(lines.join('\n') + '\n');
        return 0;
    }
    process.stderr.write('usage: browsers.js record | show [--since 2h]\n');
    return 2;
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));
